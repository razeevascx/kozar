import { test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { allowedGatewayOrigin, validConsentRedirect } from "./origins";
import { parseRemoteUrl, isPublicAddress } from "./remote-url";
import { scopeChallenge } from "../mcp/scope-challenge";
import { bindState, stateCookie, verifyBrowser } from "../mcp/oauth-browser";

await test("gateway browser origins require the app origin or an exact configured origin", () => {
  const resource = "https://gateway.example/mcp";
  const extra = "https://client.example, http://localhost:7000";
  for (const origin of [
    "https://gateway.example",
    "https://client.example",
    "http://localhost:7000",
  ]) {
    assert.ok(allowedGatewayOrigin(origin, resource, extra));
  }
  for (const origin of [
    "null",
    "*",
    "https://client.example.invalid",
    "https://client.example:8000",
    "http://client.example",
  ]) {
    assert.equal(allowedGatewayOrigin(origin, resource, extra), false);
  }
});

await test("consent permits loopback redirects while upstream requests require public HTTPS", () => {
  assert.ok(validConsentRedirect("http://127.0.0.1:4321/return"));
  assert.ok(validConsentRedirect("https://app.example/callback"));
  for (const value of [
    "file:///tmp/test",
    "http://app.example",
    "https://user@app.example",
    "https://app.example/#fragment",
  ]) {
    assert.equal(validConsentRedirect(value), false);
    assert.throws(() => parseRemoteUrl(value));
  }
  for (const value of [
    "https://localhost./",
    "https://127.0.0.1",
    "https://[::1]",
    "https://169.254.0.1",
  ]) {
    assert.throws(() => parseRemoteUrl(value));
  }
  // eslint-disable-next-line sonarjs/no-hardcoded-ip -- test fixture IPv6 address
  assert.equal(isPublicAddress("2001::1"), false);
  // eslint-disable-next-line sonarjs/no-hardcoded-ip -- test fixture IPv6 address
  assert.equal(isPublicAddress("2606:4700:4700::1111"), true);
});

await test("OAuth browser state is authenticated and unambiguous", () => {
  const original = process.env.ENCRYPTION_KEY;
  process.env.ENCRYPTION_KEY = randomBytes(32).toString("base64");
  try {
    const params = new URLSearchParams({ state: "first", code: "fixture" });
    const binding = bindState("first");
    verifyBrowser(params, binding);
    assert.throws(() => verifyBrowser(params));
    assert.throws(() => verifyBrowser(params, bindState("second")));
    assert.throws(() => verifyBrowser(params, binding.slice(0, -5)));
    params.append("state", "duplicate");
    assert.throws(() => verifyBrowser(params, binding));
    const cookie = stateCookie("first", true);
    assert.ok(
      cookie.name.startsWith("__Host-") && cookie.httpOnly && cookie.secure,
    );
    assert.equal(cookie.sameSite, "lax");
    assert.equal(cookie.path, "/");
  } finally {
    if (original === undefined) delete process.env.ENCRYPTION_KEY;
    else process.env.ENCRYPTION_KEY = original;
  }
});

await test("scope challenges retain only advertised permissions without provider error details", () => {
  const headers = {
    "WWW-Authenticate":
      'Bearer error="insufficient_scope", scope="docs:read unknown", error_description="private"',
  };
  const result = scopeChallenge(new Response(null, { status: 403, headers }), [
    "docs:read",
    "docs:write",
  ]);
  assert.deepEqual(result?.scopes, ["docs:read"]);
  assert.ok(!JSON.stringify(result).includes("private"));
  assert.equal(
    scopeChallenge(new Response(null, { status: 401, headers }), []),
    undefined,
  );
});
