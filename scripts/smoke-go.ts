// Run against a disposable local binary, with a fresh bridge key and no real accounts.
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:net";
import { setTimeout as sleep } from "node:timers/promises";
import { createClerkClient } from "@clerk/backend";
import { gatewayConfig } from "../lib/auth/gateway";
import { handleRequest } from "../lib/mcp/http";
import { executeInGo } from "../lib/mcp/go-bridge";

const socket = createServer();
socket.listen(0, "127.0.0.1");
await once(socket, "listening");
const address = socket.address();
assert.ok(address && typeof address !== "string");
const listen = "127.0.0.1:" + address.port;
socket.close();
await once(socket, "close");
const endpoint = "http://127.0.0.1:" + address.port + "/mcp";
const secret = randomBytes(32).toString("hex");
const worker = spawn(process.argv[2] || "./kozar-mcp/kozar-mcp", [], {
  env: { NODE_ENV: "test", LISTEN_ADDR: listen, KOZAR_MCP_SECRET: secret },
  stdio: ["ignore", "ignore", "inherit"],
});
const exit = once(worker, "exit");
const publishableKey =
  "pk_test_" + Buffer.from("fixture.clerk.accounts.dev$").toString("base64");
const config = gatewayConfig("https://example.org", publishableKey);
const clerk = createClerkClient({
  publishableKey,
  secretKey: "sk_test_fixture",
});
clerk.apiKeys.verify = async () => ({
  id: "test",
  type: "api_key",
  name: "fixture",
  createdBy: "user_fixture",
  subject: "user_fixture",
  revoked: false,
  expired: false,
  expiration: null,
  revocationReason: null,
  createdAt: 0,
  updatedAt: 0,
  lastUsedAt: null,
  description: "Kozar MCP gateway access",
  scopes: ["kozar:mcp:permissions"],
  claims: {
    resource: config.resource,
    permissions: { servers: "all", runTools: false },
  },
});
function request(method: string, params: object, authenticated = true) {
  return new Request(config.resource, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
      ...(authenticated ? { Authorization: "Bearer ak_fixture" } : {}),
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
}
try {
  for (let i = 0; i < 60; i++) {
    const unsigned = await fetch(endpoint, {
      method: "POST",
      body: "{}",
    }).catch(() => null);
    if (unsigned) {
      assert.equal(unsigned.status, 401);
      break;
    }
    await sleep(50);
  }
  const call = (r: Request) =>
    handleRequest(r, config, clerk, { endpoint, secret }, false);
  assert.equal((await call(request("tools/list", {}, false))).status, 401);
  const init = await call(
    request("initialize", {
      protocolVersion: "2025-06-18",
      capabilities: {},
      clientInfo: { name: "test", version: "1" },
    }),
  );
  assert.equal((await init.json()).result.serverInfo.name, "kozar");
  const list = await call(request("tools/list", {}));
  assert.deepEqual(
    (await list.json()).result.tools.map((t: { name: string }) => t.name),
    ["search_tools", "get_tool_schema"],
  );
  const { response } = await executeInGo(
    request("tools/call", { name: "search_tools", arguments: {} }),
    "user_fixture",
    { servers: ["allowed"], runTools: false },
    endpoint,
    secret,
    async (user) => {
      assert.equal(user, "user_fixture");
      return ["allowed", "other"].map((id) => ({
        id,
        userId: user,
        slug: id,
        name: id,
        url: "https://example.org",
        authType: "none",
        credential: null,
        status: "connected",
        lastTestedAt: null,
        lastError: null,
        toolCount: 0,
        createdAt: "",
      }));
    },
  );
  const content = JSON.parse((await response.json()).result.content[0].text);
  assert.deepEqual(content.servers, [{ name: "allowed", slug: "allowed" }]);
  console.log("Next.js → kozar-mcp smoke check passed");
} finally {
  worker.kill("SIGTERM");
  await exit;
}
