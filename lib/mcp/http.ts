import { allowedGatewayOrigin } from "../security/origins";
import type { TokenPermissions } from "../auth/token-permissions";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import type { ClerkClient } from "@clerk/backend";
// eslint-disable-next-line sonarjs/deprecation -- low-level Server is required for raw request handlers
import type { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { clerkInstrumentHandler, isClerkAuthInfo } from "@clerk/mcp-tools/next";
import type { AuthInfo } from "@modelcontextprotocol/sdk/server/auth/types.js";
import { after } from "next/server";
import { verifyGatewayToken } from "../auth/gateway-tokens";
import { verifyAccess } from "../auth/oauth-access";
import { gatewayScopes, type GatewayConfig } from "../auth/gateway";

function corsHeaders(origin: string | null): Headers {
  const headers = new Headers({
    Vary: "Origin",
    "Access-Control-Allow-Methods": "POST, GET, DELETE, OPTIONS",
    "Access-Control-Allow-Headers":
      "Authorization, Content-Type, Accept, MCP-Protocol-Version, MCP-Session-Id, Last-Event-ID",
    "Access-Control-Expose-Headers":
      "WWW-Authenticate, MCP-Session-Id, MCP-Protocol-Version",
    "Cache-Control": "no-store",
  });
  if (origin) headers.set("Access-Control-Allow-Origin", origin);
  return headers;
}

type ServerFactory = (
  userId: string,
  permissions: TokenPermissions | null,
  // eslint-disable-next-line sonarjs/deprecation -- low-level Server is required for raw request handlers
) => Server;
type Backend = ServerFactory | { endpoint: string; secret: string };

type Caller = {
  permissions: TokenPermissions | null;
  userId: string;
  clientId?: string;
  authInfo?: AuthInfo;
};

function unauthorized(config: GatewayConfig) {
  return Response.json(
    { error: "Invalid gateway credentials." },
    {
      status: 401,
      headers: {
        "WWW-Authenticate": `Bearer resource_metadata="${config.metadataUrl}", error="invalid_token", scope="${gatewayScopes.join(" ")}"`,
      },
    },
  );
}

async function loadAccess(userId: string, clientId: string) {
  const { clientAccess } = await import("../auth/client-permissions");
  return clientAccess(userId, clientId);
}

export async function handleRequest(
  request: Request,
  config: GatewayConfig,
  clerk: ClerkClient,
  backend: Backend,
  reporting = true,
  clientAccess = loadAccess,
): Promise<Response> {
  const origin = request.headers.get("origin");
  if (origin !== null && !allowedGatewayOrigin(origin, config.resource)) {
    return new Response(null, {
      status: 403,
      headers: { Vary: "Origin", "Cache-Control": "no-store" },
    });
  }
  const headers = corsHeaders(origin);
  if (request.method === "OPTIONS")
    return new Response(null, { status: 204, headers });

  let response: Response;
  const token = /^Bearer +(ak_\S+)$/i.exec(
    request.headers.get("authorization") ?? "",
  )?.[1];
  if (request.url !== config.resource) {
    response = unauthorized(config);
  } else if (token) {
    const caller = await verifyGatewayToken(
      clerk.apiKeys,
      token,
      config.resource,
    );
    response = caller
      ? await serve(request, backend, caller, reporting)
      : unauthorized(config);
  } else {
    const route = clerkInstrumentHandler(
      async (req, { authInfo }) => {
        const userId =
          authInfo && isClerkAuthInfo(authInfo) ? authInfo.extra.userId : null;
        if (
          !userId?.startsWith("user_") ||
          !authInfo?.clientId ||
          authInfo.clientId.startsWith("token:")
        )
          return unauthorized(config);
        const permissions = await clientAccess(userId, authInfo.clientId);
        return serve(
          req,
          backend,
          { permissions, userId, clientId: authInfo?.clientId, authInfo },
          reporting,
        );
      },
      {
        resourceUrl: config.resource,
        verifyToken: (token) => verifyAccess(clerk, config, token),
        challengeScopes: gatewayScopes,
        reporting,
        discoverable: false,
      },
    );
    response = await route(request);
  }
  response.headers.delete("Access-Control-Allow-Origin");
  for (const [key, value] of headers) response.headers.set(key, value);
  return response;
}

async function serve(
  request: Request,
  backend: Backend,
  { userId, clientId, authInfo, permissions }: Caller,
  reporting: boolean,
) {
  if (request.method !== "POST")
    return Response.json(
      { error: "This stateless gateway accepts MCP requests using POST." },
      { status: 405, headers: { Allow: "POST, OPTIONS" } },
    );
  let server: ReturnType<ServerFactory> | undefined;
  try {
    let response: Response;
    let client: { name: string; version: string } | undefined;
    if (typeof backend !== "function") {
      const { executeInGo } = await import("./go-bridge");
      const result = await executeInGo(
        request,
        userId,
        permissions,
        backend.endpoint,
        backend.secret,
      );
      response = result.response;
      client = result.client;
      if (reporting && result.record) after(result.record);
    } else {
      server = backend(userId, permissions);
      const transport = new WebStandardStreamableHTTPServerTransport({
        enableJsonResponse: true,
        maxRequestBodySize: 1024 * 1024,
      });
      await server.connect(transport);
      response = await transport.handleRequest(request, { authInfo });
      client = server.getClientVersion();
    }
    if (reporting && response.ok && clientId) {
      after(async () => {
        try {
          const { recordAgentRequest } = await import("../agents/store");
          await recordAgentRequest(userId, clientId, client);
        } catch {
          console.warn("Could not record gateway client activity.");
        }
      });
    }
    return response;
  } catch {
    return Response.json(
      { error: "The gateway could not process this request." },
      { status: 500 },
    );
  } finally {
    await server?.close().catch(() => undefined);
  }
}
