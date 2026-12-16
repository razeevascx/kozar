import { ClerkProvider } from "@clerk/nextjs";
import { LegalLinks } from "@/components/footer";
import { Suspense, type ReactNode } from "react";
import { Brand } from "@/components/brand";
import { CliHeaderAvatar } from "./cli/header-avatar";
import { ThemeSwitcher } from "@/components/hangry-ui/components/theme-switcher";

const frame = "mx-auto w-[92%] max-w-6xl border-x-2 border-border px-4 sm:px-6";

export const metadata = { robots: { index: false, follow: false } };

export default function AuthLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <ClerkProvider>
      <div className="grid min-h-dvh grid-rows-[auto_1fr_auto] bg-background text-foreground dark:scheme-dark">
        <header className="border-b-2 border-border">
          <div className={`${frame} flex items-center justify-between py-2.5`}>
            <Brand />
            <div className="flex items-center gap-3">
              <ThemeSwitcher />
              <Suspense
                fallback={<span className="sr-only">Loading profile…</span>}
              >
                <CliHeaderAvatar />
              </Suspense>
            </div>
          </div>
        </header>
        <main
          className={`${frame} flex min-w-0 justify-center overflow-x-clip`}
        >
          <div className="flex w-full max-w-[410px] min-w-0 flex-col justify-center border-x border-border py-8 has-[[data-cli-approval]]:max-w-md">
            <div className="relative flex justify-center bg-neutral-100 p-1 before:pointer-events-none before:absolute before:-inset-x-[100vw] before:-inset-y-px before:border-y before:border-border dark:bg-neutral-800">
              <Suspense fallback={<output>Loading account form…</output>}>
                {children}
              </Suspense>
            </div>
          </div>
        </main>
        <footer className="border-t-2 border-border">
          <div className={`${frame} flex justify-center py-5`}>
            <LegalLinks />
          </div>
        </footer>
      </div>
    </ClerkProvider>
  );
}
