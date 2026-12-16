import "server-only";
import { database, loginDatabase } from "../db/client";
import { readLogin, proveLogin } from "./cli-ticket";
import { validatePermissions } from "./client-permissions";
import { ApiError } from "./api-error";

export async function decideLogin(
  userId: string,
  resource: string,
  body: Record<string, unknown>,
) {
  const { challenge, expires } = readLogin(body.ticket, resource);
  if (typeof body.deny !== "boolean")
    throw new ApiError("Choose Approve or Decline.", 400);
  const permissions = body.deny ? null : { servers: "all", runTools: false };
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

export async function consumeLogin(
  resource: string,
  body: Record<string, unknown>,
) {
  const { challenge, code } = proveLogin(body.ticket, body.secret, resource);
  const [row] = await loginDatabase(
    challenge,
  )`UPDATE cli_approvals SET consumed=true
 WHERE challenge=${challenge} AND NOT consumed AND expires_at>now()
 RETURNING user_id, permissions`;
  if (!row) return null;
  if (!row.permissions) throw new ApiError("Sign-in declined.", 403);
  const permissions = await validatePermissions(row.user_id, row.permissions);
  return { userId: row.user_id as string, code, permissions };
}
