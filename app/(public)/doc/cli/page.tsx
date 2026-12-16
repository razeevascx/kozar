import Link from "next/link";
import { CliSetup } from "./cli-setup";
import { GuideFaq } from "../guide-faq";
import { CommandSection } from "./command-table";
import { ArrowRight } from "lucide-react";
import { publicMetadata } from "@/lib/public-pages";

import { CliDocs } from "./cli-docs";

export const metadata = publicMetadata("/doc/cli");

const commands = [
  {
    id: "version",
    title: "Check your installation",
    description:
      "Open a new terminal and check the version number. If the command is missing, check your PATH.",
    command: "kozar version",
  },
  {
    id: "login",
    title: "Sign in for remote access",
    description:
      "Skip this step for local servers. For remote access, match the code in your browser to the one in your terminal before approving. Run kozar auth status to check the saved login.",
    command: "kozar auth login",
  },
  {
    id: "servers",
    title: "List your servers",
    description:
      "Look for a saved name like demo or a gateway connection like remote:github. Use kozar mcp list --local to show only servers saved on this computer.",
    command: "kozar mcp list",
  },
] as const;

const questions = [
  [
    "Can I use the CLI without signing in?",
    "Yes. You can add, test and run local servers without an account. Sign in to discover remote connections or sync your server list with the dashboard.",
  ],
  [
    "How do I list only the servers saved on this computer?",
    "Run kozar mcp list --local. This skips the gateway, so you can check your saved servers even when you’re offline.",
  ],
  [
    "What if a local and a remote server have the same name?",
    "Use the full identifier from kozar mcp list --json. For example, --server github selects the saved server and --server remote:github selects the gateway connection.",
  ],
  [
    "Can I use Kozar in a script?",
    "Add --json to get structured output. For example, kozar tools list --server demo --json lists the tools on a saved server named demo.",
  ],
  [
    "What does dashboard sync share?",
    "Regular sync sends server names and connection types. In development builds, kozar mcp sync tools also sends tool names when you explicitly run it. Commands, URLs and credentials stay on your computer.",
  ],
] as const;

export default function CliPage() {
  return (
    <>
      <div id="cli" className="scroll-mt-32">
        <CliSetup />
      </div>
      <CommandSection
        title="Get started"
        rows={commands}
        action={
          <Link
            href="#commands"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            All commands <ArrowRight size={16} aria-hidden="true" />
          </Link>
        }
      />
      <CliDocs />
      <GuideFaq questions={questions} />
    </>
  );
}
