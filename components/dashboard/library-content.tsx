import Link from "next/link";
import { Card } from "@/components/ui/card";
import { auth } from "@clerk/nextjs/server";
import { listConnections } from "@/lib/connections/store";
import { gatewayToolName } from "@/lib/mcp/tool-names";
import { listUpstreamTools, withUpstreamClient } from "@/lib/mcp/client";

export async function LibraryContent() {
  const { userId } = await auth();
  if (!userId) return null;
  const connections = await listConnections(userId);
  const results = await Promise.allSettled(
    connections.map(async (connection) => ({
      connection,
      tools: await withUpstreamClient(connection, listUpstreamTools),
    })),
  );
  const groups = results.flatMap((result) =>
    result.status === "fulfilled" ? [result.value] : [],
  );
  const totalTools = groups.reduce(
    (total, group) => total + group.tools.length,
    0,
  );

  const failed = connections.filter(
    (_, index) => results[index].status === "rejected",
  );
  return (
    <div className="space-y-5">
      {failed.length > 0 && (
        <p
          className="rounded-xl bg-amber-500/10 p-4 wrap-anywhere"
          role="status"
        >
          Couldn’t load tools from {failed.map(({ name }) => name).join(", ")}.{" "}
          <Link href="/dashboard/connections" className="underline">
            Review connections
          </Link>
        </p>
      )}
      {!connections.length ? (
        <Card className="py-16 px-5 text-center">
          <h2 className="text-xl font-semibold">No tools yet</h2>
          <p className="mt-2 mb-6 text-muted-foreground">
            Connect a remote server to discover its tools here.
          </p>
          <Link
            className="inline-block rounded-lg bg-foreground px-4 py-3 text-background"
            href="/dashboard/connections"
          >
            Go to Connections
          </Link>
        </Card>
      ) : (
        <p className="text-sm text-muted-foreground">
          {totalTools} {totalTools === 1 ? "tool" : "tools"} across{" "}
          {groups.length} available {groups.length === 1 ? "server" : "servers"}
        </p>
      )}
      {groups.map(({ connection, tools }) => (
        <Card key={connection.id}>
          <details open>
            <summary className="cursor-pointer p-5 text-base font-semibold wrap-anywhere sm:px-6">
              {connection.name}{" "}
              <span className="ml-2 rounded-md bg-muted px-2 py-1 text-xs">
                {tools.length}
              </span>
            </summary>
            <ul>
              {tools.map((tool) => (
                <li
                  key={tool.name}
                  className="border-t border-border p-5 wrap-anywhere sm:px-6"
                >
                  <h3 className="mb-2 font-semibold">{tool.name}</h3>
                  <code className="rounded bg-muted px-2 py-1 text-xs">
                    {gatewayToolName(connection.slug, tool.name)}
                  </code>
                  <p className="mt-3 text-sm leading-6 text-muted-foreground">
                    {tool.description || "No description provided."}
                  </p>
                </li>
              ))}
            </ul>
            {!tools.length && (
              <p className="px-6 pb-6 text-muted-foreground">
                This server has no tools.
              </p>
            )}
          </details>
        </Card>
      ))}
    </div>
  );
}
