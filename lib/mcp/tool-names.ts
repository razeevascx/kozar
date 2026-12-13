import { createHash } from "node:crypto";

/** Reserve the fallback suffix so a literal upstream name cannot shadow an encoded tool. */
export function gatewayToolName(
  serverSlug: string,
  upstreamName: string,
): string {
  const prefix = `${serverSlug}_`;
  const name = prefix + upstreamName;
  if (/^[a-zA-Z0-9_.-]{1,128}$/.test(name) && !/_[a-f0-9]{16}$/.test(name)) {
    return name;
  }
  const suffix = createHash("sha256").update(name).digest("hex").slice(0, 16);
  return `${name.replace(/[^a-zA-Z0-9_.-]/g, "_").slice(0, 111)}_${suffix}`;
}
