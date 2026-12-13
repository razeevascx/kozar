import { appUrl } from "@/lib/config";

export function oauthCallbackUrl(): string {
  return new URL("/mcp/oauth/callback", appUrl()).href;
}
