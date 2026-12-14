"use client";

import { useRouter } from "next/navigation";
import { useState, type SyntheticEvent } from "react";
import type { TokenPermissions } from "@/lib/auth/token-permissions";
import { apiRequest, errorMessage } from "./api";
import {
  PermissionFields,
  permissionSummary,
  readPermissions,
  type ServerChoice,
} from "./permission-fields";
import { Button } from "@/components/ui/button";

type Props = {
  clientId: string;
  servers: ServerChoice[];
  initial: TokenPermissions | null;
  onContinue?: () => void;
};

export function ClientAccess({
  clientId,
  servers,
  initial,
  onContinue,
}: Readonly<Props>) {
  const router = useRouter();
  const [editing, setEditing] = useState(!!onContinue);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [current, setCurrent] = useState(initial);

  async function save(permissions: TokenPermissions | null) {
    setBusy(true);
    setError("");
    try {
      await apiRequest("/mcp/permissions", {
        method: "POST",
        body: JSON.stringify({ clientId, permissions }),
      });
      setCurrent(permissions);
      if (onContinue) return onContinue();
      setEditing(false);
      router.refresh();
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  function submit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    void save(readPermissions(new FormData(event.currentTarget)));
  }

  if (!editing) {
    return (
      <div className="space-y-3 border-t-2 border-border p-5 text-sm wrap-anywhere">
        <p>
          {current
            ? permissionSummary(current, servers)
            : "No tool access. Choose permissions to allow this client."}
        </p>
        <Button variant="secondary" onClick={() => setEditing(true)}>
          {current ? "Edit permissions" : "Choose permissions"}
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4 border-t-2 border-border p-5">
      <fieldset disabled={busy} className="min-w-0 space-y-4">
        <PermissionFields servers={servers} initial={current} />
        {error ? (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <Button type="submit">
            {(() => {
              if (busy) return "Saving…";
              return onContinue ? "Save and continue" : "Save permissions";
            })()}
          </Button>
          {onContinue ? (
            <Button href="/dashboard/agents" variant="secondary">
              Cancel
            </Button>
          ) : (
            <Button
              variant="secondary"
              onClick={() => {
                setEditing(false);
                setError("");
              }}
            >
              Cancel
            </Button>
          )}
          {current && !onContinue ? (
            <Button variant="destructive" onClick={() => void save(null)}>
              Block access
            </Button>
          ) : null}
        </div>
      </fieldset>
    </form>
  );
}
