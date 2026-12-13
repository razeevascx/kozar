import Link from "next/link";
import { Brand } from "@/components/brand";

const navLinks =
  "flex items-center justify-center gap-6 text-sm text-muted-foreground [&_a:hover]:text-foreground [&_a:hover]:underline underline-offset-4";

const legal = [
  ["Terms of Service", "/terms"],
  ["Privacy Policy", "/privacy"],
];

const columns = [
  {
    title: "Product",
    links: [
      ["Features", "/#features"],
      ["How it works", "/#how-it-works"],
      ["Setup", "/#setup"],
      ["FAQ", "/#faq"],
    ],
  },
  {
    title: "Workspace",
    links: [
      ["Connections", "/dashboard/connections"],
      ["Gateway", "/dashboard/gateway"],
    ],
  },
  { title: "Legal", links: legal },
];

function Links({ items }: Readonly<{ items: string[][] }>) {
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

export function Footer() {
  return (
    <footer className="bg-zinc-950 text-zinc-50 dark:border-t dark:border-zinc-800">
      <div className="mx-auto w-[92%] max-w-6xl">
        <div className="flex flex-wrap items-center justify-between gap-6 border-b border-zinc-800 py-12 sm:py-16">
          <h2 className="max-w-lg text-3xl font-medium tracking-tight text-balance sm:text-5xl">
            Bring your tools to every AI client.
          </h2>
          <Link
            href="/dashboard/connections"
            className="rounded-full bg-white px-6 py-3.5 font-medium text-zinc-950 transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] [@media(hover:hover)]:hover:bg-zinc-200"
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
