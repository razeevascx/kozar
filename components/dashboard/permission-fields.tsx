"use client";

import { useState } from "react";
import type { TokenPermissions } from "@/lib/auth/token-permissions";

const switchStyle =
  "h-6 w-11! shrink-0 cursor-pointer appearance-none rounded-full! border-0! bg-muted-foreground/50! p-0.5! before:block before:size-5 before:rounded-full before:bg-background before:shadow-sm before:transition-transform checked:bg-foreground! checked:before:translate-x-5 focus-visible:outline-2 focus-visible:outline-offset-2 forced-colors:appearance-auto";

export type ServerChoice = { id: string; name: string };

export function readPermissions(form: FormData): TokenPermissions {
  return {
    runTools: form.has("runTools"),
    servers: form.has("allServers") ? "all" : form.getAll("server").map(String),
  };
}

export function PermissionFields({
  servers,
  initial,
}: Readonly<{
  servers: ServerChoice[];
  initial?: TokenPermissions | null;
}>) {
  const [all, setAll] = useState(initial?.servers === "all");
  const [run, setRun] = useState(initial?.runTools ?? false);
  return (
    <fieldset className="min-w-0 space-y-4 text-sm">
      <legend className="mb-3 font-semibold">Permissions</legend>
      <p className="text-muted-foreground">
        This client can list tools and see their descriptions on the servers you
        allow.
      </p>
      <label className="flex flex-row! items-center justify-between gap-3">
        Run tools
        <input
          type="checkbox"
          role="switch"
          name="runTools"
          className={switchStyle}
          checked={run}
          onChange={(e) => setRun(e.target.checked)}
        />
      </label>
      <p className="text-muted-foreground" aria-live="polite">
        {run
          ? "Includes tools that can change or delete data."
          : "List only. This client can’t run any tools."}
      </p>
      <label className="flex flex-row! items-center justify-between gap-3 border-t border-border pt-4">
        All current and future servers
        <input
          type="checkbox"
          role="switch"
          name="allServers"
          className={switchStyle}
          checked={all}
          onChange={(e) => setAll(e.target.checked)}
        />
      </label>
      <fieldset disabled={all} hidden={all} className="min-w-0 space-y-3">
        <p className="text-muted-foreground">
          {servers.length
            ? "Select at least one server."
            : "No servers yet. Add a server in Connections or allow future servers above."}
        </p>
        {servers.map((server) => (
          <label
            key={server.id}
            className="flex flex-row! items-center gap-3 wrap-anywhere"
          >
            <input
              type="checkbox"
              name="server"
              className="size-5! shrink-0 accent-foreground"
              value={server.id}
              defaultChecked={
                Array.isArray(initial?.servers) &&
                initial.servers.includes(server.id)
              }
            />
            {server.name}
          </label>
        ))}
      </fieldset>
    </fieldset>
  );
}

export function permissionSummary(
  value: TokenPermissions,
  servers: ServerChoice[],
) {
  const names =
    value.servers === "all"
      ? "All current and future servers"
      : value.servers
          .map(
            (id) =>
              servers.find((server) => server.id === id)?.name ??
              "Removed server",
          )
          .join(", ");
  return `${value.runTools ? "List and run tools" : "List only"} · ${names}`;
}
