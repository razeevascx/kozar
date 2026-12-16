"use client";
import { useEffect, useState, type ReactNode } from "react";
import { ServerIcon } from "./server-icon";
import { ToolList, ToolToggle } from "./connection-tools";
import { MotionCard } from "@/components/ui/card";
import type { LocalServer } from "@/lib/connections/local";
import { apiRequest } from "./api";

export function useCliServers() {
  const [servers, setServers] = useState<LocalServer[] | null>();
  useEffect(() => {
    const controller = new AbortController();
    function refresh() {
      void load();
    }
    async function load() {
      if (document.hidden) return;
      try {
        const data = await apiRequest<LocalServer[]>("/mcp/local", {
          signal: controller.signal,
          cache: "no-store",
        });
        if (!controller.signal.aborted) setServers(data);
      } catch {
        if (!controller.signal.aborted) setServers(null);
      }
    }
    refresh();
    const timer = setInterval(refresh, 30000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      controller.abort();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  return {
    local: servers
      ? servers.filter((s) => s.transport !== remoteHttp)
      : servers,
    remote: servers?.filter((s) => s.transport === remoteHttp) ?? [],
  };
}

const remoteHttp = "remote-http";
const transportLabels = {
  [remoteHttp]: "Remote HTTP · CLI",
  stdio: "Local MCP · stdio",
  http: "Local MCP · HTTP",
};

export function CliCards({ servers }: { servers: LocalServer[] }) {
  return servers.map((server) => <CliCard key={server.id} server={server} />);
}

function CliCard({ server }: Readonly<{ server: LocalServer }>) {
  const { name, transport, online, seenAt, tools, toolsUnavailable } = server;
  const [expanded, setExpanded] = useState(false);
  const label = toolsUnavailable ? "Tools unavailable" : "Show tools";
  return (
    <MotionCard>
      <div className="flex items-center gap-3 p-4">
        <ServerIcon name={name} local={transport !== remoteHttp} />
        <div className="min-w-0 flex-1 space-y-1">
          <h3 className="truncate font-semibold" title={name}>
            {name}
          </h3>
          <span className="rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground">
            {transportLabels[transport]}
          </span>
        </div>
        <span
          data-online={online}
          className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2 py-1 text-xs font-medium text-muted-foreground data-[online=true]:bg-emerald-500/10 data-[online=true]:text-emerald-800 dark:data-[online=true]:text-emerald-400"
        >
          <span className="status-dot" />
          {online ? "CLI online" : "CLI offline"}
        </span>
      </div>
      <ToolToggle
        count={tools?.length}
        label={tools ? undefined : label}
        expanded={expanded}
        onToggle={() => setExpanded(!expanded)}
      />
      {expanded ? (
        <div className="border-t border-border pt-4 text-sm">
          {server.clientTools === true && (
            <p className="px-5 pb-3 text-xs text-muted-foreground">
              Tool names reported by your AI client. The CLI may need separate
              access.
            </p>
          )}
          {tools && tools.length > 0 ? (
            <ToolList tools={tools.map((tool) => ({ name: tool }))} />
          ) : null}
          {tools?.length === 0 && (
            <p className="px-5 pb-4 text-muted-foreground">
              This server has no tools.
            </p>
          )}
          {!tools && (
            <div className="space-y-2 px-5 pb-4">
              <p>
                {toolsUnavailable
                  ? "Couldn’t read tools. Check that the server is running and signed in, then retry."
                  : "Run this on the computer where you saved the server to load its tool names."}
              </p>
              <code className="text-xs wrap-anywhere">
                kozar mcp sync tools --server {name}
              </code>
            </div>
          )}
        </div>
      ) : null}
      <p className="border-t border-border px-4 py-3 text-xs text-muted-foreground">
        Last synced{" "}
        <time dateTime={seenAt}>{new Date(seenAt).toLocaleString()}</time>
      </p>
    </MotionCard>
  );
}

export function LocalServers({
  local,
}: Readonly<{ local: LocalServer[] | null | undefined }>) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">Local servers</h2>
      {local === undefined && (
        <div
          className="rounded h-4 w-36 bg-muted motion-safe:animate-pulse"
          aria-label="Loading local servers"
        />
      )}
      {local === null && (
        <p role="alert" className="text-sm text-muted-foreground">
          Could not load servers from the CLI.
        </p>
      )}
      {local?.length === 0 && (
        <p className="text-sm text-muted-foreground">No local servers yet.</p>
      )}
      {local && local.length > 0 ? (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,22rem),28rem))] items-start gap-5">
          <CliCards servers={local} />
        </div>
      ) : null}
    </section>
  );
}

export function OverviewServers({
  children,
}: Readonly<{ children: ReactNode }>) {
  const { local, remote } = useCliServers();
  return (
    <>
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Remote servers</h2>
        {children}
        {remote.length > 0 && (
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,22rem),28rem))] items-start gap-5">
            <CliCards servers={remote} />
          </div>
        )}
      </section>
      <LocalServers local={local} />
    </>
  );
}
