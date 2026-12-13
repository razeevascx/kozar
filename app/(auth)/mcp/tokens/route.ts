import { serverChoices, validatePermissions } from "@/lib/auth/client-permissions";
import { clerkClient } from "@clerk/nextjs/server";
import { gatewayConfig } from "@/lib/auth/gateway";
import { issueGatewayToken, listGatewayTokens } from "@/lib/auth/gateway-tokens";
import { ApiError, apiError, privateHeaders, sessionUser } from "@/lib/auth/session";

export async function GET(request: Request) {
  try {
    const userId = await sessionUser(request);
    const { apiKeys } = await clerkClient();
    const tokens = await listGatewayTokens(apiKeys, userId, gatewayConfig().resource);
    const servers = await serverChoices(userId);
    return Response.json({ tokens, servers }, { headers: privateHeaders });
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const userId = await sessionUser(request);
    const body = await request.json().catch(() => null);
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    if (!name || name.length > 80) {
      throw new ApiError("Token name must be between 1 and 80 characters.", 400);
    }
    const { apiKeys } = await clerkClient();
    const permissions = await validatePermissions(userId, body.permissions);
    const token = await issueGatewayToken(apiKeys, userId, name, gatewayConfig().resource, permissions);
    return Response.json(token, { status: 201, headers: privateHeaders });
  } catch (error) {
    return apiError(error);
  }
}
