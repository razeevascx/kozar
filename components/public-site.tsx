import Link from "next/link";
import type { ReactNode } from "react";
import { Brand } from "@/components/brand";
import { ThemeSwitcher } from "@/components/hangry-ui/components/theme-switcher";

const navLinks =
  "flex items-center justify-center gap-6 text-sm font-medium text-muted-foreground [&_a]:transition-colors [&_a]:duration-150 [@media(hover:hover)]:[&_a:hover]:text-foreground";
export const primaryLink =
  "inline-flex min-h-11 items-center rounded-full bg-foreground px-5 text-sm font-medium text-background transition-[transform,opacity] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] [@media(hover:hover)]:hover:opacity-85";

const product = [
  ["Features", "/#features"],
  ["How it works", "/#how-it-works"],
  ["Setup", "/#setup"],
  ["FAQ", "/#faq"],
];
const legal = [
  ["Terms of Service", "/terms"],
  ["Privacy Policy", "/privacy"],
];
const columns = [
  { title: "Product", links: product },
  {
    title: "Workspace",
    links: [
      ["Connections", "/dashboard/connections"],
      ["Gateway", "/dashboard/gateway"],
    ],
  },
  { title: "Legal", links: legal },
];

function Links({ items }: { items: string[][] }) {
  return items.map(([label, href]) => (
    <Link key={href} href={href}>
      {label}
    </Link>
  ));
}

export function LegalLinks() {
  return (
    <nav aria-label="Legal" className={navLinks}>
      <Links items={legal} />
    </nav>
  );
}

export function SiteFooter() {
  return (
    <footer className="bg-zinc-950 text-zinc-50 dark:border-t dark:border-zinc-800">
      <div className="mx-auto w-[min(1120px,92%)]">
        <div className="flex flex-wrap items-center justify-between gap-6 border-b border-zinc-800 py-12 sm:py-16">
          <h2 className="max-w-lg text-3xl font-medium tracking-tight text-balance sm:text-5xl">
            Bring your tools to every AI client.
          </h2>
          <Link
            href="/dashboard/connections"
            className="rounded-full bg-white px-6 py-3.5 font-medium text-zinc-950 hover:bg-zinc-200"
          >
            Connect a server
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-9 py-12 sm:grid-cols-3 lg:grid-cols-[2fr_1fr_1fr_1fr] lg:py-16">
          <div className="col-span-full lg:col-span-1">
            <Brand />
            <p className="mt-4 max-w-60 text-sm leading-6 text-zinc-400">
              A personal gateway for your remote MCP servers.
            </p>
          </div>
          {columns.map(({ title, links }) => (
            <nav
              key={title}
              aria-label={title}
              className="flex flex-col items-start gap-3 text-sm text-zinc-400 [&_a:hover]:text-white"
            >
              <h3 className="mb-1 font-medium text-white">{title}</h3>
              <Links items={links} />
            </nav>
          ))}
        </div>
        <div className="flex justify-between border-t border-zinc-800 py-6 text-sm text-zinc-400">
          <span>© 2026 Kozar</span>
          <a href="#top" className="hover:text-white">
            Back to top ↑
          </a>
        </div>
      </div>
    </footer>
  );
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex w-[min(1120px,92%)] flex-wrap items-center justify-between gap-y-3 py-3.5 sm:py-4 [&>nav]:max-sm:order-last [&>nav]:max-sm:w-full">
        <Brand />
        <nav aria-label="Main" className={navLinks}>
          <Links items={product} />
        </nav>
        <div className="flex items-center gap-2 sm:gap-3">
          <ThemeSwitcher />
          <Link className={primaryLink} href="/dashboard">
            Dashboard
          </Link>
        </div>
      </div>
    </header>
  );
}

export function LegalPage({
  title,
  children,
}: Readonly<{ title: string; children: ReactNode }>) {
  return (
    <article className="mx-auto max-w-2xl py-16 text-base leading-7 text-muted-foreground sm:py-24 [&_a]:underline [&_a]:underline-offset-4 [&_h1]:mb-4 [&_h1]:text-4xl [&_h1]:font-semibold [&_h1]:tracking-tight [&_h1]:text-foreground [&_h2]:mt-10 [&_h2]:mb-2 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-foreground">
      <h1>{title}</h1>
      <p>Last updated December 12, 2026</p>
      {children}
    </article>
  );
}
