import { Suspense } from "react";
import { listConnections } from "@/lib/connections/store";
import { publicConnection } from "@/lib/connections/types";
import { auth } from "@clerk/nextjs/server";
import { ConnectionsPanel } from "@/components/dashboard/connections-panel";

export const metadata = { title: "Connections · Kozar" };

export default async function ConnectionsPage() {
  const { userId } = await auth.protect();
  return (
    <Suspense
      fallback={
        <output className="flex flex-col items-center gap-3 px-5 py-16 text-sm text-muted-foreground">
          <span className="loading-dot" />
          Loading your connections…
        </output>
      }
    >
      <ServerList userId={userId} />
    </Suspense>
  );
}

async function ServerList({ userId }: Readonly<{ userId: string }>) {
  const servers = await listConnections(userId).catch(() => null);
  return <ConnectionsPanel initial={servers?.map(publicConnection) ?? null} />;
}
