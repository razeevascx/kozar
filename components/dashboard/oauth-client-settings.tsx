"use client";
import { OAuthClientFields } from "./oauth-client-fields";
import { formStyle, errorStyle } from "./styles";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { apiRequest, errorMessage } from "./api";

export function OAuthClientSettings({
  connectionId,
  onSaved,
  onCancel,
}: {
  connectionId: string;
  onSaved: () => Promise<void>;
  onCancel: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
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
    <form
      onSubmit={submit}
      className={formStyle}
    >
      <h4>Registered OAuth client</h4>
      <OAuthClientFields requireClientId />
      {error && (
        <p
          role="alert"
          className={errorStyle}
        >
          {error}
        </p>
      )}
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
  );
}
