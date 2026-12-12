import { createHash } from "node:crypto";

/** Preserve readable names while keeping every name within MCP's 128 character limit. */
export function gatewayToolName(serverSlug: string, upstreamName: string): string {
  const name = `${serverSlug}_${upstreamName}`;
  if (/^[a-zA-Z0-9_.-]{1,128}$/.test(name)) return name;
  const suffix = createHash("sha256").update(name).digest("hex").slice(0, 16);
  return `${name.replace(/[^a-zA-Z0-9_.-]/g, "_").slice(0, 111)}_${suffix}`;
}
