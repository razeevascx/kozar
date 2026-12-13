import { Suspense } from "react";
import { tokenOverview } from "@/lib/auth/token-overview";
import { auth } from "@clerk/nextjs/server";
import { getGatewayUrl } from "@/lib/mcp/gateway-url";
import { TokensPanel } from "@/components/dashboard/tokens-panel";
import { GatewayPanel } from "@/components/dashboard/gateway-panel";

export const metadata = { title: "Gateway · Kozar" };

export default async function GatewayPage() {
  const { userId } = await auth.protect();
  const gatewayUrl = await getGatewayUrl();
  return (
    <div className="space-y-6">
      <GatewayPanel gatewayUrl={gatewayUrl} />
      <Suspense
        fallback={
          <output className="block rounded-2xl border border-border bg-card p-6 text-sm text-muted-foreground">
            Loading tokens…
          </output>
        }
      >
        <TokenList userId={userId} />
      </Suspense>
    </div>
  );
}

async function TokenList({ userId }: Readonly<{ userId: string }>) {
  const overview = await tokenOverview(userId).catch(() => null);
  return <TokensPanel overview={overview} />;
}
