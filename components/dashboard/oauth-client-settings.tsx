"use client";
import { ConnectionModal } from "./connection-menu";
import { OAuthClientFields } from "./oauth-client-fields";
import { formStyle, errorStyle } from "./styles";
import { useState, type SyntheticEvent } from "react";
import { Button } from "@/components/hangry-ui/components/button";
import { apiRequest, errorMessage } from "./api";

export function OAuthClientSettings({
  connectionId,
  onSaved,
  onCancel,
}: Readonly<{
  connectionId: string;
  onSaved: () => Promise<void>;
  onCancel: () => void;
}>) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      await apiRequest(`/mcp/connections/${connectionId}`, {
        method: "PATCH",
        body: JSON.stringify({
          oauthClientId: form.get("oauthClientId"),
          oauthClientSecret: form.get("oauthClientSecret"),
        }),
      });
      await onSaved();
      onCancel();
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }
  return (
    <ConnectionModal title="Edit OAuth client" busy={busy} close={onCancel}>
      <form onSubmit={submit} className={formStyle}>
        <p className="text-sm text-muted-foreground">
          Saving new client details requires you to authorize this connection
          again.
        </p>
        <OAuthClientFields requireClientId />
        {error ? (
          <p role="alert" className={errorStyle}>
            {error}
          </p>
        ) : null}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button
            type="button"
            variant="ghost"
            onClick={onCancel}
            disabled={busy}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={busy}>
            {busy ? "Saving…" : "Save client details"}
          </Button>
        </div>
      </form>
    </ConnectionModal>
  );
}
