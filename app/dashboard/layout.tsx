import { UserButton } from "@clerk/nextjs";
import { Menu } from "lucide-react";
import type { ReactNode } from "react";
import { MobileSidebar, Sidebar } from "@/components/dashboard/sidebar";
import { WorkspaceTitle, WorkspaceHeading } from "@/components/dashboard/workspace-navigation";
import { SetupState } from "@/components/dashboard/setup-state";
import { ThemeSwitcher } from "@/components/hangry-ui/components/theme-switcher";
import { OAuthCallback } from "@/components/dashboard/oauth-client-fields";
import { oauthCallbackUrl } from "@/lib/mcp/paths";
import { getSetupStatus } from "@/lib/config";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const setup = getSetupStatus();
  if (!setup.ready) return <SetupState missing={setup.missing} />;

  return (
    <div className="min-h-dvh bg-muted/40 text-foreground md:grid md:grid-cols-[224px_minmax(0,1fr)] lg:grid-cols-[256px_minmax(0,1fr)]">
      <Sidebar />
      <div className="min-w-0">
        <header className="flex min-h-18 items-center gap-4 border-b border-border bg-background px-4 sm:px-8">
          <button
            type="button"
            popoverTarget="workspace-menu"
            aria-label="Open workspace sidebar"
            className="grid size-10 place-items-center rounded-lg border border-border md:hidden"
          >
            <Menu size={20} />
          </button>
          <MobileSidebar />
          <WorkspaceTitle />
          <div className="ml-auto flex items-center gap-4">
            <ThemeSwitcher />
            <UserButton />
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-9 sm:px-8 lg:p-12">
          <WorkspaceHeading />
          <OAuthCallback value={oauthCallbackUrl()}>{children}</OAuthCallback>
        </main>
      </div>
    </div>
  );
}
