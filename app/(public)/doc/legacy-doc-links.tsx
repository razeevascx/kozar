"use client";

import { useEffect } from "react";
const mcpTopics = ["remote", "client", "verify", "access", "help"];
const cliTopics = [
  "cli",
  "login",
  "local",
  "commands",
  "tools",
  "bridge",
  "sync",
  "preview",
];

// Fragments from the original combined guide never reach the server.
export function LegacyDocLinks() {
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id === "manual") {
      window.location.replace("/doc/cli#cli");
    } else if (mcpTopics.includes(id)) {
      window.location.replace(`/doc/mcp#${id}`);
    } else if (cliTopics.includes(id)) {
      window.location.replace(`/doc/cli#${id}`);
    }
  }, []);
  return null;
}
