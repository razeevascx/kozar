import { auth } from "@clerk/nextjs/server";
import { headers } from "next/headers";
import { GatewayPanel } from "@/components/dashboard/gateway-panel";
import { WorkspaceLayout } from "@/components/dashboard/workspace-layout";

export default async function GatewayPage() {
  await auth.protect();
  const requestHeaders = await headers();
  const baseUrl = process.env.APP_URL || `${requestHeaders.get("x-forwarded-proto") || "http"}://${requestHeaders.get("host") || "localhost:3000"}`;
  return <WorkspaceLayout active="/dashboard/gateway" title="Gateway"><main className="dashboard-main"><div className="dashboard-heading"><div><span className="eyebrow">DOWNSTREAM CLIENTS</span><h1>Your gateway</h1><p>Connect AI clients to Kozar with one endpoint.</p></div></div><GatewayPanel gatewayUrl={`${baseUrl.replace(/\/$/, "")}/api/mcp`} /></main></WorkspaceLayout>;
}
