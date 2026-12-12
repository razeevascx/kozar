import "server-only";
import { randomUUID } from "node:crypto";
import { database } from "@/lib/db/client";
import { decryptSecret, encryptSecret } from "@/lib/security/encryption";
import type { Connection, ConnectionAuthType, ConnectionCredential, ConnectionHealth } from "./types";

type Row = Record<string, unknown>;
function dateString(value: unknown): string | null {
  return value ? new Date(String(value)).toISOString() : null;
}

function fromRow(row: Row): Connection {
  const id = String(row.id);
  const userId = String(row.user_id);
  return {
    id, userId, name: String(row.name), slug: String(row.slug), url: String(row.url),
    authType: row.auth_type as Connection["authType"],
    credential: row.credential ? decryptSecret<ConnectionCredential>(String(row.credential), `${userId}:${id}`) : null,
    status: row.status as Connection["status"], toolCount: Number(row.tool_count),
    lastTestedAt: dateString(row.last_tested_at), lastError: row.last_error ? String(row.last_error) : null,
    createdAt: dateString(row.created_at)!,
  };
}

export async function listConnections(userId: string): Promise<Connection[]> {
  const rows = await database()`SELECT * FROM connections WHERE user_id = ${userId} ORDER BY created_at DESC`;
  return rows.map(fromRow);
}

export async function getConnection(userId: string, id: string): Promise<Connection | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const rows = await database()`SELECT * FROM connections WHERE user_id = ${userId} AND id = ${id}`;
  return rows[0] ? fromRow(rows[0]) : null;
}

export async function createConnection(userId: string, input: {
  name: string; url: string; authType: ConnectionAuthType; credential: ConnectionCredential | null;
}): Promise<Connection> {
  const id = randomUUID();
  const base = input.name.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 24) || "server";
  const slug = `${base}_${id.replaceAll("-", "").slice(0, 12)}`;
  const credential = input.credential ? encryptSecret(input.credential, `${userId}:${id}`) : null;
  const status = input.authType === "oauth" ? "authorization_required" : "untested";
  const rows = await database()`INSERT INTO connections (id, user_id, name, slug, url, auth_type, credential, status)
    VALUES (${id}, ${userId}, ${input.name}, ${slug}, ${input.url}, ${input.authType}, ${credential}, ${status}) RETURNING *`;
  return fromRow(rows[0]);
}

export async function deleteConnection(userId: string, id: string): Promise<boolean> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return false;
  const rows = await database()`DELETE FROM connections WHERE user_id = ${userId} AND id = ${id} RETURNING id`;
  return rows.length > 0;
}

export async function updateConnectionCredential(userId: string, id: string, credential: ConnectionCredential | null): Promise<void> {
  const value = credential ? encryptSecret(credential, `${userId}:${id}`) : null;
  await database()`UPDATE connections SET credential = ${value} WHERE user_id = ${userId} AND id = ${id}`;
}

export async function updateConnectionHealth(userId: string, id: string, health: ConnectionHealth): Promise<void> {
  await database()`UPDATE connections SET status = ${health.status}, tool_count = ${health.toolCount},
    last_error = ${health.lastError}, last_tested_at = now() WHERE user_id = ${userId} AND id = ${id}`;
}

export async function createOAuthState(userId: string, id: string, stateHash: string, expiresAt: Date): Promise<void> {
  await database()`INSERT INTO oauth_states (state_hash, user_id, connection_id, expires_at)
    SELECT ${stateHash}, ${userId}, id, ${expiresAt.toISOString()} FROM connections WHERE id = ${id} AND user_id = ${userId}`;
}

export async function consumeOAuthState(userId: string, id: string, stateHash: string): Promise<boolean> {
  const rows = await database()`DELETE FROM oauth_states WHERE state_hash = ${stateHash} AND user_id = ${userId}
    AND connection_id = ${id} AND expires_at > now() RETURNING state_hash`;
  return rows.length === 1;
}

export async function consumeOAuthStateForCallback(id: string, stateHash: string): Promise<string | null> {
  const rows = await database()`DELETE FROM oauth_states WHERE state_hash = ${stateHash}
    AND connection_id = ${id} AND expires_at > now() RETURNING user_id`;
  return rows[0] ? String(rows[0].user_id) : null;
}
