import "server-only";
import { clerkClient } from "@clerk/nextjs/server";
import { gatewayConfig } from "@/lib/auth/gateway";
import { verifyGatewayToken } from "@/lib/auth/gateway-tokens";
import { ApiError, apiError, privateHeaders } from "@/lib/auth/session";
import { inventory } from "./local";
import { saveInventory } from "./local-store";

async function readInventory(request: Request) {
  const limit = 1024 * 1024;
  if (!request.body || Number(request.headers.get("content-length")) > limit)
    throw new ApiError("Expected a small inventory.", 413);
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let size = 0;
  let text = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel();
      throw new ApiError("Expected a small inventory.", 413);
    }
    text += decoder.decode(value, { stream: true });
  }
  try {
    return JSON.parse(text + decoder.decode()) as unknown;
  } catch {
    throw new ApiError("Invalid JSON.", 400);
  }
}

export async function receiveCliServers(request: Request) {
  try {
    if (
      request.headers.has("origin") ||
      request.headers.has("sec-fetch-site")
    ) {
      throw new ApiError("Use the Kozar CLI.", 403);
    }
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
    const parsed = inventory.safeParse(await readInventory(request));
    if (!parsed.success)
      throw new ApiError("Invalid CLI server inventory.", 400);
    await saveInventory(caller.userId, caller.clientId, parsed.data);
    return new Response(null, { status: 204, headers: privateHeaders });
  } catch (error) {
    return apiError(error);
  }
}
