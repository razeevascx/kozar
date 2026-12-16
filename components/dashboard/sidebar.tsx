"use client";

import { useRef } from "react";
import { UserAvatar } from "@clerk/nextjs";
import { ChevronsUpDown, PanelLeftOpen, X } from "lucide-react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import Logo from "@/components/ui/Logo";
import { AccountMenu, WorkspaceIdentity } from "./account-controls";
import { WorkspaceNavigation } from "./workspace-navigation";

const accountRow =
  "mt-auto place-items-center border-y-2 border-border py-3";

export function Sidebar() {
  const accountRowRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLElement>(null);

  function openAccountMenu() {
    menuRef.current?.hidePopover();
    const trigger = accountRowRef.current?.querySelector("button");
    trigger?.focus();
    trigger?.click();
  }

  return (
    <>
      <div className="relative hidden h-dvh min-w-[120px] grid-cols-[4rem] grid-rows-[1fr_auto_1fr] justify-center justify-items-center overflow-y-auto before:pointer-events-none before:absolute before:inset-y-0 before:w-16 before:border-x-2 before:border-border md:grid [&:has(+_:popover-open)]:invisible">
        <div className="flex h-14 shrink-0 items-center">
          <button
            type="button"
            popoverTarget="workspace-menu"
            aria-label="Open workspace sidebar"
            title="Open workspace sidebar"
            className="grid size-10 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <PanelLeftOpen size={19} aria-hidden="true" />
          </button>
        </div>
        <WorkspaceNavigation compact />
        <div ref={accountRowRef} className={`${accountRow} grid w-full`}>
          <AccountMenu />
        </div>
      </div>
      <aside
        ref={menuRef}
        id="workspace-menu"
        popover="auto"
        className="fixed inset-y-0 left-0 z-50 m-0 h-dvh max-h-none w-72 max-w-[88vw] flex-col overflow-y-auto border-r-2 border-border bg-background px-4 py-6 text-foreground backdrop:bg-black/40 md:py-2 [&:popover-open]:flex"
      >
        <Card className="mb-5 flex shrink-0 items-center gap-3 py-3 pr-2 pl-3">
          <Link className="shrink-0" href="/" aria-label="Kozar home">
            <Logo alt="" />
          </Link>
          <WorkspaceIdentity />
          <button
            type="button"
            popoverTarget="workspace-menu"
            popoverTargetAction="hide"
            aria-label="Close workspace sidebar"
            className="grid size-10 shrink-0 place-items-center rounded-md hover:bg-muted"
          >
            <X size={20} />
          </button>
        </Card>
        <WorkspaceNavigation />
        <div className="-mx-4 mt-auto hidden border-y-2 border-border px-4 py-3 md:block">
          <button
            type="button"
            onClick={openAccountMenu}
            className="flex h-12 w-full items-center gap-4 rounded-md px-3 text-sm font-medium hover:bg-muted"
          >
            <UserAvatar appearance={{ elements: { avatarBox: "size-8!" } }} />
            My account
            <ChevronsUpDown
              size={16}
              aria-hidden
              className="ml-auto text-muted-foreground"
            />
          </button>
        </div>
      </aside>
    </>
  );
}
