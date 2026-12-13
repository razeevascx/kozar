import { sessionUser } from "@/lib/auth/session";
import { completeOAuth } from "@/lib/mcp/oauth";
import { testConnection } from "@/lib/mcp/client";

export async function GET(request: Request) {
  if (!process.env.APP_URL) return Response.json({ error: "Gateway is not configured." }, { status: 503 });
  const destination = new URL("/dashboard", process.env.APP_URL);
  destination.searchParams.set("oauth", "error");
  try {
    const params = new URL(request.url).searchParams;
    if (params.has("error")) throw new Error("Authorization denied.");
    const ownerId = await sessionUser(request);
    const connectionId = await completeOAuth(
      ownerId, params.get("state") ?? "", params.get("code") ?? "", params.get("iss") ?? undefined,
    );
    await testConnection(ownerId, connectionId);
    destination.searchParams.set("oauth", "success");
  } catch { /* Show a fixed UI error; never reflect provider errors, tokens, or codes. */ }
  return Response.redirect(destination, 303);
}
