import { Menu } from "@base-ui/react/menu";
import {
  Ellipsis,
  Info,
  RefreshCw,
  Settings,
  Trash2,
} from "lucide-react";
import type { PublicConnection } from "@/lib/connections/types";

export type CardMode = "actions" | "details" | "settings" | "confirm" | "tools";
export type Action = "test" | "authorize" | "remove";

const item =
  "flex cursor-pointer items-center gap-2.5 rounded-md px-3 py-2 text-sm outline-none data-highlighted:bg-muted [&_svg]:size-4";

export function ConnectionMenu({
  connection,
  disabled,
  onMode,
  onAction,
}: Readonly<{
  connection: PublicConnection;
  disabled: boolean;
  onMode: (mode: CardMode) => void;
  onAction: (action: Action) => void;
}>) {
  const { name, authType, status } = connection;
  return (
    <Menu.Root>
      <Menu.Trigger
        disabled={disabled}
        aria-label={`Manage ${name}`}
        className="grid size-9 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-muted data-popup-open:bg-muted"
      >
        <Ellipsis size={19} />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner align="end" sideOffset={6} className="z-50">
          <Menu.Popup className="min-w-48 rounded-md border border-border bg-card p-1 text-card-foreground shadow-lg outline-none">
            <Menu.Item className={item} onClick={() => onMode("details")}>
              <Info />
              Connection details
            </Menu.Item>
            {status === "connected" && (
              <Menu.Item className={item} onClick={() => onAction("test")}>
                <RefreshCw />
                Test connection
              </Menu.Item>
            )}
            {authType === "oauth" && status !== "connected" && (
              <Menu.Item className={item} onClick={() => onMode("settings")}>
                <Settings />
                Client details
              </Menu.Item>
            )}
            <Menu.Separator className="my-1 h-px bg-border" />
            <Menu.Item
              className={`${item} text-red-700 dark:text-red-400`}
              onClick={() => onMode("confirm")}
            >
              <Trash2 />
              Remove
            </Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
