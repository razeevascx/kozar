"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";
import { Icon } from "@/components/ui/icon";
import { sections } from "./sections";

export function WorkspaceNavigation() {
  return (
    <Suspense fallback={<NavigationLinks />}>
      <ActiveNavigation />
    </Suspense>
  );
}

function ActiveNavigation() {
  const segment = useSelectedLayoutSegment();
  const active = segment ? `/dashboard/${segment}` : "/dashboard";
  return <NavigationLinks active={active} />;
}

function NavigationLinks({ active }: Readonly<{ active?: string }>) {
  return (
    <nav aria-label="Workspace" className="space-y-1">
      {sections.map(({ href, label, icon }) => (
        <Link
          key={href}
          href={href}
          onNavigate={() =>
            document
              .querySelector<HTMLElement>("#workspace-menu:popover-open")
              ?.hidePopover()
          }
          aria-current={active === href ? "page" : undefined}
          className="flex items-center gap-3 rounded-md px-3 py-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground aria-[current=page]:bg-accent/10 aria-[current=page]:text-[#a41d2c] dark:aria-[current=page]:text-[#ff9799]"
        >
          <Icon name={icon} width={18} height={18} />
          {label}
        </Link>
      ))}
    </nav>
  );
}
