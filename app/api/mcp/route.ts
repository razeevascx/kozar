import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { authenticateGateway } from "@/lib/auth/gateway";
import { createGatewayServer } from "@/lib/mcp/gateway";

export const maxDuration = 120;

function corsHeaders(): Headers {
  const headers = new Headers({
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, GET, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Authorization, Content-Type, Accept, MCP-Protocol-Version, MCP-Session-Id, Last-Event-ID",
    "Access-Control-Expose-Headers": "WWW-Authenticate, MCP-Session-Id, MCP-Protocol-Version",
    "Cache-Control": "no-store",
  });
  return headers;
}

async function handleRequest(request: Request): Promise<Response> {
  const headers = corsHeaders();
  let userId: string | null;
  try { userId = await authenticateGateway(request); }
  catch { return Response.json({ error: "Gateway authentication is temporarily unavailable." }, { status: 503, headers }); }
  if (!userId) {
    if (!process.env.APP_URL) return Response.json({ error: "Gateway is not configured." }, { status: 503, headers });
    const metadataUrl = new URL("/.well-known/oauth-protected-resource/api/mcp", process.env.APP_URL);
    headers.set("WWW-Authenticate", `Bearer resource_metadata="${metadataUrl.href}"`);
    return Response.json({ error: "A valid gateway token is required." }, { status: 401, headers });
  }
  if (request.method !== "POST") return Response.json({ error: "This stateless gateway accepts MCP requests using POST." }, { status: 405, headers: { ...Object.fromEntries(headers), Allow: "POST, OPTIONS" } });
  const server = createGatewayServer(userId);
  const transport = new WebStandardStreamableHTTPServerTransport({ enableJsonResponse: true, maxRequestBodySize: 1024 * 1024 });
  try {
    await server.connect(transport);
    const response = await transport.handleRequest(request);
    for (const [key, value] of headers) response.headers.set(key, value);
    return response;
  } catch {
    return Response.json({ error: "The gateway could not process this request." }, { status: 500, headers });
  } finally {
    await server.close().catch(() => undefined);
  }
}

export const POST = handleRequest;
export const GET = handleRequest;
export const DELETE = handleRequest;
export function OPTIONS() { return new Response(null, { status: 204, headers: corsHeaders() }); }
