import assert from "node:assert/strict";
import { test } from "node:test";
import { inventory } from "./local";
void test("local inventory accepts only server names and transports", () => {
  const entry = { name: "local_demo", transport: "stdio" };
  assert.deepEqual(inventory.parse([entry]), [entry]);
  for (const bad of [
    { ...entry, command: "secret" },
    { ...entry, url: "http://localhost" },
    { ...entry, userId: "another" },
    { ...entry, name: "../bad" },
    { ...entry, transport: "other" },
  ])
    assert.equal(inventory.safeParse([bad]).success, false);
  assert.equal(inventory.safeParse([entry, entry]).success, false);
});
