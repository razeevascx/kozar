import assert from "node:assert/strict";
import { test } from "node:test";
import { portalConsentTarget } from "./portal-consent";

const portal = "https://immense-boar-7022.accounts.dev/oauth-consent";

void test("keeps the Clerk portal fallback and preserves encoded consent parameters", () => {
  assert.equal(portalConsentTarget([portal]), portal);
  const query =
    "?client_id=test&redirect_uri=https%3A%2F%2Fexample.org&state=a%2Bb";
  assert.equal(portalConsentTarget([portal + query]), "/oauth-consent" + query);
});

void test("rejects missing, ambiguous and untrusted portal targets", () => {
  assert.equal(portalConsentTarget([]), null);
  assert.equal(portalConsentTarget([portal, portal]), null);
  for (const target of [
    "invalid",
    "https://example.org/oauth-consent",
    portal.replace("https:", "http:"),
    portal.replace("https://", "https://user@"),
    portal + "/other",
    portal + "#fragment",
  ]) {
    assert.equal(portalConsentTarget([target]), null);
  }
});
