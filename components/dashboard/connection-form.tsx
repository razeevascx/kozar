"use client";
import { formStyle, errorStyle } from "./styles";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { apiRequest, errorMessage } from "./api";

type Props = { onCreated: () => Promise<void>; onCancel: () => void };
export function ConnectionForm({ onCreated, onCancel }: Props) {
  const [authType, setAuthType] = useState("api_key");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      await apiRequest("/api/connections", {
        method: "POST",
        body: JSON.stringify({
          name: form.get("name"),
          url: form.get("url"),
          authType,
          ...(authType === "api_key"
            ? {
                apiKey: form.get("apiKey"),
                headerName: form.get("headerName"),
                headerPrefix: form.get("headerPrefix"),
              }
            : {}),
          ...(authType === "oauth"
            ? {
                oauthClientId: form.get("oauthClientId") || undefined,
                oauthClientSecret: form.get("oauthClientSecret") || undefined,
              }
            : {}),
        }),
      });
      await onCreated();
      onCancel();
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }
  return (
    <form
      onSubmit={submit}
      className={formStyle}
    >
      <div className="flex items-center justify-between gap-3 [&_h3]:text-base [&_h3]:font-semibold">
        <h3>Add a remote MCP server</h3>
        <Button
          variant="ghost"
          onClick={onCancel}
          aria-label="Close connection form"
          disabled={busy}
        >
          <Icon name="close" />
        </Button>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <label>
          Connection name
          <input
            name="name"
            placeholder="e.g. GitHub"
            required
            maxLength={80}
            autoFocus
          />
        </label>
        <label>
          Server URL
          <input
            name="url"
            type="url"
            placeholder="https://example.com/mcp"
            required
          />
        </label>
      </div>
      <label>
        Authentication
        <select
          value={authType}
          onChange={(event) => setAuthType(event.target.value)}
        >
          <option value="api_key">API key</option>
          <option value="oauth">OAuth</option>
          <option value="none">No authentication</option>
        </select>
      </label>
      {authType === "api_key" && (
        <>
          <label>
            API key
            <input
              name="apiKey"
              type="password"
              required
              autoComplete="off"
              placeholder="Paste your server API key"
            />
          </label>
          <details className="space-y-4 text-sm [&_summary]:cursor-pointer">
            <summary>Custom authentication header</summary>
            <div className="grid gap-4 lg:grid-cols-2">
              <label>
                Header name
                <input name="headerName" defaultValue="Authorization" />
              </label>
              <label>
                Value prefix
                <input
                  name="headerPrefix"
                  defaultValue="Bearer"
                  placeholder="Leave empty for a raw key"
                />
              </label>
            </div>
          </details>
        </>
      )}
      {authType === "oauth" && (
        <>
          <p className="text-sm leading-6 wrap-anywhere text-muted-foreground">
            Kozar registers itself automatically when the server supports OAuth
            client registration.
          </p>
          <details className="space-y-4 text-sm [&_summary]:cursor-pointer">
            <summary>Use registered OAuth client details</summary>
            <div className="grid gap-4 lg:grid-cols-2">
              <label>
                Client ID
                <input
                  name="oauthClientId"
                  autoComplete="off"
                  placeholder="Optional"
                />
              </label>
              <label>
                Client secret
                <input
                  name="oauthClientSecret"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Optional"
                />
              </label>
            </div>
            <p className="text-sm leading-6 wrap-anywhere text-muted-foreground">
              For servers without automatic registration, enter their client ID
              and secret. Add this callback URL to the provider’s allowed
              redirect URLs:{" "}
              <code>
                {typeof window === "undefined" ? "" : window.location.origin}
                /api/oauth/callback
              </code>
              .
            </p>
          </details>
        </>
      )}
      {error && (
        <p
          role="alert"
          className={errorStyle}
        >
          {error}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-sm leading-6 text-muted-foreground">
          Remote HTTPS servers only.
        </span>
        <Button type="submit" disabled={busy}>
          {busy ? "Saving…" : "Save connection"}
          <Icon name="arrow" />
        </Button>
      </div>
    </form>
  );
}
