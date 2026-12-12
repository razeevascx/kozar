import { Menu, X } from "lucide-react";
import { UserButton } from "@clerk/nextjs";
import Link from "next/link";
import type { ReactNode } from "react";
import { Brand } from "@/components/brand";
import { Icon } from "@/components/ui/icon";
import { ThemeSwitcher } from "@/components/hangry-ui/components/theme-switcher";

export const sections = [
  { href: "/dashboard", label: "Overview", icon: "grid" },
  { href: "/dashboard/connections", label: "Connections", icon: "server" },
  { href: "/dashboard/library", label: "Tool Library", icon: "library" },
  { href: "/dashboard/gateway", label: "Gateway", icon: "link" },
  { href: "/dashboard/tokens", label: "Access Tokens", icon: "key" },
] as const;

type WorkspaceProps = {
  active: (typeof sections)[number]["href"];
  description: string;
  children: ReactNode;
};

export function WorkspaceLayout({
  active,
  description,
  children,
}: WorkspaceProps) {
  const title = sections.find(({ href }) => href === active)?.label;
  const navigation = (
    <nav aria-label="Workspace" className="space-y-1">
      {sections.map(({ href, label, icon }) => (
        <Link
          key={href}
          href={href}
          aria-current={active === href ? "page" : undefined}
          className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground aria-[current=page]:bg-muted aria-[current=page]:text-foreground aria-[current=page]:[&>svg]:text-accent"
        >
          <Icon name={icon} width={18} height={18} />
          {label}
        </Link>
      ))}
    </nav>
  );
  return (
    <div className="min-h-dvh bg-muted/40 text-foreground md:grid md:grid-cols-[224px_minmax(0,1fr)] lg:grid-cols-[256px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-dvh flex-col overflow-auto border-r border-border bg-background px-4 py-6 md:flex">
        <div className="px-3">
          <Brand />
        </div>
        <p className="mt-12 mb-4 px-3 text-xs font-medium text-muted-foreground">
          Personal workspace
        </p>
        {navigation}
        <div className="mt-auto pt-10">
          <Link
            href="/#faq"
            className="block border-t border-border px-3 pt-5 text-sm text-muted-foreground hover:text-foreground"
          >
            Help &amp; FAQ
          </Link>
        </div>
      </aside>
      <div className="min-w-0">
        <header className="flex min-h-18 items-center gap-4 border-b border-border bg-background px-4 sm:px-8">
          <button
            type="button"
            popoverTarget="workspace-menu"
            aria-label="Open workspace sidebar"
            className="grid size-10 place-items-center rounded-lg border border-border md:hidden"
          >
            <Menu size={20} />
          </button>
          <span className="font-medium md:hidden">{title}</span>
          <aside
            id="workspace-menu"
            key={active}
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
            {navigation}
            <Link
              href="/#faq"
              className="mt-6 block border-t border-border p-3 text-sm text-muted-foreground"
            >
              Help &amp; FAQ
            </Link>
          </aside>
          <span className="hidden text-sm text-muted-foreground md:block">
            Workspace / <span className="text-foreground">{title}</span>
          </span>
          <div className="ml-auto flex items-center gap-4">
            <ThemeSwitcher />
            <UserButton />
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-9 sm:px-8 lg:p-12">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            {title}
          </h1>
          <p className="mt-2 mb-8 text-base text-muted-foreground">
            {description}
          </p>
          {children}
        </main>
      </div>
    </div>
  );
}
