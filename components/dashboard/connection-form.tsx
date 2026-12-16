"use client";
import { OAuthClientFields } from "./oauth-client-fields";
import { formStyle, errorStyle } from "./styles";
import { useEffect, useRef, useState, type SyntheticEvent } from "react";
import { Button } from "@/components/hangry-ui/components/button";
import { Icon } from "@/components/ui/icon";
import { apiRequest, errorMessage } from "./api";

import type { PublicConnection } from "@/lib/connections/types";

export type ConnectionPreset = Pick<
  PublicConnection,
  "name" | "url" | "authType"
>;

type Props = {
  preset?: ConnectionPreset;
  onCreated: (connection: PublicConnection) => void | Promise<void>;
  onCancel: () => void;
};
function authDescription(authType: string) {
  if (authType === "oauth") {
    return "Continue to sign in and approve access. You’ll return here to see your tools.";
  }
  if (authType === "none") {
    return "No sign-in needed. Kozar will check the connection and show the available tools.";
  }
  return "Kozar will use your key to check the connection and load the available tools.";
}

async function createConnection(form: FormData, authType: string) {
  const { connection } = await apiRequest<{ connection: PublicConnection }>(
    "/mcp/connections",
    {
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
    },
  );
  return connection;
}

export function ConnectionDialog({
  preset,
  onCreated,
  onCancel,
}: Readonly<Props>) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [authType, setAuthType] = useState<string>(
    preset?.authType ?? "api_key",
  );
  const [url, setUrl] = useState(preset?.url ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    const modal = dialog.current;
    if (modal && !modal.open) {
      modal.showModal();
      modal
        .querySelector<HTMLInputElement>(
          preset ? 'input[name="apiKey"]' : 'input[name="name"]',
        )
        ?.focus();
    }
  }, [preset]);

  async function submit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      const connection = await createConnection(form, authType);
      await onCreated(connection);
      dialog.current?.close();
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }
  const settings = (
    <div className="space-y-4">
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
            value={url}
            onChange={(event) => setUrl(event.target.value)}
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
    </div>
  );
  return (
    <dialog
      ref={dialog}
      onCancel={(event) => {
        if (busy) event.preventDefault();
      }}
      onClose={onCancel}
      aria-label={preset ? `Connect ${preset.name}` : "Add server"}
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto overscroll-contain rounded-md border-2 border-border bg-card text-card-foreground backdrop:bg-black/50"
    >
      <form onSubmit={submit} className={formStyle}>
        <fieldset disabled={busy} className="min-w-0 space-y-5">
          <div className="flex items-center justify-between gap-3 [&_h3]:text-base [&_h3]:font-semibold">
            <h3>
              {preset ? `Connect ${preset.name}` : "Add a remote MCP server"}
            </h3>
            <Button
              variant="ghost"
              onClick={() => dialog.current?.close()}
              aria-label="Close connection form"
              disabled={busy}
            >
              <Icon name="close" />
            </Button>
          </div>
          {preset ? (
            <p className="text-sm leading-6 wrap-anywhere text-muted-foreground">
              {authDescription(authType)}
            </p>
          ) : null}
          {preset ? (
            <details className="space-y-4 text-sm">
              <summary className="cursor-pointer wrap-anywhere">
                Advanced settings · {URL.parse(url)?.host || "Server URL"}
              </summary>
              {settings}
            </details>
          ) : (
            settings
          )}
          <ConnectionAuthFields authType={authType} presetName={preset?.name} />
          {error ? (
            <p role="alert" className={errorStyle}>
              {error}
            </p>
          ) : null}
          <ConnectionDialogFooter authType={authType} busy={busy} />
        </fieldset>
      </form>
    </dialog>
  );
}

function ConnectionDialogFooter({
  authType,
  busy,
}: Readonly<{ authType: string; busy: boolean }>) {
  let submitLabel =
    authType === "oauth" ? "Save and authorize" : "Save and test";
  if (busy) submitLabel = "Connecting…";
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <span className="text-sm leading-6 text-muted-foreground">
        {authType === "oauth"
          ? "Continue to the provider to authorize access."
          : "Remote HTTPS servers only."}
      </span>
      <Button type="submit" disabled={busy}>
        {submitLabel}
        <Icon name="arrow" />
      </Button>
    </div>
  );
}

function ConnectionAuthFields({
  authType,
  presetName,
}: Readonly<{ authType: string; presetName?: string }>) {
  if (authType === "api_key") {
    return (
      <>
        <label>
          {presetName === "GitHub" ? "GitHub personal access token" : "API key"}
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
    );
  }
  if (authType === "oauth") {
    return (
      <details className="space-y-4 text-sm [&_summary]:cursor-pointer">
        <summary>Advanced OAuth settings</summary>
        <OAuthClientFields />
      </details>
    );
  }
  return null;
}
