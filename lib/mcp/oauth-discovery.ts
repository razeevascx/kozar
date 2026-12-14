import "server-only";
import { discoverOAuthServerInfo } from "@modelcontextprotocol/sdk/client/auth.js";
import { ApiError } from "@/lib/auth/api-error";
import { parseRemoteUrl, safeRemoteFetch } from "@/lib/security/remote-url";
import type { ConnectionOAuthProvider } from "./oauth-provider";

export async function discoverOAuth(
  provider: ConnectionOAuthProvider,
  serverUrl: string,
) {
  const discovery =
    provider.discoveryState() ??
    (await discoverOAuthServerInfo(serverUrl, {
      fetchFn: safeRemoteFetch,
    }));
  const metadata = discovery.authorizationServerMetadata;
  const issuer = parseRemoteUrl(discovery.authorizationServerUrl);
  if (
    !metadata ||
    metadata.issuer !== discovery.authorizationServerUrl ||
    issuer.search
  )
    throw new ApiError("Could not verify this server’s OAuth issuer.", 400);
  const endpoint = parseRemoteUrl(metadata.authorization_endpoint);
  parseRemoteUrl(metadata.token_endpoint);
  if (metadata.registration_endpoint)
    parseRemoteUrl(metadata.registration_endpoint);
  const scopes = [
    ...new Set(discovery.resourceMetadata?.scopes_supported ?? []),
  ];
  if (scopes.some((scope) => !/^[\x21\x23-\x5B\x5D-\x7E]+$/.test(scope)))
    throw new ApiError("The server advertised invalid OAuth scopes.", 400);
  return { discovery, origin: endpoint.origin, scope: scopes.join(" ") };
}
