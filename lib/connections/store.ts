import "server-only";
import { randomUUID } from "node:crypto";
import { database } from "@/lib/db/client";
import { decryptSecret, encryptSecret } from "@/lib/security/encryption";
import type {
  Connection,
  ConnectionAuthType,
  ConnectionCredential,
  ConnectionHealth,
  ConnectionLogEntry,
  HealthEvent,
  ToolCallLog,
} from "./types";

type Row = Record<string, unknown>;
const connectionIdPattern = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
function dateString(value: unknown): string | null {
  return value ? new Date(String(value)).toISOString() : null;
}

function fromRow(row: Row): Connection {
  const id = String(row.id);
  const userId = String(row.user_id);
  let credential: ConnectionCredential | null = null;
  let credentialUnavailable = false;
  if (row.credential) {
    try {
      credential = decryptSecret<ConnectionCredential>(
        String(row.credential),
        `${userId}:${id}`,
      );
    } catch {
      // A damaged record must not prevent listing or using the owner's other servers.
      credentialUnavailable = true;
    }
  }
  const fallbackError = row.last_error ? String(row.last_error) : null;
  return {
    id,
    userId,
    name: String(row.name),
    slug: String(row.slug),
    url: String(row.url),
    authType: row.auth_type as Connection["authType"],
    credential,
    credentialUnavailable,
    status: credentialUnavailable
      ? "error"
      : (row.status as Connection["status"]),
    toolCount: credentialUnavailable ? 0 : Number(row.tool_count),
    lastTestedAt: dateString(row.last_tested_at),
    lastError: credentialUnavailable
      ? "Saved credentials are unavailable. Check the encryption key or reconnect this server."
      : fallbackError,
    createdAt: dateString(row.created_at)!,
  };
}

export async function listConnections(userId: string): Promise<Connection[]> {
  const rows = await database(
    userId,
  )`SELECT id, user_id, name, slug, url, auth_type, credential, status,
    tool_count, last_tested_at, last_error, created_at FROM connections WHERE user_id = ${userId} ORDER BY created_at DESC`;
  return rows.map(fromRow);
}

export async function getConnection(
  userId: string,
  id: string,
): Promise<Connection | null> {
  if (!connectionIdPattern.test(id)) return null;
  const rows = await database(
    userId,
  )`SELECT id, user_id, name, slug, url, auth_type, credential, status,
    tool_count, last_tested_at, last_error, created_at FROM connections WHERE user_id = ${userId} AND id = ${id}`;
  return rows[0] ? fromRow(rows[0]) : null;
}

export async function createConnection(
  userId: string,
  input: {
    name: string;
    url: string;
    authType: ConnectionAuthType;
    credential: ConnectionCredential | null;
  },
): Promise<Connection> {
  const id = randomUUID();
  const base =
    input.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_|_$/g, "")
      .slice(0, 24) || "server";
  const slug = `${base}_${id.replaceAll("-", "").slice(0, 12)}`;
  const credential = input.credential
    ? encryptSecret(input.credential, `${userId}:${id}`)
    : null;
  const status =
    input.authType === "oauth" ? "authorization_required" : "untested";
  const rows = await database(
    userId,
  )`INSERT INTO connections (id, user_id, name, slug, url, auth_type, credential, status)
    VALUES (${id}, ${userId}, ${input.name}, ${slug}, ${input.url}, ${input.authType}, ${credential}, ${status}) RETURNING *`;
  return fromRow(rows[0]);
}

export async function deleteConnection(
  userId: string,
  id: string,
): Promise<boolean> {
  if (!connectionIdPattern.test(id)) return false;
  const rows = await database(
    userId,
  )`DELETE FROM connections WHERE user_id = ${userId} AND id = ${id} RETURNING id`;
  return rows.length > 0;
}

export async function updateConnectionCredential(
  userId: string,
  id: string,
  credential: ConnectionCredential | null,
): Promise<void> {
  const value = credential
    ? encryptSecret(credential, `${userId}:${id}`)
    : null;
  await database(
    userId,
  )`UPDATE connections SET credential = ${value} WHERE user_id = ${userId} AND id = ${id}`;
}

export async function updateConnectionHealth(
  userId: string,
  id: string,
  health: ConnectionHealth,
  event: HealthEvent = "status",
): Promise<string | null> {
  const [row] = await database(
    userId,
  )`UPDATE connections SET status = ${health.status}, tool_count = ${health.toolCount},
    last_error = ${health.lastError}, last_tested_at = now(),
    health_log = (jsonb_build_array(jsonb_build_object(
      'event', ${event}::text, 'status', ${health.status}::text,
      'requestedScopes', ${JSON.stringify(health.requestedScopes ?? [])}::jsonb,
      'toolCount', ${health.toolCount}::integer, 'at', now()
    )) || health_log) - 50
    WHERE user_id = ${userId} AND id = ${id} RETURNING last_tested_at`;
  return dateString(row?.last_tested_at);
}

export async function recordToolCall(
  userId: string,
  id: string,
  entry: ToolCallLog,
) {
  await database(userId)`UPDATE connections SET
    tool_log = (jsonb_build_array(${JSON.stringify(entry)}::jsonb) || tool_log) - 50
    WHERE user_id = ${userId} AND id = ${id}`;
}

export async function getConnectionLogs(userId: string, id: string) {
  if (!connectionIdPattern.test(id)) return null;
  const [row] = await database(
    userId,
  )`SELECT name, created_at, tool_log, health_log, last_tested_at, status, tool_count
    FROM connections WHERE user_id = ${userId} AND id = ${id}`;
  if (!row) return null;
  const logs = row.health_log as ConnectionLogEntry[];
  if (!logs.length && row.last_tested_at) {
    logs.push({
      event: "status",
      status: row.status as ConnectionHealth["status"],
      toolCount: Number(row.tool_count),
      at: dateString(row.last_tested_at)!,
    });
  }
  return {
    name: String(row.name),
    createdAt: dateString(row.created_at)!,
    logs,
    calls: row.tool_log as ToolCallLog[],
  };
}

export async function createOAuthState(
  userId: string,
  id: string,
  stateHash: string,
  expiresAt: Date,
): Promise<void> {
  await database(
    userId,
  )`INSERT INTO oauth_states (state_hash, user_id, connection_id, expires_at)
    SELECT ${stateHash}, ${userId}, id, ${expiresAt.toISOString()} FROM connections WHERE id = ${id} AND user_id = ${userId}`;
}

export async function consumeOAuthState(
  userId: string,
  id: string,
  stateHash: string,
): Promise<boolean> {
  const rows = await database(
    userId,
  )`DELETE FROM oauth_states WHERE state_hash = ${stateHash} AND user_id = ${userId}
    AND connection_id = ${id} AND expires_at > now() RETURNING state_hash`;
  return rows.length === 1;
}
