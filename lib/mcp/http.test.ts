import assert from "node:assert/strict";
import { test } from "node:test";
import { generateKeyPairSync, sign } from "node:crypto";
import { createClerkClient } from "@clerk/backend";
import { gatewayConfig, resourceMetadata } from "../auth/gateway";
import { handleRequest } from "./http";
import { scopedGateway } from "./scoped-gateway";

const publishableKey =
  "pk_live_" + Buffer.from("clerk.kozar.razeev.com$").toString("base64");
const config = gatewayConfig("https://kozar.razeev.com", publishableKey);
const keys = generateKeyPairSync("rsa", { modulusLength: 2048 });
const makeClient = () =>
  createClerkClient({
    publishableKey,
    secretKey: "sk_test_fixture",
    jwtKey: keys.publicKey.export({ type: "spki", format: "pem" }).toString(),
  });
const clerk = makeClient();
const now = Math.floor(Date.now() / 1000);
const encode = (value: unknown) =>
  Buffer.from(JSON.stringify(value)).toString("base64url");
function signed(overrides: Record<string, unknown> = {}, typ = "at+jwt") {
  const header = encode({ typ, alg: "RS256", kid: "fixture" });
  const payload = encode({
    iss: config.issuer,
    sub: "user_test",
    aud: config.resource,
    scope: "openid",
    client_id: "client_test",
    jti: "oat_fixture",
    iat: now,
    nbf: now - 1,
    exp: now + 300,
    ...overrides,
  });
  const body = header + "." + payload;
  return (
    body +
    "." +
    sign("RSA-SHA256", Buffer.from(body), keys.privateKey).toString("base64url")
  );
}

function call(token?: string, id = 1, client = clerk, runTools = true) {
  const request = new Request(config.resource, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id,
      method: "tools/call",
      params: {
        name: "call_tool",
        arguments: { name: "demo_echo", arguments: { id } },
      },
    }),
  });
  return handleRequest(
    request,
    config,
    client,
    (user, permissions) => {
      assert.equal(user, "user_test");
      return scopedGateway(
        permissions,
        async () => [{ id: "demo", slug: "demo", name: "Demo" }],
        async () => [],
        async (_, name, args) => ({
          content: [{ type: "text", text: name + ":" + args?.id }],
        }),
      );
    },
    false,
    async (user, clientId) => {
      assert.deepEqual([user, clientId], ["user_test", "client_test"]);
      return { servers: ["demo"], runTools };
    },
  );
}

function challenge(response: Response) {
  assert.equal(response.status, 401);
  const header = response.headers.get("www-authenticate");
  assert.ok(header?.startsWith("Bearer "));
  assert.ok(header?.includes(`resource_metadata="${config.metadataUrl}"`));
  assert.ok(header?.includes('scope="openid"'));
}

void test("public discovery binds the exact resource to the Clerk issuer", async () => {
  assert.equal(
    config.metadataUrl,
    "https://kozar.razeev.com/.well-known/oauth-protected-resource/mcp",
  );
  assert.equal(
    config.discovery,
    "https://clerk.kozar.razeev.com/.well-known/oauth-authorization-server",
  );
  const response = resourceMetadata(config);
  assert.equal(response.headers.get("access-control-allow-origin"), "*");
  const metadata = await response.json();
  assert.equal(metadata.resource, "https://kozar.razeev.com/mcp");
  assert.deepEqual(metadata.authorization_servers, [
    "https://clerk.kozar.razeev.com",
  ]);
  assert.deepEqual(metadata.scopes_supported, ["openid"]);
  challenge(
    await handleRequest(
      new Request(config.resource),
      config,
      clerk,
      () => assert.fail(),
      false,
    ),
  );
});

void test("missing, expired, cross-issuer, wrong-audience, invalid signature and session credentials cannot call tools", async () => {
  for (const token of [
    undefined,
    "invalid",
    signed({ exp: now - 60 }),
    signed({ iss: "https://other.example" }),
    signed({ aud: config.resource + "/" }),
    signed({ aud: undefined }),
    signed({ sid: "sess_test" }, "JWT"),
    signed().split(".").slice(0, 2).join(".") + ".AAAA",
  ])
    challenge(await call(token));
});

async function success(response: Response, id: number) {
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.id, id);
  assert.deepEqual(body.result.content, [
    { type: "text", text: "demo_echo:" + id },
  ]);
}
void test("Clerk-verified signed access tokens support repeated and concurrent stateless calls", async () => {
  const token = signed();
  await success(await call(token), 1);
  await success(await call(token, 2), 2);
  await Promise.all(
    [3, 4, 5, 6].map(async (id) => success(await call(token, id), id)),
  );
  assert.equal(
    (await (await call(token, 7, clerk, false)).json()).result.isError,
    true,
  );
});

void test("opaque access requires active Clerk introspection for this exact audience", async () => {
  const client = makeClient();
  client.idPOAuthAccessToken.verify = async (token, options) => {
    assert.equal(options?.audience, config.resource);
    return {
      id: "oat_id",
      subject: "user_test",
      clientId: "client_test",
      type: "oauth_token",
      scopes: ["openid"],
      revoked: token === "oat_revoked",
      expired: false,
      expiration: now + (token === "oat_old" ? -120 : 300),
      aud: [
        token === "oat_other" ? config.resource + "/other" : config.resource,
      ],
      createdAt: now,
      updatedAt: now,
      revocationReason: null,
    };
  };
  await success(await call("oat_valid", 1, client), 1);
  for (const token of ["oat_revoked", "oat_old", "oat_other"])
    challenge(await call(token, 1, client));
});

void test("generated gateway tokens retain resource and permission checks", async () => {
  const client = makeClient();
  client.apiKeys.verify = async (token) => ({
    id: "key_test",
    type: "api_key",
    name: "fixture",
    revocationReason: null,
    expiration: null,
    lastUsedAt: null,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    subject: "user_test",
    createdBy: "user_test",
    description: "Kozar MCP gateway access",
    scopes: ["kozar:mcp:permissions"],
    claims: {
      resource:
        token === "ak_other" ? "https://other.example/mcp" : config.resource,
      permissions: { servers: ["demo"], runTools: token === "ak_run" },
    },
    revoked: false,
    expired: false,
  });
  await success(await call("ak_run", 1, client), 1);
  const denied = await call("ak_read", 2, client);
  assert.equal((await denied.json()).result.isError, true);
  challenge(await call("ak_other", 3, client));
});
