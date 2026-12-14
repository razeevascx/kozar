import { gatewayTitle } from "../mcp/identity";

export function gatewayConfig(
  base = process.env.APP_URL,
  key = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY,
) {
  const resource = new URL("/mcp", base).href;
  if (!key) throw new Error("Clerk is not configured.");
  const host = Buffer.from(key.split("_")[2], "base64")
    .toString()
    .replace(/\$$/, "");
  const issuer = new URL("https://" + host).origin;
  const metadata = new URL(resource);
  metadata.pathname =
    "/.well-known/oauth-protected-resource" + metadata.pathname;
  const discovery = new URL("/.well-known/oauth-authorization-server", issuer)
    .href;
  return { resource, issuer, metadataUrl: metadata.href, discovery };
}

export type GatewayConfig = ReturnType<typeof gatewayConfig>;

export const gatewayScopes = ["openid"] as const;

export function resourceMetadata({ resource, issuer }: GatewayConfig) {
  return Response.json(
    {
      resource,
      resource_name: gatewayTitle,
      authorization_servers: [issuer],
      scopes_supported: gatewayScopes,
      bearer_methods_supported: ["header"],
    },
    {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "public, max-age=300",
      },
    },
  );
}
