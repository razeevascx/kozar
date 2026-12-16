import { GuideColumns } from "../guide-columns";
import { GuideFaq } from "../guide-faq";
import Link from "next/link";
import { publicMetadata, siteOrigin } from "@/lib/public-pages";
import { GuideHeader, GuideCode, GuideSteps } from "../guide";

export const metadata = publicMetadata("/doc/mcp");

export default function McpPage() {
  return (
    <>
      <GuideHeader
        label="Kozar MCP gateway"
        title={
          <>
            One MCP URL,{" "}
            <span className="text-accent">for every assistant.</span>
          </>
        }
        description={
          <>
            Connect an app in{" "}
            <Link
              id="remote"
              className="scroll-mt-32 text-foreground underline underline-offset-4"
              href="/dashboard/connections"
              prefetch={false}
            >
              Connections
            </Link>
            , then add the URL below as a remote MCP server in your assistant.
            For a server on your computer, use{" "}
            <Link
              className="text-foreground underline underline-offset-4"
              href="/doc/cli#local"
            >
              Kozar CLI
            </Link>
            .
          </>
        }
      >
        <div id="client" className="max-w-2xl scroll-mt-32 space-y-3">
          <p className="text-sm font-medium">Remote MCP URL</p>
          <GuideCode language="text" command={`${siteOrigin}/mcp`} />
        </div>
      </GuideHeader>
      <GuideColumns
        topics={[
          ...sections.map(({ id, title, steps }) => ({
            id,
            title,
            sections: steps,
          })),
          { id: "faq", title: "FAQ" },
        ]}
      >
        {sections.map((section) => (
          <GuideSteps key={section.id} {...section} />
        ))}
      </GuideColumns>
      <GuideFaq questions={questions} />
    </>
  );
}

const sections = [
  {
    id: "access",
    title: "Manage access",
    steps: [
      {
        id: "servers",
        title: "Server access",
        description: (
          <>
            In{" "}
            <Link href="/dashboard/agents" prefetch={false}>
              Agents
            </Link>
            , select a client. Turn off{" "}
            <strong>All current and future servers</strong> to choose individual
            apps. For example, give your editor access to GitHub while keeping
            your notes private.
          </>
        ),
      },
      {
        id: "execution",
        title: "Tool permissions",
        description: (
          <>
            Leave <strong>Run tools</strong> off to let the assistant search
            tools and inspect their inputs. Turn it on to allow actions on the
            selected servers, including changes and deletions.
          </>
        ),
      },
      {
        id: "token",
        title: "Gateway tokens",
        description:
          "Create a token in Agents for the client, select its servers and permissions, then paste the token into the client’s bearer token field. Keep the provider’s API key in Kozar. Revoke the gateway token when you stop using the client.",
      },
    ],
  },
  {
    id: "tools",
    title: "Gateway tools",
    steps: [
      {
        id: "search",
        title: "Find tools",
        description: (
          <>
            The assistant uses <code>search_tools</code> to explore the servers
            available to it. With no filters it lists servers. A query narrows
            the results to tools matching a name or description.
          </>
        ),
      },
      {
        id: "schema",
        title: "Inspect inputs",
        description: (
          <>
            The assistant passes the exact tool name to{" "}
            <code>get_tool_schema</code>. This shows which arguments the tool
            expects before the assistant sends a request to the app.
          </>
        ),
      },
      {
        id: "call",
        title: "Run a tool",
        description: (
          <>
            With <a href="#execution">Run tools</a> enabled, the assistant sends
            the tool name and arguments to <code>call_tool</code>. The connected
            app still enforces the permissions of the account you authorized.
          </>
        ),
      },
    ],
  },
  {
    id: "help",
    title: "Troubleshooting",
    steps: [
      {
        id: "connection-test",
        title: "Connection test fails",
        description:
          "Check the provider’s MCP endpoint and renew its authorization in Connections. Test that app again before changing your assistant’s settings.",
      },
      {
        id: "verify",
        title: "App missing in chat",
        description: (
          <>
            Enable Kozar in this chat and ask it to list available servers.
            Compare the result with <a href="#servers">client permissions</a>,
            then refresh the tool list.
          </>
        ),
      },
      {
        id: "denied",
        title: "Tool access denied",
        description:
          "Check Run tools for the client or token in use. If only one action fails, check whether the provider account can perform that action directly.",
      },
    ],
  },
];

const questions = [
  [
    "Do I need a separate MCP URL for each app?",
    "Use the same Kozar URL in every assistant. Add apps in Connections and choose which ones each assistant can use in Agents.",
  ],
  [
    "Should I use OAuth or a gateway token?",
    "Choose OAuth if the client supports browser sign-in. For a client that accepts a bearer token, create a separate gateway token so you can revoke it independently.",
  ],
  [
    "Why does my client show only two or three tools?",
    "Kozar gives the assistant tools to search and inspect your connections. Clients with permission to run tools also get call_tool. Ask your assistant to search for a specific task to see the matching app tools.",
  ],
  [
    "Will new servers appear in every assistant?",
    "Only clients with All current and future servers enabled get access automatically. For other clients, select the new server in Agents.",
  ],
  [
    "Can the hosted gateway reach a server on my laptop?",
    "The hosted gateway connects to public HTTPS endpoints. For a server that runs locally, use the Kozar CLI bridge on the same computer.",
  ],
] as const;
