import { test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { createLogin, loginCode, proveLogin, readLogin } from "./cli-ticket";

void test("CLI approvals require the original device secret and gateway and expire after five minutes", () => {
  const original = process.env.ENCRYPTION_KEY;
  process.env.ENCRYPTION_KEY = randomBytes(32).toString("base64");
  try {
    const resource = "https://example.com/mcp";
    const { ticket, secret, code } = createLogin(resource);
    assert.match(code, /^[A-F0-9]{3}-[A-F0-9]{3}$/);
    assert.equal(readLogin(ticket, resource).code, code);
    const legacy = createLogin(resource, false);
    assert.match(legacy.code, /^[A-F0-9]{4}-[A-F0-9]{4}$/);
    assert.equal(readLogin(legacy.ticket, resource).code, legacy.code);
    assert.ok(!ticket.includes(secret));
    assert.equal(
      loginCode(proveLogin(ticket, secret, resource).challenge),
      code,
    );
    assert.throws(() =>
      proveLogin(ticket, createLogin(resource).secret, resource),
    );
    assert.throws(() => readLogin(ticket, resource + "2"));
    assert.throws(() => readLogin(ticket.slice(8), resource));
    const expires = readLogin(ticket, resource).expires;
    const now = Date.now;
    Date.now = () => expires;
    try {
      assert.throws(() => readLogin(ticket, resource));
    } finally {
      Date.now = now;
    }
  } finally {
    if (original === undefined) delete process.env.ENCRYPTION_KEY;
    else process.env.ENCRYPTION_KEY = original;
  }
});
