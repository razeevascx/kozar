import { Directory } from "./directory";

export const metadata = { title: "Explore MCP apps · Kozar" };

export default function AppsPage() {
  return (
    <div className="pt-8 sm:pt-12 motion-safe:[&_h1]:animate-(--entry-motion) motion-safe:[&>p]:animate-(--entry-motion)">
      <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
        Explore apps
      </h1>
      <p className="mt-3 mb-6 max-w-xl text-base text-muted-foreground">
        Find a remote MCP server to connect to your AI clients through Kozar.
      </p>
      <Directory />
    </div>
  );
}
