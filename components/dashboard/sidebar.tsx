"use client";

import { useState, type ReactNode } from "react";
import { PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import Link from "next/link";
import Logo from "@/components/ui/Logo";
import { WorkspaceNavigation } from "./workspace-navigation";

function SidebarContent({
  toggle,
  open = true,
  id,
}: Readonly<{ toggle: ReactNode; open?: boolean; id?: string }>) {
  return (
    <>
      <div
        className={
          open
            ? "mb-10 flex items-center justify-between px-3"
            : "flex items-center gap-1"
        }
      >
        <Link href="/" aria-label="Kozar home">
          <Logo alt="" />
        </Link>
        {toggle}
      </div>
      <div id={id} className={open ? "flex flex-1 flex-col" : "hidden"}>
        <p className="mb-3 px-3 text-xs font-medium text-muted-foreground">
          Personal workspace
        </p>
        <WorkspaceNavigation />
      </div>
    </>
  );
}

export function Sidebar() {
  const [open, setOpen] = useState(false);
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
    <aside
      data-collapsed={!open}
      className={`sticky top-0 hidden flex-col overflow-auto py-6 md:flex ${open ? "h-dvh w-56 border-r-2 border-border px-4 lg:w-64" : "self-start pl-4"}`}
    >
      <SidebarContent id="desktop-workspace-menu" open={open} toggle={toggle} />
    </aside>
  );
}

export function MobileSidebar() {
  return (
    <aside
      id="workspace-menu"
      popover="auto"
      className="fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-72 max-w-[88vw] flex-col overflow-y-auto border-r-2 border-border bg-background px-4 py-6 text-foreground backdrop:bg-black/40 [&:popover-open]:flex md:[&:popover-open]:hidden"
    >
      <SidebarContent
        toggle={
          <button
            type="button"
            popoverTarget="workspace-menu"
            popoverTargetAction="hide"
            aria-label="Close workspace sidebar"
            className="grid size-10 place-items-center rounded-md hover:bg-muted"
          >
            <X size={20} />
          </button>
        }
      />
    </aside>
  );
}
