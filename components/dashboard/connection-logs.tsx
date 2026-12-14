import { MotionCard, CardHeader } from "@/components/ui/card";
import { ToolCallLogs } from "./tool-call-logs";
import type { ConnectionLogEntry, ToolCallLog } from "@/lib/connections/types";

const events = {
  test: "Connection test",
  discovery: "Gateway tool discovery",
  call: "Gateway tool request",
  oauth: "OAuth update",
  status: "Last known status",
};

function outcome({ status, toolCount }: ConnectionLogEntry) {
  switch (status) {
    case "connected":
      return `Connected · ${toolCount} ${toolCount === 1 ? "tool" : "tools"}`;
    case "authorization_required":
      return "Authorization required";
    case "untested":
      return "Awaiting connection test";
    case "error":
      return "Failed · Check the server URL and credentials";
  }
}

function timestamp(at: string) {
  return new Date(at).toLocaleString("en-GB", { timeZone: "UTC" }) + " UTC";
}

export function ConnectionLogs({
  name,
  createdAt,
  logs,
  calls,
}: Readonly<{
  name: string;
  createdAt: string;
  logs: ConnectionLogEntry[];
  calls: ToolCallLog[];
}>) {
  return (
    <div data-collection="" className="grid items-start gap-6 xl:grid-cols-2">
      <ToolCallLogs calls={calls} name={name} />
      <MotionCard>
        <CardHeader>
          <h2>Connection updates</h2>
        </CardHeader>
        <ol className="divide-y divide-border px-5 text-sm [&_li]:py-4 [&_time]:text-xs [&_time]:text-muted-foreground">
          {logs.map((entry) => (
            <li key={`${entry.at}-${entry.event}-${entry.status}`}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <strong className="font-medium">{events[entry.event]}</strong>
                <time dateTime={entry.at}>{timestamp(entry.at)}</time>
              </div>
              <p
                data-status={entry.status}
                className="mt-1 text-muted-foreground data-[status=connected]:text-emerald-700 data-[status=error]:text-red-600 dark:data-[status=connected]:text-emerald-300 dark:data-[status=error]:text-red-300"
              >
                {outcome(entry)}
              </p>
            </li>
          ))}
          <li className="flex flex-wrap items-baseline justify-between gap-2">
            <strong className="font-medium">Server added</strong>
            <time dateTime={createdAt}>{timestamp(createdAt)}</time>
          </li>
        </ol>
      </MotionCard>
    </div>
  );
}
