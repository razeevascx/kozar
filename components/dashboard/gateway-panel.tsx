"use client";
import { endpointStyle } from "./styles";
import Link from "next/link";
import { useState } from "react";
import { Card, CardHeader } from "@/components/ui/card";
import { CopyButton } from "@/components/ui/copy-button";

export function GatewayPanel({ gatewayUrl }: { gatewayUrl: string }) {
  const [mode, setMode] = useState<"oauth" | "token">("oauth");
  const config = JSON.stringify(
    {
      mcpServers: {
        kozar: {
          url: gatewayUrl,
          ...(mode === "token"
            ? { headers: { Authorization: "Bearer YOUR_GATEWAY_TOKEN" } }
            : {}),
        },
      },
    },
    null,
    2,
  );
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <h2>Connection settings</h2>
        </CardHeader>
        <div className="space-y-5 p-5 sm:p-6">
          <label htmlFor="gateway-url">Gateway endpoint</label>
          <div className={endpointStyle}>
            <input
              id="gateway-url"
              value={gatewayUrl}
              readOnly
              onFocus={(event) => event.currentTarget.select()}
            />
            <CopyButton value={gatewayUrl} />
          </div>
          <div
            className="grid grid-cols-2 rounded-xl bg-muted p-1 [&_button]:rounded-lg [&_button]:py-2 [&_button]:text-sm [&_button[aria-pressed=true]]:bg-card [&_button[aria-pressed=true]]:shadow-sm"
            role="group"
            aria-label="Authentication method"
          >
            <button
              type="button"
              aria-pressed={mode === "oauth"}
              onClick={() => setMode("oauth")}
            >
              OAuth
            </button>
            <button
              type="button"
              aria-pressed={mode === "token"}
              onClick={() => setMode("token")}
            >
              Gateway token
            </button>
          </div>
          <p className="text-sm leading-6 text-muted-foreground">
            {mode === "oauth" ? (
              "Add this URL in an OAuth-compatible MCP client and sign in to your Kozar account when prompted."
            ) : (
              <>
                Generate a token in{" "}
                <Link className="underline" href="/dashboard/tokens">
                  Access Tokens
                </Link>
                , then replace <code>YOUR_GATEWAY_TOKEN</code> in the JSON. Keep
                the token private.
              </>
            )}
          </p>
        </div>
      </Card>
      <Card>
        <CardHeader>
          <h2>Client configuration</h2>
          <CopyButton key={mode} value={config} label="Copy JSON" />
        </CardHeader>
        <div className="space-y-4 p-5 sm:p-6">
          <pre className="overflow-x-auto rounded-xl bg-zinc-950 p-5 text-xs leading-6 text-zinc-100">
            <code>{config}</code>
          </pre>
          <p className="text-sm leading-6 text-muted-foreground">
            Client configuration formats vary. Use the remote MCP server option
            in your AI app.
          </p>
        </div>
      </Card>
    </div>
  );
}
