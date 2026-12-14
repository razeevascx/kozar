"use client";

import { useState } from "react";
import { ArrowRight, Search } from "lucide-react";
import Link from "next/link";
import { appAnchor, categories } from "../dashboard/apps/catalog";

const apps = categories.flatMap(({ apps }) => [...apps]);

export function ServerSearch() {
  const [query, setQuery] = useState("");
  const [dismissed, setDismissed] = useState(false);
  const matches = apps.filter(({ name }) =>
    name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const href = (name: string) => "/dashboard/apps#" + appAnchor(name);
  return (
    <form
      role="search"
      className="group relative mx-auto mt-9 w-full max-w-[480px] text-left text-zinc-950"
      action="/dashboard/apps"
      onSubmit={(event) => {
        if (query.trim()) {
          event.preventDefault();
          if (matches.length) window.location.assign(href(matches[0].name));
          else setDismissed(false);
        }
      }}
    >
      <div className="flex items-center gap-3 rounded-md bg-white p-2.5 pl-5 shadow-xl ring-1 shadow-red-950/20 ring-black/5 focus-within:ring-4 focus-within:ring-white/75">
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
        <button
          type="submit"
          aria-label="Browse matching servers"
          className="grid size-11 shrink-0 place-items-center rounded-md bg-accent text-zinc-950 hover:bg-[#ff7375]"
        >
          <ArrowRight size={21} />
        </button>
      </div>
      {!dismissed && query.trim() ? (
        <div className="absolute inset-x-0 top-full z-20 mt-2 hidden max-h-64 overflow-auto rounded-md border border-zinc-200 bg-white p-2 shadow-xl group-focus-within:block">
          {matches.map(({ name, logo: Mark }) => (
            <Link
              key={name}
              className="flex items-center gap-3 rounded-md p-3 hover:bg-red-50"
              href={href(name)}
            >
              <Mark className="size-6" />
              {name}
              <ArrowRight size={16} className="ml-auto" />
            </Link>
          ))}
          {!matches.length && (
            <Link className="block p-3" href="/dashboard/connections">
              No matches. Add a server by URL →
            </Link>
          )}
        </div>
      ) : null}
    </form>
  );
}
