import { validConsentRedirect } from "@/lib/security/origins";
import { auth } from "@clerk/nextjs/server";
import { Suspense } from "react";
import { clientAccess, serverChoices } from "@/lib/auth/client-permissions";
import { Consent } from "./consent";

type Params = Promise<Record<string, string | string[] | undefined>>;

export default function ConsentPage({
  searchParams,
}: Readonly<{
  searchParams: Params;
}>) {
  return (
    <Suspense fallback={<output>Loading permissions…</output>}>
      <Request params={searchParams} />
    </Suspense>
  );
}

async function Request({ params }: Readonly<{ params: Params }>) {
  const { userId } = await auth.protect();
  const request = await params;
  const { client_id: id, redirect_uri: redirect, scope } = request;
  if (
    typeof id !== "string" ||
    !id ||
    id.length > 2048 ||
    id.startsWith("token:") ||
    Object.values(request).some(Array.isArray) ||
    typeof redirect !== "string" ||
    !validConsentRedirect(redirect) ||
    (scope !== undefined && typeof scope !== "string")
  )
    return <p>Invalid connection request. Restart setup in your client.</p>;
  const [servers, initial] = await Promise.all([
    serverChoices(userId),
    clientAccess(userId, id),
  ]);
  return (
    <Consent
      key={JSON.stringify([id, redirect, scope, request.state])}
      clientId={id}
      redirectUri={redirect}
      scope={scope}
      servers={servers}
      initial={initial}
    />
  );
}
