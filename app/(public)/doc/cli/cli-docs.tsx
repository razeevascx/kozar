import { GuideColumns } from "../guide-columns";
import { CommandSection, CommandTable } from "./command-table";
import { GuideSteps } from "../guide";

const groups = [
  {
    id: "commands-account",
    title: "Account",
    description:
      "KOZAR_URL selects the gateway. KOZAR_TOKEN overrides the login saved in your OS keyring.",
    rows: [
      ["auth login", "Save a browser login for remote discovery."],
      [
        "auth login --no-browser",
        "Print the sign-in URL. Open it yourself and check that the approval codes match.",
      ],
      ["auth status", "Show the current account and gateway URL."],
      [
        "auth logout",
        "Forget the saved login on this device. Unset KOZAR_TOKEN separately if you set it.",
      ],
    ],
  },
  {
    id: "commands-servers",
    title: "Servers",
    description:
      "Use a saved name for a local target or remote:NAME for a gateway connection. Keep secrets out of saved URLs and command arguments.",
    rows: [
      ["mcp", "List saved and remote servers. Equivalent to kozar mcp list."],
      ["mcp list --local", "Read only the saved targets on this computer."],
      [
        "mcp servers [--offset N]",
        "List gateway connections. Use the returned offset for the next page.",
      ],
      [
        "mcp add NAME URL",
        "Save a Streamable HTTP endpoint. Use HTTPS outside loopback. Add --token-env VAR to read a bearer token from an environment variable.",
        "local",
      ],
      [
        "mcp add NAME -- COMMAND [ARGS]",
        "Save a trusted stdio program. Put --env VAR1,VAR2 before the separator to pass selected environment variables.",
      ],
      [
        "mcp test [NAME]",
        "Check a saved or remote server. Omit NAME to test the gateway.",
      ],
      [
        "mcp test --url URL",
        "Test an endpoint without saving it. Use --timeout 30s to override the two-minute default.",
      ],
      [
        "mcp remove NAME",
        "Forget a saved target. The alias mcp rm NAME works too.",
      ],
    ],
  },
  {
    id: "commands-bridge",
    title: "Stdio bridge",
    description:
      "Use these as launch commands in a local MCP client. The bridge communicates over standard input and output.",
    rows: [
      ["mcp serve", "Expose the gateway and its permitted tools.", "bridge"],
      [
        "mcp serve NAME",
        "Expose one saved server. Use remote:NAME for one gateway connection.",
      ],
      [
        "mcp serve --include NAME",
        "Combine the gateway with a saved server. Repeat --include to add more servers.",
      ],
      [
        "serve NAME",
        "Short form of mcp serve NAME. For saved names web or remote, use mcp serve NAME to avoid dashboard shortcuts in development builds.",
      ],
    ],
  },
  {
    id: "commands-sync",
    title: "Dashboard sync",
    description:
      "Sign in first. Each update replaces the dashboard inventory for this login. Use a separate token per machine.",
    rows: [
      [
        "mcp sync",
        "Report saved server names and connection types every 30 seconds. Press Ctrl+C to stop.",
        "sync",
      ],
      ["mcp sync once", "Send a single snapshot and exit."],
      [
        "mcp sync clear",
        "Clear dashboard entries while keeping saved servers on this device. Stop continuous sync first.",
      ],
    ],
  },
  {
    id: "commands-tools",
    title: "Tools",
    description:
      "Add --server NAME to target one server. Omit it to use the gateway.",
    rows: [
      [
        "tools list",
        "Show the tools available on the selected server.",
        "tools",
      ],
      [
        "tools list -- COMMAND [ARGS]",
        "Start a trusted stdio server and list its tools without saving it.",
      ],
      [
        "tools list --url URL",
        "Inspect a Streamable HTTP server directly. Add --token-env VAR if it needs a bearer token.",
      ],
      [
        "tools search QUERY",
        "Search names and descriptions. Quote multiword queries. Use --offset N for the next page of gateway results.",
      ],
      [
        "tools schema NAME",
        "See which inputs a tool accepts and what it returns.",
      ],
      [
        "tools call NAME [JSON|-]",
        "Pass a JSON object, use - to read it from standard input, or omit it for empty arguments. Remote execution requires a gateway token with Run tools enabled.",
      ],
    ],
  },
  {
    id: "commands-skill",
    title: "Agent skills (v0.2.0)",
    description:
      "The installer ships the singular skill command. Add --local for this project’s .agents/skills directory. Development builds replace this group with kozar skills.",
    rows: [
      [
        "skill list",
        "List installed skills. Running kozar skill also lists them.",
      ],
      ["skill search QUERY", "Search skill names and descriptions."],
      ["skill show NAME", "Print the instructions for one skill."],
      ["skill path [NAME]", "Print the skills directory or one SKILL.md path."],
      [
        "skill add PATH",
        "Copy a skill from a trusted local file or directory.",
      ],
      ["skill create NAME", "Create a new SKILL.md template."],
      [
        "skill remove NAME",
        "Remove one SKILL.md file, leaving other files in place.",
      ],
    ],
  },
  {
    id: "commands-help-version",
    title: "Help and version",
    description:
      "Use --json for machine-readable results. For saved servers, --config PATH selects a different servers.json.",
    rows: [
      ["-h", "Show help. Add -h or --help after a command for its options."],
      [
        "help GROUP",
        "Show the options for a command group, for example kozar help mcp.",
      ],
      ["version [--json]", "Print the installed CLI version."],
    ],
  },
] as const;

const topics = {
  commands: { id: "commands", title: "Command reference" },
  preview: { id: "preview", title: "Preview commands" },
  faq: { id: "faq", title: "FAQ" },
};

export function CliDocs() {
  return (
    <GuideColumns
      topics={[
        { ...topics.commands, sections: groups },
        topics.preview,
        topics.faq,
      ]}
    >
      <CommandReference />
      <PreviewCommands />
    </GuideColumns>
  );
}

function CommandReference() {
  return (
    <GuideSteps
      {...topics.commands}
      steps={groups.map(({ id, title, description, rows }) => ({
        id,
        title,
        description,
        content: (
          <CommandTable
            title={title}
            rows={rows.map(([command, description, id]) => ({
              id,
              command: `kozar ${command}`,
              description,
            }))}
          />
        ),
      }))}
    />
  );
}

function PreviewCommands() {
  return (
    <CommandSection
      {...topics.preview}
      rows={[
        {
          command: "kozar -h",
          title: "Check your build",
          description:
            "The installer downloads v0.2.0. The commands below are in the development build, which can report the same version. Check the available groups here and run kozar mcp --help for tool sync.",
        },
        {
          command: "kozar init",
          title: "Set up an AI client",
          description:
            "Choose Cursor, Claude Code, VS Code, Gemini CLI or Codex. You can also pass cursor, claude, vscode, gemini or codex directly.",
        },
        {
          command: "kozar init cursor --dry-run",
          title: "Preview client settings",
          description:
            "Remove --dry-run to add Kozar. Restart the client and approve access. Use --config PATH to select another client file.",
        },
        {
          command: "kozar import",
          title: "Import saved servers",
          description:
            "Choose a client and copy supported entries into Kozar. Review trusted commands before importing. When signed in, a successful import syncs server names and types once.",
        },
        {
          command: "kozar import cursor --dry-run",
          title: "Review an import",
          description:
            "Preview without saving. Replace --dry-run with --server files to import only the entry named files. Add --local to skip dashboard sync.",
        },
        {
          command: "kozar serve web",
          title: "View servers locally",
          description:
            "Open a read-only dashboard. Add --no-browser to print the URL or --config PATH for another registry. Press Ctrl+C to stop.",
        },
        {
          command: "kozar serve remote",
          title: "Manage hosted connections",
          description: "Open Connections on the site selected by KOZAR_URL.",
        },
        {
          command: "kozar mcp sync tools",
          title: "Sync tool names once",
          description:
            "Connect to saved servers, starting any saved programs, and report the tool names to the dashboard. Only run this for trusted servers.",
        },
        {
          command: "kozar mcp sync tools --server demo",
          title: "Inspect one saved server",
          description:
            "Replace demo with a saved name. Append a dash (-) to read a JSON array of unique tool names from standard input instead of starting the server.",
        },
        {
          command: "kozar skills",
          title: "Install the bundled agent guide",
          description:
            "Write ~/.agents/skills/kozar/SKILL.md. Add --local for the current project. The install and add subcommands are aliases.",
        },
        {
          command: "source <(kozar completion zsh)",
          title: "Enable Zsh completion",
          description:
            "Run in Zsh or add this line to ~/.zshrc for future sessions.",
        },
        {
          command: 'eval "$(kozar completion bash)"',
          title: "Enable Bash completion",
          description:
            "Run in Bash or add this line to ~/.bashrc for future sessions.",
        },
      ]}
    />
  );
}
