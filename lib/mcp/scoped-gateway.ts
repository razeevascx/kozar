import {
  callInput,
  discoveryTools,
  inspectInput,
  searchInput,
  searchTools,
  toolData,
} from "./discovery";
import { gatewayToolName } from "./tool-names";
import type { CallToolResult, Tool } from "@modelcontextprotocol/sdk/types.js";
import {
  permittedServers,
  type TokenPermissions,
} from "../auth/token-permissions";
import { gatewayProtocol, type GatewayOperations } from "./protocol";

export function unavailable(message: string): CallToolResult {
  return { isError: true, content: [{ type: "text", text: message }] };
}

async function inspectToolSchema<T extends { slug: string; name: string }>(
  connection: T,
  name: string,
  discover: (connection: T) => Promise<Tool[]>,
) {
  try {
    const tools = await discover(connection);
    const tool = tools.find(
      (t) => gatewayToolName(connection.slug, t.name) === name,
    );
    if (!tool)
      return unavailable("Tool unavailable. Search again with search_tools.");
    return toolData({
      name,
      description: tool.description,
      inputSchema: tool.inputSchema,
      outputSchema: tool.outputSchema,
      annotations: tool.annotations,
    });
  } catch {
    return unavailable(
      `Could not load tools from ${connection.name}. Check its status in Kozar.`,
    );
  }
}

export function scopedGateway<
  T extends { id: string; slug: string; name: string },
>(
  permissions: TokenPermissions | null,
  load: () => Promise<T[]>,
  discover: (connection: T) => Promise<Tool[]>,
  forward: (
    connection: T,
    ...args: Parameters<GatewayOperations["callTool"]>
  ) => Promise<CallToolResult>,
) {
  if (!permissions) {
    const message =
      "Approve this client’s permissions in Kozar under Agents, then refresh your tools.";
    return gatewayProtocol(
      {
        listTools: async () => ({
          tools: [],
          _meta: { "kozar/permissions": message },
        }),
        callTool: async () => unavailable(message),
      },
      message,
    );
  }
  const accessible = async () => permittedServers(await load(), permissions);
  const instructions =
    "Use search_tools for short descriptions and get_tool_schema for the exact inputs. " +
    (permissions.runTools
      ? "Pass the returned name and arguments to call_tool."
      : "This client has list-only access.");
  return gatewayProtocol(
    {
      listTools: async () => discoveryTools(permissions.runTools),
      callTool: async (operation, args, signal) => {
        if (operation === "search_tools") {
          const input = searchInput.safeParse(args ?? {});
          if (!input.success)
            return unavailable(
              "Expected optional query, server slug and nonnegative offset.",
            );
          return searchTools(await accessible(), discover, input.data, signal);
        }

        const inspecting = operation === "get_tool_schema";
        if (!inspecting && !permissions.runTools)
          return unavailable("This client can only list tools.");
        // Clients with a cached pre-discovery tool list can still call an authorized prefixed name.
        const callArgs =
          operation === "call_tool"
            ? args
            : { name: operation, arguments: args };
        const input = inspecting
          ? inspectInput
              .transform((value) => ({ ...value, arguments: undefined }))
              .safeParse(args)
          : callInput.safeParse(callArgs);
        if (!input.success)
          return unavailable(
            "Use an exact name from search_tools and an object for arguments.",
          );
        const { name } = input.data;
        const matches = (await accessible()).filter(({ slug }) =>
          name.startsWith(`${slug}_`),
        );
        if (matches.length !== 1)
          return unavailable(
            "Tool unavailable. Search again with search_tools.",
          );
        const connection = matches[0];
        if (!inspecting)
          return forward(connection, name, input.data.arguments, signal);
        return inspectToolSchema(connection, name, discover);
      },
    },
    instructions,
  );
}
