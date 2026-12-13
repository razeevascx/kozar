"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSelectedLayoutSegments } from "next/navigation";
import { Icon } from "@/components/ui/icon";
import { sections, connectionLogs } from "./sections";

function useWorkspaceSection() {
  const [segment, , child] = useSelectedLayoutSegments();
  const active = segment ? `/dashboard/${segment}` : "/dashboard";
  const section = sections.find(({ href }) => href === active) ?? sections[0];
  const page =
    segment === "connections" && child === "logs" ? connectionLogs : section;
  return { active, page };
}

export function WorkspaceNavigation() {
  return (
    <Suspense fallback={<NavigationLinks />}>
      <ActiveNavigation />
    </Suspense>
  );
}

function ActiveNavigation() {
  const { active } = useWorkspaceSection();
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
          className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground aria-[current=page]:bg-muted aria-[current=page]:text-foreground aria-[current=page]:[&>svg]:text-accent"
        >
          <Icon name={icon} width={18} height={18} />
          {label}
        </Link>
      ))}
    </nav>
  );
}

export function WorkspaceTitle() {
  const { page } = useWorkspaceSection();
  return (
    <span className="font-medium md:text-sm md:font-normal">
      <span className="hidden text-muted-foreground md:inline">
        Workspace /{" "}
      </span>
      {page.label}
    </span>
  );
}

export function WorkspaceHeading() {
  const { page } = useWorkspaceSection();
  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
        {page.label}
      </h1>
      <p className="mt-2 mb-8 text-base text-muted-foreground">
        {page.description}
      </p>
    </>
  );
}
