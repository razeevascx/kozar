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
  assert.equal(await store.updateConnectionHealth(stranger, connection.id, { status: "error", toolCount: 0, lastError: "attacker" }), null);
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
  const lastTestedAt = await store.updateConnectionHealth(owner, connection.id, {
    status: "connected", toolCount: 3, lastError: null,
  }, "discovery");
  assert.ok(lastTestedAt);
  assert.equal((await store.getConnection(owner, connection.id))?.lastTestedAt, lastTestedAt);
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
  const { clientAccess, setClientAccess, validatePermissions } = await import("../lib/auth/client-permissions");
  const { recordAgentRequest } = await import("../lib/agents/store");
  const clientId = randomUUID();
  const grant = { runTools: false, servers: [connection.id] };
  await assert.rejects(validatePermissions(stranger, grant), /available servers/);
  await setClientAccess(owner, clientId, await validatePermissions(owner, grant));
  await recordAgentRequest(owner, clientId, { name: "Smoke test", version: "1" });
  assert.deepEqual(await clientAccess(owner, clientId), grant);
  assert.equal(await clientAccess(stranger, clientId), null);
  assert.equal(await clientAccess(owner, randomUUID()), null);
  await setClientAccess(owner, clientId, null);
  assert.equal(await clientAccess(owner, clientId), null);
  const { beginOAuth, completeOAuth } = await import("../lib/mcp/oauth");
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

  const issuer = "https://example.com";
  await store.updateConnectionCredential(owner, oauth.id, { oauth: {
    clientInformation: { client_id: "smoke-client", issuer },
    discovery: {
      authorizationServerUrl: issuer,
      resourceMetadata: { resource: oauth.url },
      authorizationServerMetadata: {
        issuer, authorization_endpoint: issuer + "/authorize", token_endpoint: issuer + "/token",
        response_types_supported: ["code"], token_endpoint_auth_methods_supported: ["none"],
        authorization_response_iss_parameter_supported: true,
      },
    },
  } });
  async function startFlow() {
    const saved = await store.getConnection(owner, oauth.id);
    assert.ok(saved);
    return new URL(await beginOAuth(saved)).searchParams;
  }
  const older = await startFlow();
  const latest = await startFlow();
  const currentState = latest.get("state")!;
  await assert.rejects(completeOAuth(owner, older.get("state")!, "unused", issuer), /expired/);
  await assert.rejects(completeOAuth(owner, currentState, "unused"), /required issuer/);
  await assert.rejects(completeOAuth(owner, currentState, "unused", "https://other.example"), /didn’t match/);
  const originalFetch = globalThis.fetch;
  let exchanged = 0;
  try {
    globalThis.fetch = Object.assign(async (input: RequestInfo | URL, init?: RequestInit) => {
      if (!(input instanceof Request) || input.url !== issuer + "/token") return originalFetch(input, init);
      const form = new URLSearchParams(await input.text());
      const challenge = createHash("sha256").update(form.get("code_verifier")!).digest("base64url");
      assert.equal(challenge, latest.get("code_challenge"));
      exchanged++;
      return Response.json({ token_type: "Bearer", access_token: "fixture-only" });
    }, originalFetch);
    assert.equal(await completeOAuth(owner, currentState, "mock-code", issuer), oauth.id);
    await assert.rejects(completeOAuth(owner, currentState, "mock-code", issuer), /expired/);
    assert.equal(exchanged, 1);
  } finally {
    globalThis.fetch = originalFetch;
  }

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
  await sql`DELETE FROM gateway_agents WHERE user_id = ${owner}`;
  await sql`DELETE FROM connections WHERE user_id = ${owner}`;
}
