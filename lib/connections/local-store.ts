import "server-only";
import { database } from "@/lib/db/client";
import { inventory, type LocalServer } from "./local";

export async function saveInventory(
  userId: string,
  clientId: string,
  servers: ReturnType<typeof inventory.parse>,
) {
  const sql = database(userId);
  if (!servers.length) {
    await sql`DELETE FROM local_inventory WHERE user_id=${userId} AND client_id=${clientId}`;
    return;
  }
  // A heartbeat replaces membership but keeps tool snapshots for unchanged entries.
  await sql`INSERT INTO local_inventory AS saved(user_id,client_id,servers)
 VALUES(${userId},${clientId},${JSON.stringify(servers)}::jsonb)
 ON CONFLICT(user_id,client_id) DO UPDATE SET servers=(
 SELECT jsonb_agg(CASE
   WHEN incoming.item ? 'tools' THEN incoming.item
   WHEN incoming.item ? 'toolsUnavailable' AND NOT COALESCE(previous.item ? 'tools',false) THEN incoming.item
   ELSE COALESCE(previous.item,incoming.item) END ORDER BY incoming.ord)
 FROM jsonb_array_elements(excluded.servers) WITH ORDINALITY incoming(item,ord)
 LEFT JOIN jsonb_array_elements(saved.servers) previous(item)
 ON previous.item->>'name'=incoming.item->>'name'
 AND previous.item->>'transport'=incoming.item->>'transport'
 ),seen_at=now()`;
}

export async function localServers(userId: string): Promise<LocalServer[]> {
  const rows = await database(
    userId,
  )`SELECT md5(client_id) AS source,servers,seen_at,seen_at > now()-interval '90 seconds' AS online
 FROM local_inventory WHERE user_id=${userId} ORDER BY seen_at DESC`;
  return rows.flatMap((row) =>
    inventory.parse(row.servers).map((server) => ({
      ...server,
      id: row.source + "-" + server.name,
      online: row.online,
      seenAt: new Date(row.seen_at).toISOString(),
    })),
  );
}
