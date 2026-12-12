"use client";
import { useEffect, useState } from "react";
import type { PublicConnection } from "@/lib/connections/types";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { ConnectionForm } from "./connection-form";
import { OAuthClientSettings } from "./oauth-client-settings";
import { apiRequest, errorMessage } from "./api";

const statusLabels = { untested: "Not tested", connected: "Connected", error: "Connection failed", authorization_required: "Authorization needed" };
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
    void apiRequest<{ connections: PublicConnection[] }>("/api/connections", { signal })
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
    <Card id="connections" className="connections-panel">
      <CardHeader>
        <div>
          <div className="heading-with-count">
            <h2>Connected servers</h2>
            {!loading && !error && <span className="count-badge">{connections.length}</span>}
          </div>
          <p>Manage the tools available through your gateway.</p>
        </div>
        {!loading && !error && !empty && !adding && (
          <Button onClick={() => setAdding(true)}><Icon name="plus" />Add server</Button>
        )}
      </CardHeader>
      {adding && <ConnectionForm onCreated={refresh} onCancel={() => setAdding(false)} />}
      {error ? (
        <div role="alert" className="notice notice-error">
          {error}<Button variant="ghost" onClick={refresh}>Retry</Button>
        </div>
      ) : loading ? (
        <div role="status" className="empty-state"><span className="loading-dot" />Loading your connections…</div>
      ) : empty ? (
        !adding && <div className="empty-state">
          <span className="empty-icon"><Icon name="server" width="26" height="26" /></span>
          <h3>Connect your first server</h3>
          <p>Make its tools available to your AI clients.</p>
          <Button onClick={() => setAdding(true)}><Icon name="plus" />Add server</Button>
        </div>
      ) : (
        <div className="connection-list">
          {connections.map((connection) => (
            <ConnectionRow key={connection.id} connection={connection}
              onChange={(updated) => setConnections((items) => updated
                ? items.map((item) => item.id === connection.id ? updated : item)
                : items.filter((item) => item.id !== connection.id))}
            />
          ))}
        </div>
      )}
      <div className="panel-footnote"><Icon name="shield" />Connections are private to your account. All connected tools are enabled.</div>
    </Card>
  );
}

function ConnectionRow({ connection, onChange }: {
  connection: PublicConnection;
  onChange: (updated: PublicConnection | null) => void;
}) {
  const [busy, setBusy] = useState<Action | null>(null);
  const [error, setError] = useState<{ kind: Action; message: string } | null>(null);
  const [mode, setMode] = useState<"actions" | "settings" | "confirm">("actions");
  const { id, authType, status, toolCount, lastError } = connection;

  async function action(kind: Action) {
    setBusy(kind);
    setError(null);
    try {
      if (kind === "authorize") {
        const data = await apiRequest<{ url: string }>(`/api/oauth/${id}/start`, { method: "POST" });
        window.location.assign(data.url);
        return;
      }
      if (kind === "remove") {
        await apiRequest(`/api/connections/${id}`, { method: "DELETE" });
        onChange(null);
      } else {
        const data = await apiRequest<{ connection: PublicConnection }>(`/api/connections/${id}/test`, { method: "POST" });
        onChange(data.connection);
      }
    } catch (cause) {
      setError({ kind, message: errorMessage(cause) });
    }
    setBusy(null);
  }

  return (
    <article className="connection-item" aria-busy={!!busy}>
      <div className="connection-main">
        <span className="connection-avatar" aria-hidden="true">{connection.name.slice(0, 1).toUpperCase()}</span>
        <div className="connection-details">
          <div className="connection-title">
            <h3>{connection.name}</h3>
            <span role="status" className={`status-badge status-${status}`}><span className="status-dot" />{statusLabels[status]}</span>
          </div>
          <p className="connection-url">{connection.url}</p>
          <div className="connection-meta">
            <span>{authType === "api_key" ? "API key" : authType === "oauth" ? "OAuth" : "Public"}</span>
            {status === "connected" && <span>{toolCount} {toolCount === 1 ? "tool" : "tools"} at last test</span>}
            <code>{connection.slug}_*</code>
          </div>
        </div>
      </div>
      {error ? (
        <div role="alert" className="notice notice-error">
          {error.message}
          {error.kind !== "remove" && <Button variant="ghost" onClick={() => void action(error.kind)}>Retry</Button>}
        </div>
      ) : lastError && !busy && mode === "actions" && <p className="connection-error">{lastError}</p>}
      {mode === "settings" ? (
        <OAuthClientSettings connectionId={id} onSaved={async () => onChange({ ...connection, status: "authorization_required", toolCount: 0, lastError: null })} onCancel={() => setMode("actions")} />
      ) : (
        <div className="connection-actions">
          {mode === "confirm" ? <>
            <span className="small">Remove this connection?</span>
            <Button variant="ghost" onClick={() => { setError(null); setMode("actions"); }} disabled={!!busy}>Cancel</Button>
            <Button variant="destructive" onClick={() => void action("remove")} disabled={!!busy}>
              {busy === "remove" ? "Removing…" : "Remove"}
            </Button>
          </> : <>
            {authType === "oauth" && <>
              <Button variant="secondary" onClick={() => void action("authorize")} disabled={!!busy}>
                {busy === "authorize" ? "Authorizing…" : status === "connected" ? "Reauthorize" : "Authorize"}<Icon name="external" />
              </Button>
              <Button variant="ghost" onClick={() => { setError(null); setMode("settings"); }} disabled={!!busy}>Client details</Button>
            </>}
            <Button variant="secondary" onClick={() => void action("test")} disabled={!!busy}>
              <Icon name="refresh" />{busy === "test" ? "Testing…" : "Test connection"}
            </Button>
            <Button variant="ghost" onClick={() => { setError(null); setMode("confirm"); }} disabled={!!busy}>Remove</Button>
          </>}
        </div>
      )}
    </article>
  );
}
