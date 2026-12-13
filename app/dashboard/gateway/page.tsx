import { auth } from "@clerk/nextjs/server";
import { getGatewayUrl } from "@/lib/mcp/gateway-url";
import { TokensPanel } from "@/components/dashboard/tokens-panel";
import { GatewayPanel } from "@/components/dashboard/gateway-panel";

export const metadata = { title: "Gateway · Kozar" };

export default async function GatewayPage() {
  await auth.protect();
  const gatewayUrl = await getGatewayUrl();
  return (
    <div className="space-y-6">
      <GatewayPanel gatewayUrl={gatewayUrl} />
      <TokensPanel />
    </div>
  );
}
