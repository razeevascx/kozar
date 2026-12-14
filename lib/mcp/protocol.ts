import { gatewayIdentity } from "./identity";
import { clerkInstrumentServer } from "@clerk/mcp-tools/next";
// eslint-disable-next-line sonarjs/deprecation -- low-level Server is required for raw request handlers
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  type CallToolResult,
  type ListToolsResult,
  type Tool,
} from "@modelcontextprotocol/sdk/types.js";

export interface GatewayOperations {
  listTools(): Promise<Tool[] | ListToolsResult>;
  callTool(
    name: string,
    args: Record<string, unknown> | undefined,
    signal: AbortSignal,
  ): Promise<CallToolResult>;
}

/** Request-local protocol state. Storage and upstream IO stay behind scoped operations. */

export function gatewayProtocol(
  operations: GatewayOperations,
  instructions?: string,
  // eslint-disable-next-line sonarjs/deprecation -- low-level Server is required for raw request handlers
): Server {
  // eslint-disable-next-line sonarjs/deprecation -- low-level Server is required for raw request handlers
  const server = new Server(
    gatewayIdentity(),
    {
      capabilities: { tools: {} },
      instructions,
    },
  );
  clerkInstrumentServer(server, { tools: false });
  server.setRequestHandler(ListToolsRequestSchema, async () => {
    const result = await operations.listTools();
    return Array.isArray(result) ? { tools: result } : result;
  });
  server.setRequestHandler(CallToolRequestSchema, (request, extra) =>
    operations.callTool(
      request.params.name,
      request.params.arguments,
      extra.signal,
    ),
  );
  return server;
}
