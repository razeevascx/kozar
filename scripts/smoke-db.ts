import { randomUUID } from "node:crypto";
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
  const stateHash = randomUUID();
  await store.createOAuthState(owner, connection.id, stateHash, new Date(Date.now() + 60_000));
  assert.equal(await store.consumeOAuthState(stranger, connection.id, stateHash), false);
  assert.equal(await store.consumeOAuthState(owner, connection.id, stateHash), true);
  assert.equal(await store.consumeOAuthState(owner, connection.id, stateHash), false);
  const expiredHash = randomUUID();
  await store.createOAuthState(owner, connection.id, expiredHash, new Date(Date.now() - 60_000));
  assert.equal(await store.consumeOAuthState(owner, connection.id, expiredHash), false);
  assert.equal(await store.deleteConnection(owner, connection.id), true);
  assert.equal(await store.getConnection(owner, connection.id), null);
  console.log("Database smoke checks passed: ownership, encryption, CRUD, OAuth expiry and replay protection.");
} finally {
  await sql`DELETE FROM connections WHERE user_id = ${owner}`;
}
