import { auth } from "@clerk/nextjs/server";
import { categories } from "./catalog";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { ConnectApp } from "./connect-app";

export const metadata = { title: "Apps · Kozar" };

const labels = { api_key: "Personal access token", oauth: "OAuth", none: "Public" };

export default async function AppsPage() {
  await auth.protect();
  return (
    <>
      <nav aria-label="App categories" className="mb-8 flex flex-wrap gap-2">
        {categories.map(({ id, title }) => (
          <a key={id} href={`#${id}`} className="rounded-lg border border-border bg-card px-3 py-2 text-sm hover:bg-muted">
            {title}
          </a>
        ))}
      </nav>
      <div className="space-y-10">
        {categories.map(({ id, title, apps }) => (
          <section key={id} aria-labelledby={id}>
            <h2 id={id} className="mb-4 scroll-mt-6 text-lg font-semibold">
              {title}
              <span className="ml-2 text-sm font-normal text-muted-foreground">{apps.length}</span>
            </h2>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,19rem),1fr))] gap-5">
              {apps.map(({ name, logo: Logo, description, docs, url, authType }) => (
                <Card key={name} className="flex flex-col gap-4 p-5">
                  <header className="flex items-center gap-3">
                    <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-border bg-white">
                      <Logo className="size-6" aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="font-semibold">{name}</h3>
                      <p className="text-xs text-muted-foreground">{labels[authType]}</p>
                    </div>
                  </header>
                  <p className="flex-1 text-sm leading-6 text-muted-foreground">{description}</p>
                  <footer className="flex flex-wrap items-center justify-between gap-2">
                    <a
                      href={docs}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${name} setup guide`}
                      className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
                    >
                      Setup guide <Icon name="external" width={14} height={14} />
                    </a>
                    <ConnectApp preset={{ name, url, authType }} />
                  </footer>
                </Card>
              ))}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
