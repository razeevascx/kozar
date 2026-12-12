"use client";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { CopyButton } from "@/components/ui/copy-button";
import { Icon } from "@/components/ui/icon";
import { apiRequest, errorMessage } from "./api";

type GatewayToken = { id: string; name: string; createdAt: string; lastUsedAt?: string | null };
export function TokensPanel() {
  const [tokens, setTokens] = useState<GatewayToken[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [secret, setSecret] = useState("");
  const [revokeId, setRevokeId] = useState<string | null>(null);
  const refresh = useCallback(async () => { const data = await apiRequest<{ tokens: GatewayToken[] }>("/api/tokens"); setTokens(data.tokens); setLoading(false); }, []);
  useEffect(() => {
    let active = true;
    void apiRequest<{ tokens: GatewayToken[] }>("/api/tokens")
      .then((data) => {
        if (!active) return;
        setTokens(data.tokens);
        setLoading(false);
      })
      .catch((error) => {
        if (!active) return;
        setError(errorMessage(error));
        setLoading(false);
      });
    return () => { active = false; };
  }, []);
  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    const name = new FormData(event.currentTarget).get("name");
    try { const data = await apiRequest<{ token: string }>("/api/tokens", { method: "POST", body: JSON.stringify({ name }) }); setSecret(data.token); setCreating(false); await refresh(); }
    catch (error) { setError(errorMessage(error)); }
    finally { setBusy(false); }
  }
  async function revoke(id: string) {
    setBusy(true); setError("");
    try { await apiRequest(`/api/tokens/${id}`, { method: "DELETE" }); setRevokeId(null); setSecret(""); await refresh(); }
    catch (error) { setError(errorMessage(error)); }
    finally { setBusy(false); }
  }
  return <Card id="tokens" className="tokens-panel"><CardHeader><div><h2>Gateway tokens</h2><p>For clients that connect with a bearer token.</p></div><Button variant="secondary" onClick={() => setCreating(true)} disabled={creating}><Icon name="plus" />Generate token</Button></CardHeader>{error && <p role="alert" className="notice notice-error">{error}</p>}{creating && <form className="token-form" onSubmit={create}><label>Token name<input name="name" required maxLength={80} autoFocus placeholder="e.g. My desktop client" /></label><div className="token-form-actions"><Button variant="ghost" onClick={() => setCreating(false)} disabled={busy}>Cancel</Button><Button type="submit" disabled={busy}>{busy ? "Generating…" : "Generate"}</Button></div></form>}{secret && <div className="new-token"><div className="section-heading"><strong>Copy your token now</strong><Button variant="ghost" onClick={() => setSecret("")} aria-label="Dismiss token"><Icon name="close" /></Button></div><p>This token is shown only once. Store it somewhere safe.</p><div className="endpoint-field"><input aria-label="New gateway token" value={secret} readOnly /><CopyButton value={secret} /></div></div>}{loading ? <p className="token-empty" role="status">Loading tokens…</p> : tokens.length === 0 ? <div className="token-empty"><Icon name="key" /><p>No gateway tokens yet. Use OAuth or generate a token for your client.</p></div> : <ul className="token-list">{tokens.map((token) => <li key={token.id}><span className="token-icon"><Icon name="key" /></span><div className="token-info"><strong>{token.name}</strong><span>Created {new Date(token.createdAt).toLocaleDateString()}{token.lastUsedAt ? ` · Last used ${new Date(token.lastUsedAt).toLocaleDateString()}` : " · Not used yet"}</span></div>{revokeId === token.id ? <div className="revoke-actions"><span className="small">Revoke access?</span><Button variant="ghost" onClick={() => setRevokeId(null)} disabled={busy}>Cancel</Button><Button variant="destructive" onClick={() => void revoke(token.id)} disabled={busy}>Revoke</Button></div> : <Button variant="ghost" onClick={() => setRevokeId(token.id)}>Revoke</Button>}</li>)}</ul>}</Card>;
}
