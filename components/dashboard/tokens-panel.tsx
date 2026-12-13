"use client";
import type { TokenPermissions } from "@/lib/auth/token-permissions";
import { PermissionFields, permissionSummary, readPermissions, type ServerChoice } from "./permission-fields";
import { formStyle, endpointStyle, errorStyle } from "./styles";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { CopyButton } from "@/components/ui/copy-button";
import { Icon } from "@/components/ui/icon";
import { apiRequest, errorMessage } from "./api";

type GatewayToken = {
  id: string;
  name: string;
  createdAt: string;
  usable: boolean;
  permissions: TokenPermissions | null;
  lastUsedAt?: string | null;
};
export function TokensPanel() {
  const [servers, setServers] = useState<ServerChoice[]>([]);
  const [tokens, setTokens] = useState<GatewayToken[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [secret, setSecret] = useState<{ id: string; token: string } | null>(
    null,
  );
  const [revokeId, setRevokeId] = useState<string | null>(null);
  const [listError, setListError] = useState("");
  const [revision, setRevision] = useState(0);
  function refresh() {
    setLoading(true);
    setListError("");
    setRevision((value) => value + 1);
  }
  useEffect(() => {
    let active = true;
    void apiRequest<{ tokens: GatewayToken[]; servers: ServerChoice[] }>("/mcp/tokens")
      .then((data) => {
        if (!active) return;
        setTokens(data.tokens);
        setServers(data.servers);
        setLoading(false);
      })
      .catch((error) => {
        if (!active) return;
        setListError(errorMessage(error));
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [revision]);
  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const name = form.get("name");
    const permissions = readPermissions(form);
    try {
      const data = await apiRequest<{ id: string; token: string }>(
        "/mcp/tokens",
        { method: "POST", body: JSON.stringify({ name, permissions }) },
      );
      setSecret(data);
      setCreating(false);
      refresh();
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }
  async function revoke(id: string) {
    setBusy(true);
    setError("");
    try {
      await apiRequest(`/mcp/tokens/${id}`, { method: "DELETE" });
      setRevokeId(null);
      setSecret((current) => (current?.id === id ? null : current));
      refresh();
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Card id="tokens">
      <CardHeader>
        <div>
          <h2>Access tokens</h2>
          <p>
            For clients that support bearer tokens, send a token as Authorization: Bearer &lt;token&gt;. Choose which servers and actions each token allows.
          </p>
        </div>
        <Button
          variant="secondary"
          onClick={() => {
            setError("");
            setRevokeId(null);
            setCreating(true);
          }}
          disabled={creating || busy || loading || !!secret || !!listError}
        >
          <Icon name="plus" />
          Generate token
        </Button>
      </CardHeader>
      {error && (
        <p
          role="alert"
          className={errorStyle}
        >
          {error}
        </p>
      )}
      {creating && (
        <form
          className={formStyle}
          onSubmit={create}
        >
          <label>
            Token name
            <input
              name="name"
              required
              maxLength={80}
              autoFocus
              placeholder="e.g. My desktop client"
            />
          </label>
          <PermissionFields servers={servers} />
          <div className="flex justify-end gap-2">
            <Button
              variant="ghost"
              onClick={() => {
                setError("");
                setCreating(false);
              }}
              disabled={busy}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? "Generating…" : "Generate"}
            </Button>
          </div>
        </form>
      )}
      {secret && (
        <div className="m-5 space-y-3 rounded-xl border border-border bg-muted/40 p-5 [&_p]:text-sm">
          <div className="flex items-center justify-between gap-3 [&_h3]:text-base [&_h3]:font-semibold">
            <strong>Copy your token now</strong>
            <Button
              variant="ghost"
              onClick={() => setSecret(null)}
              aria-label="Dismiss token"
              disabled={busy}
            >
              <Icon name="close" />
            </Button>
          </div>
          <p>
            This token is shown only once. Save it before closing this message
            to generate another token.
          </p>
          <div className={endpointStyle}>
            <input
              aria-label="New gateway token"
              value={secret.token}
              readOnly
            />
            <CopyButton value={secret.token} />
          </div>
        </div>
      )}
      {loading ? (
        <p
          className="flex flex-col items-center gap-4 px-6 py-16 text-center text-sm text-muted-foreground [&_svg]:size-7"
          role="status"
        >
          Loading tokens…
        </p>
      ) : listError ? (
        <div
          role="alert"
          className={errorStyle}
        >
          Could not load tokens. {listError}
          <Button variant="ghost" onClick={refresh}>
            Retry
          </Button>
        </div>
      ) : tokens.length === 0 ? (
        <div className="flex flex-col items-center gap-4 px-6 py-16 text-center text-sm text-muted-foreground [&_svg]:size-7">
          <Icon name="key" />
          <p>
            No gateway tokens yet.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-border [&_li]:flex [&_li]:flex-wrap [&_li]:items-center [&_li]:gap-4 [&_li]:p-6">
          {tokens.map((token) => (
            <li key={token.id}>
              <span className="rounded-lg bg-muted p-3">
                <Icon name="key" />
              </span>
              <div className="min-w-32 flex-1 wrap-anywhere [&_span]:mt-1 [&_span]:block [&_span]:text-xs [&_span]:text-muted-foreground">
                <strong>{token.name}</strong>
                {token.usable && token.permissions && <span>{permissionSummary(token.permissions, servers)}</span>}
                {!token.usable && <span>Inactive for this gateway. Generate a new token to connect.</span>}
                <span>
                  Created {new Date(token.createdAt).toLocaleDateString()}
                  {token.lastUsedAt
                    ? ` · Last used ${new Date(token.lastUsedAt).toLocaleDateString()}`
                    : " · Not used yet"}
                </span>
              </div>
              {revokeId === token.id ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="small">Revoke access?</span>
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setError("");
                      setRevokeId(null);
                    }}
                    disabled={busy}
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={() => void revoke(token.id)}
                    disabled={busy}
                  >
                    {busy ? "Revoking…" : "Revoke"}
                  </Button>
                </div>
              ) : (
                <Button
                  variant="ghost"
                  disabled={busy || creating}
                  onClick={() => {
                    setError("");
                    setRevokeId(token.id);
                  }}
                >
                  Revoke
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
