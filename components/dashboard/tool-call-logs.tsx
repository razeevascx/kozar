import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/card";
import type { ToolCallLog } from "@/lib/connections/types";

const outcomes = {
  success: "Success",
  tool_error: "Tool error",
  protocol_error: "MCP error",
  cancelled: "Cancelled",
  timeout: "Timed out",
  failed: "Request failed",
};

function time(at: string) {
  return <time dateTime={at}>{at.replace("T", " ").replace("Z", " UTC")}</time>;
}

function responseSummary(response: ToolCallLog["response"]) {
  if (!response) return "No tool result";
  return [
    `${response.count} content ${response.count === 1 ? "item" : "items"}`,
    response.types.join(", "),
    response.structured && "Structured output",
  ]
    .filter(Boolean)
    .join(" · ");
}

export function ToolCallLogs({
  calls,
  name,
}: Readonly<{ calls: ToolCallLog[]; name: string }>) {
  return (
    <Card>
      <CardHeader>
        <div className="min-w-0 wrap-anywhere">
          <h2>{name} · Tool calls</h2>
          <p>Argument values and result contents stay private.</p>
        </div>
      </CardHeader>
      {calls.length === 0 ? (
        <p className="p-6 text-sm text-muted-foreground">
          No tool calls recorded yet. Run a tool from this server through Kozar,
          then refresh this page.
        </p>
      ) : (
        <ol className="divide-y divide-border">
          {calls.map((call) => (
            <li
              key={`${call.sentAt}-${call.tool}-${call.durationMs}`}
              className="space-y-4 p-5 text-sm sm:p-6"
            >
              <div className="flex flex-wrap items-center gap-3">
                <code className="min-w-0 font-semibold wrap-anywhere">
                  {call.tool}
                </code>
                <span className="ml-auto text-xs text-muted-foreground tabular-nums">
                  {call.durationMs.toLocaleString("en-GB")} ms
                </span>
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                    call.outcome === "success"
                      ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                      : "bg-amber-500/10 text-amber-800 dark:text-amber-300"
                  }`}
                >
                  {outcomes[call.outcome]}
                </span>
              </div>
              <dl className="grid gap-4 lg:grid-cols-2 [&_dd]:mt-1 [&_dd]:text-muted-foreground [&_dt]:flex [&_dt]:items-center [&_dt]:gap-2 [&_dt]:font-medium [&_time]:text-xs [&_time]:tabular-nums">
                <div>
                  <dt>
                    <ArrowUpRight size={16} aria-hidden="true" /> Sent
                  </dt>
                  <dd>
                    tools/call · {call.argumentCount}{" "}
                    {call.argumentCount === 1 ? "argument" : "arguments"}
                  </dd>
                  <dd>{time(call.sentAt)}</dd>
                </div>
                <div>
                  <dt>
                    <ArrowDownLeft size={16} aria-hidden="true" />
                    {call.response || call.outcome === "protocol_error"
                      ? "Received"
                      : "Ended"}
                  </dt>
                  <dd>{responseSummary(call.response)}</dd>
                  <dd>{time(call.finishedAt)}</dd>
                </div>
              </dl>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}
