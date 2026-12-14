import * as motion from "motion/react-client";
import { cardDelay, entry } from "@/components/ui/entry";
import { createElement, type ReactNode } from "react";
import { logos } from "./logos";
import { appAnchor } from "@/lib/apps/anchor";
import type { AppCategory } from "@/lib/apps/catalog";
import type { ConnectionPreset } from "@/components/dashboard/connection-form";
import { cn } from "@/lib/utils";
import { MotionCard } from "@/components/ui/card";

const labels = {
  api_key: "Personal access token",
  oauth: "Sign in with OAuth",
  none: "No sign-in needed",
};

function CatalogSections({
  children,
  fullWidth,
}: Readonly<{ children: ReactNode; fullWidth: boolean }>) {
  return (
    <div
      className={cn(
        "divide-y-2 divide-border border-t-2 border-border",
        fullWidth && "-mx-4 sm:-mx-6",
      )}
    >
      {children}
    </div>
  );
}

export function AppCatalog({
  categories,
  renderAction,
  fullWidth = false,
}: Readonly<{
  fullWidth?: boolean;
  categories: readonly AppCategory[];
  renderAction: (preset: ConnectionPreset) => ReactNode;
}>) {
  const inset = fullWidth && "px-4 sm:px-6";
  return (
    <CatalogSections fullWidth={fullWidth}>
      <motion.nav
        {...entry()}
        data-control-track="categories"
        aria-label="App categories"
        className={cn("flex flex-wrap gap-2 py-4", inset)}
      >
        {categories.map(({ id, title }) => (
          <a
            key={id}
            href={`#${id}`}
            className="rounded-md border-2 border-border bg-card px-3 py-2 text-sm hover:bg-muted"
          >
            {title}
          </a>
        ))}
      </motion.nav>
      {categories.map(({ id, title, apps }) => (
        <section key={id} aria-labelledby={id}>
          <h2
            id={id}
            className={cn(
              "flex scroll-mt-32 items-baseline gap-2.5 border-b-2 border-border py-4 text-lg font-semibold",
              inset,
            )}
          >
            {title}
            <span className="text-sm font-normal text-muted-foreground">
              {apps.length}
            </span>
          </h2>
          <div
            data-collection=""
            className={cn(
              "grid grid-cols-[repeat(auto-fill,minmax(min(100%,19rem),1fr))] gap-4 py-4 sm:gap-6 sm:py-6",
              inset,
            )}
          >
            {apps.map(({ name, logo, description, url, authType }, index) => (
              <MotionCard
                key={name}
                entryDelay={cardDelay(index)}
                id={appAnchor(name)}
                data-app-card=""
                className="flex scroll-mt-32 flex-col gap-4 p-5 target:ring-2 target:ring-accent"
              >
                <header className="flex items-center gap-3">
                  <span className="grid size-11 shrink-0 place-items-center rounded-md border-2 border-border bg-white">
                    {createElement(logos[logo], {
                      className: "size-6",
                      "aria-hidden": true,
                    })}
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
                <footer className="flex items-center justify-end">
                  {renderAction({ name, url, authType })}
                </footer>
              </MotionCard>
            ))}
          </div>
        </section>
      ))}
    </CatalogSections>
  );
}
