"use client";
import { Button } from "@/components/hangry-ui/components/button";

import * as motion from "motion/react-client";
import { entry } from "@/components/ui/entry";
import styles from "./home.module.css";
import { useState } from "react";
import { ArrowRight, Search } from "lucide-react";
import Link from "next/link";
import { appAnchor } from "@/lib/apps/anchor";
import { logos } from "@/components/apps/logos";
import { useApps } from "@/components/apps/use-apps";

export function ServerSearch() {
  const { categories, failed } = useApps();
  const apps = categories?.flatMap(({ apps }) => apps) ?? [];
  const [query, setQuery] = useState("");
  const [dismissed, setDismissed] = useState(false);
  const matches = apps.filter(({ name }) =>
    name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const href = (name: string) => "/apps#" + appAnchor(name);
  return (
    <motion.form
      {...entry(0.12)}
      role="search"
      className="group relative mt-6 w-full max-w-[480px] text-left text-zinc-950 sm:mt-8"
      action="/apps"
      onSubmit={(event) => {
        if (categories && query.trim()) {
          event.preventDefault();
          if (matches.length) window.location.assign(href(matches[0].name));
          else setDismissed(false);
        }
      }}
    >
      <div className="relative isolate flex items-center gap-3 rounded-md bg-white p-2.5 pl-5 shadow-xl ring-1 shadow-blue-950/20 ring-black/5">
        <span aria-hidden="true" className={styles.searchBeam}>
          <span className={styles.beamGlow}>
            <span className={styles.beamTrack} />
          </span>
          <span className={styles.beamTrack} />
        </span>
        <Search size={20} className="shrink-0 text-zinc-600" />
        <input
          aria-label="Search MCP servers"
          onKeyDown={(event) => {
            if (event.key === "Escape") setDismissed(true);
          }}
          autoComplete="off"
          placeholder="Search for an MCP server"
          className="min-w-0 flex-1 text-base! outline-none! placeholder:text-zinc-600"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setDismissed(false);
          }}
          onFocus={() => setDismissed(false)}
        />
        <Button
          type="submit"
          aria-label="Browse matching servers"
          variant="secondary"
          className="size-11 shrink-0 p-0!"
        >
          <ArrowRight size={21} />
        </Button>
      </div>
      {!dismissed && query.trim() ? (
        <div className="absolute inset-x-0 top-full z-20 mt-2 hidden max-h-64 overflow-auto rounded-md border-2 border-zinc-200 bg-white p-2 shadow-xl group-focus-within:block">
          {failed ? (
            <p className="p-3">Couldn’t load apps. Try again later.</p>
          ) : (
            !categories && <output className="block p-3">Loading apps…</output>
          )}
          {matches.map(({ name, logo }) => {
            const Mark = logos[logo];
            return (
              <Link
                key={name}
                className="flex items-center gap-3 rounded-md p-3 hover:bg-blue-50"
                href={href(name)}
              >
                <Mark className="size-6" />
                {name}
                <ArrowRight size={16} className="ml-auto" />
              </Link>
            );
          })}
          {categories !== null && !matches.length && (
            <Link
              className="block p-3"
              prefetch={false}
              href="/dashboard/connections"
            >
              No matches. Add a server by URL →
            </Link>
          )}
        </div>
      ) : null}
    </motion.form>
  );
}
