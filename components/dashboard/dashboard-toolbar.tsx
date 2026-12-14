"use client";

import * as motion from "motion/react-client";
import { entry } from "@/components/ui/entry";
import { useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { UserButton } from "@clerk/nextjs";
import {
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  AlignJustify,
  Menu,
} from "lucide-react";
import { ThemeSwitcher } from "@/components/hangry-ui/components/theme-switcher";
import styles from "./toolbar-controls.module.css";
import { WorkspaceSearch } from "./workspace-search";

function browserNavigation() {
  return (
    window as Window & {
      navigation?: EventTarget & { readonly canGoForward: boolean };
    }
  ).navigation;
}

function subscribeToHistory(update: () => void) {
  const navigation = browserNavigation();
  navigation?.addEventListener("currententrychange", update);
  window.addEventListener("pageshow", update);
  return () => {
    navigation?.removeEventListener("currententrychange", update);
    window.removeEventListener("pageshow", update);
  };
}

export function DashboardToolbar() {
  const router = useRouter();
  const canGoForward = useSyncExternalStore(
    subscribeToHistory,
    () => browserNavigation()?.canGoForward ?? false,
    () => false,
  );
  const [layout, setLayout] = useState<"grid" | "list">("grid");
  return (
    <motion.header
      {...entry()}
      data-layout={layout}
      className={`${styles.toolbar} relative z-10 grid shrink-0 grid-cols-[1fr_auto] items-center gap-2 border-b px-2 py-2 min-[375px]:px-3 sm:px-6 @min-[640px]:grid-cols-[auto_minmax(0,1fr)_auto]`}
    >
      <div className="flex items-center gap-1">
        <button
          type="button"
          className={`${styles.key} grid place-items-center md:hidden`}
          popoverTarget="workspace-menu"
          aria-label="Open workspace sidebar"
        >
          <Menu size={20} />
        </button>

        <fieldset aria-label="Browser history" className={styles.shell}>
          <button
            type="button"
            aria-label="Go back"
            title="Back"
            onClick={() => router.back()}
          >
            <ChevronLeft size={18} />
          </button>
          <button
            type="button"
            aria-label="Go forward"
            title="Forward"
            disabled={!canGoForward}
            onClick={() => router.forward()}
          >
            <ChevronRight size={18} />
          </button>
        </fieldset>
      </div>
      <WorkspaceSearch onLayout={setLayout} />
      <div className="flex items-center gap-1 justify-self-end sm:gap-2">
        <fieldset aria-label="Layout" className={styles.shell}>
          {(["list", "grid"] as const).map((value) => {
            const Icon = value === "list" ? AlignJustify : LayoutGrid;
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
                <span>
                  <Icon
                    size={16}
                    strokeWidth={2.5}
                    fill={value === "grid" ? "currentColor" : "none"}
                    aria-hidden="true"
                  />
                </span>
              </label>
            );
          })}
        </fieldset>
        <div className={styles.theme}>
          <ThemeSwitcher />
        </div>
        <UserButton
          appearance={{ elements: { userButtonTrigger: styles.avatar } }}
        />
      </div>
    </motion.header>
  );
}
