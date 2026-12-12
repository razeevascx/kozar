import { auth } from "@clerk/nextjs/server";
import { Suspense } from "react";
import { listConnections } from "@/lib/connections/store";
import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import {
  sections,
  WorkspaceLayout,
} from "@/components/dashboard/workspace-layout";
import { SetupState } from "@/components/dashboard/setup-state";
import { getSetupStatus } from "@/lib/config";

const descriptions = {
  "/dashboard/connections": "Add, authorize, and test remote MCP servers.",
  "/dashboard/library": "Browse tools from your connected servers.",
  "/dashboard/gateway": "Copy your gateway URL and configure your AI clients.",
  "/dashboard/tokens":
    "Create and revoke tokens for clients that use bearer authentication.",
};

export const metadata = { title: "Overview · Kozar" };

export default async function DashboardPage() {
  const setup = getSetupStatus();
  if (!setup.ready) return <SetupState missing={setup.missing} />;
  const { userId } = await auth.protect();
  return (
    <WorkspaceLayout
      active="/dashboard"
      description="Your servers, tools and client access at a glance."
    >
      <Suspense
        fallback={
          <div
            className="h-32 rounded-2xl bg-muted motion-safe:animate-pulse"
            role="status"
            aria-label="Loading server totals"
          />
        }
      >
        <ServerSummary userId={userId} />
      </Suspense>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {sections.map(({ href, label, icon }) =>
          href === "/dashboard" ? null : (
            <Link
              key={href}
              href={href}
              className="group flex items-start gap-4 rounded-2xl border border-border bg-card p-5 transition-colors hover:border-foreground/40 sm:p-7"
            >
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-muted">
                <Icon name={icon} width={21} height={21} />
              </span>
              <div>
                <h2 className="text-lg font-semibold tracking-tight">
                  {label}
                </h2>
                <p className="mt-1 max-w-sm text-sm leading-6 text-muted-foreground">
                  {descriptions[href]}
                </p>
              </div>
              <Icon
                name="arrow"
                className="mt-1 ml-auto shrink-0 text-muted-foreground group-hover:text-foreground"
              />
            </Link>
          ),
        )}
      </div>
    </WorkspaceLayout>
  );
}

async function ServerSummary({ userId }: { userId: string }) {
  const servers = await listConnections(userId);
  if (!servers.length)
    return (
      <div className="flex flex-wrap items-center justify-between gap-5 rounded-2xl bg-zinc-950 p-7 text-white dark:border dark:border-border">
        <div>
          <h2 className="text-xl font-semibold">
            Connect your first MCP server
          </h2>
          <p className="mt-1 text-sm text-zinc-400">
            Start with a remote server URL, then authorize access to its tools.
          </p>
        </div>
        <Link
          href="/dashboard/connections"
          className="rounded-full bg-white px-5 py-3 font-medium text-zinc-950 hover:bg-zinc-200"
        >
          Set up connections
        </Link>
      </div>
    );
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
    <dl className="grid grid-cols-3 divide-x divide-border rounded-2xl border border-border bg-card py-6">
      {stats.map(([label, value]) => (
        <div
          key={label}
          className="flex flex-col-reverse justify-end gap-1 px-3 sm:px-8"
        >
          <dt className="text-xs text-muted-foreground sm:text-sm">{label}</dt>
          <dd className="text-3xl font-semibold tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
