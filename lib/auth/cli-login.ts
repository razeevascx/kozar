import "server-only";
import { clerkClient } from "@clerk/nextjs/server";
import { consumeLogin } from "./cli-approvals";
import { issueGatewayToken } from "./gateway-tokens";
export { decideLogin } from "./cli-approvals";

export async function claimLogin(
  resource: string,
  body: Record<string, unknown>,
) {
  const approval = await consumeLogin(resource, body);
  if (!approval) return null;
  const { userId, code, permissions } = approval;
  const { apiKeys } = await clerkClient();
  const { token } = await issueGatewayToken(
    apiKeys,
    userId,
    "Kozar CLI " + code,
    resource,
    permissions,
  );
  return { token };
}
