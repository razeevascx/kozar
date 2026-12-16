import { auth } from "@clerk/nextjs/server";
import { cacheLife } from "next/cache";
import { Suspense } from "react";
import { readLogin } from "@/lib/auth/cli-ticket";
import { gatewayConfig } from "@/lib/auth/gateway";
import { Approval } from "./approval";

export const metadata = {
  title: "Sign in to Kozar CLI",
  referrer: "no-referrer" as const,
};

type Props = { readonly searchParams: Promise<{ ticket?: string }> };
export default function LoginPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<output>Loading sign-in request…</output>}>
      <RequestDetails searchParams={searchParams} />
    </Suspense>
  );
}

async function getPreviewTime() {
  "use cache";
  cacheLife({ stale: 0, revalidate: 1, expire: 2 });
  return Date.now();
}

async function RequestDetails({ searchParams }: Props) {
  await auth.protect();
  const { ticket } = await searchParams;
  if (!ticket)
    return (
      <p>
        Run <code>kozar auth login</code> to start.
      </p>
    );
  let code;
  try {
    code = readLogin(
      ticket,
      gatewayConfig().resource,
      await getPreviewTime(),
    ).code;
  } catch {
    return (
      <p>
        This request has expired or is invalid. Run{" "}
        <code>kozar auth login</code> again.
      </p>
    );
  }
  return <Approval key={ticket} ticket={ticket} code={code} />;
}
