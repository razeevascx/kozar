import type { CallToolResult, Tool } from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import { gatewayToolName } from "./tool-names";

export const searchInput = z.strictObject({
  query: z.string().trim().max(256).optional(),
  server: z.string().trim().min(1).max(128).optional(),
  offset: z.number().int().nonnegative().optional(),
});
export const inspectInput = z.strictObject({
  name: z.string().min(1).max(128),
});
export const callInput = inspectInput.extend({
  arguments: z.record(z.string(), z.unknown()).optional(),
});

function definition(
  name: string,
  description: string,
  input: z.ZodObject,
  readOnlyHint: boolean,
): Tool {
  const schema = z.toJSONSchema(input, { target: "draft-7" });
  return {
    name,
    description,
    inputSchema: schema as Tool["inputSchema"],
    annotations: { readOnlyHint },
  };
}

const search = definition(
  "search_tools",
  "Search available tools by keyword. Omit query and server to list allowed servers. Pass a server slug to browse just that server. Use nextOffset as offset for more results.",
  searchInput,
  true,
);
const inspect = definition(
  "get_tool_schema",
  "Get one tool’s description and JSON schema using its exact name from search_tools.",
  inspectInput,
  true,
);
const call = definition(
  "call_tool",
  "Run the exact tool name from search_tools with arguments matching get_tool_schema. The tool may change or delete data.",
  callInput,
  false,
);

export function discoveryTools(canRun: boolean) {
  return canRun ? [search, inspect, call] : [search, inspect];
}

export function toolData(value: Record<string, unknown>): CallToolResult {
  return { content: [{ type: "text", text: JSON.stringify(value) }] };
}

const pageSize = 20;
function page(items: unknown[], offset: number) {
  const end = offset + pageSize;
  return {
    total: items.length,
    nextOffset: end < items.length ? end : null,
    items: items.slice(offset, end),
  };
}

function collectMatchingTools(
  connection: { slug: string; name: string },
  tools: Tool[],
  terms: string[],
  matches: Map<string, { name: string; server: string; description: string }>,
) {
  for (const tool of tools) {
    const name = gatewayToolName(connection.slug, tool.name);
    const text = [
      connection.name,
      name,
      tool.name,
      tool.title,
      tool.description,
    ]
      .join(" ")
      .toLowerCase();
    if (terms.every((term) => text.includes(term))) {
      matches.set(name, {
        name,
        server: connection.slug,
        description: (tool.description || tool.title || "").slice(0, 220),
      });
    }
  }
}

export async function searchTools<T extends { slug: string; name: string }>(
  connections: T[],
  discover: (connection: T) => Promise<Tool[]>,
  { query = "", server, offset = 0 }: z.infer<typeof searchInput>,
  signal: AbortSignal,
) {
  if (!query && !server) {
    const { items, ...pagination } = page(
      connections.map(({ name, slug }) => ({ name, slug })),
      offset,
    );
    return toolData({ servers: items, ...pagination });
  }

  const selected = server
    ? connections.filter((c) => c.slug === server)
    : connections;
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  const failures: string[] = [];
  const matches = new Map<
    string,
    { name: string; server: string; description: string }
  >();
  for (let start = 0; start < selected.length; start += 6) {
    signal.throwIfAborted();
    const batch = selected.slice(start, start + 6);
    const results = await Promise.allSettled(
      batch.map(async (c) => discover(c)),
    );
    for (const [index, result] of results.entries()) {
      const connection = batch[index];
      if (result.status === "rejected") {
        failures.push(connection.name);
        continue;
      }
      collectMatchingTools(connection, result.value, terms, matches);
    }
  }
  const { items, ...pagination } = page([...matches.values()], offset);
  return toolData({ tools: items, ...pagination, failedConnections: failures });
}
