import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { auth as authorize } from "@modelcontextprotocol/sdk/client/auth.js";
import { consumeOAuthState, consumeOAuthStateForCallback, createOAuthState, getConnection, updateConnectionHealth } from "@/lib/connections/store";
import { safeRemoteFetch } from "@/lib/security/remote-url";
import { ConnectionOAuthProvider } from "./oauth-provider";

function stateHash(state: string) { return createHash("sha256").update(state).digest("hex"); }

export async function beginOAuth(userId: string, connectionId: string): Promise<string> {
  const connection = await getConnection(userId, connectionId);
  if (!connection || connection.authType !== "oauth") throw new Error("OAuth connection not found.");
  const state = `${connection.id}.${randomBytes(32).toString("base64url")}`;
  const provider = new ConnectionOAuthProvider(connection, state);
  await provider.invalidateCredentials("tokens");
  await createOAuthState(userId, connectionId, stateHash(state), new Date(Date.now() + 10 * 60_000));
  const result = await authorize(provider, { serverUrl: connection.url, fetchFn: safeRemoteFetch });
  if (result !== "REDIRECT" || !provider.authorizationUrl) throw new Error("The server did not provide an authorization URL.");
  await updateConnectionHealth(userId, connectionId, { status: "authorization_required", toolCount: 0, lastError: "Finish authorization to connect this server." });
  return provider.authorizationUrl;
}

export async function completeOAuth(userId: string, state: string, code: string, issuer?: string): Promise<string> {
  if (!state || state.length > 300 || !code || code.length > 4096) throw new Error("Invalid OAuth callback.");
  const connectionId = state.split(".")[0];
  const connection = await getConnection(userId, connectionId);
  if (!connection || connection.authType !== "oauth") throw new Error("OAuth connection not found.");
  const provider = new ConnectionOAuthProvider(connection);
  const discovery = provider.discoveryState();
  if (issuer && issuer !== discovery?.authorizationServerUrl) throw new Error("OAuth issuer mismatch.");
  const metadata = discovery?.authorizationServerMetadata;
  if (metadata && "authorization_response_iss_parameter_supported" in metadata && metadata.authorization_response_iss_parameter_supported && !issuer) throw new Error("Missing OAuth issuer.");
  if (!await consumeOAuthState(userId, connectionId, stateHash(state))) throw new Error("Authorization expired or was already used.");
  try {
    const result = await authorize(provider, { serverUrl: connection.url, authorizationCode: code, fetchFn: safeRemoteFetch });
    if (result !== "AUTHORIZED") throw new Error("Authorization was not completed.");
    await updateConnectionHealth(userId, connectionId, { status: "untested", toolCount: 0, lastError: null });
    return connectionId;
  } finally {
    await provider.invalidateCredentials("verifier");
  }
}

export async function completeOAuthCallback(state: string, code: string, issuer?: string): Promise<{ userId: string; connectionId: string }> {
  if (!state || state.length > 300 || !code || code.length > 4096) throw new Error("Invalid OAuth callback.");
  const connectionId = state.split(".")[0];
  if (!/^[0-9a-f-]{36}$/i.test(connectionId)) throw new Error("Invalid OAuth state.");
  const userId = await consumeOAuthStateForCallback(connectionId, stateHash(state));
  if (!userId) throw new Error("Authorization expired or was already used.");
  const connection = await getConnection(userId, connectionId);
  if (!connection || connection.authType !== "oauth") throw new Error("OAuth connection not found.");
  const provider = new ConnectionOAuthProvider(connection);
  const discovery = provider.discoveryState();
  if (issuer && issuer !== discovery?.authorizationServerUrl) throw new Error("OAuth issuer mismatch.");
  const metadata = discovery?.authorizationServerMetadata;
  if (metadata && "authorization_response_iss_parameter_supported" in metadata && metadata.authorization_response_iss_parameter_supported && !issuer) throw new Error("Missing OAuth issuer.");
  try {
    const result = await authorize(provider, { serverUrl: connection.url, authorizationCode: code, fetchFn: safeRemoteFetch });
    if (result !== "AUTHORIZED") throw new Error("Authorization was not completed.");
    await updateConnectionHealth(userId, connectionId, { status: "untested", toolCount: 0, lastError: null });
    return { userId, connectionId };
  } finally {
    await provider.invalidateCredentials("verifier");
  }
}
