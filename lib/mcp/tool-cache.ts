import { createHash } from "node:crypto";
import type { Tool } from "@modelcontextprotocol/sdk/types.js";
import type { Connection } from "../connections/types";

type Entry = { result: Promise<Tool[]>; expires: number | null };

export function cacheDiscovery(
  discover: (connection: Connection) => Promise<Tool[]>,
  now = Date.now,
) {
  const entries = new Map<string, Entry>();
  return async (connection: Connection) => {
    const { userId, id, url, authType, credential, status } = connection;
    if (connection.credentialUnavailable || status !== "connected")
      return discover(connection);

    // Keep credentials out of the map. Rotation produces a different key.
    const key = createHash("sha256")
      .update(JSON.stringify([userId, id, url, authType, credential]))
      .digest("hex");
    const hit = entries.get(key);
    if (hit && (hit.expires === null || hit.expires > now())) return hit.result;

    entries.delete(key);
    if (entries.size >= 64) entries.delete(entries.keys().next().value!);
    const entry: Entry = { result: discover(connection), expires: null };
    entries.set(key, entry);
    try {
      const tools = await entry.result;
      // Bound retained catalog size even for large paginated servers.
      if (Buffer.byteLength(JSON.stringify(tools)) <= 512 * 1024)
        entry.expires = now() + 30_000;
      return tools;
    } finally {
      if (entry.expires === null && entries.get(key) === entry)
        entries.delete(key);
    }
  };
}
