import { PublicFrame } from "./public-frame";
import type { ReactNode } from "react";
import { Footer } from "@/components/footer";
import { Navbar } from "@/components/navbar";

export default function PublicLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <PublicFrame>
      <Navbar />
      <main className="mx-auto w-[92%] max-w-6xl">{children}</main>
      <Footer />
    </PublicFrame>
  );
}
