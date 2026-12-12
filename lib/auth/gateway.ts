import "server-only";
import { clerkClient } from "@clerk/nextjs/server";

/** Authenticate only bearer machine tokens at the public MCP endpoint. */
export async function authenticateGateway(request: Request): Promise<string | null> {
  if (!process.env.APP_URL || !process.env.CLERK_SECRET_KEY) return null;
  const state = await (await clerkClient()).authenticateRequest(request, {
    acceptsToken: ["oauth_token", "api_key"],
    audience: `${process.env.APP_URL.replace(/\/$/, "")}/api/mcp`,
  });
  const auth = state.toAuth();
  return auth.isAuthenticated && "userId" in auth ? auth.userId : null;
}
