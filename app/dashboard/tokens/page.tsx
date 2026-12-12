import { auth } from "@clerk/nextjs/server";
import { TokensPanel } from "@/components/dashboard/tokens-panel";
import { WorkspaceLayout } from "@/components/dashboard/workspace-layout";

export const metadata = { title: "Access Tokens · Kozar" };

export default async function TokensPage() {
  await auth.protect();
  return (
    <WorkspaceLayout
      active="/dashboard/tokens"
      description="Manage existing API keys. The MCP gateway requires OAuth."
    >
      <TokensPanel />
    </WorkspaceLayout>
  );
}
