"use client";

import { Button } from "@/components/hangry-ui/components/button";
import * as motion from "motion/react-client";
import { entry } from "@/components/ui/entry";
import { Menu } from "@base-ui/react/menu";
import { Card } from "@/components/ui/card";
import { ChevronDown } from "lucide-react";
import { legal } from "./legal-links";
import Link from "next/link";
import Logo from "@/components/ui/Logo";
import { ThemeSwitcher } from "@/components/hangry-ui/components/theme-switcher";

type NavbarLink = [label: string, href: string, description: string];

const products: NavbarLink[] = [
  ["CLI", "/doc/cli", "Inspect and run MCP tools from your terminal."],
  ["MCP", "/doc/mcp", "Connect your AI assistants to the Kozar gateway."],
];

function NavbarMenu({
  label,
  links,
}: Readonly<{ label: string; links: NavbarLink[] }>) {
  return (
    <Menu.Root>
      <Menu.Trigger className="group flex h-8 items-center gap-1 transition-colors hover:text-foreground data-popup-open:text-foreground">
        {label}
        <ChevronDown
          className="size-3.5 transition-transform group-data-popup-open:rotate-180 motion-reduce:transition-none"
          aria-hidden="true"
        />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner sideOffset={24} alignOffset={-29} className="z-50">
          <Menu.Popup
            render={<Card />}
            className="grid w-[min(92vw,21rem)] gap-2 bg-zinc-100! p-2 text-sm shadow-xl shadow-black/15 sm:w-[29rem] sm:grid-cols-2 dark:bg-zinc-950!"
          >
            {links.map(([label, href, description]) => (
              <Menu.LinkItem
                key={href}
                render={<Link href={href} />}
                className="group block rounded-md focus-visible:-outline-offset-2! focus-visible:outline-foreground/50!"
              >
                <Card className="h-full px-3.5 py-10 transition-colors group-data-highlighted:bg-muted">
                  <span className="font-semibold">{label}</span>
                  <p className="mt-1.5 text-[13px] leading-5 text-muted-foreground">
                    {description}
                  </p>
                </Card>
              </Menu.LinkItem>
            ))}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

export function Navbar() {
  return (
    <motion.header
      {...entry()}
      className="sticky top-0 z-40 border-b-2 border-border bg-transparent transition-colors in-data-[scrolled=true]:bg-background/80 in-data-[scrolled=true]:backdrop-blur-md"
    >
      <div className="mx-auto grid w-[92%] max-w-6xl grid-cols-[1fr_auto] items-center gap-2 border-x-2 border-border px-4 py-2.5 sm:grid-cols-[1fr_auto_1fr] sm:px-6">
        <Link className="justify-self-start" href="/" aria-label="Kozar home">
          <Logo alt="" className="size-9 max-[800px]:size-8" />
        </Link>
        <nav
          aria-label="Main"
          className="flex items-center gap-3 justify-self-center text-sm font-medium text-muted-foreground max-sm:order-last max-sm:col-span-full min-[375px]:gap-6"
        >
          <NavbarMenu label="Products" links={products} />
          <Link
            href="/apps"
            className="transition-colors hover:text-foreground"
          >
            Apps
          </Link>
          <Link href="/doc" className="transition-colors hover:text-foreground">
            Docs
          </Link>
          <NavbarMenu label="Legal" links={legal} />
        </nav>
        <div className="flex items-center gap-2 justify-self-end whitespace-nowrap sm:gap-3">
          <ThemeSwitcher />
          <span aria-hidden="true" className="h-5 w-px shrink-0 bg-border" />
          <Button className="px-3! sm:px-5!" prefetch={false} href="/dashboard">
            Get Started
          </Button>
        </div>
      </div>
    </motion.header>
  );
}
