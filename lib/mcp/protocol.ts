import { clerkInstrumentServer } from "@clerk/mcp-tools/next";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  type CallToolResult,
  type ListToolsResult,
  type Tool,
} from "@modelcontextprotocol/sdk/types.js";
import { gatewayToolName } from "./tool-names";

export interface GatewayOperations {
  listTools(): Promise<Tool[] | ListToolsResult>;
  callTool(name: string, args: Record<string, unknown> | undefined, signal: AbortSignal): Promise<CallToolResult>;
}

/** Only public names cross the protocol boundary when an upstream fails. */
export async function collectGatewayTools<T extends { name: string; slug: string }>(
  connections: T[],
  discover: (connection: T) => Promise<Tool[]>,
): Promise<ListToolsResult> {
  const tools: Tool[] = [];
  const names = new Set<string>();
  const failures: string[] = [];
  // Bound simultaneous upstream connections for each gateway request.
  for (let offset = 0; offset < connections.length; offset += 6) {
    const batch = connections.slice(offset, offset + 6);
    const results = await Promise.allSettled(batch.map(async (connection) => discover(connection)));
    for (const [index, result] of results.entries()) {
      const connection = batch[index];
      if (result.status === "rejected") {
        failures.push(connection.name);
        continue;
      }
      for (const tool of result.value) {
        const name = gatewayToolName(connection.slug, tool.name);
        if (!names.has(name)) {
          names.add(name);
          tools.push({ ...tool, name });
        }
      }
    }
  }
  return failures.length ? { tools, _meta: { "kozar/failedConnections": failures } } : { tools };
}

/** Request-local protocol state. Storage and upstream IO stay behind scoped operations. */
export function gatewayProtocol(operations: GatewayOperations): Server {
  const server = new Server({ name: "kozar", version: "0.1.0" }, {
    capabilities: { tools: {} },
    instructions: "Tools are prefixed by server. Check tools/list _meta.kozar/failedConnections or Kozar for unavailable servers.",
  });
  clerkInstrumentServer(server, { tools: false });
  server.setRequestHandler(ListToolsRequestSchema, async () => {
    const result = await operations.listTools();
    return Array.isArray(result) ? { tools: result } : result;
  });
  server.setRequestHandler(CallToolRequestSchema, (request, extra) =>
    operations.callTool(request.params.name, request.params.arguments, extra.signal),
  );
  return server;
}
