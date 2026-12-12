import { clerkInstrumentServer } from "@clerk/mcp-tools/next";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { CallToolRequestSchema, ListToolsRequestSchema, type CallToolResult, type Tool } from "@modelcontextprotocol/sdk/types.js";

export interface GatewayOperations {
  listTools(): Promise<Tool[]>;
  callTool(name: string, args: Record<string, unknown> | undefined, signal: AbortSignal): Promise<CallToolResult>;
}

/** Request-local protocol state. Storage and upstream IO stay behind scoped operations. */
export function gatewayProtocol(operations: GatewayOperations): Server {
  const server = new Server({ name: "kozar", version: "0.1.0" }, {
    capabilities: { tools: {} },
    instructions: "Tools are prefixed by their connected server. Unavailable servers are omitted; check connection health in Kozar.",
  });
  clerkInstrumentServer(server, { tools: false });
  server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: await operations.listTools() }));
  server.setRequestHandler(CallToolRequestSchema, (request, extra) => operations.callTool(request.params.name, request.params.arguments, extra.signal));
  return server;
}
