"use client";
import { useCallback, useEffect, useState } from "react";
import type { PublicConnection } from "@/lib/connections/types";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { ConnectionForm } from "./connection-form";
import { OAuthClientSettings } from "./oauth-client-settings";
import { apiRequest, errorMessage } from "./api";

const statusLabels = { untested: "Not tested", connected: "Connected", error: "Connection failed", authorization_required: "Authorization needed" };
export function ConnectionsPanel() {
  const [connections, setConnections] = useState<PublicConnection[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [removeId, setRemoveId] = useState<string | null>(null);
  const [oauthSettingsId, setOauthSettingsId] = useState<string | null>(null);
  const [retryOAuthId, setRetryOAuthId] = useState<string | null>(null);
  const refresh = useCallback(async () => {
    const data = await apiRequest<{ connections: PublicConnection[] }>("/api/connections");
    setConnections(data.connections); setLoading(false);
  }, []);
  useEffect(() => {
    let active = true;
    void apiRequest<{ connections: PublicConnection[] }>("/api/connections")
      .then((data) => {
        if (!active) return;
        setConnections(data.connections);
        setLoading(false);
      })
      .catch((error) => {
        if (!active) return;
        setError(errorMessage(error));
        setLoading(false);
      });
    return () => { active = false; };
  }, []);
  async function action(connection: PublicConnection, kind: "test" | "remove" | "authorize") {
    setBusy(connection.id); setError("");
    try {
      if (kind === "authorize") {
        const data = await apiRequest<{ url: string }>(`/api/oauth/${connection.id}/start`, { method: "POST" });
        window.location.assign(data.url); return;
      }
      await apiRequest(`/api/connections/${connection.id}${kind === "test" ? "/test" : ""}`, { method: kind === "test" ? "POST" : "DELETE" });
      setRemoveId(null); await refresh();
    } catch (error) { setError(errorMessage(error)); setRetryOAuthId(kind === "authorize" ? connection.id : null); }
    finally { setBusy(null); }
  }
  return <Card id="connections" className="connections-panel"><CardHeader><div><div className="heading-with-count"><h2>Connected servers</h2><span className="count-badge">{connections.length}</span></div><p>Manage the tools available through your gateway.</p></div><Button onClick={() => setAdding(true)} disabled={adding}><Icon name="plus" />Add server</Button></CardHeader>{adding && <ConnectionForm onCreated={refresh} onCancel={() => setAdding(false)} />}{error && <div role="alert" className="notice notice-error">{error}<Button variant="ghost" onClick={() => { const connection = connections.find((item) => item.id === retryOAuthId); setError(""); if (connection) void action(connection, "authorize"); else void refresh().catch((cause) => setError(errorMessage(cause))); }}>Retry</Button></div>}{loading ? <div role="status" className="empty-state"><span className="loading-dot" />Loading your connections…</div> : connections.length === 0 ? <div className="empty-state"><span className="empty-icon"><Icon name="server" width="26" height="26" /></span><h3>Your tools start here</h3><p>Add your first MCP server to make its tools<br />available to your AI clients.</p><Button variant="secondary" onClick={() => setAdding(true)} disabled={adding}><Icon name="plus" />Connect a server</Button></div> : <div className="connection-list">{connections.map((connection) => <article className="connection-item" key={connection.id}><div className="connection-main"><span className="connection-avatar">{connection.name.slice(0, 1).toUpperCase()}</span><div className="connection-details"><div className="connection-title"><h3>{connection.name}</h3><span className={`status-badge status-${connection.status}`}><span className="status-dot" />{statusLabels[connection.status]}</span></div><p className="connection-url">{connection.url}</p><div className="connection-meta"><span>{connection.authType === "api_key" ? "API key" : connection.authType === "oauth" ? "OAuth" : "Public"}</span><span>{connection.toolCount} tools at last test</span><code>{connection.slug}_*</code></div></div></div>{connection.lastError && <p className="connection-error">{connection.lastError}</p>}{oauthSettingsId === connection.id && <OAuthClientSettings connectionId={connection.id} onSaved={refresh} onCancel={() => setOauthSettingsId(null)} />}<div className="connection-actions">{removeId === connection.id ? <><span className="small">Remove this connection?</span><Button variant="ghost" onClick={() => setRemoveId(null)} disabled={busy === connection.id}>Cancel</Button><Button variant="destructive" onClick={() => void action(connection, "remove")} disabled={busy === connection.id}>Remove</Button></> : <>{connection.authType === "oauth" && <><Button variant="secondary" onClick={() => void action(connection, "authorize")} disabled={busy === connection.id}>Authorize<Icon name="external" /></Button><Button variant="ghost" onClick={() => setOauthSettingsId(oauthSettingsId === connection.id ? null : connection.id)} disabled={busy === connection.id}>Client details</Button></>}<Button variant="secondary" onClick={() => void action(connection, "test")} disabled={busy === connection.id}><Icon name="refresh" />{busy === connection.id ? "Working…" : "Test connection"}</Button><Button variant="ghost" onClick={() => setRemoveId(connection.id)} disabled={busy === connection.id}>Remove</Button></>}</div></article>)}</div>}<div className="panel-footnote"><Icon name="shield" />Connections are private to your account. All connected tools are enabled.</div></Card>;
}
