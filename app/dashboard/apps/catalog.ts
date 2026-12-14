import {
  Asana,
  Atlassian,
  Cloudflare,
  Figma,
  GitHubLight,
  Linear,
  Microsoft,
  Neon,
  Notion,
  PostHog,
  Sentry,
  Stripe,
  Supabase,
  VercelLight,
} from "@ridemountainpig/svgl-react";

export const categories = [
  {
    id: "business-analytics",
    title: "Business & analytics",
    apps: [
      {
        name: "PostHog",
        logo: PostHog,
        description:
          "Analyze product usage, explore insights and manage feature flags.",
        url: "https://mcp.posthog.com/mcp",
        authType: "oauth",
        docs: "https://posthog.com/docs/model-context-protocol",
      },
      {
        name: "Stripe",
        logo: Stripe,
        description: "Look up customers, review payments and create invoices.",
        url: "https://mcp.stripe.com",
        authType: "oauth",
        docs: "https://docs.stripe.com/mcp",
      },
    ],
  },
  {
    id: "cloud-databases",
    title: "Cloud & databases",
    apps: [
      {
        name: "Cloudflare",
        logo: Cloudflare,
        description:
          "Explore Cloudflare services and manage resources in your account.",
        url: "https://mcp.cloudflare.com/mcp",
        authType: "oauth",
        docs: "https://developers.cloudflare.com/agents/model-context-protocol/mcp-servers-for-cloudflare/",
      },
      {
        name: "Neon",
        logo: Neon,
        description:
          "Explore Postgres schemas, run queries and manage database branches.",
        url: "https://mcp.neon.tech/mcp",
        authType: "oauth",
        docs: "https://neon.com/docs/ai/neon-mcp-server",
      },
      {
        name: "Supabase",
        logo: Supabase,
        description:
          "Inspect tables, query Postgres and manage project migrations.",
        url: "https://mcp.supabase.com/mcp",
        authType: "oauth",
        docs: "https://supabase.com/docs/guides/getting-started/mcp",
      },
      {
        name: "Vercel",
        logo: VercelLight,
        description:
          "Check deployment status, inspect build logs and manage projects.",
        url: "https://mcp.vercel.com",
        authType: "oauth",
        docs: "https://vercel.com/docs/mcp/vercel-mcp",
      },
    ],
  },
  {
    id: "design-documentation",
    title: "Design & documentation",
    apps: [
      {
        name: "Figma",
        logo: Figma,
        description:
          "Read design files and inspect component details and variables.",
        url: "https://mcp.figma.com/mcp",
        authType: "oauth",
        docs: "https://developers.figma.com/docs/figma-mcp-server/remote-server-installation/",
      },
      {
        name: "Microsoft Learn",
        logo: Microsoft,
        description: "Search Microsoft documentation and look up code samples.",
        url: "https://learn.microsoft.com/api/mcp",
        authType: "none",
        docs: "https://learn.microsoft.com/en-us/training/support/mcp",
      },
      {
        name: "Notion",
        logo: Notion,
        description: "Search your workspace and update pages and databases.",
        url: "https://mcp.notion.com/mcp",
        authType: "oauth",
        docs: "https://developers.notion.com/guides/mcp/get-started-with-mcp",
      },
    ],
  },
  {
    id: "development",
    title: "Development",
    apps: [
      {
        name: "GitHub",
        logo: GitHubLight,
        description:
          "Browse repositories, review pull requests and manage issues.",
        url: "https://api.githubcopilot.com/mcp/",
        authType: "api_key",
        docs: "https://github.com/github/github-mcp-server#remote-github-mcp-server",
      },
      {
        name: "Sentry",
        logo: Sentry,
        description:
          "Investigate errors and find related events across your projects.",
        url: "https://mcp.sentry.dev/mcp",
        authType: "oauth",
        docs: "https://mcp.sentry.dev/",
      },
    ],
  },
  {
    id: "project-management",
    title: "Project management",
    apps: [
      {
        name: "Asana",
        logo: Asana,
        description: "Organize projects, assign tasks and check due dates.",
        url: "https://mcp.asana.com/v2/mcp",
        authType: "oauth",
        docs: "https://developers.asana.com/docs/using-asanas-mcp-server",
      },
      {
        name: "Atlassian",
        logo: Atlassian,
        description:
          "Find Jira issues and search team knowledge in Confluence.",
        url: "https://mcp.atlassian.com/v2/mcp",
        authType: "oauth",
        docs: "https://support.atlassian.com/atlassian-rovo-mcp-server/docs/getting-started-with-the-atlassian-remote-mcp-server/",
      },
      {
        name: "Linear",
        logo: Linear,
        description:
          "Find issues, create tasks and track progress across projects.",
        url: "https://mcp.linear.app/mcp",
        authType: "oauth",
        docs: "https://linear.app/docs/mcp",
      },
    ],
  },
] as const;

export function appAnchor(name: string) {
  return "app-" + name.toLowerCase().replaceAll(" ", "-");
}
