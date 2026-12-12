import { auth } from "@clerk/nextjs/server";
import { ConnectionsPanel } from "@/components/dashboard/connections-panel";
import { GatewayPanel } from "@/components/dashboard/gateway-panel";
import { TokensPanel } from "@/components/dashboard/tokens-panel";
import { WorkspaceLayout } from "@/components/dashboard/workspace-layout";
import { SetupState } from "@/components/dashboard/setup-state";
import { getSetupStatus } from "@/lib/config";

export default async function DashboardPage() {
  const setup = getSetupStatus();
  if (!setup.ready) return <SetupState missing={setup.missing} />;
  await auth.protect();
  return <WorkspaceLayout active="/dashboard" title="Overview"><main className="dashboard-main"><div className="dashboard-heading"><div><span className="eyebrow">YOUR AI WORKSPACE</span><h1>Welcome to Kozar.</h1><p>Manage your MCP connections and gateway from here.</p></div><span className="workspace-chip">Private workspace</span></div><div className="overview-grid"><a className="overview-card" href="/dashboard/connections"><span className="section-icon">01</span><h2>Connections</h2><p>Add, authorize, and test your remote MCP servers.</p><span className="overview-link">Manage connections →</span></a><a className="overview-card" href="/dashboard/gateway"><span className="section-icon">02</span><h2>Gateway</h2><p>Copy your endpoint and configure it in your AI clients.</p><span className="overview-link">Configure gateway →</span></a><a className="overview-card" href="/dashboard/tokens"><span className="section-icon">03</span><h2>Access tokens</h2><p>Create and revoke tokens for clients that need bearer auth.</p><span className="overview-link">Manage tokens →</span></a></div></main></WorkspaceLayout>;
}
