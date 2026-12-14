import * as motion from "motion/react-client";
import { entry } from "@/components/ui/entry";
import type { ReactNode } from "react";
import { GatewayPanel } from "@/components/dashboard/gateway-panel";
import {
  ClaudeAI,
  Gemini,
  GitHubCopilotLight,
  ClaudeCode,
  CodexLight,
  CursorLight,
  OpenAILight,
  VisualStudioCode,
} from "@ridemountainpig/svgl-react";
import { ChevronRight, ExternalLink, Plug } from "lucide-react";
import { CodeBlock } from "@/components/hangry-ui/components/code-block";
import { Sheet } from "@/components/hangry-ui/components/sheet";
import { gatewayJson } from "@/lib/mcp/gateway-url";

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
  {
    name: "Gemini CLI",
    logo: Gemini,
    method: "Settings JSON",
    docs: "https://geminicli.com/docs/tools/mcp-server/",
    steps: [
      "Open ~/.gemini/settings.json. Create it if it doesn’t exist.",
      "Copy the configuration above. If you already have an mcpServers section, merge the kozar entry into it.",
      "Restart Gemini CLI and run /mcp auth kozar. Approve access in your browser, then run /mcp list to check the tools.",
    ],
  },
  {
    name: "GitHub Copilot CLI",
    logo: GitHubCopilotLight,
    method: "Terminal command",
    docs: "https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/add-mcp-servers",
    steps: [
      "Run the command above in a terminal with Copilot CLI installed.",
      "Start a new Copilot CLI session. Run /mcp to find kozar and follow the sign-in prompt.",
      "Approve access in Kozar, then ask Copilot to list the tools available from kozar.",
    ],
  },
  {
    name: "Custom AI",
    logo: Plug,
    method: "Gateway URL & tokens",
    docs: null,
    steps: [
      "Open your client’s MCP settings. Add a remote server named kozar, choose Streamable HTTP and paste the gateway URL above. A cloud client needs a public HTTPS URL.",
      "For OAuth, select Connect and approve access in the browser.",
      "For bearer authentication, select Generate token under Access tokens below. Choose the servers and actions to allow, then copy the token into your client’s secret store.",
      "If the client asks for a header, use Authorization with the value Bearer <token>. Replace <token> with the generated token.",
      "Save and refresh the tool list. Check Client access and activity in Agents after the first request.",
    ],
  },
];

export function AgentCatalog({
  url,
  children,
}: Readonly<{ url: string; children: ReactNode }>) {
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(
    new URL(url).hostname,
  );

  return (
    <motion.section
      {...entry()}
      data-collection=""
      data-agent-catalog=""
      aria-label="Client setup"
      className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
    >
      {guides.map(({ name, logo: Logo, method, steps, docs }) => (
        <Sheet
          key={name}
          side="right"
          panelId={name === "Custom AI" ? "tokens" : undefined}
          className="min-w-0"
          triggerClassName="flex w-full items-center gap-3 rounded-md border-2 border-border p-5 text-left"
          triggerLabel={
            <>
              <span className="grid size-11 shrink-0 place-items-center rounded-md border-2 border-border bg-white">
                <Logo aria-hidden="true" className="size-6 text-zinc-950" />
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
          description={
            name === "Custom AI"
              ? "Use OAuth or a Kozar access token with any client that supports remote MCP."
              : "Choose which servers this client can access during sign-in. If no prompt appears, return to Agents to set permissions and refresh the client’s tools."
          }
        >
          <div className="space-y-6">
            {(() => {
              if (name === "Custom AI")
                return <GatewayPanel gatewayUrl={url} />;
              if (local && (name === "ChatGPT" || name === "Claude")) {
                return (
                  <p className="text-sm text-amber-800 dark:text-amber-300">
                    {name} can’t reach Kozar on this computer. Open your hosted
                    Kozar dashboard over HTTPS, then return to Agents and choose{" "}
                    {name} to copy the public gateway URL.
                  </p>
                );
              }
              if (name === "Gemini CLI") {
                return (
                  <CodeBlock
                    language="json"
                    filename="settings.json"
                    code={JSON.stringify(
                      { mcpServers: { kozar: { httpUrl: url } } },
                      null,
                      2,
                    )}
                  />
                );
              }
              if (name === "GitHub Copilot CLI") {
                return (
                  <CodeBlock
                    language="bash"
                    filename="Terminal"
                    code={`copilot mcp add --transport http kozar ${url}`}
                  />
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
            {name === "Custom AI" && <div id="tokens">{children}</div>}
            {docs ? (
              <a
                href={docs}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-sm font-medium hover:underline"
              >
                {name} setup guide <ExternalLink size={15} aria-hidden="true" />
              </a>
            ) : null}
          </div>
        </Sheet>
      ))}
    </motion.section>
  );
}
