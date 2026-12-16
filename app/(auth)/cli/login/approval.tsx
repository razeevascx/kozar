"use client";

import { useState } from "react";
import {
  PermissionFields,
  readPermissions,
  type ServerChoice,
} from "@/components/dashboard/permission-fields";
import { apiRequest, errorMessage } from "@/components/dashboard/api";
import { Button } from "@/components/hangry-ui/components/button";
import { MotionCard } from "@/components/ui/card";

export function Approval({
  ticket,
  code,
  servers,
}: Readonly<{ ticket: string; code: string; servers: ServerChoice[] }>) {
  const [state, setState] = useState<"ready" | "busy" | "approved" | "denied">(
    "ready",
  );
  const [error, setError] = useState("");
  async function decide(data?: FormData) {
    setState("busy");
    setError("");
    try {
      await apiRequest("/mcp/cli/approve", {
        method: "POST",
        body: JSON.stringify({
          ticket,
          deny: !data,
          permissions: data ? readPermissions(data) : undefined,
        }),
      });
      setState(data ? "approved" : "denied");
    } catch (cause) {
      setError(errorMessage(cause));
      setState("ready");
    }
  }
  return (
    <MotionCard className="w-full space-y-4 p-6">
      <h1 className="text-xl font-semibold">Sign in to Kozar CLI</h1>
      {state === "approved" || state === "denied" ? (
        <output>
          {state === "approved"
            ? "Approved. Return to your terminal to finish signing in."
            : "Sign-in declined. You can close this tab."}
        </output>
      ) : (
        <form
          className="space-y-5"
          onSubmit={(event) => {
            event.preventDefault();
            void decide(new FormData(event.currentTarget));
          }}
        >
          <p className="text-sm text-muted-foreground">
            Only approve if you started this request and the code below matches
            your terminal.
          </p>
          <p className="text-center font-mono text-3xl tracking-widest">
            {code}
          </p>
          <PermissionFields
            servers={servers}
            initial={{ servers: "all", runTools: false }}
          />
          <p className="text-sm text-muted-foreground">
            The CLI can also sync local server names to your dashboard. Revoke
            access anytime in Agents.
          </p>
          {error && <p role="alert">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button
              disabled={state === "busy"}
              variant="secondary"
              onClick={() => void decide()}
            >
              Decline
            </Button>
            <Button type="submit" disabled={state === "busy"}>
              Approve
            </Button>
          </div>
        </form>
      )}
    </MotionCard>
  );
}
