import { auth } from "@clerk/nextjs/server";
import { Suspense } from "react";
import { listConnections } from "@/lib/connections/store";
import Link from "next/link";
import { ServerActions } from "@/components/dashboard/add-server";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export const metadata = { title: "Overview · Kozar" };

export default async function DashboardPage() {
  const { userId } = await auth.protect();
  return (
    <Suspense
      fallback={
        <output
          className="block h-32 rounded-2xl bg-muted motion-safe:animate-pulse"
          aria-label="Loading server totals"
        />
      }
    >
      <ServerSummary userId={userId} />
    </Suspense>
  );
}

async function ServerSummary({ userId }: Readonly<{ userId: string }>) {
  const servers = await listConnections(userId);
  if (!servers.length)
    return (
      <Card className="space-y-4 p-6">
        <h2 className="text-xl font-semibold">Connect your first app</h2>
        <p className="max-w-xl text-sm leading-6 text-muted-foreground">
          Choose an app, then link your AI assistant to use its tools. You can
          also add a custom MCP server if you have its URL.
        </p>
        <ServerActions />
      </Card>
    );
  const pending = servers.filter((server) => server.status !== "connected");
  const connected = servers.filter((server) => server.status === "connected");
  const stats = [
    ["Saved servers", servers.length],
    ["Connected", connected.length],
    [
      "Tools at last test",
      connected.reduce((sum, server) => sum + server.toolCount, 0),
    ],
  ];
  return (
    <div className="space-y-5">
      <dl className="grid grid-cols-3 divide-x divide-border rounded-2xl border border-border bg-card py-6">
        {stats.map(([label, value]) => (
          <div
            key={label}
            className="flex flex-col-reverse justify-end gap-1 px-3 sm:px-8"
          >
            <dt className="text-xs text-muted-foreground sm:text-sm">
              {label}
            </dt>
            <dd className="text-3xl font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      {pending.length > 0 && (
        <Card>
          <h2 className="p-5 text-lg font-semibold">Needs attention</h2>
          {pending.map(({ id, name, status, authType }) => {
            let actionLabel = "Test connection";
            if (status === "authorization_required") {
              actionLabel =
                authType === "oauth" ? "Authorize" : "Review credentials";
            } else if (status === "error") {
              actionLabel = "Review error";
            }
            return (
              <Link
                key={id}
                href={`/dashboard/connections#server-${id}`}
                className="flex flex-wrap items-center justify-between gap-2 border-t border-border p-5 text-sm hover:bg-muted"
              >
                <span className="font-medium wrap-anywhere">{name}</span>
                <span>{actionLabel} →</span>
              </Link>
            );
          })}
        </Card>
      )}
      {connected.length > 0 && (
        <Card className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <h2 className="text-lg font-semibold">Use your tools</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Choose an agent for setup instructions or copy your gateway URL.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button href="/dashboard/agents">View agents</Button>
            <Button variant="secondary" href="/dashboard/gateway">
              Open gateway
            </Button>
          </div>
        </Card>
      )}
      <Button variant="secondary" href="/dashboard/connections">
        Manage servers
      </Button>
    </div>
  );
}
