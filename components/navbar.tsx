import Link from "next/link";
import { Brand } from "@/components/brand";
import { ThemeSwitcher } from "@/components/hangry-ui/components/theme-switcher";

export const primaryLink =
  "inline-flex min-h-11 items-center rounded-md bg-foreground px-5 text-sm font-medium text-background transition-[transform,opacity] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] [@media(hover:hover)]:hover:opacity-85";

const navLinks =
  "flex items-center justify-center gap-6 text-sm font-medium text-muted-foreground [&_a]:transition-colors [&_a]:duration-150 [@media(hover:hover)]:[&_a:hover]:text-foreground";

const productLinks = [
  ["Features", "/#features"],
  ["How it works", "/#how-it-works"],
  ["Setup", "/#setup"],
  ["FAQ", "/#faq"],
];

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex w-[92%] max-w-6xl flex-wrap items-center justify-between gap-y-3 py-3.5 sm:py-4 [&>nav]:max-sm:order-last [&>nav]:max-sm:w-full">
        <Brand />
        <nav aria-label="Main" className={navLinks}>
          {productLinks.map(([label, href]) => (
            <Link key={href} href={href}>
              {label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2 sm:gap-3">
          <ThemeSwitcher />
          <Link className={primaryLink} href="/dashboard">
            Get Started
          </Link>
        </div>
      </div>
    </header>
  );
}
