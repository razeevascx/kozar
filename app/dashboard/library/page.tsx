import { auth } from "@clerk/nextjs/server";
import { Suspense } from "react";
import { WorkspaceLayout } from "@/components/dashboard/workspace-layout";
import { LibraryContent } from "@/components/dashboard/library-content";

export default async function LibraryPage() {
  await auth.protect();
  return <WorkspaceLayout active="/dashboard/library" title="Library"><main className="dashboard-main"><div className="dashboard-heading"><div><span className="eyebrow">TOOLS FROM YOUR SERVERS</span><h1>Tool library</h1><p>Browse the tools available through your Kozar gateway.</p></div></div><Suspense fallback={<LibraryLoading />}><LibraryContent /></Suspense></main></WorkspaceLayout>;
}

function LibraryLoading() {
  return <div className="library-groups" aria-label="Loading tools" aria-busy="true"><section className="library-group library-skeleton"><div /><div /><div /></section></div>;
}
