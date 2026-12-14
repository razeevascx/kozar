import { auth } from "@clerk/nextjs/server";
import { categories } from "@/lib/apps/catalog";
import { AppCatalog } from "@/components/apps/catalog";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { AddServer } from "@/components/dashboard/add-server";
import type { ConnectionPreset } from "@/components/dashboard/connection-form";
import { listConnections } from "@/lib/connections/store";

export const metadata = { title: "Apps · Kozar" };

export default async function AppsPage() {
  const { userId } = await auth.protect();
  const saved = listConnections(userId);
  return (
    <AppCatalog
      categories={categories}
      renderAction={(preset) => (
        <Suspense
          fallback={
            <Button variant="secondary" disabled>
              Checking…
            </Button>
          }
        >
          <AppAction saved={saved} preset={preset} />
        </Suspense>
      )}
    />
  );
}

async function AppAction({
  saved,
  preset,
}: Readonly<{
  saved: ReturnType<typeof listConnections>;
  preset: ConnectionPreset;
}>) {
  const url = new URL(preset.url).href;
  const existing = (await saved).find(
    (server) => URL.parse(server.url)?.href === url,
  );
  if (!existing) return <AddServer preset={preset} />;
  return (
    <Button
      variant="secondary"
      href={`/dashboard/connections#server-${existing.id}`}
      aria-label={`Manage ${preset.name}`}
    >
      Manage
    </Button>
  );
}
