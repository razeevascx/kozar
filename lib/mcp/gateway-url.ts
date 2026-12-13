import "server-only";
import { gatewayConfig } from "@/lib/auth/gateway";
import { headers } from "next/headers";

export async function getGatewayUrl() {
  const requestHeaders = await headers();
  const baseUrl =
    process.env.APP_URL ||
    `${requestHeaders.get("x-forwarded-proto") || "http"}://${requestHeaders.get("host") || "localhost:3000"}`;
  return gatewayConfig(baseUrl).resource;
}

export function gatewayJson(url: string) {
  return JSON.stringify({ mcpServers: { kozar: { url } } }, null, 2);
}
