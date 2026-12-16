import assert from "node:assert/strict";
import { test } from "node:test";
import type { Connection } from "../connections/types";
import {
  executeInGo,
  executionConnection,
  selectConnections,
} from "./go-bridge";

const server: Connection = {
  userId: "user_fixture",
  id: "demo",
  slug: "demo",
  name: "Demo",
  url: "https://example.org/mcp",
  authType: "oauth",
  credential: {
    oauth: {
      clientInformation: { client_secret: "private" },
      tokens: { access_token: "current", refresh_token: "private" },
    },
  },
  status: "connected",
  toolCount: 1,
  lastTestedAt: null,
  lastError: null,
  createdAt: "",
};

void test("Go receives only upstream request credentials, never OAuth refresh state", () => {
  assert.deepEqual(executionConnection(server), {
    id: "demo",
    slug: "demo",
    name: "Demo",
    url: server.url,
    header: "Authorization",
    value: "Bearer current",
  });
  assert.deepEqual(
    executionConnection({
      ...server,
      authType: "api_key",
      credential: { apiKey: "key", headerPrefix: "", headerName: "X-Key" },
    }),
    {
      id: "demo",
      slug: "demo",
      name: "Demo",
      url: server.url,
      header: "X-Key",
      value: "key",
    },
  );
  assert.ok(
    "unavailable" in
      executionConnection({ ...server, credentialUnavailable: true }),
  );
});

void test("connection selection enforces the approved subset before signing", () => {
  const permissions = { servers: ["demo"], runTools: false };
  const connections = [server, { ...server, id: "other", slug: "other" }];
  const select = (name: string, args: Record<string, string>) =>
    selectConnections(
      { method: "tools/call", params: { name, arguments: args } },
      permissions,
      connections,
    );
  assert.deepEqual(select("search_tools", {}), [server]);
  assert.deepEqual(select("search_tools", { server: "other" }), []);
  assert.deepEqual(select("get_tool_schema", { name: "demo_read" }), [server]);
  assert.deepEqual(select("call_tool", { name: "demo_read" }), []);
  assert.deepEqual(select("demo_read", {}), []);
});

void test("the private gateway rejects plaintext non-loopback configuration and oversized input", async () => {
  const endpoint = "http://127.0.0.1:8080/mcp";
  const request = new Request(endpoint, {
    method: "POST",
    body: "x".repeat(1024 * 1024 + 1),
  });
  const secret = "s".repeat(32);
  await assert.rejects(
    executeInGo(
      request,
      "user_fixture",
      null,
      "http://example.org/mcp",
      secret,
    ),
  );
  await assert.rejects(
    executeInGo(request, "user_fixture", null, endpoint, "short"),
  );
  const result = await executeInGo(
    request,
    "user_fixture",
    null,
    endpoint,
    secret,
  );
  assert.equal(result.response.status, 413);
});
