import { auth } from "@clerk/nextjs/server";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getConnection } from "@/lib/connections/store";
import { reviewOAuth } from "@/lib/mcp/oauth-review";
import { ApiError } from "@/lib/auth/api-error";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ReviewForm } from "./review-form";

type Props = { params: Promise<{ id: string }> };

export default function Page({ params }: Readonly<Props>) {
  return (
    <Suspense fallback={<output>Checking requested permissions…</output>}>
      <Review params={params} />
    </Suspense>
  );
}

async function Review({ params }: Readonly<Props>) {
  const { userId } = await auth.protect();
  const { id } = await params;
  const connection = await getConnection(userId, id);
  if (!connection || connection.authType !== "oauth") notFound();
  const back = `/dashboard/connections#server-${id}`;
  const result = await reviewOAuth(connection).catch((error) => ({
    error:
      error instanceof ApiError
        ? error.message
        : "Couldn’t verify the provider. Check this server’s address and try again.",
  }));
  return (
    <Card className="w-full space-y-4 p-5 text-sm wrap-anywhere">
      <h1 className="text-xl font-semibold">Authorize {connection.name}</h1>
      {"error" in result ? (
        <>
          <p role="alert">{result.error}</p>
          <Button href={back}>Back to Connections</Button>
        </>
      ) : (
        <>
          <p>
            Only continue if you trust this server and its sign-in provider.
          </p>
          <dl className="space-y-2 [&_dt]:text-muted-foreground">
            <div>
              <dt>Server</dt>
              <dd>{new URL(connection.url).origin}</dd>
            </div>
            <div>
              <dt>Sign in at</dt>
              <dd>{result.review.provider}</dd>
            </div>
            {result.review.issuer !== result.review.provider && (
              <div>
                <dt>Issuer</dt>
                <dd>{result.review.issuer}</dd>
              </div>
            )}
            <div>
              <dt>Return to</dt>
              <dd>{result.review.callback}</dd>
            </div>
          </dl>
          <ReviewForm id={id} back={back} review={result.review} />
        </>
      )}
    </Card>
  );
}
