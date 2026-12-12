import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import type { ClerkClient } from "@clerk/backend";
import type { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { clerkInstrumentHandler } from "@clerk/mcp-tools/next";
import type { AuthInfo } from "@modelcontextprotocol/sdk/server/auth/types.js";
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

export async function handleRequest(request: Request, config: GatewayConfig, clerk: ClerkClient, createGatewayServer: (userId: string) => Server, reporting = true): Promise<Response> {
  const headers = corsHeaders();
  const route = clerkInstrumentHandler(async (req, { authInfo }) => {
    const userId = gatewayUser(authInfo, config);
    if (!userId || req.url !== config.resource) {
      return Response.json({error:"Invalid OAuth access token."}, {status:401,headers:{
        "WWW-Authenticate": `Bearer resource_metadata="${config.metadataUrl}", error="invalid_token"`
      }});
    }
    return serve(req,createGatewayServer,userId,authInfo);
  }, { resourceUrl:config.resource, clerkClient:clerk, reporting, discoverable:false });
  const response = await route(request);
  if (request.method === "OPTIONS") return new Response(null,{status:204,headers});
  for (const [key,value] of headers) response.headers.set(key,value);
  return response;
}

async function serve(request: Request,createGatewayServer:(userId:string)=>Server,userId:string,authInfo:AuthInfo | undefined) {
  if (request.method !== "POST") return Response.json({ error: "This stateless gateway accepts MCP requests using POST." }, { status: 405, headers: { Allow: "POST, OPTIONS" } });
  const server = createGatewayServer(userId);
  const transport = new WebStandardStreamableHTTPServerTransport({ enableJsonResponse: true, maxRequestBodySize: 1024 * 1024 });
  try {
    await server.connect(transport);
    return await transport.handleRequest(request,{authInfo});
  } catch {
    return Response.json({ error: "The gateway could not process this request." }, { status: 500 });
  } finally {
    await server.close().catch(() => undefined);
  }
}
