import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { gatewayProtocol } from "./protocol";
import { gatewayToolName } from "./tool-names";

describe("MCP gateway protocol", () => {
  test("namespaces ordinary tools and disambiguates long or invalid names", () => {
    assert.equal(gatewayToolName("github", "search"), "github_search");
    assert.notEqual(gatewayToolName("notion", "search"), gatewayToolName("github", "search"));
    const first = gatewayToolName("server", "a".repeat(200));
    assert.ok(first.length <= 128);
    assert.notEqual(first, gatewayToolName("server", `${"a".repeat(199)}b`));
    assert.notEqual(gatewayToolName("server", "search/tool"), gatewayToolName("server", "search_tool"));
  });

  test("initializes, lists tools, and forwards tool arguments through the official SDK", async () => {
    const calls: unknown[] = [];
    const server = gatewayProtocol({
      listTools: async () => [{ name: "github_search", inputSchema: { type: "object", properties: { query: { type: "string" } } } }],
      callTool: async (name, args, signal) => {
        calls.push({ name, args, aborted: signal.aborted });
        return { content: [{ type: "text", text: "result" }] };
      },
    });
    const client = new Client({ name: "test", version: "1" });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    try {
      await server.connect(serverTransport);
      await client.connect(clientTransport);
      assert.deepEqual((await client.listTools()).tools.map(({ name }) => name), ["github_search"]);
      const result = await client.callTool({ name: "github_search", arguments: { query: "hello" } });
      assert.deepEqual(result.content, [{ type: "text", text: "result" }]);
      assert.deepEqual(calls, [{ name: "github_search", args: { query: "hello" }, aborted: false }]);
    } finally { await client.close(); await server.close(); }
  });

  test("keeps independently created gateway instances isolated", async () => {
    const makeServer = (name: string) => gatewayProtocol({
      listTools: async () => [{ name, inputSchema: { type: "object" } }],
      callTool: async () => ({ content: [] }),
    });
    const instances = [makeServer("alice_private"), makeServer("bob_private")];
    const clients = instances.map(() => new Client({ name: "test", version: "1" }));
    try {
      await Promise.all(instances.map(async (server, i) => {
        const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
        await server.connect(serverTransport);
        await clients[i].connect(clientTransport);
      }));
      assert.equal((await clients[0].listTools()).tools[0].name, "alice_private");
      assert.equal((await clients[1].listTools()).tools[0].name, "bob_private");
    } finally { await Promise.all([...clients, ...instances].map((instance) => instance.close())); }
  });

  test("serves stateless Streamable HTTP tool requests and rejects oversized bodies", async () => {
    const server = gatewayProtocol({ listTools: async () => [], callTool: async () => ({ content: [] }) });
    const transport = new WebStandardStreamableHTTPServerTransport({ enableJsonResponse: true, maxRequestBodySize: 1024 });
    await server.connect(transport);
    const request = (body: string) => new Request("https://kozar.example/api/mcp", {
      method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream", "MCP-Protocol-Version": "2025-11-25" }, body,
    });
    try {
      const response = await transport.handleRequest(request(JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" })));
      assert.equal(response.status, 200);
      assert.deepEqual(await response.json(), { jsonrpc: "2.0", id: 1, result: { tools: [] } });
    } finally { await server.close(); }
    const other = gatewayProtocol({ listTools: async () => [], callTool: async () => ({ content: [] }) });
    const limited = new WebStandardStreamableHTTPServerTransport({ enableJsonResponse: true, maxRequestBodySize: 1024 });
    await other.connect(limited);
    try { assert.equal((await limited.handleRequest(request("x".repeat(2048)))).status, 413); }
    finally { await other.close(); }
  });
});
