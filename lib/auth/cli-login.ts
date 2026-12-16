import "server-only";
import { clerkClient } from "@clerk/nextjs/server";
import { database, loginDatabase } from "../db/client";
import { readLogin, proveLogin, loginCode } from "./cli-ticket";
import { validatePermissions } from "./client-permissions";
import { issueGatewayToken } from "./gateway-tokens";
import { ApiError } from "./api-error";

export async function decideLogin(
  userId: string,
  resource: string,
  body: Record<string, unknown>,
) {
  const { challenge, expires } = readLogin(body.ticket, resource);
  const permissions =
    body.deny === true
      ? null
      : await validatePermissions(userId, body.permissions);
  const sql = database(userId);
  const [result] =
    await sql`WITH cleanup AS (DELETE FROM cli_approvals WHERE expires_at<=now()),
 saved AS (INSERT INTO cli_approvals(challenge,user_id,permissions,expires_at)
 VALUES(${challenge},${userId},${permissions ? JSON.stringify(permissions) : null}::jsonb,${new Date(expires).toISOString()})
 ON CONFLICT DO NOTHING RETURNING 1)
 SELECT count(*)::int AS count FROM saved`;
  if (!result.count)
    throw new ApiError("This request has already been answered.", 409);
}

export async function claimLogin(
  resource: string,
  body: Record<string, unknown>,
) {
  const { challenge } = proveLogin(body.ticket, body.secret, resource);
  const [row] = await loginDatabase(
    challenge,
  )`UPDATE cli_approvals SET consumed=true
 WHERE challenge=${challenge} AND NOT consumed AND expires_at>now()
 RETURNING user_id, permissions`;
  if (!row) return null;
  if (!row.permissions) throw new ApiError("Sign-in declined.", 403);
  const permissions = await validatePermissions(row.user_id, row.permissions);
  const { apiKeys } = await clerkClient();
  const { token } = await issueGatewayToken(
    apiKeys,
    row.user_id,
    "Kozar CLI " + loginCode(challenge),
    resource,
    permissions,
  );
  return { token };
}
