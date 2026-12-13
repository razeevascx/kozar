import { parsePermissions } from "../auth/token-permissions";
import "server-only";
import { database } from "@/lib/db/client";

export async function recordAgentRequest(
  userId: string,
  clientId: string,
  client?: { name: string; version: string },
) {
  const sql = database(userId);
  // Only initialize carries client metadata on the stateless transport.
  const name = client?.name.trim().slice(0, 128) || null;
  const version = client?.version.trim().slice(0, 64) || null;
  await sql`
    INSERT INTO gateway_agents (user_id, client_id, name, version)
    VALUES (${userId}, ${clientId}, ${name}, ${version})
    ON CONFLICT (user_id, client_id) DO UPDATE SET
      name = coalesce(excluded.name, gateway_agents.name),
      version = coalesce(excluded.version, gateway_agents.version),
      last_seen = greatest(gateway_agents.last_seen, excluded.last_seen),
      requests = gateway_agents.requests + 1
  `;
}

export async function listAgents(userId: string) {
  const sql = database(userId);
  const rows = await sql`
    SELECT client_id, permissions, name, version, first_seen, last_seen, requests
    FROM gateway_agents WHERE user_id = ${userId}
    ORDER BY last_seen DESC
  `;
  return rows.map((row) => ({
    clientId: String(row.client_id),
    permissions: parsePermissions(row.permissions),
    token: String(row.client_id).startsWith("token:"),
    name: row.name ? String(row.name) : "MCP client",
    version: row.version ? String(row.version) : null,
    firstSeen: new Date(row.first_seen),
    lastSeen: new Date(row.last_seen),
    requests: Number(row.requests),
  }));
}
