"use client";
import { callbackErrors } from "@/lib/mcp/oauth-result";
import { errorStyle } from "./styles";
import { createElement, useEffect, useRef, useState } from "react";
import type { PublicConnection } from "@/lib/connections/types";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { ChevronDown, ScrollText, Server } from "lucide-react";
import { ConnectionMenu, type Action, type CardMode } from "./connection-menu";
import { categories } from "@/lib/apps/catalog";
import { logos } from "@/components/apps/logos";
import { ConnectionTools } from "./connection-tools";
import { ServerActions } from "./add-server";
import { toast } from "@/components/hangry-ui/components/toast-store";
import { useRouter, useSearchParams } from "next/navigation";
import { OAuthClientSettings } from "./oauth-client-settings";
import { apiRequest, startOAuth, checkServer, errorMessage } from "./api";

const statusLabels = {
  untested: "Not tested",
  connected: "Connected",
  error: "Connection failed",
  authorization_required: "Authorization needed",
};

export function ConnectionsPanel({
  initial,
}: Readonly<{ initial: PublicConnection[] | null }>) {
  const router = useRouter();
  const [connections, setConnections] = useState(initial);
  const params = useSearchParams();
  const pendingId =
    params.get("oauth") === "pending" ? params.get("server") : null;
  const finishing = useRef(false);
  const [previous, setPrevious] = useState(initial);
  if (previous !== initial) {
    setPrevious(initial);
    setConnections(initial);
  }

  useEffect(() => {
    const url = new URL(window.location.href);
    const result = url.searchParams.get("oauth");
    if (!result) return;
    function clearResult() {
      const current = new URL(window.location.href);
      if (current.pathname !== url.pathname || current.search !== url.search)
        return;
      current.searchParams.delete("oauth");
      current.searchParams.delete("server");
      window.history.replaceState(null, "", current);
    }
    if (result === "pending") {
      if (finishing.current) return;
      finishing.current = true;
      void apiRequest<{ connection: PublicConnection }>("/mcp/oauth/callback", {
        method: "POST",
      })
        .then(({ connection }) => {
          setConnections(
            (items) =>
              items?.map((item) =>
                item.id === connection.id ? connection : item,
              ) ?? null,
          );
          if (connection.status === "connected")
            toast.success("Server authorized and connected.");
          else toast.error(callbackErrors.test_failed);
        })
        .catch((cause) => toast.error(errorMessage(cause)))
        .finally(() => {
          clearResult();
          finishing.current = false;
          router.refresh();
        });
      return;
    }
    clearResult();
    if (Object.hasOwn(callbackErrors, result))
      toast.error(callbackErrors[result as keyof typeof callbackErrors]);
  }, [router]);

  function added(connection: PublicConnection) {
    setConnections((items) => [connection, ...(items ?? [])]);
    window.history.replaceState(null, "", `#server-${connection.id}`);
  }

  function handleConnectionChange(
    id: string,
    updated: PublicConnection | null,
  ) {
    router.refresh();
    setConnections((items) => {
      if (!items) return items;
      return updated
        ? items.map((item) => (item.id === id ? updated : item))
        : items.filter((item) => item.id !== id);
    });
  }

  if (!connections) {
    return (
      <section id="connections" className="space-y-5">
        <div role="alert" className={errorStyle}>
          Could not load connections.
          <Button variant="ghost" onClick={() => router.refresh()}>
            Retry
          </Button>
        </div>
      </section>
    );
  }

  if (connections.length === 0) {
    return (
      <section id="connections" className="space-y-5">
        <Card className="flex flex-col items-center gap-3 px-5 py-16 text-center text-sm text-muted-foreground [&_h3]:text-lg [&_h3]:font-semibold [&_h3]:text-foreground">
          <span className="mb-2 grid size-14 place-items-center rounded-md border border-border bg-muted text-foreground">
            <Icon name="server" width="26" height="26" />
          </span>
          <h3>Connect your first server</h3>
          <p>Make its tools available to your AI clients.</p>
          <ServerActions onAdded={added} />
        </Card>
      </section>
    );
  }

  return (
    <section id="connections" className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {connections.some((server) => server.status === "connected") ? (
          <Button href="/dashboard/agents" variant="secondary">
            Connect an agent →
          </Button>
        ) : (
          <h2 className="text-lg font-semibold">Finish setup</h2>
        )}
        <ServerActions onAdded={added} />
      </div>
      <div
        data-collection=""
        className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,22rem),28rem))] items-start justify-start gap-5"
      >
        {connections.map((connection) => (
          <ConnectionCard
            key={connection.id}
            authorizing={pendingId === connection.id}
            connection={connection}
            onChange={(updated) =>
              handleConnectionChange(connection.id, updated)
            }
          />
        ))}
      </div>
    </section>
  );
}

const appIcons = new Map(
  categories.flatMap(({ apps }) =>
    apps.map((app) => [new URL(app.url).href, logos[app.logo]] as const),
  ),
);

function ConnectionAction({
  connection: { authType, status },
  disabled,
  action,
}: Readonly<{
  connection: PublicConnection;
  disabled: boolean;
  action: (kind: Action) => Promise<void>;
}>) {
  if (authType === "oauth") {
    const requiresAuth = status === "authorization_required";
    return (
      <Button
        variant={requiresAuth ? "primary" : "secondary"}
        disabled={disabled}
        onClick={() => void action("authorize")}
      >
        {requiresAuth ? "Authorize" : "Reauthorize"}
      </Button>
    );
  }
  if (status === "connected") return null;
  return (
    <Button disabled={disabled} onClick={() => void action("test")}>
      Test connection
    </Button>
  );
}

function ConnectionCard({
  authorizing,
  connection,
  onChange,
}: Readonly<{
  authorizing: boolean;
  connection: PublicConnection;
  onChange: (updated: PublicConnection | null) => void;
}>) {
  const [actionInProgress, setActionInProgress] = useState<Action | null>(null);
  const busy = authorizing ? "authorize" : actionInProgress;
  const [error, setError] = useState<{ kind: Action; message: string } | null>(
    null,
  );
  const [mode, setMode] = useState<CardMode>("actions");
  const { id, status, lastError } = connection;
  function show(next: CardMode) {
    setError(null);
    setMode(next);
  }

  useConnectionFocus(id);

  async function action(kind: Action) {
    if (kind !== "remove") setMode("actions");
    setActionInProgress(kind);
    setError(null);
    try {
      if (kind === "authorize") {
        await startOAuth(id);
        return;
      }
      if (kind === "remove") {
        await apiRequest(`/mcp/connections/${id}`, { method: "DELETE" });
        toast.success(`${connection.name} removed.`);
        onChange(null);
      } else {
        const updated = await checkServer(id);
        if (updated.status === "connected")
          toast.success(`${connection.name} connected.`);
        onChange(updated);
      }
    } catch (cause) {
      setError({ kind, message: errorMessage(cause) });
    }
    setActionInProgress(null);
  }

  return (
    <Card
      id={`server-${id}`}
      tabIndex={-1}
      aria-labelledby={`server-name-${id}`}
      aria-busy={!!busy}
      className="flex min-h-32 w-full max-w-md scroll-mt-5 flex-col wrap-anywhere target:ring-2 target:ring-foreground/30"
    >
      <ConnectionSummary
        connection={connection}
        busy={busy}
        mode={mode}
        show={show}
        action={action}
      />
      {mode === "actions" && !error && (
        <div className="flex flex-wrap items-center gap-2 border-t border-border px-4 py-3">
          <Button variant="secondary" href={`/dashboard/connections/${id}/logs`}>
            <ScrollText size={16} aria-hidden="true" />
            Logs
          </Button>
          <ConnectionAction connection={connection} disabled={!!busy} action={action} />
        </div>
      )}
      {error ? (
        <div role="alert" className={errorStyle}>
          {error.message}
          {error.kind !== "remove" && (
            <Button variant="ghost" onClick={() => void action(error.kind)}>
              Retry
            </Button>
          )}
        </div>
      ) : (
        lastError &&
        !busy &&
        mode === "actions" && (
          <p className="px-5 pb-4 text-sm text-amber-800 dark:text-amber-300">
            {lastError}
          </p>
        )
      )}
      {mode === "tools" && status === "connected" && (
        <ConnectionTools key={connection.lastTestedAt} id={id} />
      )}
      {mode === "details" && (
        <ConnectionDetails
          connection={connection}
          close={() => show("actions")}
        />
      )}
      {mode === "settings" && (
        <OAuthClientSettings
          connectionId={id}
          onSaved={async () =>
            onChange({
              ...connection,
              status: "authorization_required",
              toolCount: 0,
              lastError: null,
            })
          }
          onCancel={() => show("actions")}
        />
      )}
      {mode === "confirm" && (
        <div className="flex flex-wrap items-center gap-2 border-t border-border px-4 py-3 [&_button]:px-3">
          <span className="w-full text-sm font-medium">
            Remove this connection?
          </span>
          <Button
            variant="ghost"
            className="ml-auto"
            onClick={() => show("actions")}
            disabled={!!busy}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={() => void action("remove")}
            disabled={!!busy}
          >
            {busy === "remove" ? "Removing…" : "Remove"}
          </Button>
        </div>
      )}
    </Card>
  );
}

function ConnectionSummary({
  connection,
  busy,
  mode,
  show,
  action,
}: Readonly<{
  connection: PublicConnection;
  busy: Action | null;
  mode: CardMode;
  show: (mode: CardMode) => void;
  action: (kind: Action) => void;
}>) {
  const { id, status, toolCount } = connection;
  const Mark = appIcons.get(URL.parse(connection.url)?.href ?? "");
  const label = busy
    ? { authorize: "Connecting…", test: "Testing…", remove: "Removing…" }[busy]
    : statusLabels[status];
  return (
    <div className="flex items-center gap-3 p-4">
      <span className="grid size-10 shrink-0 place-items-center rounded-md border border-border bg-white text-zinc-800">
        {Mark ? (
          createElement(Mark, { className: "size-6", "aria-hidden": true })
        ) : (
          <Server size={19} aria-hidden="true" />
        )}
      </span>
      <div className="min-w-0 flex-1">
        <h3 id={`server-name-${id}`} className="font-semibold">
          {connection.name}
        </h3>
        <div className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
          <output
            data-status={status}
            className="inline-flex items-center gap-1.5 data-[status=connected]:text-emerald-700 data-[status=error]:text-red-600 dark:data-[status=connected]:text-emerald-400 dark:data-[status=error]:text-red-400"
          >
            <span className="status-dot" />
            {label}
          </output>
          {status === "connected" && (
            <>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                className="inline-flex items-center gap-1 py-1 hover:text-foreground"
                aria-expanded={mode === "tools"}
                disabled={!!busy}
                onClick={() => show(mode === "tools" ? "actions" : "tools")}
              >
                {toolCount} {toolCount === 1 ? "tool" : "tools"}{" "}
                <ChevronDown
                  size={13}
                  className={mode === "tools" ? "rotate-180" : ""}
                />
              </button>
            </>
          )}
        </div>
      </div>
      <ConnectionMenu
        connection={connection}
        disabled={!!busy}
        onMode={show}
        onAction={action}
      />
    </div>
  );
}

function ConnectionDetails({
  connection,
  close,
}: Readonly<{ connection: PublicConnection; close: () => void }>) {
  const { authType } = connection;
  return (
    <div className="border-t border-border p-4 text-sm">
      <dl className="space-y-3 [&_dt]:text-xs [&_dt]:text-muted-foreground">
        <div>
          <dt>Server URL</dt>
          <dd>{connection.url}</dd>
        </div>
        <div>
          <dt>Authentication</dt>
          <dd>
            {{ api_key: "API key", oauth: "OAuth", none: "Public" }[authType]}
          </dd>
        </div>
        <div>
          <dt>Tool prefix</dt>
          <dd>
            <code>{connection.slug}_</code>
          </dd>
        </div>
      </dl>
      <Button variant="ghost" className="mt-2" onClick={close}>
        Close
      </Button>
    </div>
  );
}

function useConnectionFocus(id: string) {
  useEffect(() => {
    const card = document.getElementById(`server-${id}`);
    // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler -- syncs DOM focus with URL hash on mount
    if (window.location.hash === `#server-${id}` && card) {
      card.focus({ preventScroll: true });
      card.scrollIntoView({ block: "nearest" });
    }
  }, [id]);
}
