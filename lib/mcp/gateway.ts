import "server-only";
import { cacheDiscovery } from "./tool-cache";
import { ScopeChallenge } from "./scope-challenge";
import type { TokenPermissions } from "../auth/token-permissions";
// eslint-disable-next-line sonarjs/deprecation -- low-level Server is required for raw request handlers
import type { Server } from "@modelcontextprotocol/sdk/server/index.js";
import {
  CallToolResultSchema,
  type CallToolResult,
} from "@modelcontextprotocol/sdk/types.js";
import {
  listConnections,
  recordToolCall,
  updateConnectionHealth,
} from "@/lib/connections/store";
import type { Connection, ConnectionHealth } from "@/lib/connections/types";
import {
  connectionFailure,
  listUpstreamTools,
  withUpstreamClient,
} from "./client";
import { scopedGateway, unavailable } from "./scoped-gateway";
import { trackToolCall } from "./tool-activity";
import { gatewayToolName } from "./tool-names";

async function reportHealth(
  connection: Connection,
  health: ConnectionHealth,
  event: "discovery" | "call",
) {
  try {
    await updateConnectionHealth(
      connection.userId,
      connection.id,
      health,
      event,
    );
  } catch {
    // A failed status write must not hide tools from a reachable server.
    console.warn("Could not record MCP connection health.");
  }
}

async function loadTools(connection: Connection) {
  try {
    const tools = await withUpstreamClient(connection, listUpstreamTools);
    await reportHealth(
      connection,
      {
        status: "connected",
        toolCount: tools.length,
        lastError: null,
      },
      "discovery",
    );
    return tools;
  } catch (error) {
    await reportHealth(connection, connectionFailure(error), "discovery");
    throw error;
  }
}

const discover = cacheDiscovery(loadTools);

async function forwardTool(
  connection: Connection,
  name: string,
  args: Record<string, unknown> | undefined,
  signal: AbortSignal,
): Promise<CallToolResult> {
  try {
    return await withUpstreamClient(connection, async (client) => {
      const tools = await listUpstreamTools(client);
      const tool = tools.find(
        (candidate) =>
          gatewayToolName(connection.slug, candidate.name) === name,
      );
      if (!tool)
        return unavailable(
          `Tool unavailable on ${connection.name}. Refresh your tool list.`,
        );
      signal.throwIfAborted();
      return trackToolCall(
        name,
        Object.keys(args ?? {}).length,
        signal,
        async () =>
          (await client.callTool(
            { name: tool.name, arguments: args },
            CallToolResultSchema,
            { timeout: 45_000, signal },
          )) as CallToolResult,
        (log) => recordToolCall(connection.userId, connection.id, log),
      );
    });
  } catch (error) {
    if (signal.aborted) return unavailable("Tool request cancelled.");
    await reportHealth(connection, connectionFailure(error), "call");
    if (error instanceof ScopeChallenge) return unavailable(error.message);
    return unavailable(
      `The ${connection.name} connection could not complete this request. Check its status in Kozar.`,
    );
  }
}

/** A new server per HTTP request prevents protocol state leaking between users. */
export function createGatewayServer(
  userId: string,
  permissions: TokenPermissions | null,
  // eslint-disable-next-line sonarjs/deprecation -- low-level Server is required for raw request handlers
): Server {
  return scopedGateway(
    permissions,
    () => listConnections(userId),
    discover,
    forwardTool,
  );
}
