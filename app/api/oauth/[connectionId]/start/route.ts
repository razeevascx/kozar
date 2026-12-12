import { auth } from "@clerk/nextjs/server";
import { getConnection } from "@/lib/connections/store";
import { beginOAuth } from "@/lib/mcp/oauth";

function oauthStartError(error: unknown, isFigma: boolean): string {
  const message = error instanceof Error ? error.message : "";
  if (message.includes("does not support dynamic client registration")) {
    return "This server does not support automatic OAuth client registration. Add its registered client ID and secret to this connection, then retry.";
  }
  if (message.includes("resolve exclusively to public") || message.includes("Private and local network")) {
    return "OAuth discovery resolved to a private or local address. Kozar can only connect to public HTTPS OAuth endpoints.";
  }
  if (message.includes("redirect")) {
    return "An OAuth discovery endpoint redirected the request. Configure its HTTPS metadata endpoint to respond directly without redirects.";
  }
  if (isFigma && (message.includes("HTTP 403") || error instanceof Error && error.name === "UnauthorizedClientError")) {
    return "Figma denied Kozar's OAuth client registration. Figma currently limits its remote MCP server to approved clients; Kozar needs approval in Figma's MCP catalog before this connection can authorize.";
  }
  if (message.includes("HTTP 403") || error instanceof Error && error.name === "UnauthorizedClientError") {
    return "The OAuth provider denied client registration (HTTP 403). It must approve Kozar as an MCP client, or issue client credentials that are authorized for this MCP server.";
  }
  const metadataStatus = message.match(/HTTP (\d{3}) trying to load (?:OAuth|OpenID provider) metadata/);
  if (metadataStatus) {
    return `The OAuth metadata endpoint returned HTTP ${metadataStatus[1]}. Check the provider's OAuth discovery URL and access rules.`;
  }
  if (message.includes("fetch failed") || error instanceof TypeError) {
    return "Kozar could not reach the OAuth metadata endpoint. Check its DNS, TLS certificate, firewall rules, and HTTPS availability.";
  }
  if (message.includes("ZodError") || message.includes("Invalid input")) {
    return "The server returned invalid OAuth discovery metadata. Check its protected-resource and authorization-server metadata.";
  }
  return "OAuth discovery failed. The MCP server must publish valid OAuth metadata or point to a publicly reachable authorization server.";
}

export async function POST(request: Request, context: { params: Promise<{ connectionId: string }> }) {
  const { userId } = await auth();
  if (!userId) return Response.json({ error: "Sign in to authorize a connection." }, { status: 401 });
  const origin = request.headers.get("origin");
  if (!process.env.APP_URL || origin !== new URL(process.env.APP_URL).origin) return Response.json({ error: "Invalid request origin." }, { status: 403 });
  let isFigma = false;
  try {
    const { connectionId } = await context.params;
    const connection = await getConnection(userId, connectionId);
    isFigma = connection?.url ? new URL(connection.url).hostname === "mcp.figma.com" : false;
    return Response.json({ url: await beginOAuth(userId, connectionId) }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return Response.json({ error: oauthStartError(error, isFigma) }, { status: 400 });
  }
}
