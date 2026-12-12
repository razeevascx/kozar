import Link from "next/link";
import type { ReactNode } from "react";
import { Brand } from "@/components/brand";
import { ThemeSwitcher } from "@/components/hangry-ui/components/theme-switcher";

const navLinks = "flex items-center justify-center gap-6 text-sm text-muted-foreground [&_a:hover]:text-foreground [&_a:hover]:underline underline-offset-4";
export const primaryLink = "inline-flex min-h-11 items-center rounded-lg bg-foreground px-4 text-sm font-medium text-background hover:opacity-85";

export function LegalLinks() {
  return (
    <nav aria-label="Legal" className={navLinks}>
      <Link href="/terms">Terms of Service</Link>
      <Link href="/privacy">Privacy Policy</Link>
    </nav>
  );
}

export function PublicSite({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto w-[min(1120px,92%)] text-foreground">
      <header className="flex flex-wrap items-center justify-between gap-y-3 border-b border-border py-4 sm:py-5 [&>nav]:max-sm:order-last [&>nav]:max-sm:w-full">
        <Brand />
        <nav aria-label="Main" className={navLinks}>
          <Link href="/#how-it-works">How it works</Link>
          <Link href="/#setup">Setup</Link>
        </nav>
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-4">
          <ThemeSwitcher />
          <Link className={primaryLink} href="/dashboard">Dashboard</Link>
        </div>
      </header>
      <main>{children}</main>
      <footer className="flex flex-col items-center justify-between gap-6 border-t border-border py-10 text-sm sm:flex-row">
        <Brand />
        <LegalLinks />
        <Link href="/#setup">Get started</Link>
      </footer>
    </div>
  );
}

export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <PublicSite>
      <article className="mx-auto max-w-2xl py-16 text-base leading-7 text-muted-foreground sm:py-24 [&_h1]:mb-4 [&_h1]:text-4xl [&_h1]:font-semibold [&_h1]:tracking-tight [&_h1]:text-foreground [&_h2]:mt-10 [&_h2]:mb-2 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-foreground [&_a]:underline [&_a]:underline-offset-4">
        <h1>{title}</h1>
        <p>Last updated December 12, 2026</p>
        {children}
      </article>
    </PublicSite>
  );
}
