"use client";
import Link from "next/link";
import { useState } from "react";
import { Card, CardHeader } from "@/components/ui/card";
import { CopyButton } from "@/components/ui/copy-button";
import { Icon } from "@/components/ui/icon";

export function GatewayPanel({ gatewayUrl }: { gatewayUrl: string }) {
  const [mode, setMode] = useState<"oauth" | "token">("oauth");
  const config = JSON.stringify({ mcpServers: { kozar: { url: gatewayUrl, ...(mode === "token" ? { headers: { Authorization: "Bearer YOUR_GATEWAY_TOKEN" } } : {}) } } }, null, 2);
  return <Card id="gateway" className="gateway-panel"><CardHeader><div><span className="section-icon"><Icon name="link" /></span><h2>Your gateway</h2><p>One URL for every AI client.</p></div></CardHeader><div className="gateway-content"><label htmlFor="gateway-url">Gateway endpoint</label><div className="endpoint-field"><input id="gateway-url" value={gatewayUrl} readOnly onFocus={(event) => event.currentTarget.select()} /><CopyButton value={gatewayUrl} /></div><div className="segmented-control" role="group" aria-label="Authentication method"><button type="button" aria-pressed={mode === "oauth"} onClick={() => setMode("oauth")}>OAuth</button><button type="button" aria-pressed={mode === "token"} onClick={() => setMode("token")}>Gateway token</button></div><p className="small muted">{mode === "oauth" ? "Add this URL in an OAuth-compatible MCP client and sign in to your Kozar account when prompted." : <>Generate a token in <Link className="underline" href="/dashboard/tokens">Access tokens</Link>, then replace <code>YOUR_GATEWAY_TOKEN</code> in the JSON. Keep the token private.</>}</p><div className="code-block"><div className="code-header"><span>Client configuration</span><CopyButton key={mode} value={config} label="Copy JSON" /></div><pre><code>{config}</code></pre></div><p className="small muted">Client configuration formats vary. Use the remote MCP server option in your AI app.</p></div></Card>;
}
