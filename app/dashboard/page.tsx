import { LocalServers } from "@/components/dashboard/local-servers";
import * as motion from "motion/react-client";
import { entry } from "@/components/ui/entry";
import { auth } from "@clerk/nextjs/server";
import { Suspense } from "react";
import { listConnections } from "@/lib/connections/store";
import Link from "next/link";
import { Boxes, Cable, Server, ArrowUpRight } from "lucide-react";
import { ServerActions } from "@/components/dashboard/add-server";
import { Button } from "@/components/hangry-ui/components/button";
import { MotionCard } from "@/components/ui/card";

export const metadata = { title: "Overview · Kozar" };

export default async function DashboardPage() {
  const { userId } = await auth.protect();
  return (
    <Suspense
      fallback={
        <output
          className="block h-32 rounded-md bg-muted motion-safe:animate-pulse"
          aria-label="Loading server totals"
        />
      }
    >
      <div className="space-y-5">
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Remote servers</h2>
          <ServerSummary userId={userId} />
        </section>
        <LocalServers />
      </div>
    </Suspense>
  );
}

async function ServerSummary({ userId }: Readonly<{ userId: string }>) {
  const servers = await listConnections(userId);
  if (!servers.length)
    return (
      <MotionCard className="space-y-4 p-6">
        <h2 className="text-xl font-semibold">Connect a remote app</h2>
        <p className="max-w-xl text-sm leading-6 text-muted-foreground">
          Choose an app, then link your AI assistant to use its tools. You can
          also add a custom MCP server if you have its URL.
        </p>
        <ServerActions />
      </MotionCard>
    );
  const pending = servers.filter((server) => server.status !== "connected");
  const connected = servers.filter((server) => server.status === "connected");
  const stats = [
    { label: "Saved servers", value: servers.length, Icon: Server },
    { label: "Connected", value: connected.length, Icon: Cable },
    {
      label: "Tools at last test",
      value: connected.reduce((sum, server) => sum + server.toolCount, 0),
      Icon: Boxes,
    },
  ];
  return (
    <div className="space-y-5">
      <motion.dl
        {...entry()}
        data-summary=""
        className="grid grid-cols-3 divide-x divide-border rounded-md py-6 card-surface"
      >
        {stats.map(({ label, value, Icon }) => (
          <div
            key={label}
            className="flex flex-col-reverse justify-end gap-1 px-3 sm:px-8"
          >
            <dt className="flex items-center gap-2 text-xs text-muted-foreground sm:text-sm">
              <Icon size={16} className="hidden text-accent sm:block" />
              {label}
            </dt>
            <dd className="text-3xl font-medium tracking-tight tabular-nums sm:text-4xl">
              {value}
            </dd>
          </div>
        ))}
      </motion.dl>
      {pending.length > 0 && (
        <MotionCard>
          <h2 className="p-5 text-lg font-semibold">Needs attention</h2>
          <div data-server-rows="">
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
                  className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-border p-5 text-sm hover:bg-muted"
                >
                  <span className="font-medium wrap-anywhere">{name}</span>
                  <span>{actionLabel} →</span>
                </Link>
              );
            })}
          </div>
        </MotionCard>
      )}
      {connected.length > 0 && (
        <MotionCard className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <h2 className="text-lg font-semibold">Use your tools</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Choose an agent for setup instructions or open Custom AI for your
              gateway URL and tokens.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button href="/dashboard/agents">View agents</Button>
          </div>
        </MotionCard>
      )}
      {connected.length ? (
        <MotionCard>
          <header className="flex flex-wrap items-center justify-between gap-3 p-5">
            <h2 className="text-lg font-semibold">Connected servers</h2>
            <Button href="/dashboard/connections">Manage servers</Button>
          </header>
          <div data-server-rows="">
            {connected.map(({ id, name, toolCount }) => (
              <Link
                key={id}
                href={`/dashboard/connections#server-${id}`}
                className="flex items-center gap-3 border-t-2 border-border px-5 py-4 hover:bg-muted"
              >
                <span className="status-dot text-emerald-600" />
                <span className="min-w-0 flex-1 truncate font-medium">
                  {name}
                </span>
                <span className="text-sm text-muted-foreground">
                  {toolCount} {toolCount === 1 ? "tool" : "tools"}
                </span>
                <ArrowUpRight size={16} />
              </Link>
            ))}
          </div>
        </MotionCard>
      ) : (
        <Button href="/dashboard/connections">Manage servers</Button>
      )}
    </div>
  );
}
