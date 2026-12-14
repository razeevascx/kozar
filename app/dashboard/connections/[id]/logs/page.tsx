import { auth } from "@clerk/nextjs/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ConnectionLogs } from "@/components/dashboard/connection-logs";
import { Card } from "@/components/ui/card";
import { getConnectionLogs } from "@/lib/connections/store";

export const metadata = { title: "Connection logs · Kozar" };

type Params = Promise<{ id: string }>;

export default async function LogsPage({
  params,
}: Readonly<{ params: Params }>) {
  const { userId } = await auth.protect();
  return (
    <Suspense
      fallback={
        <Card aria-live="polite" className="min-h-40 p-6 text-muted-foreground">
          Loading connection logs…
        </Card>
      }
    >
      <History userId={userId} params={params} />
    </Suspense>
  );
}

async function History({
  userId,
  params,
}: Readonly<{ userId: string; params: Params }>) {
  const { id } = await params;
  const history = await getConnectionLogs(userId, id);
  if (!history) notFound();
  return <ConnectionLogs {...history} />;
}
