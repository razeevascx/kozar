import { auth } from "@clerk/nextjs/server";
import { Suspense } from "react";
import { readLogin, loginCode } from "@/lib/auth/cli-ticket";
import { gatewayConfig } from "@/lib/auth/gateway";
import { serverChoices } from "@/lib/auth/client-permissions";
import { Approval } from "./approval";

export const metadata = {
  title: "Sign in to Kozar CLI",
  referrer: "no-referrer" as const,
};

type Props = { searchParams: Promise<{ ticket?: string }> };
export default function LoginPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<output>Loading sign-in request…</output>}>
      <RequestDetails searchParams={searchParams} />
    </Suspense>
  );
}

async function RequestDetails({ searchParams }: Props) {
  const { userId } = await auth.protect();
  const { ticket } = await searchParams;
  if (!ticket)
    return (
      <p>
        Run <code>kozar auth login</code> to start.
      </p>
    );
  let code;
  try {
    code = loginCode(readLogin(ticket, gatewayConfig().resource).challenge);
  } catch {
    return (
      <p>
        This request has expired or is invalid. Run{" "}
        <code>kozar auth login</code> again.
      </p>
    );
  }
  return (
    <Approval
      key={ticket}
      ticket={ticket}
      code={code}
      servers={await serverChoices(userId)}
    />
  );
}
