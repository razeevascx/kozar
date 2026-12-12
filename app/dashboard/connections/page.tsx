import { auth } from "@clerk/nextjs/server";
import { ConnectionsPanel } from "@/components/dashboard/connections-panel";
import { WorkspaceLayout } from "@/components/dashboard/workspace-layout";

export default async function ConnectionsPage() {
  await auth.protect();
  return <WorkspaceLayout active="/dashboard/connections" title="Connections"><main className="dashboard-main"><div className="dashboard-heading"><div><span className="eyebrow">YOUR UPSTREAM SERVERS</span><h1>Connections</h1><p>Connect each remote MCP server once and reuse it through Kozar.</p></div></div><ConnectionsPanel /></main></WorkspaceLayout>;
}
