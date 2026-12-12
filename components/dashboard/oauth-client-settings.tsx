"use client";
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
      await apiRequest(`/api/connections/${connectionId}`, {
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
      <div className="grid gap-4 lg:grid-cols-2">
        <label>
          Client ID
          <input
            name="oauthClientId"
            required
            maxLength={1024}
            autoComplete="off"
          />
        </label>
        <label>
          Client secret
          <input
            name="oauthClientSecret"
            type="password"
            maxLength={8192}
            autoComplete="new-password"
          />
        </label>
      </div>
      <p className="text-sm leading-6 wrap-anywhere text-muted-foreground">
        Register this callback URL with the OAuth provider:{" "}
        <code>
          {typeof window === "undefined" ? "" : window.location.origin}
          /api/oauth/callback
        </code>
      </p>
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
