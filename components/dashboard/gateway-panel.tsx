"use client";
import { endpointStyle } from "./styles";


import { Card, CardHeader } from "@/components/ui/card";
import { CopyButton } from "@/components/ui/copy-button";

export function GatewayPanel({ gatewayUrl }: { gatewayUrl: string }) {
  const config = JSON.stringify({mcpServers:{kozar:{url:gatewayUrl}}},null,2);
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
          <p className="text-sm leading-6 text-muted-foreground">
            Add this URL as a remote MCP server in an OAuth-compatible client.
            Sign in to Kozar with Clerk and approve the client when prompted.
            API keys and browser session tokens cannot authorize MCP requests.
          </p>
        </div>
      </Card>
      <Card>
        <CardHeader>
          <h2>Client configuration</h2>
          <CopyButton value={config} label="Copy JSON" />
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
