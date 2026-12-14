export type AuthType = "oauth" | "api_key" | "none";

export type CatalogApp = {
  name: string;
  logo: string;
  description: string;
  url: string;
  authType: AuthType;
  authTypes?: readonly AuthType[];
  docs: string;
  headers?: Readonly<Record<string, string>>;
  authOptional?: boolean;
};

export type AppCategory = {
  id: string;
  title: string;
  apps: readonly CatalogApp[];
};

export const categories = [
  {
    id: "business-analytics",
    title: "Business & analytics",
    apps: [
      {
        name: "PostHog",
        logo: "PostHog",
        description:
          "Analyze product usage, explore insights and manage feature flags.",
        url: "https://mcp.posthog.com/mcp",
        authType: "oauth",
        docs: "https://posthog.com/docs/model-context-protocol",
      },
      {
        name: "HubSpot",
        logo: "HubSpot",
        description:
          "Explore CRM contacts, companies, deals and customer records.",
        url: "https://mcp.hubspot.com",
        authType: "oauth",
        docs: "https://developers.hubspot.com/",
      },
      {
        name: "Intercom",
        logo: "Intercom",
        description:
          "Search customer conversations, contacts and Help Center content.",
        url: "https://mcp.intercom.com/mcp",
        authType: "oauth",
        docs: "https://developers.intercom.com/docs/guides/mcp",
      },
      {
        name: "Gong",
        logo: "Gong",
        description:
          "Explore sales conversations, calls and revenue intelligence.",
        url: "https://mcp.gong.io/mcp",
        authType: "oauth",
        docs: "https://help.gong.io/",
      },
    ],
  },
  {
    id: "payments-finance",
    title: "Payments & finance",
    apps: [
      {
        name: "Stripe",
        logo: "Stripe",
        description: "Explore customers, payments, subscriptions and invoices.",
        url: "https://mcp.stripe.com",
        authType: "oauth",
        authTypes: ["oauth", "api_key"],
        docs: "https://docs.stripe.com/mcp",
      },
      {
        name: "PayPal",
        logo: "PayPal",
        description:
          "Work with payments, invoices and PayPal merchant services.",
        url: "https://mcp.paypal.com/mcp",
        authType: "oauth",
        docs: "https://developer.paypal.com/",
      },
      {
        name: "Square",
        logo: "Square",
        description:
          "Access merchant payments, customers, orders and catalog data.",
        url: "https://mcp.squareup.com/mcp",
        authType: "oauth",
        docs: "https://developer.squareup.com/",
      },
    ],
  },
  {
    id: "cloud-databases",
    title: "Cloud & databases",
    apps: [
      {
        name: "Cloudflare",
        logo: "Cloudflare",
        description:
          "Explore Cloudflare services and manage account resources.",
        url: "https://mcp.cloudflare.com/mcp",
        authType: "oauth",
        authTypes: ["oauth", "api_key"],
        docs: "https://developers.cloudflare.com/agents/model-context-protocol/cloudflare/servers-for-cloudflare/",
      },
      {
        name: "Neon",
        logo: "Neon",
        description:
          "Explore Postgres schemas, run queries and manage database branches.",
        url: "https://mcp.neon.tech/mcp",
        authType: "oauth",
        docs: "https://neon.com/docs/ai/neon-mcp-server",
      },
      {
        name: "Supabase",
        logo: "Supabase",
        description:
          "Inspect tables, query Postgres and manage project migrations.",
        url: "https://mcp.supabase.com/mcp",
        authType: "oauth",
        authTypes: ["oauth", "api_key"],
        docs: "https://supabase.com/docs/guides/getting-started/mcp",
      },
      {
        name: "Prisma",
        logo: "Prisma",
        description:
          "Manage Prisma Postgres databases and explore database documentation.",
        url: "https://mcp.prisma.io/mcp",
        authType: "oauth",
        docs: "https://www.prisma.io/docs/ai/tools/mcp-server",
      },
      {
        name: "Vercel",
        logo: "VercelLight",
        description:
          "Inspect deployments, review build logs and explore projects.",
        url: "https://mcp.vercel.com",
        authType: "oauth",
        docs: "https://vercel.com/docs/mcp/vercel-mcp",
      },
      {
        name: "Netlify",
        logo: "Netlify",
        description:
          "Work with Netlify projects, deployments and hosting resources.",
        url: "https://mcp.netlify.com/mcp",
        authType: "oauth",
        docs: "https://docs.netlify.com/build/build-with-ai/netlify-mcp-server/",
      },
    ],
  },
  {
    id: "design-documentation",
    title: "Design & documentation",
    apps: [
      {
        name: "Figma",
        logo: "Figma",
        description:
          "Inspect design files, components, layouts and design variables.",
        url: "https://mcp.figma.com/mcp",
        authType: "oauth",
        docs: "https://developers.figma.com/docs/figma-mcp-server/remote-server-installation/",
      },
      {
        name: "Canva",
        logo: "Canva",
        description: "Search, create, edit and export Canva designs.",
        url: "https://mcp.canva.com/mcp",
        authType: "oauth",
        docs: "https://www.canva.com/help/mcp-agent-setup/",
      },
      {
        name: "Microsoft Learn",
        logo: "Microsoft",
        description:
          "Search official Microsoft documentation and code examples.",
        url: "https://learn.microsoft.com/api/mcp",
        authType: "none",
        docs: "https://learn.microsoft.com/en-us/training/support/mcp",
      },
      {
        name: "Cloudflare Docs",
        logo: "Cloudflare",
        description: "Search Cloudflare documentation and developer guides.",
        url: "https://docs.mcp.cloudflare.com/mcp",
        authType: "none",
        docs: "https://developers.cloudflare.com/agents/model-context-protocol/cloudflare/servers-for-cloudflare/",
      },
      {
        name: "Context7",
        logo: "Context7",
        description:
          "Retrieve current library documentation and code examples.",
        url: "https://mcp.context7.com/mcp",
        authType: "none",
        authTypes: ["none", "api_key"],
        authOptional: true,
        docs: "https://github.com/upstash/context7",
      },
      {
        name: "DeepWiki",
        logo: "DeepWiki",
        description:
          "Explore public GitHub repositories and understand codebases.",
        url: "https://mcp.deepwiki.com/mcp",
        authType: "none",
        docs: "https://docs.devin.ai/work-with-devin/deepwiki-mcp",
      },
      {
        name: "Notion",
        logo: "Notion",
        description:
          "Search workspace content and work with pages and databases.",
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
        logo: "GitHubLight",
        description:
          "Browse repositories, review pull requests and manage issues.",
        url: "https://api.githubcopilot.com/mcp/",
        authType: "oauth",
        authTypes: ["oauth", "api_key"],
        docs: "https://github.com/github/github-mcp-server",
      },
      {
        name: "GitLab",
        logo: "GitLab",
        description: "Explore projects, issues and merge requests.",
        url: "https://gitlab.com/api/v4/mcp",
        authType: "oauth",
        docs: "https://docs.gitlab.com/user/gitlab_duo/model_context_protocol/mcp_server/",
      },
      {
        name: "Sentry",
        logo: "Sentry",
        description:
          "Investigate application errors and related project events.",
        url: "https://mcp.sentry.dev/mcp",
        authType: "oauth",
        docs: "https://mcp.sentry.dev/",
      },
      {
        name: "Expo",
        logo: "Expo",
        description:
          "Work with Expo projects, React Native apps and EAS services.",
        url: "https://mcp.expo.dev/mcp",
        authType: "oauth",
        docs: "https://docs.expo.dev/",
      },
    ],
  },
  {
    id: "project-management",
    title: "Project management",
    apps: [
      {
        name: "Asana",
        logo: "Asana",
        description: "Organize projects, assign tasks and track deadlines.",
        url: "https://mcp.asana.com/v2/mcp",
        authType: "oauth",
        docs: "https://developers.asana.com/docs/using-asanas-mcp-server",
      },
      {
        name: "Atlassian",
        logo: "Atlassian",
        description: "Work with Jira issues and Confluence knowledge bases.",
        url: "https://mcp.atlassian.com/v2/mcp",
        authType: "oauth",
        docs: "https://support.atlassian.com/atlassian-rovo-mcp-server/docs/getting-started-with-the-atlassian-remote-mcp-server/",
      },
      {
        name: "ClickUp",
        logo: "ClickUp",
        description: "Manage tasks, documents and workspace information.",
        url: "https://mcp.clickup.com/mcp",
        authType: "oauth",
        docs: "https://developer.clickup.com/docs/connect-an-ai-assistant-to-clickups-mcp-server",
      },
      {
        name: "Linear",
        logo: "Linear",
        description: "Find issues, create tasks and track project progress.",
        url: "https://mcp.linear.app/mcp",
        authType: "oauth",
        authTypes: ["oauth", "api_key"],
        docs: "https://linear.app/docs/mcp",
      },
      {
        name: "monday.com",
        logo: "Monday",
        description: "Query boards, create items and update project status.",
        url: "https://mcp.monday.com/mcp",
        authType: "oauth",
        docs: "https://developer.monday.com/api-reference/docs/mondaycom-mcp",
      },
      {
        name: "Todoist",
        logo: "Todoist",
        description: "Find tasks, organize projects and manage to-do lists.",
        url: "https://ai.todoist.net/mcp",
        authType: "oauth",
        docs: "https://developer.todoist.com/mcp",
      },
    ],
  },
  {
    id: "communication",
    title: "Communication & collaboration",
    apps: [
      {
        name: "Slack",
        logo: "Slack",
        description: "Search conversations and retrieve team knowledge.",
        url: "https://mcp.slack.com/mcp",
        authType: "oauth",
        docs: "https://docs.slack.dev/ai/slack-mcp-server/",
      },
      {
        name: "Fireflies.ai",
        logo: "Fireflies",
        description:
          "Search meeting transcripts, summaries and conversation insights.",
        url: "https://api.fireflies.ai/mcp",
        authType: "api_key",
        docs: "https://docs.fireflies.ai/",
      },
      {
        name: "Granola",
        logo: "Granola",
        description: "Retrieve meeting notes and explore past conversations.",
        url: "https://mcp.granola.ai/mcp",
        authType: "oauth",
        docs: "https://docs.granola.ai/",
      },
    ],
  },
  {
    id: "storage-files",
    title: "Storage & files",
    apps: [
      {
        name: "Dropbox",
        logo: "Dropbox",
        description: "Search files, browse folders and access shared content.",
        url: "https://mcp.dropbox.com/mcp",
        authType: "oauth",
        docs: "https://help.dropbox.com/integrations/connect-dropbox-mcp-server",
      },
      {
        name: "Box",
        logo: "Box",
        description: "Search enterprise files and access document content.",
        url: "https://mcp.box.com",
        authType: "oauth",
        docs: "https://developer.box.com/",
      },
    ],
  },
  {
    id: "web-search",
    title: "Web search & research",
    apps: [
      {
        name: "Exa",
        logo: "Exa",
        description:
          "Search the web and retrieve relevant content for AI research.",
        url: "https://mcp.exa.ai/mcp",
        authType: "none",
        authTypes: ["none", "oauth", "api_key"],
        authOptional: true,
        docs: "https://docs.exa.ai/",
      },
      {
        name: "Tavily",
        logo: "Tavily",
        description: "Search, extract, map and crawl web content.",
        url: "https://mcp.tavily.com/mcp",
        authType: "oauth",
        authTypes: ["oauth", "api_key"],
        docs: "https://docs.tavily.com/",
      },
      {
        name: "Firecrawl",
        logo: "Firecrawl",
        description:
          "Scrape websites, crawl pages and extract structured content.",
        url: "https://mcp.firecrawl.dev/v2/mcp",
        authType: "api_key",
        docs: "https://docs.firecrawl.dev/mcp-server",
      },
      {
        name: "Perplexity",
        logo: "Perplexity",
        description: "Search the web and generate research-backed answers.",
        url: "https://api.perplexity.ai/mcp",
        authType: "api_key",
        docs: "https://docs.perplexity.ai/",
      },
      {
        name: "Parallel",
        logo: "Parallel",
        description: "Search the web and retrieve relevant research sources.",
        url: "https://search.parallel.ai/mcp",
        authType: "none",
        authOptional: true,
        docs: "https://docs.parallel.ai/",
      },
      {
        name: "SerpApi",
        logo: "SerpApi",
        description:
          "Retrieve structured search engine results and search data.",
        url: "https://mcp.serpapi.com/mcp",
        authType: "api_key",
        docs: "https://serpapi.com/",
      },
      {
        name: "Linkup",
        logo: "Linkup",
        description:
          "Search online sources and retrieve relevant web information.",
        url: "https://mcp.linkup.so/mcp",
        authType: "api_key",
        docs: "https://docs.linkup.so/",
      },
    ],
  },
  {
    id: "ai-machine-learning",
    title: "AI & machine learning",
    apps: [
      {
        name: "Hugging Face",
        logo: "HuggingFace",
        description: "Explore AI models, datasets, Spaces and research papers.",
        url: "https://huggingface.co/mcp",
        authType: "oauth",
        docs: "https://huggingface.co/docs/hub/agents-mcp",
      },
    ],
  },
] as const satisfies readonly AppCategory[];
