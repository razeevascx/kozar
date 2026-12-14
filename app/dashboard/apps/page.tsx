import { auth } from "@clerk/nextjs/server";
import { appAnchor, categories } from "./catalog";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { AddServer } from "@/components/dashboard/add-server";
import type { ConnectionPreset } from "@/components/dashboard/connection-form";
import { listConnections } from "@/lib/connections/store";

export const metadata = { title: "Apps · Kozar" };

const labels = {
  api_key: "Personal access token",
  oauth: "Sign in with OAuth",
  none: "No sign-in needed",
};

export default async function AppsPage() {
  const { userId } = await auth.protect();
  const saved = listConnections(userId);
  return (
    <>
      <nav aria-label="App categories" className="mb-8 flex flex-wrap gap-2">
        {categories.map(({ id, title }) => (
          <a
            key={id}
            href={`#${id}`}
            className="rounded-md border border-border bg-card px-3 py-2 text-sm hover:bg-muted"
          >
            {title}
          </a>
        ))}
      </nav>
      <div className="space-y-10">
        {categories.map(({ id, title, apps }) => (
          <section key={id} aria-labelledby={id}>
            <h2 id={id} className="mb-4 scroll-mt-6 text-lg font-semibold">
              {title}
              <span className="ml-2 text-sm font-normal text-muted-foreground">
                {apps.length}
              </span>
            </h2>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,19rem),1fr))] gap-5">
              {apps.map(
                ({ name, logo: Logo, description, docs, url, authType }) => (
                  <Card
                    key={name}
                    id={appAnchor(name)}
                    className="flex scroll-mt-8 flex-col gap-4 p-5 target:ring-2 target:ring-accent"
                  >
                    <header className="flex items-center gap-3">
                      <span className="grid size-11 shrink-0 place-items-center rounded-md border border-border bg-white">
                        <Logo className="size-6" aria-hidden="true" />
                      </span>
                      <div>
                        <h3 className="font-semibold">{name}</h3>
                        <p className="text-xs text-muted-foreground">
                          {labels[authType]}
                        </p>
                      </div>
                    </header>
                    <p className="flex-1 text-sm leading-6 text-muted-foreground">
                      {description}
                    </p>
                    <footer className="flex flex-wrap items-center justify-between gap-2">
                      <a
                        href={docs}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${name} setup guide`}
                        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
                      >
                        Setup guide{" "}
                        <Icon name="external" width={14} height={14} />
                      </a>
                      <Suspense
                        fallback={
                          <Button variant="secondary" disabled>
                            Checking…
                          </Button>
                        }
                      >
                        <AppAction
                          saved={saved}
                          preset={{ name, url, authType }}
                        />
                      </Suspense>
                    </footer>
                  </Card>
                ),
              )}
            </div>
          </section>
        ))}
      </div>
    </>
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
