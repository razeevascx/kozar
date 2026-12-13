import { isClerkAuthInfo } from "@clerk/mcp-tools/next";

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

export function resourceMetadata({ resource, issuer }: GatewayConfig) {
  return Response.json(
    {
      resource,
      authorization_servers: [issuer],
      scopes_supported: ["openid"],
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

// Only called with the audience-verified result of clerkInstrumentHandler.
export function gatewayUser(
  info: Parameters<typeof isClerkAuthInfo>[0],
  config: GatewayConfig,
) {
  if (!info || !isClerkAuthInfo(info) || !info.extra.userId.startsWith("user_"))
    return null;
  const { token } = info;
  // Opaque access tokens are introspected by Clerk against this instance and resource.
  if (token.startsWith("oat_")) return info.extra.userId;
  const claims = JSON.parse(
    Buffer.from(token.split(".")[1], "base64url").toString(),
  );
  return claims.iss === config.issuer &&
    typeof claims.exp === "number" &&
    claims.exp > Date.now() / 1000 &&
    claims.sub === info.extra.userId &&
    [claims.aud].flat().includes(config.resource)
    ? info.extra.userId
    : null;
}
