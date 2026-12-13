import { auth } from "@clerk/nextjs/server";
import { ConnectionsPanel } from "@/components/dashboard/connections-panel";

export const metadata = { title: "Connections · Kozar" };

export default async function ConnectionsPage() {
  await auth.protect();
  return <ConnectionsPanel />;
}
