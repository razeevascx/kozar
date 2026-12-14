import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { once } from "node:events";
import {
  auth,
  type OAuthClientProvider,
} from "@modelcontextprotocol/sdk/client/auth.js";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import type {
  OAuthClientInformationMixed,
  OAuthTokens,
} from "@modelcontextprotocol/sdk/shared/auth.js";
import { gatewayConfig } from "../lib/auth/gateway";

const config = gatewayConfig();
let stage = "public discovery";

async function discovery() {
  const response = await fetch(config.resource, { redirect: "error" });
  assert.equal(response.status, 401);
  assert.ok(
    response.headers
      .get("www-authenticate")
      ?.includes(`resource_metadata="${config.metadataUrl}"`),
  );
  const metadata = await (
    await fetch(config.metadataUrl, { redirect: "error" })
  ).json();
  assert.equal(metadata.resource, config.resource);
  assert.deepEqual(metadata.authorization_servers, [config.issuer]);
  const server = await (
    await fetch(config.discovery, { redirect: "error" })
  ).json();
  assert.equal(server.issuer, config.issuer);
  console.log(
    "Verified MCP challenge, resource and Clerk issuer",
    config.resource,
  );
}

function browserFlow() {
  const state = randomUUID();
  let authorization: URL | undefined;
  let receive!: (code: string) => void;
  const code = new Promise<string>((resolve) => {
    receive = resolve;
  });
  const server = createServer((req, res) => {
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Referrer-Policy", "no-referrer");
    if (url.pathname === "/start" && authorization) {
      res.writeHead(302, { Location: authorization.href }).end();
      return;
    }
    const value = url.searchParams.get("code");
    if (
      url.pathname !== "/callback" ||
      url.searchParams.get("state") !== state ||
      !value
    ) {
      res.writeHead(400).end("Invalid or declined authorization.");
      return;
    }
    res.end("Authorization received. Return to the terminal.");
    receive(value);
  });
  return {
    server,
    state,
    code,
    redirectToAuthorization(url: URL) {
      assert.equal(url.origin, config.issuer);
      assert.equal(url.searchParams.get("resource"), config.resource);
      authorization = url;
    },
  };
}

async function signIn() {
  stage = "client registration";
  const flow = browserFlow();
  flow.server.listen(0, "127.0.0.1");
  await once(flow.server, "listening");
  try {
    const address = flow.server.address();
    assert.ok(address && typeof address === "object");
    const local = "http://127.0.0.1:" + address.port;
    const redirectUrl = local + "/callback";
    let client: OAuthClientInformationMixed | undefined;
    let tokens: OAuthTokens | undefined;
    let verifier = "";
    const provider: OAuthClientProvider = {
      redirectUrl,
      clientMetadata: {
        client_name: "Kozar OAuth smoke test",
        redirect_uris: [redirectUrl],
        token_endpoint_auth_method: "none",
        grant_types: ["authorization_code"],
        response_types: ["code"],
        scope: "openid",
      },
      state: () => flow.state,
      clientInformation: () => client,
      saveClientInformation(value) {
        client = value;
      },
      tokens: () => tokens,
      saveTokens(value) {
        tokens = value;
      },
      saveCodeVerifier(value) {
        verifier = value;
      },
      codeVerifier: () => verifier,
      redirectToAuthorization: flow.redirectToAuthorization,
    };
    const options = {
      serverUrl: config.resource,
      resourceMetadataUrl: new URL(config.metadataUrl),
      scope: "openid",
    };
    assert.equal(await auth(provider, options), "REDIRECT");
    console.log("Sign in and allow list access at", local + "/start");
    stage = "waiting for sign-in and consent";
    const timeout = AbortSignal.timeout(300000);
    const authorizationCode = await Promise.race([
      flow.code,
      once(timeout, "abort").then(() => {
        throw new Error("Timed out");
      }),
    ]);
    stage = "authorization code exchange";
    assert.equal(
      await auth(provider, { ...options, authorizationCode }),
      "AUTHORIZED",
    );
    const access = (await provider.tokens())?.access_token;
    assert.ok(access);
    return access;
  } finally {
    flow.server.close();
  }
}

async function run() {
  await discovery();
  if (process.argv.includes("--discovery-only")) return;
  const access = await signIn();
  const client = new Client({ name: "kozar-smoke", version: "1" });
  try {
    stage = "MCP initialization";
    await client.connect(
      new StreamableHTTPClientTransport(new URL(config.resource), {
        requestInit: {
          redirect: "error",
          headers: { Authorization: "Bearer " + access },
        },
      }),
    );
    stage = "search_tools";
    const result = await client.callTool({
      name: "search_tools",
      arguments: {},
    });
    assert.ok(!result.isError);
    console.log("Clerk sign-in and authenticated search_tools passed.");
  } finally {
    await client.close();
  }
}

run().catch(() => {
  console.error(`OAuth smoke test failed during ${stage}.`);
  process.exitCode = 1;
});
