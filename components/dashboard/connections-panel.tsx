"use client";
import { errorStyle } from "./styles";
import { useEffect, useState } from "react";
import type { PublicConnection } from "@/lib/connections/types";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { ConnectionForm } from "./connection-form";
import { OAuthClientSettings } from "./oauth-client-settings";
import { apiRequest, errorMessage } from "./api";

const statusLabels = {
  untested: "Not tested",
  connected: "Connected",
  error: "Connection failed",
  authorization_required: "Authorization needed",
};
type Action = "test" | "remove" | "authorize";

export function ConnectionsPanel() {
  const [connections, setConnections] = useState<PublicConnection[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);
  const [revision, setRevision] = useState(0);

  async function refresh() {
    setError("");
    setLoading(true);
    setRevision((value) => value + 1);
  }

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    void apiRequest<{ connections: PublicConnection[] }>("/api/connections", {
      signal,
    })
      .then((data) => {
        if (!signal.aborted) setConnections(data.connections);
      })
      .catch((cause) => {
        if (!signal.aborted) setError(errorMessage(cause));
      })
      .finally(() => {
        if (!signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [revision]);

  const empty = !loading && !error && connections.length === 0;
  return (
    <Card id="connections">
      <CardHeader>
        <div>
          <div className="flex items-center gap-3">
            <h2>MCP servers</h2>
            {!loading && !error && (
              <span className="rounded-md bg-muted px-2 py-0.5 text-xs tabular-nums">
                {connections.length}
              </span>
            )}
          </div>
          <p>Manage the tools available through your gateway.</p>
        </div>
        {!loading && !error && !empty && !adding && (
          <Button onClick={() => setAdding(true)}>
            <Icon name="plus" />
            Add server
          </Button>
        )}
      </CardHeader>
      {adding && (
        <ConnectionForm onCreated={refresh} onCancel={() => setAdding(false)} />
      )}
      {error ? (
        <div
          role="alert"
          className={errorStyle}
        >
          {error}
          <Button variant="ghost" onClick={refresh}>
            Retry
          </Button>
        </div>
      ) : loading ? (
        <div
          role="status"
          className="flex flex-col items-center gap-3 px-5 py-16 text-center text-sm text-muted-foreground [&_h3]:text-lg [&_h3]:font-semibold [&_h3]:text-foreground [&_button]:mt-3"
        >
          <span className="loading-dot" />
          Loading your connections…
        </div>
      ) : empty ? (
        !adding && (
          <div className="flex flex-col items-center gap-3 px-5 py-16 text-center text-sm text-muted-foreground [&_h3]:text-lg [&_h3]:font-semibold [&_h3]:text-foreground [&_button]:mt-3">
            <span className="mb-2 grid size-14 place-items-center rounded-2xl border border-border bg-muted text-foreground">
              <Icon name="server" width="26" height="26" />
            </span>
            <h3>Connect your first server</h3>
            <p>Make its tools available to your AI clients.</p>
            <Button onClick={() => setAdding(true)}>
              <Icon name="plus" />
              Add server
            </Button>
          </div>
        )
      ) : (
        <div className="divide-y divide-border">
          {connections.map((connection) => (
            <ConnectionRow
              key={connection.id}
              connection={connection}
              onChange={(updated) =>
                setConnections((items) =>
                  updated
                    ? items.map((item) =>
                        item.id === connection.id ? updated : item,
                      )
                    : items.filter((item) => item.id !== connection.id),
                )
              }
            />
          ))}
        </div>
      )}
      <div className="flex items-center gap-3 border-t border-border bg-muted/40 px-6 py-4 text-xs leading-5 text-muted-foreground [&_svg]:shrink-0">
        <Icon name="shield" />
        Connections are private to your account. All connected tools are
        enabled.
      </div>
    </Card>
  );
}

function ConnectionRow({
  connection,
  onChange,
}: {
  connection: PublicConnection;
  onChange: (updated: PublicConnection | null) => void;
}) {
  const [busy, setBusy] = useState<Action | null>(null);
  const [error, setError] = useState<{ kind: Action; message: string } | null>(
    null,
  );
  const [mode, setMode] = useState<"actions" | "settings" | "confirm">(
    "actions",
  );
  const { id, authType, status, toolCount, lastError } = connection;

  async function action(kind: Action) {
    setBusy(kind);
    setError(null);
    try {
      if (kind === "authorize") {
        const data = await apiRequest<{ url: string }>(
          `/api/oauth/${id}/start`,
          { method: "POST" },
        );
        window.location.assign(data.url);
        return;
      }
      if (kind === "remove") {
        await apiRequest(`/api/connections/${id}`, { method: "DELETE" });
        onChange(null);
      } else {
        const data = await apiRequest<{ connection: PublicConnection }>(
          `/api/connections/${id}/test`,
          { method: "POST" },
        );
        onChange(data.connection);
      }
    } catch (cause) {
      setError({ kind, message: errorMessage(cause) });
    }
    setBusy(null);
  }

  return (
    <article className="space-y-4 p-5 sm:p-6" aria-busy={!!busy}>
      <div className="flex gap-4">
        <span
          className="grid size-11 shrink-0 place-items-center rounded-xl bg-muted text-lg font-semibold"
          aria-hidden="true"
        >
          {connection.name.slice(0, 1).toUpperCase()}
        </span>
        <div className="min-w-0 wrap-anywhere">
          <div className="flex flex-wrap items-center gap-3 [&_h3]:text-base [&_h3]:font-semibold">
            <h3>{connection.name}</h3>
            <span
              role="status"
              data-status={status}
              className="inline-flex items-center gap-2 rounded-full bg-muted px-2.5 py-1 text-xs data-[status=connected]:text-emerald-700 data-[status=error]:text-red-700 data-[status=authorization_required]:text-amber-800 dark:data-[status=connected]:text-emerald-300 dark:data-[status=error]:text-red-300 dark:data-[status=authorization_required]:text-amber-300"
            >
              <span className="size-1.5 rounded-full bg-current" />
              {statusLabels[status]}
            </span>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">{connection.url}</p>
          <div className="mt-3 flex flex-wrap gap-3 text-xs text-muted-foreground">
            <span>
              {authType === "api_key"
                ? "API key"
                : authType === "oauth"
                  ? "OAuth"
                  : "Public"}
            </span>
            {status === "connected" && (
              <span>
                {toolCount} {toolCount === 1 ? "tool" : "tools"} at last test
              </span>
            )}
            <code>{connection.slug}_*</code>
          </div>
        </div>
      </div>
      {error ? (
        <div
          role="alert"
          className={errorStyle}
        >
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
          <p className="text-sm text-amber-800 dark:text-amber-300">
            {lastError}
          </p>
        )
      )}
      {mode === "settings" ? (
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
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          {mode === "confirm" ? (
            <>
              <span className="small">Remove this connection?</span>
              <Button
                variant="ghost"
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
                onClick={() => void action("remove")}
                disabled={!!busy}
              >
                {busy === "remove" ? "Removing…" : "Remove"}
              </Button>
            </>
          ) : (
            <>
              {authType === "oauth" && (
                <>
                  <Button
                    variant="secondary"
                    onClick={() => void action("authorize")}
                    disabled={!!busy}
                  >
                    {busy === "authorize"
                      ? "Authorizing…"
                      : status === "connected"
                        ? "Reauthorize"
                        : "Authorize"}
                    <Icon name="external" />
                  </Button>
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
                </>
              )}
              <Button
                variant="secondary"
                onClick={() => void action("test")}
                disabled={!!busy}
              >
                <Icon name="refresh" />
                {busy === "test" ? "Testing…" : "Test connection"}
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  setError(null);
                  setMode("confirm");
                }}
                disabled={!!busy}
              >
                Remove
              </Button>
            </>
          )}
        </div>
      )}
    </article>
  );
}
