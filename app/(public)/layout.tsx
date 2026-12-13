import type { ReactNode } from "react";
import { Footer } from "@/components/footer";
import { Navbar } from "@/components/navbar";

export default function PublicLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <div id="top" className="text-foreground">
      <Navbar />
      <main className="mx-auto w-[92%] max-w-6xl">{children}</main>
      <Footer />
    </div>
  );
}
