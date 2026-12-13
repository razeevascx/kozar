import { createHash, randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { loadEnvConfig } from "@next/env";

// Run with: bun --conditions=react-server scripts/smoke-db.ts
loadEnvConfig(process.cwd());
const store = await import("../lib/connections/store");
const { database } = await import("../lib/db/client");
const owner = `smoke_owner_${randomUUID()}`;
const stranger = `smoke_stranger_${randomUUID()}`;
const sql = database();
try {
  const connection = await store.createConnection(owner, {
    name: "Ownership smoke test", url: "https://example.com/mcp", authType: "api_key",
    credential: { apiKey: "smoke-secret", headerName: "Authorization", headerPrefix: "Bearer" },
  });
  assert.equal((await store.getConnection(owner, connection.id))?.credential?.apiKey, "smoke-secret");
  assert.equal(await store.getConnection(stranger, connection.id), null);
  assert.equal((await store.listConnections(stranger)).length, 0);
  assert.equal(await store.deleteConnection(stranger, connection.id), false);
  await store.updateConnectionCredential(stranger, connection.id, { apiKey: "attacker" });
  await store.updateConnectionHealth(stranger, connection.id, { status: "error", toolCount: 0, lastError: "attacker" });
  const unchanged = await store.getConnection(owner, connection.id);
  assert.equal(unchanged?.credential?.apiKey, "smoke-secret");
  assert.equal(unchanged?.status, "untested");
  const [stored] = await sql`SELECT credential FROM connections WHERE id = ${connection.id} AND user_id = ${owner}`;
  assert.ok(!String(stored.credential).includes("smoke-secret"));
  assert.equal(await store.getConnectionLogs(stranger, connection.id), null);
  assert.deepEqual((await store.getConnectionLogs(owner, connection.id))?.logs, []);
  await store.updateConnectionHealth(owner, connection.id, {
    status: "error", toolCount: 0, lastError: "private diagnostic",
  }, "test");
  await store.updateConnectionHealth(owner, connection.id, {
    status: "connected", toolCount: 3, lastError: null,
  }, "discovery");
  const logs = (await store.getConnectionLogs(owner, connection.id))?.logs;
  assert.deepEqual(logs?.map(({ event, status }) => [event, status]), [
    ["discovery", "connected"], ["test", "error"],
  ]);
  assert.ok(!JSON.stringify(logs).includes("private diagnostic"));
  assert.ok(!JSON.stringify(logs).includes("smoke-secret"));
  assert.equal(await store.getConnectionLogs(stranger, connection.id), null);
  const { trackToolCall } = await import("../lib/mcp/tool-activity");
  const signal = new AbortController().signal;
  const result = await trackToolCall("example_search", 1, signal, async () => ({
    content: [{ type: "text", text: "private-result" }],
  }), (entry) => store.recordToolCall(owner, connection.id, entry));
  assert.equal(result.content.length, 1);
  const calls = (await store.getConnectionLogs(owner, connection.id))!.calls;
  assert.equal(calls.length, 1);
  assert.equal(calls[0].outcome, "success");
  assert.deepEqual(calls[0].response?.types, ["text"]);
  assert.ok(!JSON.stringify(calls).includes("private-result"));
  await store.recordToolCall(stranger, connection.id, calls[0]);
  assert.equal((await store.getConnectionLogs(owner, connection.id))?.calls.length, 1);
  assert.equal(await store.getConnectionLogs(stranger, connection.id), null);
  const oauth = await store.createConnection(owner, {
    name: "OAuth smoke test", url: "https://example.com/mcp", authType: "oauth", credential: null,
  });
  const { completeOAuth } = await import("../lib/mcp/oauth");
  const state = `${oauth.id}.${randomUUID()}`;
  const stateHash = createHash("sha256").update(state).digest("hex");
  await store.createOAuthState(owner, oauth.id, stateHash, new Date(Date.now() + 60_000));
  await assert.rejects(completeOAuth(stranger, state, "unused"), /connection not found/);
  assert.equal(await store.consumeOAuthState(stranger, oauth.id, stateHash), false);
  assert.equal(await store.consumeOAuthState(owner, oauth.id, stateHash), true);
  assert.equal(await store.consumeOAuthState(owner, oauth.id, stateHash), false);
  const expiredHash = randomUUID();
  await store.createOAuthState(owner, oauth.id, expiredHash, new Date(Date.now() - 60_000));
  assert.equal(await store.consumeOAuthState(owner, oauth.id, expiredHash), false);

  await sql`UPDATE connections SET credential = ${stored.credential} WHERE id = ${oauth.id} AND user_id = ${owner}`;
  const connections = await store.listConnections(owner);
  const damaged = connections.find((item) => item.id === oauth.id);
  assert.equal(damaged?.credentialUnavailable, true);
  assert.equal(damaged?.credential, null);
  assert.equal(damaged?.status, "error");
  assert.equal(connections.find((item) => item.id === connection.id)?.credential?.apiKey, "smoke-secret");
  assert.equal(await store.deleteConnection(owner, connection.id), true);
  assert.equal(await store.getConnection(owner, connection.id), null);
  console.log("Database smoke checks passed: ownership, encryption, CRUD, OAuth expiry and replay protection.");
} finally {
  await sql`DELETE FROM connections WHERE user_id = ${owner}`;
}
