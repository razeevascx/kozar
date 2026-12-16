import type { Metadata } from "next";

export const siteOrigin = "https://kozar.razeev.com";

const pages = {
  "/": {
    title: "Kozar | Personal MCP Gateway for AI Clients",
    description:
      "Connect remote MCP servers once and use their tools in Claude, Cursor, ChatGPT and other AI clients. Control access for each client from one dashboard.",
  },
  "/apps": {
    title: "MCP Server Directory | Kozar",
    description:
      "Browse remote MCP servers for GitHub, Notion, Figma and more. Search by app or category and check how to sign in before connecting a server to Kozar.",
  },
  "/doc": {
    title: "MCP Setup Guide | Kozar Documentation",
    description:
      "Connect an app to Kozar, choose which tools your AI clients can use and set up local MCP servers with the Kozar CLI. Troubleshoot access and dashboard sync.",
  },
  "/privacy": {
    title: "Privacy Policy | Kozar",
    description:
      "Learn how Kozar handles account data, saved MCP connections, credentials and tool requests when you use the gateway.",
  },
  "/terms": {
    title: "Terms of Service | Kozar",
    description:
      "Read the terms for using Kozar, including account responsibilities, acceptable use and access to third-party MCP services.",
  },
};

export const publicPaths = Object.keys(pages);

export function publicMetadata(path: keyof typeof pages): Metadata {
  const { title, description } = pages[path];
  const image = {
    url: "/share.png",
    type: "image/png",
    width: 1200,
    height: 630,
    alt: "Kozar – One MCP gateway for all your AI clients",
  };
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      siteName: "Kozar",
      url: path,
      title,
      description,
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}
