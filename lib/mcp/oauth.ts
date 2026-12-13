import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { auth as authorize } from "@modelcontextprotocol/sdk/client/auth.js";
import { consumeOAuthState, createOAuthState, getConnection, updateConnectionHealth } from "@/lib/connections/store";
import type { Connection } from "@/lib/connections/types";
import { safeRemoteFetch } from "@/lib/security/remote-url";
import { ConnectionOAuthProvider } from "./oauth-provider";

function stateHash(state: string) { return createHash("sha256").update(state).digest("hex"); }

export async function beginOAuth(connection: Connection): Promise<string> {
  if (connection.authType !== "oauth" || connection.credentialUnavailable) {
    throw new Error("OAuth connection unavailable.");
  }
  const { userId, id: connectionId } = connection;
  const state = `${connection.id}.${randomBytes(32).toString("base64url")}`;
  const provider = new ConnectionOAuthProvider(connection, state);
  await provider.invalidateCredentials("tokens");
  await createOAuthState(userId, connectionId, stateHash(state), new Date(Date.now() + 10 * 60_000));
  const result = await authorize(provider, { serverUrl: connection.url, fetchFn: safeRemoteFetch });
  if (result !== "REDIRECT" || !provider.authorizationUrl) throw new Error("The server did not provide an authorization URL.");
  await updateConnectionHealth(userId, connectionId, { status: "authorization_required", toolCount: 0, lastError: "Finish authorization to connect this server." }, "oauth");
  return provider.authorizationUrl;
}

export async function completeOAuth(userId: string, state: string, code: string, issuer?: string): Promise<string> {
  if (!state || state.length > 300 || !code || code.length > 4096) throw new Error("Invalid OAuth callback.");
  const connectionId = state.split(".")[0];
  const connection = await getConnection(userId, connectionId);
  if (!connection || connection.authType !== "oauth" || connection.credentialUnavailable) throw new Error("OAuth connection not found.");
  const provider = new ConnectionOAuthProvider(connection);
  const discovery = provider.discoveryState();
  if (issuer && issuer !== discovery?.authorizationServerUrl) throw new Error("OAuth issuer mismatch.");
  const metadata = discovery?.authorizationServerMetadata;
  if (metadata && "authorization_response_iss_parameter_supported" in metadata && metadata.authorization_response_iss_parameter_supported && !issuer) throw new Error("Missing OAuth issuer.");
  if (!await consumeOAuthState(userId, connectionId, stateHash(state))) throw new Error("Authorization expired or was already used.");
  try {
    const result = await authorize(provider, { serverUrl: connection.url, authorizationCode: code, fetchFn: safeRemoteFetch });
    if (result !== "AUTHORIZED") throw new Error("Authorization was not completed.");
    await updateConnectionHealth(userId, connectionId, { status: "untested", toolCount: 0, lastError: null }, "oauth");
    return connectionId;
  } finally {
    await provider.invalidateCredentials("verifier");
  }
}
