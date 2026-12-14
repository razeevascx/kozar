"use client";

import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { AppCatalog } from "@/components/apps/catalog";
import { useApps } from "@/components/apps/use-apps";
import { Button } from "@/components/ui/button";
import { appAnchor } from "@/lib/apps/anchor";

export function Directory() {
  const { categories, failed } = useApps();
  const [query, setQuery] = useState("");
  useEffect(() => {
    if (categories && location.hash)
      document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, [categories]);
  if (failed)
    return (
      <div role="alert" className="pb-6">
        Couldn’t load apps.{" "}
        <Button variant="secondary" onClick={() => location.reload()}>
          Retry
        </Button>
      </div>
    );
  if (!categories) return <output className="block pb-6">Loading apps…</output>;
  const term = query.trim().toLowerCase();
  const results = categories
    .map((category) => ({
      ...category,
      apps: category.apps.filter((app) =>
        [app.name, app.description, category.title].some((value) =>
          value.toLowerCase().includes(term),
        ),
      ),
    }))
    .filter((category) => category.apps.length);
  return (
    <>
      <label className="mb-4 flex max-w-xl items-center gap-3 rounded-md border-2 border-border bg-card px-4 py-3 focus-within:ring-2 focus-within:ring-accent sm:mb-6">
        <Search size={18} className="text-muted-foreground" />
        <input
          type="search"
          aria-label="Search apps"
          placeholder="Search apps or categories"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="min-w-0 flex-1 text-base! outline-none!"
        />
      </label>
      {results.length ? (
        <AppCatalog
          fullWidth
          categories={results}
          renderAction={({ name }) => (
            <Button
              prefetch={false}
              href={`/dashboard/apps#${appAnchor(name)}`}
              aria-label={`Connect ${name}`}
            >
              Connect
            </Button>
          )}
        />
      ) : (
        <output className="block pb-6">
          No apps found.{" "}
          <Button variant="ghost" onClick={() => setQuery("")}>
            Clear search
          </Button>
        </output>
      )}
    </>
  );
}
