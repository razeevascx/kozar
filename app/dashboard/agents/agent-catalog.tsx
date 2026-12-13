import {
  ClaudeAI,
  ClaudeCode,
  CodexLight,
  CursorLight,
  OpenAILight,
  VisualStudioCode,
} from "@ridemountainpig/svgl-react";
import { ChevronRight, ExternalLink } from "lucide-react";
import { CodeBlock } from "@/components/hangry-ui/components/code-block";
import { Sheet } from "@/components/hangry-ui/components/sheet";
import { getGatewayUrl, gatewayJson } from "@/lib/mcp/gateway-url";

const guides = [
  {
    name: "ChatGPT",
    logo: OpenAILight,
    method: "Custom MCP server",
    docs: "https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt",
    steps: [
      "Open Plugins in ChatGPT. Select + and then Add custom MCP server. Your workspace must allow custom servers.",
      "Name it Kozar, paste the public gateway URL under Connection and select OAuth.",
      "Review the permissions, sign in to Kozar and finish scanning tools. Select Kozar in a chat to use its tools.",
    ],
  },
  {
    name: "Claude",
    logo: ClaudeAI,
    method: "Custom connector",
    docs: "https://support.claude.com/en/articles/11175166-getting-started-with-custom-connectors-using-remote-mcp",
    steps: [
      "Open Customize, then Connectors. Select + Add and choose Add custom connector. A workspace admin may need to do this first.",
      "Paste the public gateway URL, select Continue and confirm the name Kozar.",
      "Select Connect, sign in to Kozar and approve access. Enable Kozar in the chat’s connectors menu.",
    ],
  },
  {
    name: "Claude Code",
    logo: ClaudeCode,
    method: "Terminal command",
    docs: "https://code.claude.com/docs/en/mcp",
    steps: [
      "Open a terminal in your project and run the command above.",
      "Start Claude Code in the same project. Run /mcp and select kozar to authenticate.",
      "Approve the connection in your browser, then return to /mcp to check the server status.",
    ],
  },
  {
    name: "Codex",
    logo: CodexLight,
    method: "MCP settings",
    docs: "https://developers.openai.com/codex/mcp/",
    steps: [
      "Open Settings in Codex, select MCP servers and choose Add server.",
      "Enter kozar as the name, choose Streamable HTTP and paste the gateway URL.",
      "Save and select Restart. Choose Authenticate to sign in to Kozar, then use /mcp to check the connection.",
    ],
  },
  {
    name: "Cursor",
    logo: CursorLight,
    method: "JSON configuration",
    docs: "https://cursor.com/docs/context/mcp",
    steps: [
      "Open .cursor/mcp.json in your project, or ~/.cursor/mcp.json for all projects.",
      "Paste the configuration above. If the file already contains servers, add only the kozar entry inside mcpServers.",
      "Save the file. Open MCP settings, enable kozar and follow the OAuth prompt to sign in.",
    ],
  },
  {
    name: "VS Code",
    logo: VisualStudioCode,
    method: "Command Palette",
    docs: "https://code.visualstudio.com/docs/copilot/customization/mcp-servers",
    steps: [
      "Open the Command Palette and run MCP: Add Server.",
      "Choose HTTP, paste the gateway URL and enter kozar as the server ID. Choose where to save the configuration.",
      "Run MCP: List Servers, select kozar and start it. Sign in to Kozar when prompted, then check the tools in Copilot Chat.",
    ],
  },
];

export async function AgentCatalog() {
  const url = await getGatewayUrl();
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(
    new URL(url).hostname,
  );

  return (
    <section
      aria-label="Client setup"
      className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
    >
      {guides.map(({ name, logo: Logo, method, steps, docs }) => (
        <Sheet
          key={name}
          side="right"
          className="min-w-0"
          triggerClassName="flex w-full items-center gap-3 rounded-2xl border border-border bg-card p-5 text-left text-card-foreground transition-colors hover:border-foreground/40"
          triggerLabel={
            <>
              <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-border bg-white">
                <Logo aria-hidden="true" className="size-6" />
              </span>
              <span className="min-w-0">
                <span className="block font-semibold">{name}</span>
                <span className="block text-sm text-muted-foreground">
                  {method}
                </span>
              </span>
              <ChevronRight
                className="ml-auto text-muted-foreground"
                size={18}
                aria-hidden="true"
              />
            </>
          }
          title={`Connect ${name}`}
          description="Choose which servers this client can access during sign-in. If no prompt appears, return to Agents to set permissions and refresh the client’s tools."
        >
          <div className="space-y-6">
            {(() => {
              if (local && (name === "ChatGPT" || name === "Claude")) {
                return (
                  <p className="text-sm text-amber-800 dark:text-amber-300">
                    {name} can’t reach Kozar on this computer. Open your hosted
                    Kozar dashboard over HTTPS, then return to Agents and choose{" "}
                    {name} to copy the public gateway URL.
                  </p>
                );
              }
              if (name === "Cursor") {
                return (
                  <CodeBlock
                    language="json"
                    filename="mcp.json"
                    code={gatewayJson(url)}
                  />
                );
              }
              if (name === "Claude Code") {
                return (
                  <CodeBlock
                    language="bash"
                    filename="Terminal"
                    code={`claude mcp add --transport http kozar ${url}`}
                  />
                );
              }
              return (
                <CodeBlock language="text" filename="Gateway URL" code={url} />
              );
            })()}
            <ol className="list-decimal space-y-4 pl-5 text-sm leading-6 marker:font-semibold">
              {steps.map((step) => (
                <li key={step} className="pl-2">
                  {step}
                </li>
              ))}
            </ol>
            <a
              href={docs}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-sm font-medium hover:underline"
            >
              {name} setup guide <ExternalLink size={15} aria-hidden="true" />
            </a>
          </div>
        </Sheet>
      ))}
    </section>
  );
}
