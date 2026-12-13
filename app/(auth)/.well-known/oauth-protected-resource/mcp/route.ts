import { gatewayConfig, resourceMetadata } from "@/lib/auth/gateway";

export function GET() {
  return resourceMetadata(gatewayConfig());
}

export function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "MCP-Protocol-Version, Content-Type",
    },
  });
}
