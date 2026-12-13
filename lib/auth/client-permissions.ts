import "server-only";
import { database } from "@/lib/db/client";
import {
  parsePermissions,
  permittedServers,
  type TokenPermissions,
} from "./token-permissions";
import { ApiError } from "./api-error";

export async function serverChoices(userId: string) {
  const rows = await database(
    userId,
  )`SELECT id, name FROM connections WHERE user_id = ${userId} ORDER BY name`;
  return rows.map((row) => ({ id: String(row.id), name: String(row.name) }));
}

export async function validatePermissions(userId: string, input: unknown) {
  const permissions = parsePermissions(input);
  if (!permissions)
    throw new ApiError("Choose permissions and at least one server.", 400);
  if (permissions.servers !== "all") {
    const allowed = permittedServers(await serverChoices(userId), permissions);
    if (allowed.length !== permissions.servers.length)
      throw new ApiError("Refresh and select available servers.", 400);
  }
  return permissions;
}

export async function clientAccess(userId: string, clientId: string) {
  const [row] = await database(
    userId,
  )`SELECT permissions FROM gateway_agents WHERE user_id = ${userId} AND client_id = ${clientId}`;
  return parsePermissions(row?.permissions);
}

export async function setClientAccess(
  userId: string,
  clientId: string,
  permissions: TokenPermissions | null,
) {
  await database(userId)`
    INSERT INTO gateway_agents (user_id, client_id, requests, permissions)
    VALUES (${userId}, ${clientId}, 0, ${permissions ? JSON.stringify(permissions) : null}::jsonb)
    ON CONFLICT (user_id, client_id) DO UPDATE SET permissions = excluded.permissions
  `;
}
