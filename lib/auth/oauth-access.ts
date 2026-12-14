import type { ClerkClient } from "@clerk/backend";
import { toClerkAuthInfo } from "@clerk/mcp-tools/next";
import type { GatewayConfig } from "./gateway";

// Clerk's instance-scoped verification endpoint authenticates opaque tokens.
// Its response retains expiry and audience, which toAuth() would discard.
async function opaqueAccess(
  clerk: ClerkClient,
  token: string,
  resource: string,
) {
  const access = await clerk.idPOAuthAccessToken.verify(token, {
    audience: resource,
  });
  if (
    !Array.isArray(access.aud) ||
    !access.aud.includes(resource) ||
    access.revoked ||
    access.expired ||
    !access.expiration ||
    !Number.isFinite(access.expiration)
  )
    return;
  // Clerk's API and SDK representations use seconds and milliseconds.
  const expires =
    access.expiration < 1e12 ? access.expiration * 1000 : access.expiration;
  if (expires <= Date.now()) return;
  return toClerkAuthInfo(
    {
      isAuthenticated: true,
      tokenType: "oauth_token",
      id: access.id,
      clientId: access.clientId,
      subject: access.subject,
      userId: access.subject,
      scopes: access.scopes,
      getToken: async () => token,
    },
    token,
  );
}

export async function verifyAccess(
  clerk: ClerkClient,
  config: GatewayConfig,
  token: string,
) {
  if (token.startsWith("oat_")) {
    try {
      return await opaqueAccess(clerk, token, config.resource);
    } catch (error) {
      if (
        error instanceof Error &&
        "status" in error &&
        Number(error.status) >= 500
      )
        throw error;
      return;
    }
  }
  return signedAccess(clerk, config, token);
}

async function signedAccess(
  clerk: ClerkClient,
  config: GatewayConfig,
  token: string,
) {
  if (token.split(".").length !== 3) return;
  const state = await clerk.authenticateRequest(
    new Request(config.resource, {
      headers: { Authorization: `Bearer ${token}` },
    }),
    { acceptsToken: "oauth_token", audience: config.resource },
  );
  if (!state.isAuthenticated) return;
  const auth = state.toAuth();
  if (auth.tokenType !== "oauth_token") return;
  // Only inspect signed claims after Clerk has verified the access token.
  const claims = JSON.parse(
    Buffer.from(token.split(".")[1], "base64url").toString(),
  );
  if (
    claims.iss !== config.issuer ||
    claims.sub !== auth.userId ||
    !Number.isFinite(claims.exp) ||
    claims.exp <= Date.now() / 1000 ||
    ![claims.aud].flat().includes(config.resource)
  )
    return;
  return toClerkAuthInfo(auth, token);
}
