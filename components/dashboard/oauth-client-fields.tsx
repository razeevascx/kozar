"use client";

import { createContext, use } from "react";

export const OAuthCallback = createContext<string | null>(null);

export function OAuthClientFields({
  requireClientId = false,
}: Readonly<{ requireClientId?: boolean }>) {
  const callbackUrl = use(OAuthCallback);
  return (
    <>
      <div className="grid gap-4 lg:grid-cols-2">
        <label>
          Client ID
          <input
            name="oauthClientId"
            required={requireClientId}
            maxLength={1024}
            autoComplete="off"
            placeholder={requireClientId ? undefined : "Optional"}
          />
        </label>
        <label>
          Client secret
          <input
            name="oauthClientSecret"
            type="password"
            maxLength={8192}
            autoComplete="new-password"
            placeholder="Optional"
          />
        </label>
      </div>
      <p className="text-sm leading-6 wrap-anywhere text-muted-foreground">
        Register <code>{callbackUrl}</code> as a redirect URL with your OAuth
        provider.
      </p>
    </>
  );
}
