import { gatewayJson } from "@/lib/mcp/gateway-url";
import { CodeBlock } from "@/components/hangry-ui/components/code-block";
import { Toaster } from "@/components/hangry-ui/components/toast";

export function GatewayPanel({ gatewayUrl }: { gatewayUrl: string }) {
  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Gateway endpoint</h2>
        <p className="text-sm leading-6 text-muted-foreground">
          Add this URL as a remote MCP server in your AI client. Sign in to Kozar
          and approve the OAuth request when prompted.
        </p>
        <CodeBlock code={gatewayUrl} language="text" />
      </section>
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Client configuration</h2>
        <p className="text-sm leading-6 text-muted-foreground">
          If your client uses an MCP configuration file, add the Kozar entry to
          its mcpServers section.
        </p>
        <CodeBlock code={gatewayJson(gatewayUrl)} language="json" filename="mcp.json" />
      </section>
      <Toaster />
    </div>
  );
}
