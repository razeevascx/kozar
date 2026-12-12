import { test } from "node:test";
import assert from "node:assert/strict";
import { connectionInput } from "./validation";
import { publicConnection, type Connection } from "./types";

test("API key connections require a key and reject unsafe header input", () => {
  const input = { name: "My server", url: "https://example.com/mcp", authType: "api_key" };
  assert.equal(connectionInput.safeParse(input).success, false);
  assert.equal(connectionInput.safeParse({ ...input, apiKey: "valid-key" }).success, true);
  for (const invalid of [{ apiKey: "key\r\ninjected: value" }, { apiKey: "key", headerName: "Host" }, { apiKey: "key", headerPrefix: "Bearer\n" }]) {
    assert.equal(connectionInput.safeParse({ ...input, ...invalid }).success, false);
  }
});

test("public connection responses omit credentials and owner identifiers", () => {
  const connection: Connection = {
    id: "id", userId: "user_private", name: "Server", slug: "server_id", url: "https://example.com/mcp",
    authType: "api_key", status: "untested", toolCount: 0, lastTestedAt: null, lastError: null,
    createdAt: new Date(0).toISOString(), credential: { apiKey: "secret" },
  };
  const serialized = JSON.stringify(publicConnection(connection));
  assert.ok(!serialized.includes("secret"));
  assert.ok(!serialized.includes("user_private"));
  assert.ok(!serialized.includes("credential"));
});
