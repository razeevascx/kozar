import { ClerkProvider } from "@clerk/nextjs";
import { LegalLinks } from "@/components/footer";
import { Suspense, type ReactNode } from "react";
import { Brand } from "@/components/brand";
import { ThemeSwitcher } from "@/components/hangry-ui/components/theme-switcher";

export const metadata = { robots: { index: false, follow: false } };

export default function AuthLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <ClerkProvider>
      <div className="grid min-h-dvh grid-rows-[auto_1fr_auto] place-items-center bg-background px-5 py-8 text-foreground dark:scheme-dark">
        <header className="flex w-full max-w-6xl items-center justify-between">
          <Brand />
          <ThemeSwitcher />
        </header>
        <main className="flex w-full max-w-md min-w-0 justify-center py-8">
          <Suspense fallback={<output>Loading account form…</output>}>
            {children}
          </Suspense>
        </main>
        <LegalLinks />
      </div>
    </ClerkProvider>
  );
}
