import "server-only";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { CallToolResultSchema, type CallToolResult, type Tool } from "@modelcontextprotocol/sdk/types.js";
import { listConnections, updateConnectionHealth } from "@/lib/connections/store";
import type { Connection } from "@/lib/connections/types";
import { connectionFailure, listUpstreamTools, withUpstreamClient } from "./client";
import { gatewayToolName } from "./tool-names";
import { gatewayProtocol } from "./protocol";

export interface CatalogEntry { tool: Tool; upstreamName: string; connection: Connection }

async function loadConnectionTools(connection: Connection): Promise<CatalogEntry[]> {
  try {
    const tools = await withUpstreamClient(connection, listUpstreamTools);
    await updateConnectionHealth(connection.userId, connection.id, { status: "connected", toolCount: tools.length, lastError: null });
    return tools.map((tool) => ({
      tool: { ...tool, name: gatewayToolName(connection.slug, tool.name) },
      upstreamName: tool.name,
      connection,
    }));
  } catch (error) {
    await updateConnectionHealth(connection.userId, connection.id, connectionFailure(error));
    return [];
  }
}

async function catalog(userId: string, toolName?: string): Promise<CatalogEntry[]> {
  const connections = (await listConnections(userId)).filter((connection) => !toolName || toolName.startsWith(`${connection.slug}_`));
  const entries: CatalogEntry[] = [];
  // Limit simultaneous upstream connections without adding a queue dependency.
  for (let i = 0; i < connections.length; i += 6) {
    const results = await Promise.allSettled(connections.slice(i, i + 6).map(loadConnectionTools));
    for (const result of results) if (result.status === "fulfilled") entries.push(...result.value);
  }
  const names = new Set<string>();
  return entries.filter(({ tool }) => {
    if (names.has(tool.name)) return false;
    names.add(tool.name);
    return true;
  });
}

/** A new server per HTTP request prevents protocol state leaking between users. */
export function createGatewayServer(userId: string): Server {
  return gatewayProtocol({
    listTools: async () => (await catalog(userId)).map(({ tool }) => tool),
    callTool: async (name, args, signal) => {
    // Resolve against the current user's connections; never trust a client-supplied server ID.
    const entry = (await catalog(userId, name)).find(({ tool }) => tool.name === name);
    if (!entry) return { isError: true, content: [{ type: "text", text: "Tool unavailable. Check the tool name and connection status in Kozar." }] };
    try {
      const result = await withUpstreamClient(entry.connection, (client) => client.callTool(
        { name: entry.upstreamName, arguments: args },
        CallToolResultSchema,
        { timeout: 45_000, signal },
      ));
      return result as CallToolResult;
    } catch (error) {
      await updateConnectionHealth(userId, entry.connection.id, connectionFailure(error));
      return { isError: true, content: [{ type: "text", text: `The ${entry.connection.name} connection could not complete this request. Check its status in Kozar.` }] };
    }
    },
  });
}
