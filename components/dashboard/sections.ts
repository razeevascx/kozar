export const sections = [
  {
    href: "/dashboard",
    label: "Overview",
    icon: "grid",
    description: "Your servers, tools and client access at a glance.",
  },
  {
    href: "/dashboard/apps",
    label: "Apps",
    icon: "library",
    description:
      "Connect a remote MCP server to make its tools available to your agents.",
  },
  {
    href: "/dashboard/connections",
    label: "Connections",
    icon: "server",
    description:
      "Connect each remote MCP server once and reuse it through Kozar.",
  },
  {
    href: "/dashboard/agents",
    label: "Agents",
    icon: "agents",
    description: "Choose an AI client to see how to connect it to Kozar.",
  },
  {
    href: "/dashboard/gateway",
    label: "Gateway",
    icon: "link",
    description: "Set up your MCP endpoint and manage access tokens.",
  },
] as const;

export const connectionLogs = {
  label: "Connection logs",
  description: "Review the latest 50 tool calls and 50 connection updates.",
};
