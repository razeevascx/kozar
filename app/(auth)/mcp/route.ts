import { clerkClient } from "@clerk/nextjs/server";
import { gatewayConfig } from "@/lib/auth/gateway";
import { createGatewayServer } from "@/lib/mcp/gateway";
import { handleRequest } from "@/lib/mcp/http";

export const maxDuration = 120;

export async function POST(request: Request) {
  return handleRequest(
    request,
    gatewayConfig(),
    await clerkClient(),
    createGatewayServer,
  );
}

export {
  POST as GET,
  POST as DELETE,
  POST as OPTIONS,
  POST as HEAD,
  POST as PUT,
  POST as PATCH,
};
