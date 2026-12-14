import { cardDelay } from "@/components/ui/entry";
import { TokensPanel } from "@/components/dashboard/tokens-panel";
import { getGatewayUrl } from "@/lib/mcp/gateway-url";
import { tokenOverview } from "@/lib/auth/token-overview";
import { ClientAccess } from "@/components/dashboard/client-access";
import { serverChoices } from "@/lib/auth/client-permissions";
import { Suspense } from "react";
import { auth } from "@clerk/nextjs/server";
import { AgentCatalog } from "./agent-catalog";
import { MotionCard } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { listAgents } from "@/lib/agents/store";

export const metadata = { title: "Agents · Kozar" };

const timestamp = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "UTC",
});

export default async function AgentsPage() {
  const { userId } = await auth.protect();
  const gatewayUrl = await getGatewayUrl();

  return (
    <>
      <AgentCatalog url={gatewayUrl}>
        <Suspense fallback={<output>Loading tokens…</output>}>
          <TokenList userId={userId} />
        </Suspense>
      </AgentCatalog>
      <Suspense fallback={<AgentListSkeleton />}>
        <AgentList userId={userId} />
      </Suspense>
    </>
  );
}

function AgentHeader({ count }: Readonly<{ count?: number }>) {
  return (
    <h2 className="mt-10 mb-5 text-lg font-semibold">
      Client access and activity
      {count !== undefined && (
        <span className="ml-2 rounded-md bg-muted px-2 py-1 text-xs tabular-nums">
          {count}
        </span>
      )}
    </h2>
  );
}

function AgentListSkeleton() {
  return (
    <>
      <AgentHeader />
      <MotionCard
        aria-live="polite"
        aria-label="Loading clients"
        className="h-60 p-5"
      >
        <div className="h-11 w-44 rounded-md bg-muted motion-safe:animate-pulse" />
        <div className="mt-6 h-28 rounded-md bg-muted motion-safe:animate-pulse" />
      </MotionCard>
    </>
  );
}

async function AgentList({ userId }: Readonly<{ userId: string }>) {
  const [agents, servers] = await Promise.all([
    listAgents(userId),
    serverChoices(userId),
  ]);

  return (
    <>
      <AgentHeader count={agents.length} />
      {agents.length === 0 ? (
        <MotionCard className="flex flex-col items-center gap-3 px-5 py-16 text-center">
          <Icon name="agents" width={32} height={32} />
          <h3 className="text-lg font-semibold">No client activity yet</h3>
          <p className="max-w-md text-sm leading-6 text-muted-foreground">
            Add your gateway URL to an MCP client and sign in. Already
            connected? Refresh the tool list in your client, then reload this
            page.
          </p>
        </MotionCard>
      ) : (
        <>
          <div
            data-collection=""
            className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,23rem),1fr))] gap-5"
          >
            {agents.map((agent, index) => (
              <MotionCard key={agent.clientId} entryDelay={cardDelay(index)}>
                <header className="flex items-center gap-3 p-5">
                  <span className="grid size-11 shrink-0 place-items-center rounded-md bg-muted">
                    <Icon name="agents" width={22} height={22} />
                  </span>
                  <div className="min-w-0 wrap-anywhere">
                    <h3 className="font-semibold">{agent.name}</h3>
                    <p className="text-sm text-muted-foreground">
                      {agent.token ? "Gateway token" : "OAuth"}
                      {agent.version ? ` · Version ${agent.version}` : null}
                    </p>
                  </div>
                </header>
                {!agent.token && (
                  <ClientAccess
                    clientId={agent.clientId}
                    initial={agent.permissions}
                    servers={servers}
                  />
                )}
                <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-3 border-t-2 border-border p-5 text-sm tabular-nums [&_dd]:text-right [&_dd]:wrap-anywhere [&_dt]:text-muted-foreground">
                  <dt>Last seen</dt>
                  <dd>
                    {agent.requests
                      ? timestamp.format(agent.lastSeen) + " UTC"
                      : "Awaiting connection"}
                  </dd>
                  <dt>First seen</dt>
                  <dd>
                    {agent.requests
                      ? timestamp.format(agent.firstSeen) + " UTC"
                      : "—"}
                  </dd>
                  <dt>Requests</dt>
                  <dd>{agent.requests.toLocaleString("en-GB")}</dd>
                  <dt>{agent.token ? "Token ID" : "Client ID"}</dt>
                  <dd className="font-mono text-xs">
                    {agent.clientId.replace(/^token:/, "")}
                  </dd>
                </dl>
              </MotionCard>
            ))}
          </div>
          <p className="mt-5 text-sm text-muted-foreground">
            Each card represents one OAuth client or gateway token. Past
            activity can remain visible after a client disconnects or loses
            access.
          </p>
        </>
      )}
    </>
  );
}

async function TokenList({ userId }: Readonly<{ userId: string }>) {
  const overview = await tokenOverview(userId).catch(() => null);
  return <TokensPanel overview={overview} />;
}
