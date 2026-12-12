import { auth } from "@clerk/nextjs/server";
import { TokensPanel } from "@/components/dashboard/tokens-panel";
import { WorkspaceLayout } from "@/components/dashboard/workspace-layout";

export default async function TokensPage() {
  await auth.protect();
  return <WorkspaceLayout active="/dashboard/tokens" title="Access tokens"><main className="dashboard-main"><div className="dashboard-heading"><div><span className="eyebrow">CLIENT CREDENTIALS</span><h1>Access tokens</h1><p>Issue and revoke bearer tokens for your AI clients.</p></div></div><TokensPanel /></main></WorkspaceLayout>;
}
