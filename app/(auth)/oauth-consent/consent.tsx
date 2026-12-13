"use client";
import { isLoopback } from "@/lib/security/origins";
import { OAuthConsent, useOAuthConsent } from "@clerk/nextjs";
import { useState } from "react";
import type { TokenPermissions } from "@/lib/auth/token-permissions";
import type { ServerChoice } from "@/components/dashboard/permission-fields";
import { ClientAccess } from "@/components/dashboard/client-access";
import { Card } from "@/components/ui/card";

export function Consent({
  clientId,
  redirectUri,
  scope,
  servers,
  initial,
}: Readonly<{
  clientId: string;
  redirectUri: string;
  scope?: string;
  servers: ServerChoice[];
  initial: TokenPermissions | null;
}>) {
  const [ready, setReady] = useState(false);
  const { data, error } = useOAuthConsent({
    oauthClientId: clientId,
    redirectUri,
    scope,
    keepPreviousData: false,
  });
  if (error || (data && data.clientId !== clientId))
    return <p>Unable to verify this request. Restart setup in your client.</p>;
  if (!data) return <output>Checking the client…</output>;
  if (ready) return <OAuthConsent />;
  const destination = new URL(redirectUri);
  return (
    <Card className="w-full wrap-anywhere">
      <div className="space-y-3 p-5">
        <h1 className="text-xl font-semibold">
          Connect {data.oauthApplicationName}
        </h1>
        <p className="text-sm">
          Only continue if you started this request and recognize the client.
          Client names can be self-reported.
        </p>
        <p className="text-xs text-muted-foreground">
          Client ID <bdi>{clientId}</bdi>
        </p>
        {data.clientMetadataHost ? (
          <p>
            Client domain <bdi>{data.clientMetadataHost}</bdi>
          </p>
        ) : null}
        <div className="space-y-1 text-sm">
          <p>After approval, Clerk will redirect you to</p>
          <strong dir="ltr">
            {data.redirectDomain || destination.hostname}
          </strong>
          <p className="text-xs text-muted-foreground" dir="ltr">
            {redirectUri}
          </p>
          {isLoopback(destination.hostname) && (
            <p className="text-amber-800 dark:text-amber-300">
              This address points to your device. Continue only if you started
              sign-in from a trusted local app.
            </p>
          )}
        </div>
        <div className="space-y-1 text-sm">
          <h2 className="font-semibold">Requested account permissions</h2>
          {data.scopes.length ? (
            data.scopes.map(({ scope, description }) => (
              <p key={scope}>
                <code>{scope}</code>
                {description ? ` — ${description}` : null}
              </p>
            ))
          ) : (
            <p>No additional scopes requested.</p>
          )}
        </div>
        <p className="text-sm">
          Saving updates access immediately for all sessions of this client.
          Next, review the sign-in request with Clerk.
        </p>
      </div>
      <ClientAccess
        clientId={clientId}
        servers={servers}
        initial={initial}
        onContinue={() => setReady(true)}
      />
    </Card>
  );
}
