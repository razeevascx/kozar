"use client";

import { ChevronDown } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/hangry-ui/components/button";
import { apiRequest } from "./api";

type Tool = { name: string; gatewayName: string };

export function ConnectionTools({ id }: Readonly<{ id: string }>) {
  const [tools, setTools] = useState<Tool[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    void apiRequest<{ tools: Tool[] }>(`/mcp/connections/${id}/tools`, {
      method: "POST",
      signal,
    })
      .then((data) => {
        if (!signal.aborted) setTools(data.tools);
      })
      .catch(() => {
        if (!signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [id, attempt]);

  return (
    <div className="border-t border-border pt-4 text-sm">
      {(() => {
        if (failed) {
          return (
            <output className="flex flex-wrap items-center justify-between px-5 pb-3">
              Couldn’t load tools.
              <Button
                variant="ghost"
                onClick={() => {
                  setFailed(false);
                  setAttempt((value) => value + 1);
                }}
              >
                Retry
              </Button>
            </output>
          );
        }
        if (!tools || !tools.length) {
          return (
            <output className="block px-5 pb-4 text-muted-foreground">
              {tools ? "This server has no tools." : "Loading tools…"}
            </output>
          );
        }
        return <ToolList tools={tools} />;
      })()}
    </div>
  );
}

export function ToolList({
  tools,
}: Readonly<{ tools: readonly { name: string; gatewayName?: string }[] }>) {
  return (
    <ul
      className="max-h-64 divide-y divide-border overflow-y-auto px-5"
      tabIndex={0}
      aria-label="Server tools"
    >
      {tools.map((tool) => (
        <li key={tool.name} className="space-y-1 pt-3 pb-3 first:pt-0">
          <h4 className="font-medium wrap-anywhere">{tool.name}</h4>
          {tool.gatewayName ? (
            <code className="inline-block rounded-md bg-muted px-1.5 py-0.5 text-xs">
              {tool.gatewayName}
            </code>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

export function ToolToggle({
  count,
  expanded,
  disabled,
  onToggle,
  label,
}: Readonly<{
  count?: number;
  expanded: boolean;
  disabled?: boolean;
  onToggle: () => void;
  label?: string;
}>) {
  return (
    <div
      data-connection-controls=""
      className="border-t border-border px-4 py-3"
    >
      <Button
        type="button"
        variant="secondary"
        className="w-full justify-between! px-3! [&[aria-expanded=true]_svg]:rotate-180"
        aria-expanded={expanded}
        disabled={disabled}
        onClick={onToggle}
      >
        {label ?? `${count} ${count === 1 ? "tool" : "tools"}`}
        <ChevronDown
          size={16}
          aria-hidden="true"
          className="motion-safe:transition-[rotate] motion-safe:duration-200 motion-safe:ease-out"
        />
      </Button>
    </div>
  );
}
