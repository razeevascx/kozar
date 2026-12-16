"use client";
import { useEffect, useState } from "react";
import { Terminal } from "lucide-react";
import { MotionCard } from "@/components/ui/card";
import type { LocalServer } from "@/lib/connections/local";
import { apiRequest } from "./api";

function useLocalServers() {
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
  return servers;
}

function LocalCards({ servers }: { servers: LocalServer[] }) {
  return servers.map(({ id, name, transport, online, seenAt }) => (
    <MotionCard key={id}>
      <div className="flex items-center gap-3 p-4">
        <span className="grid size-10 shrink-0 place-items-center rounded-md border-2 border-border bg-muted">
          <Terminal size={19} aria-hidden />
        </span>
        <div className="min-w-0 flex-1 space-y-1">
          <h3 className="truncate font-semibold" title={name}>
            {name}
          </h3>
          <span className="rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground">
            Local MCP · {transport === "stdio" ? "stdio" : "HTTP"}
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
      <p className="border-t-2 border-border px-4 py-3 text-xs text-muted-foreground">
        Last synced{" "}
        <time dateTime={seenAt}>{new Date(seenAt).toLocaleString()}</time>
      </p>
    </MotionCard>
  ));
}

export function LocalServers() {
  const servers = useLocalServers();

  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">Local servers</h2>
      {servers === undefined && (
        <div
          className="rounded h-4 w-36 bg-muted motion-safe:animate-pulse"
          aria-label="Loading local servers"
        />
      )}
      {servers === null && (
        <p role="alert" className="text-sm text-muted-foreground">
          Could not load local servers.
        </p>
      )}
      {servers?.length === 0 && (
        <p className="text-sm text-muted-foreground">No local servers yet.</p>
      )}
      {servers && servers.length > 0 ? (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,22rem),28rem))] items-start gap-5">
          <LocalCards servers={servers} />
        </div>
      ) : null}
    </section>
  );
}
