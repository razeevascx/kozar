import Link from "next/link";
import Logo from "@/components/ui/Logo";
import { ThemeSwitcher } from "@/components/hangry-ui/components/theme-switcher";

export const primaryLink =
  "inline-flex min-h-11 items-center rounded-md bg-foreground px-5 text-sm font-medium text-background transition-[transform,opacity] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] [@media(hover:hover)]:hover:opacity-85";

const navLinks =
  "flex items-center justify-center gap-6 max-md:justify-between max-md:gap-1 max-md:text-xs text-sm font-medium text-muted-foreground [&_a]:transition-colors [&_a]:duration-150 [@media(hover:hover)]:[&_a:hover]:text-foreground";

export const productLinks = [
  ["Apps", "/apps"],
  ["Features", "/#features"],
  ["How it works", "/#how-it-works"],
  ["Setup", "/#setup"],
  ["FAQ", "/#faq"],
];

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 bg-transparent transition-colors in-data-[scrolled=true]:bg-background/80 in-data-[scrolled=true]:backdrop-blur-md">
      <div className="mx-auto flex w-[92%] max-w-6xl flex-wrap items-center justify-between gap-y-3 py-3.5 sm:py-4 [&>nav]:max-md:order-last [&>nav]:max-md:w-full">
        <Link href="/" aria-label="Kozar home">
          <Logo alt="" className="size-9 max-[800px]:size-8" />
        </Link>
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
