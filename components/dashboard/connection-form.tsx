"use client";
import { OAuthClientFields } from "./oauth-client-fields";
import { formStyle, errorStyle } from "./styles";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { apiRequest, errorMessage } from "./api";

import type { PublicConnection } from "@/lib/connections/types";

export type ConnectionPreset = Pick<PublicConnection, "name" | "url" | "authType">;

type Props = {
  preset?: ConnectionPreset;
  onCreated: () => void | Promise<void>;
  onCancel: () => void;
};
export function ConnectionDialog({ preset, onCreated, onCancel }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [authType, setAuthType] = useState<string>(preset?.authType ?? "api_key");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    const modal = dialog.current;
    if (modal && !modal.open) {
      modal.showModal();
      modal.querySelector<HTMLInputElement>('input[name="name"]')?.focus();
    }
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      await apiRequest("/mcp/connections", {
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
      dialog.current?.close();
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }
  return (
    <dialog
      ref={dialog}
      onCancel={(event) => {
        if (busy) event.preventDefault();
      }}
      onClose={onCancel}
      aria-label={preset ? `Connect ${preset.name}` : "Add server"}
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto overscroll-contain rounded-2xl border border-border bg-card text-card-foreground backdrop:bg-black/50"
    >
      <form
        onSubmit={submit}
        className={formStyle}
      >
        <div className="flex items-center justify-between gap-3 [&_h3]:text-base [&_h3]:font-semibold">
          <h3>Add a remote MCP server</h3>
          <Button
            variant="ghost"
            onClick={() => dialog.current?.close()}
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
              defaultValue={preset?.name}
              placeholder="e.g. GitHub"
              required
              maxLength={80}
            />
          </label>
          <label>
            Server URL
            <input
              name="url"
              defaultValue={preset?.url}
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
              {preset?.name === "GitHub" ? "GitHub personal access token" : "API key"}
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
              <OAuthClientFields />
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
    </dialog>
  );
}
