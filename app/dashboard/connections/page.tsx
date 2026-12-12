import { auth } from "@clerk/nextjs/server";
import { ConnectionsPanel } from "@/components/dashboard/connections-panel";
import { WorkspaceLayout } from "@/components/dashboard/workspace-layout";

export const metadata = { title: "Connections · Kozar" };

export default async function ConnectionsPage() {
  await auth.protect();
  return (
    <WorkspaceLayout
      active="/dashboard/connections"
      description="Connect each remote MCP server once and reuse it through Kozar."
    >
      <ConnectionsPanel />
    </WorkspaceLayout>
  );
}
