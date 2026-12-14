import type { ReactNode } from "react";
import { Menu } from "lucide-react";
import { Toaster } from "@/components/hangry-ui/components/toast";
import { MobileSidebar, Sidebar } from "@/components/dashboard/sidebar";
import { SetupState } from "@/components/dashboard/setup-state";
import { OAuthCallback } from "@/components/dashboard/oauth-client-fields";
import { oauthCallbackUrl } from "@/lib/mcp/paths";
import { getSetupStatus } from "@/lib/config";
import styles from "./dashboard.module.css";

export default function DashboardLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  const setup = getSetupStatus();
  if (!setup.ready) return <SetupState missing={setup.missing} />;

  return (
    <div
      className={`${styles.workspace} md:grid md:grid-cols-[auto_minmax(0,1fr)]`}
    >
      <Toaster />
      <Sidebar />
      <MobileSidebar />
      <main className="mx-auto w-[92%] max-w-6xl min-w-0 pt-4 pb-20 md:pt-9">
        <button
          type="button"
          popoverTarget="workspace-menu"
          aria-label="Open workspace sidebar"
          className="mb-4 grid size-10 place-items-center rounded-md border border-border bg-card md:hidden"
        >
          <Menu size={20} />
        </button>
        <OAuthCallback value={oauthCallbackUrl()}>{children}</OAuthCallback>
      </main>
    </div>
  );
}
