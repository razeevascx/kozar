"use client";
import { callbackErrors } from "@/lib/mcp/oauth-result";
import { errorStyle } from "./styles";
import { useEffect, useRef, useState } from "react";
import type { PublicConnection } from "@/lib/connections/types";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { ScrollText } from "lucide-react";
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
type Action = "authorize" | "test" | "remove";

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
          <span className="mb-2 grid size-14 place-items-center rounded-2xl border border-border bg-muted text-foreground">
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
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,23rem),1fr))] items-start gap-5">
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

type CardMode = "actions" | "settings" | "confirm";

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
  const { id, authType, status, lastError } = connection;

  useEffect(() => {
    const card = document.getElementById(`server-${id}`);
    // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler -- syncs DOM focus with URL hash on mount
    if (window.location.hash === `#server-${id}` && card) {
      card.focus({ preventScroll: true });
      card.scrollIntoView({ block: "nearest" });
    }
  }, [id]);

  async function action(kind: Action) {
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
      className="flex scroll-mt-5 flex-col wrap-anywhere target:ring-2 target:ring-foreground/30"
    >
      <div className="flex-1 space-y-5 p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-3">
          <span
            aria-hidden="true"
            className="grid size-10 place-items-center rounded-xl bg-muted font-semibold"
          >
            {connection.name.slice(0, 1).toUpperCase()}
          </span>
          <h3
            id={`server-name-${id}`}
            className="flex-auto text-base font-semibold"
          >
            {connection.name}
          </h3>
          <output
            data-status={status}
            className="inline-flex items-center gap-2 rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground data-[status=authorization_required]:bg-amber-500/10 data-[status=authorization_required]:text-amber-800 data-[status=connected]:bg-emerald-500/10 data-[status=connected]:text-emerald-700 data-[status=error]:bg-red-500/10 data-[status=error]:text-red-700 dark:data-[status=authorization_required]:text-amber-300 dark:data-[status=connected]:text-emerald-300 dark:data-[status=error]:text-red-300"
          >
            <span className="status-dot" />
            {authorizing ? "Connecting…" : statusLabels[status]}
          </output>
        </div>
        <p className="flex items-start gap-2 text-sm text-muted-foreground">
          <Icon name="link" className="mt-0.5 size-4 shrink-0" />
          {connection.url}
        </p>
        <dl className="flex flex-wrap justify-between gap-4 text-sm font-medium [&_dt]:mb-1 [&_dt]:text-xs [&_dt]:font-normal [&_dt]:text-muted-foreground">
          <div>
            <dt>Authentication</dt>
            <dd>
              {authType === "api_key" && "API key"}
              {authType === "oauth" && "OAuth"}
              {authType === "none" && "Public"}
            </dd>
          </div>
          <div>
            <dt>Tool prefix</dt>
            <dd>
              <code>{connection.slug}_</code>
            </dd>
          </div>
        </dl>
      </div>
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
      {!authorizing && status === "authorization_required" && (
        <p className="border-t border-border px-5 py-3 text-sm text-muted-foreground">
          {authType === "oauth"
            ? "Authorize this server to see its tools."
            : "Check the authentication method. To change credentials, add the server again."}
        </p>
      )}
      {status === "untested" && (
        <p className="border-t border-border px-5 py-3 text-sm text-muted-foreground">
          Test the connection to discover available tools.
        </p>
      )}
      {status === "connected" && (
        <ConnectionTools
          count={connection.toolCount}
          key={connection.lastTestedAt}
          id={id}
        />
      )}
      <ConnectionCardFooter
        connection={connection}
        busy={busy}
        mode={mode}
        setMode={setMode}
        setError={setError}
        onAction={action}
        onChange={onChange}
      />
    </Card>
  );
}

function ConnectionCardFooter({
  connection,
  busy,
  mode,
  setMode,
  setError,
  onAction,
  onChange,
}: Readonly<{
  connection: PublicConnection;
  busy: Action | null;
  mode: "actions" | "settings" | "confirm";
  setMode: (mode: "actions" | "settings" | "confirm") => void;
  setError: (error: { kind: Action; message: string } | null) => void;
  onAction: (kind: Action) => Promise<void>;
  onChange: (updated: PublicConnection | null) => void;
}>) {
  const { id, authType, status } = connection;

  if (mode === "settings") {
    return (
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
        onCancel={() => setMode("actions")}
      />
    );
  }

  if (mode === "confirm") {
    return (
      <div className="flex flex-wrap items-center gap-2 border-t border-border px-4 py-3 [&_button]:px-3">
        <span className="w-full text-sm font-medium">
          Remove this connection?
        </span>
        <Button
          variant="ghost"
          className="ml-auto"
          onClick={() => {
            setError(null);
            setMode("actions");
          }}
          disabled={!!busy}
        >
          Cancel
        </Button>
        <Button
          variant="destructive"
          onClick={() => void onAction("remove")}
          disabled={!!busy}
        >
          {busy === "remove" ? "Removing…" : "Remove"}
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2 border-t border-border px-4 py-3 [&_button]:px-3">
      {authType === "oauth" && (
        <>
          <Button
            variant={
              status === "authorization_required" ? "primary" : "secondary"
            }
            onClick={() => void onAction("authorize")}
            disabled={!!busy}
          >
            {status === "connected" ? "Reauthorize" : "Authorize"}
            <Icon name="arrow" />
          </Button>
          {status !== "connected" && (
            <Button
              variant="ghost"
              onClick={() => {
                setError(null);
                setMode("settings");
              }}
              disabled={!!busy}
            >
              Client details
            </Button>
          )}
        </>
      )}
      {(authType !== "oauth" || status !== "authorization_required") && (
        <Button
          variant={status === "connected" ? "secondary" : "primary"}
          onClick={() => void onAction("test")}
          disabled={!!busy}
        >
          <Icon name="refresh" />
          {busy === "test" ? "Testing…" : "Test connection"}
        </Button>
      )}
      <Button variant="secondary" href={`/dashboard/connections/${id}/logs`}>
        <ScrollText size={16} aria-hidden="true" />
        Logs
      </Button>
      <Button
        variant="ghost"
        className="ml-auto hover:text-red-600"
        onClick={() => {
          setError(null);
          setMode("confirm");
        }}
        disabled={!!busy}
      >
        Remove
      </Button>
    </div>
  );
}
