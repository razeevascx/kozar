import { siteOrigin } from "@/lib/public-pages";
import type { Metadata } from "next";
import "./globals.css";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin),
  title: "Kozar · Your personal MCP gateway",
  description:
    "Connect your MCP servers once and use them from every AI client.",
  applicationName: "Kozar",
  icons: { apple: "/kozar.png" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={cn("h-full antialiased", "font-sans")}
    >
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
