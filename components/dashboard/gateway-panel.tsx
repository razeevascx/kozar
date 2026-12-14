import { gatewayJson } from "@/lib/mcp/gateway-url";
import { CodeBlock } from "@/components/hangry-ui/components/code-block";

export function GatewayPanel({ gatewayUrl }: Readonly<{ gatewayUrl: string }>) {
  return (
    <div className="space-y-3">
      <CodeBlock code={gatewayUrl} filename="Gateway URL" language="text" />
      <details>
        <summary className="cursor-pointer text-sm font-medium">
          Show JSON configuration
        </summary>
        <div className="mt-3">
          <CodeBlock
            code={gatewayJson(gatewayUrl)}
            language="json"
            filename="mcp.json"
          />
        </div>
      </details>
    </div>
  );
}
