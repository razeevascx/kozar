"use client";

import { useState, type ReactNode } from "react";
import { UserButton } from "@clerk/nextjs";
import { CircleHelp, PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import Link from "next/link";
import Logo from "@/components/ui/Logo";
import { ThemeSwitcher } from "@/components/hangry-ui/components/theme-switcher";
import { WorkspaceNavigation } from "./workspace-navigation";

function SidebarContent({ toggle }: Readonly<{ toggle: ReactNode }>) {
  return (
    <>
      <div className="mb-10 flex items-center justify-between px-3">
        <Link href="/" aria-label="Kozar home">
          <Logo alt="" />
        </Link>
        {toggle}
      </div>
      <p className="mb-3 px-3 text-xs font-medium text-muted-foreground">
        Personal workspace
      </p>
      <WorkspaceNavigation />
      <div className="mt-auto pt-10">
        <Link
          href="/#faq"
          className="mb-3 flex items-center gap-3 rounded-md p-3 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <CircleHelp size={18} />
          Help &amp; FAQ
        </Link>
        <div className="flex min-h-14 items-center justify-between border-t border-border pt-3 pr-1 pl-3">
          <UserButton />
          <ThemeSwitcher />
        </div>
      </div>
    </>
  );
}

export function Sidebar() {
  const [open, setOpen] = useState(true);
  const label = open ? "Close workspace sidebar" : "Open workspace sidebar";
  const ToggleIcon = open ? PanelLeftClose : PanelLeftOpen;
  const toggle = (
    <button
      type="button"
      aria-controls="desktop-workspace-menu"
      aria-expanded={open}
      aria-label={label}
      title={label}
      onClick={() => setOpen(!open)}
      className="grid size-10 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
    >
      <ToggleIcon size={19} aria-hidden="true" />
    </button>
  );

  return (
    <aside className={`sticky top-0 hidden h-dvh flex-col overflow-auto border-r border-border bg-background py-6 md:flex ${open ? "w-56 px-4 lg:w-64" : "w-14 items-center"}`}>
      {!open && toggle}
      <div id="desktop-workspace-menu" className={open ? "flex min-h-full flex-col" : "hidden"}>
        <SidebarContent toggle={open ? toggle : null} />
      </div>
    </aside>
  );
}

export function MobileSidebar() {
  return (
    <aside
      id="workspace-menu"
      popover="auto"
      className="fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-72 max-w-[88vw] flex-col overflow-y-auto border-r border-border bg-background px-4 py-6 text-foreground backdrop:bg-black/40 [&:popover-open]:flex md:[&:popover-open]:hidden"
    >
      <SidebarContent toggle={          <button
            type="button"
            popoverTarget="workspace-menu"
            popoverTargetAction="hide"
            aria-label="Close workspace sidebar"
            className="grid size-10 place-items-center rounded-md hover:bg-muted"
          >
            <X size={20} />
          </button>
} />
    </aside>
  );
}
