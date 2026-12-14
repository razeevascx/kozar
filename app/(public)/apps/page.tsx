import { Directory } from "./directory";

export const metadata = { title: "Explore MCP apps · Kozar" };

export default function AppsPage() {
  return (
    <div className="py-12 sm:py-20">
      <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
        Explore apps
      </h1>
      <p className="mt-4 mb-8 max-w-xl text-base text-muted-foreground">
        Find a remote MCP server to connect to your AI clients through Kozar.
      </p>
      <Directory />
    </div>
  );
}
