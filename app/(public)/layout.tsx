import type { ReactNode } from "react";
import { SiteFooter, SiteHeader } from "@/components/public-site";

export default function PublicLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <div id="top" className="text-foreground">
      <SiteHeader />
      <main className="mx-auto w-[min(1120px,92%)]">{children}</main>
      <SiteFooter />
    </div>
  );
}
