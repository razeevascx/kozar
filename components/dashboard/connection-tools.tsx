"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { apiRequest } from "./api";

type Tool = { name: string; gatewayName: string; description?: string };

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
        return (
          <ul
            className="max-h-64 divide-y divide-border overflow-y-auto px-5"
            tabIndex={0}
            aria-label="Server tools"
          >
            {tools.map((tool) => (
              <li key={tool.name} className="space-y-1 pt-3 pb-3 first:pt-0">
                <h4 className="font-medium">{tool.name}</h4>
                <code className="inline-block rounded-md bg-muted px-1.5 py-0.5 text-xs">
                  {tool.gatewayName}
                </code>
                <p className="leading-5 text-muted-foreground">
                  {tool.description || "No description provided."}
                </p>
              </li>
            ))}
          </ul>
        );
      })()}
    </div>
  );
}
