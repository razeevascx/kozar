import {
  ErrorCode,
  McpError,
  type CallToolResult,
} from "@modelcontextprotocol/sdk/types.js";
import type { ToolCallLog } from "@/lib/connections/types";

function failure(error: unknown, signal: AbortSignal): ToolCallLog["outcome"] {
  if (signal.aborted) return "cancelled";
  if (error instanceof McpError) {
    return error.code === ErrorCode.RequestTimeout
      ? "timeout"
      : "protocol_error";
  }
  return error instanceof Error && error.name === "TimeoutError"
    ? "timeout"
    : "failed";
}

export async function trackToolCall(
  tool: string,
  argumentCount: number,
  signal: AbortSignal,
  invoke: () => Promise<CallToolResult>,
  save: (entry: ToolCallLog) => Promise<void>,
): Promise<CallToolResult> {
  const sentAt = new Date().toISOString();
  const start = performance.now();
  let outcome: ToolCallLog["outcome"] = "failed";
  let response: ToolCallLog["response"];
  try {
    const result = await invoke();
    outcome = result.isError ? "tool_error" : "success";
    response = {
      count: result.content.length,
      types: [...new Set(result.content.map((part) => part.type))],
      structured: result.structuredContent !== undefined,
    };
    return result;
  } catch (error) {
    outcome = failure(error, signal);
    throw error;
  } finally {
    try {
      await save({
        tool,
        sentAt,
        finishedAt: new Date().toISOString(),
        durationMs: Math.round(performance.now() - start),
        argumentCount,
        outcome,
        response,
      });
    } catch {
      // A logging failure must never cause a completed tool action to be retried.
      console.warn("Could not record tool activity.");
    }
  }
}
