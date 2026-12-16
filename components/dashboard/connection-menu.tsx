import { useEffect, useRef, type ReactNode } from "react";
import { KeyRound, Pencil, RefreshCw, Settings, Trash2, X } from "lucide-react";
import type { PublicConnection } from "@/lib/connections/types";
import { Button } from "@/components/hangry-ui/components/button";

export type CardMode = "actions" | "details" | "settings" | "confirm" | "tools";
export type Action = "test" | "authorize" | "remove";

export function ConnectionMenu({
  connection,
  disabled,
  onMode,
}: Readonly<{
  connection: PublicConnection;
  disabled: boolean;
  onMode: (mode: CardMode) => void;
}>) {
  return (
    <div className="ml-auto flex items-center gap-2">
      {connection.authType === "oauth" && (
        <Button
          variant="secondary"
          aria-haspopup="dialog"
          title="Edit OAuth client"
          aria-label={`Edit OAuth client for ${connection.name}`}
          disabled={disabled}
          onClick={() => onMode("settings")}
        >
          <Pencil size={16} aria-hidden="true" />{" "}
          <span className="@max-[22rem]/actions:sr-only">Edit</span>
        </Button>
      )}
      <Button
        variant="secondary"
        aria-haspopup="dialog"
        title="Manage connection"
        aria-label={`Manage connection for ${connection.name}`}
        disabled={disabled}
        onClick={() => onMode("details")}
      >
        <Settings size={16} aria-hidden="true" />{" "}
        <span className="@max-[22rem]/actions:sr-only">Manage</span>
      </Button>
    </div>
  );
}

export function ConnectionModal({
  title,
  busy,
  close,
  children,
}: Readonly<{
  title: string;
  busy: boolean;
  close: () => void;
  children: ReactNode;
}>) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) close();
      }}
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto overscroll-contain rounded-md border-2 border-border bg-card text-card-foreground shadow-xl backdrop:bg-black/60"
    >
      <header className="flex items-center justify-between gap-3 border-b-2 border-border px-5 py-4">
        <h2 className="font-semibold wrap-anywhere">{title}</h2>
        <Button
          variant="ghost"
          disabled={busy}
          aria-label="Close dialog"
          className="px-3"
          onClick={close}
        >
          <X size={16} aria-hidden="true" />
        </Button>
      </header>
      {children}
    </dialog>
  );
}

export function ManageConnection({
  connection,
  confirming,
  busy,
  error,
  onMode,
  onAction,
}: Readonly<{
  connection: PublicConnection;
  confirming: boolean;
  busy: boolean;
  error?: string;
  onMode: (mode: CardMode) => void;
  onAction: (action: Action) => void;
}>) {
  const close = () => onMode("actions");
  return (
    <ConnectionModal
      title={`Connection details · ${connection.name}`}
      busy={busy}
      close={close}
    >
      {confirming ? (
        <div className="space-y-4 p-5">
          <p>Remove this connection from Kozar?</p>
          {!!error && (
            <p role="alert" className="text-sm text-red-600 dark:text-red-400">
              {error}
            </p>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              variant="secondary"
              onClick={() => onMode("details")}
              disabled={busy}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => onAction("remove")}
              disabled={busy}
            >
              {busy ? "Removing…" : "Remove"}
            </Button>
          </div>
        </div>
      ) : (
        <>
          <dl className="space-y-3 p-5 text-sm wrap-anywhere [&_dt]:text-xs [&_dt]:text-muted-foreground">
            <div>
              <dt>Server URL</dt>
              <dd>{connection.url}</dd>
            </div>
            <div>
              <dt>Authentication</dt>
              <dd>
                {
                  { api_key: "API key", oauth: "OAuth", none: "Public" }[
                    connection.authType
                  ]
                }
              </dd>
            </div>
            <div>
              <dt>Tool prefix</dt>
              <dd>
                <code>{connection.slug}_</code>
              </dd>
            </div>
          </dl>
          <div className="flex flex-wrap justify-between gap-2 border-t-2 border-border p-5">
            <Button variant="destructive" onClick={() => onMode("confirm")}>
              <Trash2 size={16} aria-hidden="true" />
              Remove
            </Button>
            {connection.authType === "oauth" &&
              connection.status !== "authorization_required" && (
                <Button disabled={busy} onClick={() => onAction("authorize")}>
                  <KeyRound size={16} aria-hidden="true" />
                  Reauthorize
                </Button>
              )}
            {connection.status === "connected" && (
              <Button onClick={() => onAction("test")}>
                <RefreshCw size={16} aria-hidden="true" />
                Test connection
              </Button>
            )}
          </div>
        </>
      )}
    </ConnectionModal>
  );
}
