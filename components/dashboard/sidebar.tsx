import { X } from "lucide-react";
import Link from "next/link";
import { Brand } from "@/components/brand";
import { WorkspaceNavigation } from "./workspace-navigation";

export function Sidebar() {
  return (
    <aside className="sticky top-0 hidden h-dvh flex-col overflow-auto border-r border-border bg-background px-4 py-6 md:flex">
      <div className="px-3">
        <Brand />
      </div>
      <p className="mt-12 mb-4 px-3 text-xs font-medium text-muted-foreground">
        Personal workspace
      </p>
      <WorkspaceNavigation />
      <div className="mt-auto pt-10">
        <Link
          href="/#faq"
          className="block border-t border-border px-3 pt-5 text-sm text-muted-foreground hover:text-foreground"
        >
          Help &amp; FAQ
        </Link>
      </div>
    </aside>
  );
}

export function MobileSidebar() {
  return (
    <aside
      id="workspace-menu"
      popover="auto"
      className="fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-72 max-w-[88vw] overflow-y-auto border-r border-border bg-background p-4 text-foreground backdrop:bg-black/40 md:hidden"
    >
      <div className="mb-8 flex items-center justify-between">
        <Brand />
        <button
          type="button"
          popoverTarget="workspace-menu"
          popoverTargetAction="hide"
          aria-label="Close workspace sidebar"
          className="grid size-10 place-items-center"
        >
          <X size={20} />
        </button>
      </div>
      <WorkspaceNavigation />
      <Link
        href="/#faq"
        className="mt-6 block border-t border-border p-3 text-sm text-muted-foreground"
      >
        Help &amp; FAQ
      </Link>
    </aside>
  );
}
