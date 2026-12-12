import { auth } from "@clerk/nextjs/server";
import { headers } from "next/headers";
import { GatewayPanel } from "@/components/dashboard/gateway-panel";
import { WorkspaceLayout } from "@/components/dashboard/workspace-layout";

export const metadata = { title: "Gateway · Kozar" };

export default async function GatewayPage() {
  await auth.protect();
  const requestHeaders = await headers();
  const baseUrl =
    process.env.APP_URL ||
    `${requestHeaders.get("x-forwarded-proto") || "http"}://${requestHeaders.get("host") || "localhost:3000"}`;
  return (
    <WorkspaceLayout
      active="/dashboard/gateway"
      description="Connect AI clients to Kozar with one endpoint."
    >
      <GatewayPanel gatewayUrl={`${baseUrl.replace(/\/$/, "")}/api/mcp`} />
    </WorkspaceLayout>
  );
}
