import { GuideFaq } from "./guide-faq";
import { publicMetadata } from "@/lib/public-pages";
import { GuideHeader, GuideSteps } from "./guide";
import { LegacyDocLinks } from "./legacy-doc-links";

export const metadata = publicMetadata("/doc");

const guides = [
  {
    title: "Use Kozar CLI",
    href: "/doc/cli",
    description:
      "Install the CLI to test a local server, inspect tool inputs and run commands from your terminal.",
  },
  {
    title: "Use the MCP gateway",
    href: "/doc/mcp",
    description:
      "Add Kozar to your AI assistant with one remote MCP URL, set permissions and test the connection in a chat.",
  },
];

const questions = [
  [
    "Do I need the CLI to use Kozar?",
    "No. If your assistant supports remote MCP servers, add the gateway URL in its settings. Use the CLI to run tools from your terminal or connect a server on your computer.",
  ],
  [
    "Can I use the same connection in several assistants?",
    "Yes. Connect the app once in Kozar, then add the same gateway URL to each assistant. You can give each assistant a different set of permissions.",
  ],
  [
    "Can my assistant run tools on my computer?",
    "Use the CLI to connect a local server to an assistant on the same computer. Syncing the server to your dashboard only shares its name and connection type.",
  ],
  [
    "Which credentials go in my AI assistant?",
    "Sign in to Kozar through your browser or use a Kozar gateway token. Enter the app’s own API key in Kozar when you connect the app.",
  ],
  [
    "Why can my assistant see a tool but not run it?",
    "Open Agents and check whether Run tools is enabled for that assistant or token. If it is, check that the account you connected to the app has permission to perform the action.",
  ],
] as const;

export default function Documentation() {
  return (
    <>
      <LegacyDocLinks />
      <GuideHeader
        label="Kozar documentation"
        title={
          <>
            One connection,{" "}
            <span className="text-accent">across your AI assistants.</span>
          </>
        }
        description="Kozar is a gateway for the Model Context Protocol (MCP). Connect an app like GitHub once, then search issues from your editor or review pull requests in chat. You choose which apps each assistant can access and whether it can run tools."
      />
      <GuideSteps title="Get started" steps={guides} twoColumns />
      <GuideFaq questions={questions} />
    </>
  );
}
