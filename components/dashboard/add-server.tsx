"use client";

import { oauthReviewPath, checkServer } from "./api";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { PublicConnection } from "@/lib/connections/types";
import { toast } from "@/components/hangry-ui/components/toast-store";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { ConnectionDialog, type ConnectionPreset } from "./connection-form";

export function AddServer({
  preset,
  onAdded,
}: Readonly<{
  preset?: ConnectionPreset;
  onAdded?: (connection: PublicConnection) => void;
}>) {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  async function saved(connection: PublicConnection) {
    try {
      if (connection.authType === "oauth") {
        router.push(oauthReviewPath(connection.id));
        return;
      }
      connection = await checkServer(connection.id);
      if (connection.status === "connected") {
        toast.success(`${connection.name} connected.`);
      } else {
        toast.error(
          `${connection.name} saved, but the connection failed. Review the server details.`,
        );
      }
    } catch (cause) {
      const retry =
        connection.authType === "oauth" ? "Authorize" : "Test connection";
      const reason =
        cause instanceof Error
          ? cause.message
          : `Select ${retry} to try again.`;
      toast.error(`${connection.name} saved. ${reason}`);
    }
    if (onAdded) onAdded(connection);
    else router.push(`/dashboard/connections#server-${connection.id}`);
    router.refresh();
  }

  return (
    <>
      <Button
        variant="secondary"
        aria-label={preset ? `Connect ${preset.name}` : undefined}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <Icon name="plus" />
        {preset ? "Connect" : "Add by URL"}
      </Button>
      {open ? (
        <ConnectionDialog
          preset={preset}
          onCancel={() => setOpen(false)}
          onCreated={saved}
        />
      ) : null}
    </>
  );
}

export function ServerActions({
  onAdded,
}: Readonly<{
  onAdded?: (connection: PublicConnection) => void;
}>) {
  return (
    <div className="flex flex-wrap gap-2">
      <Button href="/dashboard/apps">Browse apps</Button>
      <AddServer onAdded={onAdded} />
    </div>
  );
}
