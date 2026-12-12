import type { Tool } from "@modelcontextprotocol/sdk/types.js";
import { auth } from "@clerk/nextjs/server";
import { listConnections } from "@/lib/connections/store";
import { gatewayToolName } from "@/lib/mcp/tool-names";
import { listUpstreamTools, withUpstreamClient } from "@/lib/mcp/client";

export async function LibraryContent() {
  const { userId } = await auth();
  if (!userId) return null;
  const connections = await listConnections(userId);
  const results = await Promise.allSettled(connections.map(async (connection) => ({
    connection,
    tools: await withUpstreamClient(connection, listUpstreamTools),
  })));
  const groups = results.flatMap((result) => result.status === "fulfilled" ? [result.value] : []);
  const totalTools = groups.reduce((total, group) => total + group.tools.length, 0);

  return <><div className="library-count">{totalTools} {totalTools === 1 ? "tool" : "tools"} across {groups.length} {groups.length === 1 ? "server" : "servers"}</div>{connections.length === 0 ? <section className="library-empty"><h2>No tools yet</h2><p>Connect an MCP server to discover its tools here.</p><a className="button button-primary" href="/dashboard/connections">Connect a server</a></section> : groups.length === 0 ? <section className="library-empty"><h2>Tools are unavailable</h2><p>Check your connection status and authorize any servers that need access.</p><a className="button button-secondary" href="/dashboard/connections">Review connections</a></section> : <div className="library-groups">{groups.map(({ connection, tools }) => <section className="library-group" key={connection.id}><header className="library-group-header"><div><span className="connection-avatar">{connection.name.slice(0, 1).toUpperCase()}</span><div><h2>{connection.name}</h2><p>{tools.length} {tools.length === 1 ? "tool" : "tools"}</p></div></div><span className="status-badge status-connected"><span className="status-dot" />Available</span></header>{tools.length ? <ul className="library-list">{tools.map((tool: Tool) => <li className="library-tool" key={tool.name}><div><h3>{tool.name}</h3><code>{gatewayToolName(connection.slug, tool.name)}</code></div><p>{tool.description || "No description provided by this server."}</p></li>)}</ul> : <p className="library-empty-tools">This server has no tools.</p>}</section>)}</div>}</>;
}
