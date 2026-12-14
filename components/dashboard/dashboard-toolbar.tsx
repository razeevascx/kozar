"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { UserButton } from "@clerk/nextjs";
import {
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  List,
  Menu,
} from "lucide-react";
import { ThemeSwitcher } from "@/components/hangry-ui/components/theme-switcher";
import { WorkspaceSearch } from "./workspace-search";

const control =
  "grid size-8 sm:size-9 shrink-0 place-items-center rounded-md border border-border bg-muted text-foreground transition-colors hover:bg-accent/15";

export function DashboardToolbar() {
  const router = useRouter();
  const [layout, setLayout] = useState<"grid" | "list">("grid");
  return (
    <header
      data-layout={layout}
      className="relative z-10 grid shrink-0 grid-cols-[1fr_auto] items-center gap-2 border-b border-border bg-card px-3 py-2 sm:px-6 @min-[640px]:grid-cols-[1fr_min(36%,28rem)_1fr]"
    >
      <div className="flex items-center gap-1">
        <button
          type="button"
          className={`${control} md:hidden`}
          popoverTarget="workspace-menu"
          aria-label="Open workspace sidebar"
        >
          <Menu size={20} />
        </button>

        <fieldset
          aria-label="Browser history"
          className="flex rounded-md border border-border bg-muted p-0.5"
        >
          <button
            type="button"
            aria-label="Go back"
            title="Back"
            className="grid size-8 place-items-center rounded-md text-foreground transition-colors hover:bg-accent/15 sm:size-9"
            onClick={() => router.back()}
          >
            <ChevronLeft size={18} />
          </button>
          <button
            type="button"
            aria-label="Go forward"
            title="Forward"
            className="grid size-8 place-items-center rounded-md text-foreground transition-colors hover:bg-accent/15 sm:size-9"
            onClick={() => router.forward()}
          >
            <ChevronRight size={18} />
          </button>
        </fieldset>
      </div>
      <WorkspaceSearch onLayout={setLayout} />
      <div className="flex items-center gap-1 justify-self-end sm:gap-2">
        <fieldset
          aria-label="Layout"
          className="flex rounded-md border border-border bg-muted p-0.5"
        >
          {(["list", "grid"] as const).map((value) => {
            const Icon = value === "list" ? List : LayoutGrid;
            const label = value === "list" ? "List view" : "Grid view";
            return (
              <label key={value} title={label} className="cursor-pointer">
                <input
                  type="radio"
                  name="dashboard-layout"
                  aria-label={label}
                  value={value}
                  checked={layout === value}
                  onChange={() => setLayout(value)}
                  className="peer sr-only"
                />
                <span className="flex h-[30px] min-w-8 items-center justify-center gap-1.5 rounded-md px-2 text-xs font-medium text-muted-foreground transition-colors peer-checked:bg-card peer-checked:text-foreground peer-checked:shadow-sm peer-focus-visible:ring-2 peer-focus-visible:ring-accent hover:text-foreground">
                  <Icon size={16} aria-hidden="true" />
                </span>
              </label>
            );
          })}
        </fieldset>
        <div className="[&_button]:size-9! [&_button]:min-h-9! [&_button]:border [&_button]:border-border [&_button]:bg-muted [&_button:hover]:bg-accent/15">
          <ThemeSwitcher />
        </div>
        <div className="flex items-center sm:border-l sm:border-border sm:pl-4">
          <UserButton />
        </div>
      </div>
    </header>
  );
}
