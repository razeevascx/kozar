import { clerkClient } from "@clerk/nextjs/server";
import { gatewayConfig } from "@/lib/auth/gateway";
import { createGatewayServer } from "@/lib/mcp/gateway";
import { handleRequest } from "@/lib/mcp/http";

export const maxDuration = 120;

export async function POST(request: Request) {
  const endpoint = process.env.KOZAR_MCP_URL;
  return handleRequest(
    request,
    gatewayConfig(),
    await clerkClient(),
    endpoint
      ? { endpoint, secret: process.env.KOZAR_MCP_SECRET ?? "" }
      : createGatewayServer,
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
