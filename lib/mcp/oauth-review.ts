import "server-only";
import { createHash } from "node:crypto";
import { discoverOAuthServerInfo } from "@modelcontextprotocol/sdk/client/auth.js";
import { getConnectionLogs } from "@/lib/connections/store";
import { ApiError } from "@/lib/auth/api-error";
import type { Connection } from "@/lib/connections/types";
import { parseRemoteUrl, safeRemoteFetch } from "@/lib/security/remote-url";
import { ConnectionOAuthProvider } from "./oauth-provider";
import { oauthCallbackUrl } from "./paths";

export async function reviewOAuth(connection: Connection) {
  const provider = new ConnectionOAuthProvider(connection);
  const discovery =
    provider.discoveryState() ??
    (await discoverOAuthServerInfo(connection.url, {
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
  const previous = provider.tokens()?.scope?.split(" ") ?? [];
  const logs =
    connection.status === "authorization_required"
      ? await getConnectionLogs(connection.userId, connection.id)
      : null;
  const requested = logs?.logs[0]?.requestedScopes ?? [];
  const fingerprint = createHash("sha256")
    .update(
      JSON.stringify([
        connection.id,
        discovery.authorizationServerUrl,
        endpoint.href,
        metadata.token_endpoint,
        metadata.registration_endpoint,
        scopes,
        oauthCallbackUrl(),
      ]),
    )
    .digest("hex");
  return {
    discovery,
    review: {
      fingerprint,
      scopes,
      requested: scopes.filter((s) => requested.includes(s)),
      granted: scopes.filter((s) => previous.includes(s)),
      provider: endpoint.origin,
      issuer: issuer.origin,
      callback: oauthCallbackUrl(),
    },
  };
}
