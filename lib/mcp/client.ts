import "server-only";
import { scopeChallenge, ScopeChallenge } from "./scope-challenge";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { UnauthorizedError } from "@modelcontextprotocol/sdk/client/auth.js";
import type { Tool } from "@modelcontextprotocol/sdk/types.js";
import type { Connection, ConnectionHealth } from "@/lib/connections/types";
import { getConnection, updateConnectionHealth } from "@/lib/connections/store";
import {
  assertPublicHttpsUrl,
  safeRemoteFetch,
} from "@/lib/security/remote-url";
import {
  AuthorizationRequiredError,
  ConnectionOAuthProvider,
} from "./oauth-provider";

const REQUEST_TIMEOUT = 15_000;

export async function withUpstreamClient<T>(
  connection: Connection,
  action: (client: Client) => Promise<T>,
): Promise<T> {
  if (connection.credentialUnavailable)
    throw new Error("Connection credentials unavailable.");
  await assertPublicHttpsUrl(connection.url);
  const headers = new Headers();
  if (connection.authType === "api_key") {
    const credential = connection.credential;
    if (!credential?.apiKey) throw new AuthorizationRequiredError();
    const prefix = (credential.headerPrefix ?? "Bearer").trim();
    const headerValue = prefix
      ? `${prefix} ${credential.apiKey}`
      : credential.apiKey;
    headers.set(credential.headerName || "Authorization", headerValue);
  }
  const provider =
    connection.authType === "oauth"
      ? new ConnectionOAuthProvider(connection)
      : undefined;
  if (provider && !provider.tokens()) throw new AuthorizationRequiredError();
  const deadline = AbortSignal.timeout(60_000);
  let challenge: ScopeChallenge | undefined;
  const transport = new StreamableHTTPClientTransport(new URL(connection.url), {
    authProvider: provider,
    requestInit: { headers, redirect: "error" },
    fetch: async (input, init) => {
      const response = await safeRemoteFetch(input, {
        ...init,
        signal: AbortSignal.any([
          ...(init?.signal ? [init.signal] : []),
          deadline,
        ]),
      });
      if (provider && response.status === 403) {
        challenge = scopeChallenge(
          response,
          provider.discoveryState()?.resourceMetadata?.scopes_supported ?? [],
        );
        if (challenge) {
          await response.body?.cancel();
          throw challenge;
        }
      }
      return response;
    },
    reconnectionOptions: {
      maxRetries: 0,
      initialReconnectionDelay: 1000,
      maxReconnectionDelay: 1000,
      reconnectionDelayGrowFactor: 1,
    },
  });
  const client = new Client(
    { name: "kozar", version: "0.1.0" },
    { capabilities: {} },
  );
  try {
    await client.connect(transport, { timeout: REQUEST_TIMEOUT });
    return await action(client);
  } catch (error) {
    throw challenge ?? error;
  } finally {
    await client.close().catch(() => undefined);
  }
}

export async function listUpstreamTools(client: Client): Promise<Tool[]> {
  const tools: Tool[] = [];
  const seenCursors = new Set<string>();
  let cursor: string | undefined;
  for (let page = 0; page < 100; page++) {
    const result = await client.listTools(cursor ? { cursor } : undefined, {
      timeout: REQUEST_TIMEOUT,
    });
    tools.push(...result.tools);
    if (!result.nextCursor) return tools;
    if (seenCursors.has(result.nextCursor) || tools.length > 10_000)
      throw new Error("Invalid upstream pagination.");
    seenCursors.add(result.nextCursor);
    cursor = result.nextCursor;
  }
  throw new Error("Too many upstream tool pages.");
}

export function connectionFailure(error: unknown): ConnectionHealth {
  if (error instanceof ScopeChallenge) {
    return {
      status: "authorization_required",
      toolCount: 0,
      lastError: error.message,
      requestedScopes: error.scopes,
    };
  }
  const authorizationRequired =
    error instanceof AuthorizationRequiredError ||
    error instanceof UnauthorizedError;
  return {
    status: authorizationRequired ? "authorization_required" : "error",
    toolCount: 0,
    // Upstream errors can contain tokens, URLs, or response bodies. Never persist them.
    lastError: authorizationRequired
      ? "Authorization required. Reconnect this server."
      : "Unable to reach this MCP server. Check its URL and credentials, then try again.",
  };
}

export async function testConnection(
  userId: string,
  connectionId: string,
): Promise<Connection | null> {
  const connection = await getConnection(userId, connectionId);
  if (!connection) return null;
  let health: ConnectionHealth;
  try {
    const tools = await withUpstreamClient(connection, listUpstreamTools);
    health = { status: "connected", toolCount: tools.length, lastError: null };
  } catch (error) {
    health = connectionFailure(error);
  }
  const lastTestedAt = await updateConnectionHealth(
    userId,
    connectionId,
    health,
    "test",
  );
  return lastTestedAt ? { ...connection, ...health, lastTestedAt } : null;
}
