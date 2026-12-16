import { ClerkProvider } from "@clerk/nextjs";
import { DashboardToolbar } from "@/components/dashboard/dashboard-toolbar";
import type { ReactNode } from "react";
import { Toaster } from "@/components/hangry-ui/components/toast";
import { MobileSidebar, Sidebar } from "@/components/dashboard/sidebar";
import { SetupState } from "@/components/dashboard/setup-state";
import { OAuthCallback } from "@/components/dashboard/oauth-client-fields";
import { oauthCallbackUrl } from "@/lib/mcp/paths";
import { getSetupStatus } from "@/lib/config";
import controls from "@/components/dashboard/controls.module.css";
import styles from "./dashboard.module.css";

export const metadata = { robots: { index: false, follow: false } };

export default function DashboardLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  const setup = getSetupStatus();
  if (!setup.ready) return <SetupState missing={setup.missing} />;

  return (
    <ClerkProvider>
      <div
        className={`${styles.workspace} ${controls.palette} flow-root md:grid md:grid-cols-[auto_minmax(0,1fr)]`}
      >
        <Toaster />
        <Sidebar />
        <MobileSidebar />
        <main className="@container mx-auto my-2 flex h-[calc(100dvh-1rem)] w-[calc(100%-1rem)] max-w-7xl min-w-0 flex-col overflow-hidden rounded-md border-2 border-border md:my-4 md:h-[calc(100dvh-2rem)] md:w-[calc(100%-2rem)]">
          <DashboardToolbar />
          <div
            className={`${styles.scrollArea} min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pt-4 pb-10 sm:px-6 md:pt-6`}
          >
            <OAuthCallback value={oauthCallbackUrl()}>{children}</OAuthCallback>
          </div>
        </main>
      </div>
    </ClerkProvider>
  );
}
