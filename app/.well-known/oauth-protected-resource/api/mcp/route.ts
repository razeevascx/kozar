import { appUrl } from "@/lib/config";

export function GET() {
  const resource = new URL("/api/mcp", appUrl()).href;
  const authorizationServers = process.env.CLERK_OAUTH_ISSUER ? [process.env.CLERK_OAUTH_ISSUER] : [];
  return Response.json({ resource, authorization_servers: authorizationServers, scopes_supported: ["openid", "profile"] }, { headers: { "Cache-Control": "public, max-age=300" } });
}
