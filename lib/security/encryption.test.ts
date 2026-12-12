import { test } from "node:test";
import assert from "node:assert/strict";
import { encryptSecret, decryptSecret } from "./encryption";

test("credentials round-trip, use fresh IVs, and are bound to their owner", () => {
  const previous = process.env.ENCRYPTION_KEY;
  process.env.ENCRYPTION_KEY = Buffer.alloc(32, 7).toString("base64");
  try {
    const secret = { apiKey: "private-upstream-token" };
    const encrypted = encryptSecret(secret, "user_1:connection_1");
    assert.deepEqual(decryptSecret(encrypted, "user_1:connection_1"), secret);
    assert.notEqual(encrypted, encryptSecret(secret, "user_1:connection_1"));
    assert.ok(!encrypted.includes(secret.apiKey));
    assert.throws(() => decryptSecret(encrypted, "user_2:connection_1"));
    const parts = encrypted.split(".");
    const bytes = Buffer.from(parts[3], "base64");
    bytes[0] ^= 1;
    parts[3] = bytes.toString("base64");
    assert.throws(() => decryptSecret(parts.join("."), "user_1:connection_1"));
  } finally {
    if (previous === undefined) delete process.env.ENCRYPTION_KEY;
    else process.env.ENCRYPTION_KEY = previous;
  }
});
