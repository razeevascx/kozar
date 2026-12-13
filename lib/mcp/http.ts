import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import type { ClerkClient } from "@clerk/backend";
import type { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { clerkInstrumentHandler } from "@clerk/mcp-tools/next";
import type { AuthInfo } from "@modelcontextprotocol/sdk/server/auth/types.js";
import { after } from "next/server";
import { recordAgentRequest } from "../agents/store";
import { verifyGatewayToken } from "../auth/gateway-tokens";
import { gatewayUser, type GatewayConfig } from "../auth/gateway";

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

type ServerFactory = (userId: string) => Server;
type Caller = { userId: string; clientId?: string; authInfo?: AuthInfo };

function unauthorized(config: GatewayConfig) {
  return Response.json({ error: "Invalid gateway credentials." }, {
    status: 401,
    headers: { "WWW-Authenticate": `Bearer resource_metadata="${config.metadataUrl}", error="invalid_token"` },
  });
}

export async function handleRequest(
  request: Request, config: GatewayConfig, clerk: ClerkClient,
  createGatewayServer: ServerFactory, reporting = true,
): Promise<Response> {
  const headers = corsHeaders();
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });

  let response: Response;
  const token = /^Bearer +(ak_\S+)$/i.exec(request.headers.get("authorization") ?? "")?.[1];
  if (request.url !== config.resource) {
    response = unauthorized(config);
  } else if (token) {
    const caller = await verifyGatewayToken(clerk.apiKeys, token, config.resource);
    response = caller
      ? await serve(request, createGatewayServer, caller, reporting)
      : unauthorized(config);
  } else {
    const route = clerkInstrumentHandler(async (req, { authInfo }) => {
      const userId = gatewayUser(authInfo, config);
      if (!userId) return unauthorized(config);
      return serve(req, createGatewayServer, { userId, clientId: authInfo?.clientId, authInfo }, reporting);
    }, { resourceUrl: config.resource, clerkClient: clerk, reporting, discoverable: false });
    response = await route(request);
  }
  for (const [key, value] of headers) response.headers.set(key, value);
  return response;
}

async function serve(
  request: Request, createGatewayServer: ServerFactory,
  { userId, clientId, authInfo }: Caller, reporting: boolean,
) {
  if (request.method !== "POST") return Response.json({ error: "This stateless gateway accepts MCP requests using POST." }, { status: 405, headers: { Allow: "POST, OPTIONS" } });
  const server = createGatewayServer(userId);
  const transport = new WebStandardStreamableHTTPServerTransport({ enableJsonResponse: true, maxRequestBodySize: 1024 * 1024 });
  try {
    await server.connect(transport);
    const response = await transport.handleRequest(request, { authInfo });
    if (reporting && response.ok && clientId) {
      const client = server.getClientVersion();
      after(async () => {
        try {
          await recordAgentRequest(userId, clientId, client);
        } catch {
          console.warn("Could not record gateway client activity.");
        }
      });
    }
    return response;
  } catch {
    return Response.json({ error: "The gateway could not process this request." }, { status: 500 });
  } finally {
    await server.close().catch(() => undefined);
  }
}
