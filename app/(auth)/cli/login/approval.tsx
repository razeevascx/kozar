"use client";

import { UserAvatar, useUser } from "@clerk/nextjs";
import { useState } from "react";
import { apiRequest, errorMessage } from "@/components/dashboard/api";
import { Button } from "@/components/hangry-ui/components/button";
import { Card } from "@/components/ui/card";

export function Approval({
  ticket,
  code,
}: Readonly<{ ticket: string; code: string }>) {
  const { user } = useUser();
  const [state, setState] = useState<"ready" | "busy" | "approved" | "denied">(
    "ready",
  );
  const [error, setError] = useState("");
  async function decide(approve: boolean) {
    setState("busy");
    setError("");
    try {
      await apiRequest("/mcp/cli/approve", {
        method: "POST",
        body: JSON.stringify({
          ticket,
          deny: !approve,
        }),
      });
      setState(approve ? "approved" : "denied");
    } catch (cause) {
      setError(errorMessage(cause));
      setState("ready");
    }
  }
  const finished = state === "approved" || state === "denied";
  return (
    <Card data-cli-approval="" className="w-full wrap-anywhere">
      <div className="space-y-2 px-5 py-8 sm:px-8 sm:py-10">
        <div className="flex min-h-10 items-center gap-3 pb-4">
          <UserAvatar appearance={{ elements: { avatarBox: "size-10!" } }} />
          {user ? (
            <p className="min-w-0 text-sm font-semibold">
              {user.fullName || user.username || "Signed in"}
            </p>
          ) : (
            <span className="text-sm text-muted-foreground">
              Loading account…
            </span>
          )}
        </div>
        <h1 className="text-xl font-semibold sm:text-2xl">Connect Kozar CLI</h1>
        {finished ? (
          <output className="block text-sm">
            {state === "approved"
              ? "Approved. Return to your terminal to finish signing in."
              : "Sign-in declined. You can close this tab."}
          </output>
        ) : (
          <>
            <p className="text-sm">
              Only approve if you started this sign-in and the code below
              matches your terminal.
            </p>
            <code
              dir="ltr"
              className="flex items-center justify-between gap-2 pt-4 text-xl font-semibold sm:gap-3 sm:pt-6 sm:text-2xl"
            >
              <span className="sr-only">{code}</span>
              {Array.from(code, (character, position) => (
                <span
                  aria-hidden="true"
                  key={position}
                  className={
                    character === "-"
                      ? "text-muted-foreground"
                      : "grid h-12 min-w-0 flex-1 place-items-center rounded-md border border-border bg-background shadow-xs sm:h-14"
                  }
                >
                  {character}
                </span>
              ))}
            </code>
          </>
        )}
      </div>
      {!finished && (
        <div className="space-y-5 border-t-2 border-border px-5 py-6 sm:px-8 sm:py-8">
          <p className="text-sm text-pretty text-muted-foreground">
            The CLI can list tools on all servers and sync local server names.
            It can’t run tools.
          </p>
          {error ? (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          ) : null}
          <div className="grid grid-cols-2 gap-3 *:h-14 *:px-3 sm:gap-4">
            <Button
              disabled={!user || state === "busy"}
              variant="outline"
              onClick={() => void decide(true)}
            >
              Approve
            </Button>
            <Button
              type="button"
              variant="secondary"
              className="dark:bg-none! dark:bg-neutral-700! dark:border-neutral-500 dark:text-white dark:hover:bg-neutral-600!"
              disabled={state === "busy"}
              onClick={() => void decide(false)}
            >
              Decline
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}
