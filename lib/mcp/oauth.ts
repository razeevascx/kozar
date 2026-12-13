import { authorizationLifetime } from "./oauth-browser";
import { reviewOAuth } from "./oauth-review";
import { ApiError } from "../auth/api-error";
import { CallbackError } from "./oauth-result";
import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { auth as authorize } from "@modelcontextprotocol/sdk/client/auth.js";
import {
  consumeOAuthState,
  createOAuthState,
  getConnection,
  updateConnectionHealth,
} from "@/lib/connections/store";
import type { Connection } from "@/lib/connections/types";
import { safeRemoteFetch } from "@/lib/security/remote-url";
import { ConnectionOAuthProvider } from "./oauth-provider";

function stateHash(state: string, provider: ConnectionOAuthProvider) {
  // Retrying replaces the PKCE verifier. An older callback must never consume the newer verifier.
  try {
    return createHash("sha256")
      .update(state)
      .update("\0")
      .update(provider.codeVerifier())
      .digest("hex");
  } catch {
    throw new CallbackError("expired");
  }
}

export async function beginOAuth(
  connection: Connection,
  approval: { scopes: string[]; fingerprint: string },
): Promise<string> {
  if (connection.authType !== "oauth" || connection.credentialUnavailable) {
    throw new Error("OAuth connection unavailable.");
  }
  const { review, discovery } = await reviewOAuth(connection);
  if (
    review.fingerprint !== approval.fingerprint ||
    !Array.isArray(approval.scopes) ||
    (review.scopes.length > 0 && !approval.scopes.length) ||
    approval.scopes.some((scope) => !review.scopes.includes(scope))
  ) {
    throw new ApiError("Permissions changed. Review this server again.", 400);
  }
  const scope = [...new Set(approval.scopes)].join(" ");
  const { userId, id: connectionId } = connection;
  const state = `${connection.id}.${randomBytes(32).toString("base64url")}`;
  const provider = new ConnectionOAuthProvider(connection, state);
  await provider.saveDiscoveryState(discovery);
  await provider.invalidateCredentials("tokens");
  const result = await authorize(provider, {
    scope: scope || undefined,
    serverUrl: connection.url,
    fetchFn: safeRemoteFetch,
  });
  if (result !== "REDIRECT" || !provider.authorizationUrl)
    throw new Error("The server did not provide an authorization URL.");
  const target = new URL(provider.authorizationUrl);
  if (
    target.origin !== review.provider ||
    target.searchParams.get("state") !== state ||
    target.searchParams.get("redirect_uri") !== review.callback ||
    (target.searchParams.get("scope") ?? "") !== scope
  )
    throw new ApiError(
      "Authorization details changed. Review the server again.",
      400,
    );
  await createOAuthState(
    userId,
    connectionId,
    stateHash(state, provider),
    new Date(Date.now() + authorizationLifetime * 1000),
  );
  await updateConnectionHealth(
    userId,
    connectionId,
    { status: "authorization_required", toolCount: 0, lastError: null },
    "oauth",
  );
  return provider.authorizationUrl;
}

export async function completeOAuth(
  userId: string,
  state: string,
  code: string,
  issuer?: string,
): Promise<string> {
  if (!state || state.length > 300 || !code || code.length > 4096)
    throw new CallbackError("invalid");
  const connectionId = state.split(".")[0];
  const connection = await getConnection(userId, connectionId);
  if (
    !connection ||
    connection.authType !== "oauth" ||
    connection.credentialUnavailable
  )
    throw new CallbackError("connection");
  const provider = new ConnectionOAuthProvider(connection);
  const discovery = provider.discoveryState();
  if (issuer !== undefined && issuer !== discovery?.authorizationServerUrl)
    throw new CallbackError("issuer");
  const metadata = discovery?.authorizationServerMetadata;
  if (
    metadata &&
    "authorization_response_iss_parameter_supported" in metadata &&
    metadata.authorization_response_iss_parameter_supported &&
    !issuer
  )
    throw new CallbackError("missing_issuer");
  if (
    !(await consumeOAuthState(userId, connectionId, stateHash(state, provider)))
  )
    throw new CallbackError("expired");
  try {
    const result = await authorize(provider, {
      serverUrl: connection.url,
      authorizationCode: code,
      fetchFn: safeRemoteFetch,
    }).catch(() => {
      throw new CallbackError("exchange");
    });
    if (result !== "AUTHORIZED") throw new CallbackError("exchange");
    await updateConnectionHealth(
      userId,
      connectionId,
      { status: "untested", toolCount: 0, lastError: null },
      "oauth",
    );
    return connectionId;
  } finally {
    await provider.invalidateCredentials("verifier");
  }
}
