"use client";

import { Tooltip } from "@base-ui/react/tooltip";
import { Suspense } from "react";
import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";
import { Icon } from "@/components/ui/icon";
import { sections } from "./sections";

type NavigationProps = Readonly<{ compact?: boolean }>;

export function WorkspaceNavigation(props: NavigationProps) {
  return (
    <Suspense fallback={<NavigationLinks {...props} />}>
      <ActiveNavigation {...props} />
    </Suspense>
  );
}

function ActiveNavigation(props: NavigationProps) {
  const segment = useSelectedLayoutSegment();
  const active = segment ? `/dashboard/${segment}` : "/dashboard";
  return <NavigationLinks active={active} {...props} />;
}

function NavigationLinks({
  active,
  compact,
}: NavigationProps & Readonly<{ active?: string }>) {
  return (
    <nav
      data-control-track="navigation"
      aria-label="Workspace"
      className={
        compact
          ? "w-full divide-y-2 divide-border border-y-2 border-border"
          : "rounded-lg space-y-1 p-1"
      }
    >
      {sections.map(({ href, label, icon }) => {
        const link = (
          <Link
            key={href}
            href={href}
            aria-label={compact ? label : undefined}
            onNavigate={() =>
              document
                .querySelector<HTMLElement>("#workspace-menu:popover-open")
                ?.hidePopover()
            }
            aria-current={active === href ? "page" : undefined}
            className={
              compact
                ? "grid size-11 place-items-center rounded-md transition-colors"
                : "flex items-center gap-3 rounded-md px-3 py-3 text-sm font-medium transition-colors"
            }
          >
            <Icon name={icon} width={24} height={24} />
            {!compact && label}
          </Link>
        );
        if (!compact) return link;
        return (
          <div key={href} className="grid justify-items-center py-2">
            <Tooltip.Root>
              <Tooltip.Trigger render={link} delay={250} />
              <Tooltip.Portal>
                <Tooltip.Positioner
                  side="right"
                  sideOffset={8}
                  className="z-50"
                >
                  <Tooltip.Popup className="rounded-md px-3 py-1.5 text-sm font-medium text-card-foreground card-surface">
                    {label}
                  </Tooltip.Popup>
                </Tooltip.Positioner>
              </Tooltip.Portal>
            </Tooltip.Root>
          </div>
        );
      })}
    </nav>
  );
}
