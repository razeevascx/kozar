import assert from "node:assert/strict";
import { test } from "node:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import type { TokenPermissions } from "../auth/token-permissions";
import { scopedGateway } from "./scoped-gateway";

async function fixture(grant: TokenPermissions | null) {
  const visits: string[] = [];
  const calls: unknown[] = [];
  const server = scopedGateway(
    grant,
    async () =>
      ["docs", "work", "down"].map((id) => ({ id, name: id, slug: id })),
    async ({ slug }) => {
      visits.push(slug);
      if (slug === "down") throw new Error("private upstream error");
      return Array.from({ length: 21 }, (_, i) => ({
        name: "search_" + i,
        description: "Look up documents",
        inputSchema: {
          type: "object" as const,
          properties: { query: { type: "string" } },
        },
      }));
    },
    async ({ id }, name, args) => {
      calls.push({ id, name, args });
      return { content: [{ type: "text", text: "done" }] };
    },
  );
  const client = new Client({ name: "test", version: "1" });
  const [local, remote] = InMemoryTransport.createLinkedPair();
  await server.connect(remote);
  await client.connect(local);
  const invoke = (name: string, args: Record<string, unknown> = {}) =>
    client.callTool({ name, arguments: args });
  async function read(name: string, args?: Record<string, unknown>) {
    const result = await invoke(name, args);
    assert.ok(!result.isError);
    return JSON.parse((result.content as { text: string }[])[0].text);
  }
  return {
    client,
    visits,
    calls,
    invoke,
    read,
    async close() {
      await client.close();
      await server.close();
    },
  };
}

test("discovery loads summaries on demand, then inspects and executes one tool", async () => {
  const f = await fixture({ servers: "all", runTools: true });
  try {
    assert.deepEqual(
      (await f.client.listTools()).tools.map((t) => t.name),
      ["search_tools", "get_tool_schema", "call_tool"],
    );
    assert.equal((await f.read("search_tools")).servers.length, 3);
    assert.deepEqual(f.visits, []);
    const first = await f.read("search_tools", {
      server: "docs",
      query: "DOCUMENTS",
    });
    assert.equal(first.tools.length, 20);
    assert.equal(first.nextOffset, 20);
    assert.ok(!JSON.stringify(first).includes("inputSchema"));
    const last = await f.read("search_tools", {
      server: "docs",
      offset: first.nextOffset,
    });
    assert.equal(last.nextOffset, null);
    const name = last.tools[0].name;
    assert.equal(name, "docs_search_20");
    const schema = await f.read("get_tool_schema", { name });
    assert.equal(schema.inputSchema.properties.query.type, "string");
    assert.deepEqual(f.visits, ["docs", "docs", "docs"]);
    const args = { query: "example" };
    assert.ok(
      !(await f.invoke("call_tool", { name, arguments: args })).isError,
    );
    assert.deepEqual(f.calls, [{ id: "docs", name, args }]);
    const combined = await f.read("search_tools", { query: "search_20" });
    assert.equal(combined.tools.length, 2);
    assert.deepEqual(combined.failedConnections, ["down"]);
    assert.ok(!JSON.stringify(combined).includes("private upstream error"));
  } finally {
    await f.close();
  }
});

for (const grant of [
  null,
  { servers: ["docs"], runTools: false },
  { servers: ["docs"], runTools: true },
]) {
  test(`discovery enforces ${!grant ? "blocked" : grant.runTools ? "selected server" : "list-only"} permissions`, async () => {
    const f = await fixture(grant);
    try {
      const names = (await f.client.listTools()).tools.map((t) => t.name);
      assert.equal(names.includes("call_tool"), !!grant?.runTools);
      assert.equal(names.includes("search_tools"), !!grant);
      for (const op of ["get_tool_schema", "call_tool", "work_search_1"]) {
        assert.equal(
          (await f.invoke(op, { name: "work_search_1" })).isError,
          true,
        );
      }
      assert.equal(
        (await f.invoke("search_tools", { offset: -1 })).isError,
        true,
      );
      assert.deepEqual(f.visits, []);
      const name = "docs_search_1";
      assert.equal(
        !!(await f.invoke("get_tool_schema", { name })).isError,
        !grant,
      );
      assert.equal(
        !!(await f.invoke("call_tool", { name })).isError,
        !grant?.runTools,
      );
      assert.equal(!!(await f.invoke(name)).isError, !grant?.runTools);
      assert.deepEqual(f.visits, grant ? ["docs"] : []);
      assert.equal(f.calls.length, grant?.runTools ? 2 : 0);
    } finally {
      await f.close();
    }
  });
}
