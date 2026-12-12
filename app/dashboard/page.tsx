import { auth } from "@clerk/nextjs/server";
import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { sections, WorkspaceLayout } from "@/components/dashboard/workspace-layout";
import { SetupState } from "@/components/dashboard/setup-state";
import { getSetupStatus } from "@/lib/config";

const descriptions = {
  "/dashboard/connections": "Add, authorize, and test remote MCP servers.",
  "/dashboard/library": "Browse tools from your connected servers.",
  "/dashboard/gateway": "Copy your gateway URL and configure your AI clients.",
  "/dashboard/tokens": "Create and revoke tokens for clients that use bearer authentication.",
};

export default async function DashboardPage() {
  const setup = getSetupStatus();
  if (!setup.ready) return <SetupState missing={setup.missing} />;
  await auth.protect();
  return (
    <WorkspaceLayout active="/dashboard" title="Overview">
      <main className="dashboard-main">
        <div className="dashboard-heading">
          <div>
            <span className="eyebrow">Your AI workspace</span>
            <h1>Welcome to Kozar.</h1>
            <p>Manage your MCP connections and gateway from here.</p>
          </div>
        </div>
        <div className="overview-grid">
          {sections.map(({ href, label, icon }) => href === "/dashboard" ? null : (
            <Link className="overview-card" key={href} href={href}>
              <span className="section-icon"><Icon name={icon} /></span>
              <h2>{label}</h2>
              <p>{descriptions[href]}</p>
            </Link>
          ))}
        </div>
      </main>
    </WorkspaceLayout>
  );
}
