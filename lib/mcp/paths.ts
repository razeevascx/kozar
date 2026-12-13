import { validConsentRedirect } from "@/lib/security/origins";
import { appUrl } from "@/lib/config";

export function oauthCallbackUrl(): string {
  const callback = new URL("/mcp/oauth/callback", appUrl()).href;
  if (!validConsentRedirect(callback))
    throw new Error("APP_URL must use HTTPS outside loopback development.");
  return callback;
}
