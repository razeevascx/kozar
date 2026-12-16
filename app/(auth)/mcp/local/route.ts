import { clerkClient } from "@clerk/nextjs/server";
import { gatewayConfig } from "@/lib/auth/gateway";
import { verifyGatewayToken } from "@/lib/auth/gateway-tokens";
import {
  ApiError,
  apiError,
  privateHeaders,
  sessionUser,
} from "@/lib/auth/session";
import { inventory } from "@/lib/connections/local";
import { localServers, saveInventory } from "@/lib/connections/local-store";

export async function GET(request: Request) {
  try {
    const userId = await sessionUser(request);
    return Response.json(await localServers(userId), {
      headers: privateHeaders,
    });
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const token = /^Bearer +(ak_\S+)$/i.exec(
      request.headers.get("authorization") ?? "",
    )?.[1];
    const caller =
      token &&
      (await verifyGatewayToken(
        (await clerkClient()).apiKeys,
        token,
        gatewayConfig().resource,
      ));
    if (!caller) throw new ApiError("Invalid gateway token.", 401);
    const size = Number(request.headers.get("content-length"));
    if (!size || size > 32768)
      throw new ApiError("Expected a small inventory.", 413);
    const parsed = inventory.safeParse(await request.json().catch(() => null));
    if (!parsed.success) throw new ApiError("Invalid local servers.", 400);
    await saveInventory(caller.userId, caller.clientId, parsed.data);
    return new Response(null, { status: 204, headers: privateHeaders });
  } catch (error) {
    return apiError(error);
  }
}
