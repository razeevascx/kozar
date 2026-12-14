import assert from "node:assert/strict";
import { test } from "node:test";
import type { Connection } from "../connections/types";
import { cacheDiscovery } from "./tool-cache";

const connection: Connection = {
  userId: "alice",
  id: "1",
  slug: "example",
  name: "Example",
  url: "https://example.org/mcp",
  authType: "api_key",
  credential: { apiKey: "fixture" },
  status: "connected",
  toolCount: 0,
  lastTestedAt: null,
  lastError: null,
  createdAt: "",
};

void test("concurrent discovery shares work until the catalog expires", async () => {
  let time = 0;
  let calls = 0;
  const discover = cacheDiscovery(
    async () => {
      calls++;
      return [];
    },
    () => time,
  );
  await Promise.all([discover(connection), discover({ ...connection })]);
  await discover(connection);
  assert.equal(calls, 1);
  time += 30_000;
  await discover(connection);
  assert.equal(calls, 2);
});

void test("discovery isolates owners, connections, endpoints and credentials", async () => {
  let calls = 0;
  const discover = cacheDiscovery(async () => {
    calls++;
    return [];
  });
  await discover(connection);
  for (const change of [
    { userId: "bob" },
    { id: "2" },
    { url: "https://example.org/other" },
    { credential: { apiKey: "rotated" } },
    { credentialUnavailable: true },
    { status: "authorization_required" as const },
  ])
    await discover({ ...connection, ...change });
  assert.equal(calls, 7);
});

void test("failed discovery can be retried immediately", async () => {
  let calls = 0;
  const discover = cacheDiscovery(async () => {
    if (++calls === 1) throw new Error("offline");
    return [];
  });
  await assert.rejects(discover(connection), /offline/);
  assert.deepEqual(await discover(connection), []);
});
