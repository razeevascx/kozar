import { auth } from "@clerk/nextjs/server";
import { Suspense } from "react";
import { WorkspaceLayout } from "@/components/dashboard/workspace-layout";
import { LibraryContent } from "@/components/dashboard/library-content";

export const metadata = { title: "Tool Library · Kozar" };

export default async function LibraryPage() {
  await auth.protect();
  return (
    <WorkspaceLayout
      active="/dashboard/library"
      description="Browse the tools available through your Kozar gateway."
    >
      <Suspense fallback={<LibraryLoading />}>
        <LibraryContent />
      </Suspense>
    </WorkspaceLayout>
  );
}

function LibraryLoading() {
  return (
    <div
      className="space-y-3 rounded-2xl border border-border bg-card p-6"
      aria-label="Loading tools"
      aria-busy="true"
    >
      <section className="space-y-3 motion-safe:animate-pulse [&>div]:h-14 [&>div]:rounded-lg [&>div]:bg-muted">
        <div />
        <div />
        <div />
      </section>
    </div>
  );
}
