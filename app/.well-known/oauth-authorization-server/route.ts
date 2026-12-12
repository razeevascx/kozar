import { appUrl } from "@/lib/config";

export function GET() {
  const issuer = process.env.CLERK_OAUTH_ISSUER;
  if (!issuer) return Response.json({ error: "OAuth is not configured." }, { status: 503 });
  const base = appUrl();
  return Response.json({ issuer, authorization_endpoint: new URL("/oauth/authorize", issuer).href, token_endpoint: new URL("/oauth/token", issuer).href, response_types_supported: ["code"], grant_types_supported: ["authorization_code"], code_challenge_methods_supported: ["S256"], client_id_metadata_document_supported: true, resource: new URL("/api/mcp", base).href }, { headers: { "Cache-Control": "public, max-age=300" } });
}
