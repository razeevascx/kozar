import { legal } from "./legal-links";
import Link from "next/link";
import { Brand } from "@/components/brand";

const footerAction =
  "flex-auto rounded-md px-2 py-3.5 text-center text-sm font-medium whitespace-nowrap sm:flex-none sm:text-base transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] sm:px-6";

const navLinks =
  "flex items-center justify-center gap-6 text-sm text-muted-foreground [&_a:hover]:text-foreground [&_a:hover]:underline underline-offset-4";

const productLinks = [
  ["Apps", "/apps"],
  ["Features", "/#features"],
  ["How it works", "/#how-it-works"],
  ["Setup", "/#setup"],
  ["FAQ", "/#faq"],
];

const columns = [
  {
    title: "Product",
    links: productLinks,
  },
  {
    title: "Workspace",
    links: [
      ["Connections", "/dashboard/connections"],
      ["Agents", "/dashboard/agents"],
    ],
  },
  { title: "Legal", links: legal },
];

function Links({ items }: Readonly<{ items: string[][] }>) {
  return items.map(([label, href]) => (
    <Link
      key={href}
      href={href}
      prefetch={href.startsWith("/dashboard") ? false : null}
    >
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
    <footer className="bg-zinc-950 text-zinc-50 dark:border-t-2 dark:border-zinc-800">
      <div className="mx-auto w-[92%] max-w-6xl border-x-2 border-zinc-800">
        <div className="flex flex-wrap items-center justify-between gap-6 border-b-2 border-zinc-800 px-4 py-10 sm:px-6 sm:py-12">
          <h2 className="text-3xl font-medium tracking-tight text-balance xl:text-4xl">
            Bring your tools to every AI client.
          </h2>
          <div className="flex w-full gap-2 sm:w-auto sm:gap-3">
            <Link
              prefetch={false}
              href="/dashboard"
              className={`${footerAction} raised-button bg-primary text-primary-foreground hover:opacity-85`}
            >
              Get Started
            </Link>
            <Link
              prefetch={false}
              href="/dashboard/connections"
              data-button-variant="secondary"
              className={footerAction}
            >
              Connect a server
            </Link>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-[2fr_1fr_1fr_1fr]">
          <div className="col-span-full px-4 py-6 max-lg:border-b-2 max-lg:border-zinc-800 sm:px-6 lg:col-span-1 lg:pt-4">
            <Brand />
            <p className="mt-4 max-w-60 text-sm leading-6 text-zinc-400">
              A personal gateway for your remote MCP servers.
            </p>
          </div>
          {columns.map(({ title, links }) => (
            <nav
              key={title}
              aria-label={title}
              className="border-zinc-800 text-sm text-zinc-400 max-sm:last:border-t-2 max-sm:first-of-type:row-span-2 lg:border-l-2 [&_a:hover]:text-white [&+nav]:border-l-2"
            >
              <h3 className="border-b-2 border-zinc-800 px-4 py-4 font-medium text-white sm:px-6">
                {title}
              </h3>
              <div className="flex flex-col items-start gap-3 px-4 py-4 sm:px-6 sm:pb-6">
                <Links items={links} />
              </div>
            </nav>
          ))}
        </div>
        <div className="flex justify-between border-t-2 border-zinc-800 px-4 py-6 text-sm text-zinc-400 sm:px-6">
          <span>© 2026 Kozar</span>
          <a href="#top" className="hover:text-white">
            Back to top ↑
          </a>
        </div>
      </div>
    </footer>
  );
}
