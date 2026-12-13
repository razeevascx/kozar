"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ConnectionDialog, type ConnectionPreset } from "@/components/dashboard/connection-form";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";

export function ConnectApp({ preset }: { preset: ConnectionPreset }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  return (
    <>
      <Button
        variant="secondary"
        aria-label={`Connect ${preset.name}`}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <Icon name="plus" />
        Connect
      </Button>
      {open && (
        <ConnectionDialog
          preset={preset}
          onCancel={() => setOpen(false)}
          onCreated={() => router.push("/dashboard/connections")}
        />
      )}
    </>
  );
}
