"use client";

import { useState, type SyntheticEvent } from "react";
import { apiRequest, errorMessage } from "@/components/dashboard/api";
import { Button } from "@/components/ui/button";

export function ReviewForm({
  id,
  back,
  review,
}: Readonly<{
  id: string;
  back: string;
  review: {
    granted: string[];
    requested: string[];
    scopes: string[];
    fingerprint: string;
    provider: string;
  };
}>) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    const scopes = new FormData(event.currentTarget).getAll("scope");
    if (review.scopes.length && !scopes.length)
      return setError("Select at least one permission.");
    setBusy(true);
    setError("");
    try {
      const result = await apiRequest<{ url: string }>(
        `/mcp/oauth/${id}/start`,
        {
          method: "POST",
          body: JSON.stringify({ scopes, fingerprint: review.fingerprint }),
        },
      );
      const url = new URL(result.url);
      if (
        url.protocol !== "https:" ||
        url.origin !== review.provider ||
        url.username ||
        url.password ||
        url.hash
      )
        throw new Error("The sign-in address changed. Restart authorization.");
      window.location.assign(url.href);
    } catch (cause) {
      setError(errorMessage(cause));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <fieldset disabled={busy} className="min-w-0 space-y-2">
        <legend className="mb-2 font-semibold">Server permissions</legend>
        {review.scopes.length ? (
          <>
            <p>
              Select only what your tools need. You can reauthorize to change
              these permissions.
            </p>
            <div className="max-h-64 overflow-y-auto">
              {review.scopes.map((scope) => (
                <label
                  key={scope}
                  className="flex cursor-pointer items-center gap-3 py-2"
                >
                  <input
                    type="checkbox"
                    name="scope"
                    value={scope}
                    defaultChecked={review.granted.includes(scope)}
                    className="size-5 shrink-0 accent-foreground"
                  />
                  <code>{scope}</code>
                  {review.requested.includes(scope) && (
                    <span className="text-xs text-muted-foreground">
                      Requested by the last action
                    </span>
                  )}
                </label>
              ))}
            </div>
          </>
        ) : (
          <p>
            This server didn’t list individual scopes. Review the permissions on
            the provider’s sign-in screen.
          </p>
        )}
      </fieldset>
      {error ? (
        <p role="alert" className="text-red-600">
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={busy}>
          {busy ? "Connecting…" : "Continue to provider"}
        </Button>
        <Button variant="secondary" href={back}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
