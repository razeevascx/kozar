import { Toaster } from "@/components/hangry-ui/components/toast";
import { UserButton } from "@clerk/nextjs";
import { Menu } from "lucide-react";
import { Suspense, type ReactNode } from "react";
import { MobileSidebar, Sidebar } from "@/components/dashboard/sidebar";
import {
  WorkspaceTitle,
  WorkspaceHeading,
} from "@/components/dashboard/workspace-navigation";
import { SetupState } from "@/components/dashboard/setup-state";
import { ThemeSwitcher } from "@/components/hangry-ui/components/theme-switcher";
import { OAuthCallback } from "@/components/dashboard/oauth-client-fields";
import { oauthCallbackUrl } from "@/lib/mcp/paths";
import { getSetupStatus } from "@/lib/config";

export default function DashboardLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  const setup = getSetupStatus();
  if (!setup.ready) return <SetupState missing={setup.missing} />;

  return (
    <div className="min-h-dvh bg-muted/40 text-foreground md:grid md:grid-cols-[224px_minmax(0,1fr)] lg:grid-cols-[256px_minmax(0,1fr)]">
      <Toaster />
      <Sidebar />
      <div className="min-w-0">
        <header className="flex min-h-18 items-center gap-4 border-b border-border bg-background px-4 sm:px-8">
          <button
            type="button"
            popoverTarget="workspace-menu"
            aria-label="Open workspace sidebar"
            className="grid size-10 place-items-center rounded-md border border-border md:hidden"
          >
            <Menu size={20} />
          </button>
          <MobileSidebar />
          <Suspense
            fallback={
              <span className="text-sm text-muted-foreground">Workspace</span>
            }
          >
            <WorkspaceTitle />
          </Suspense>
          <div className="ml-auto flex items-center gap-4">
            <ThemeSwitcher />
            <UserButton />
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-9 sm:px-8 lg:p-12">
          <Suspense
            fallback={
              <output
                className="mb-8 block h-18 rounded-md bg-muted"
                aria-label="Loading page heading"
              />
            }
          >
            <WorkspaceHeading />
          </Suspense>
          <OAuthCallback value={oauthCallbackUrl()}>{children}</OAuthCallback>
        </main>
      </div>
    </div>
  );
}
