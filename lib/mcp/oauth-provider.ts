import "server-only";
import { oauthCallbackUrl } from "./paths";
import type {
  OAuthClientProvider,
  OAuthDiscoveryState,
} from "@modelcontextprotocol/sdk/client/auth.js";
import type {
  OAuthClientInformationMixed,
  OAuthClientMetadata,
  OAuthTokens,
} from "@modelcontextprotocol/sdk/shared/auth.js";
import type { Connection, ConnectionCredential } from "@/lib/connections/types";
import { updateConnectionCredential } from "@/lib/connections/store";
import { assertPublicHttpsUrl } from "@/lib/security/remote-url";

export class AuthorizationRequiredError extends Error {
  constructor() {
    super("Authorize this connection before using its tools.");
  }
}

/** A provider is scoped to one user's connection, never shared across requests or users. */
export class ConnectionOAuthProvider implements OAuthClientProvider {
  private credential: ConnectionCredential;
  authorizationUrl?: string;

  constructor(
    private readonly connection: Connection,
    private readonly flowState?: string,
  ) {
    this.credential = structuredClone(connection.credential ?? {});
  }

  get redirectUrl() {
    return oauthCallbackUrl();
  }
  get clientMetadata(): OAuthClientMetadata {
    return {
      client_name: "Kozar",
      redirect_uris: [this.redirectUrl],
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
      token_endpoint_auth_method: "none",
    };
  }

  async state() {
    if (!this.flowState) throw new AuthorizationRequiredError();
    return this.flowState;
  }

  clientInformation() {
    return this.credential.oauth?.clientInformation as
      OAuthClientInformationMixed | undefined;
  }
  tokens() {
    return this.credential.oauth?.tokens as OAuthTokens | undefined;
  }
  discoveryState() {
    return this.credential.oauth?.discovery as OAuthDiscoveryState | undefined;
  }
  async saveClientInformation(value: OAuthClientInformationMixed) {
    await this.save("clientInformation", value);
  }
  async saveTokens(value: OAuthTokens) {
    await this.save("tokens", value);
  }
  async saveDiscoveryState(value: OAuthDiscoveryState) {
    await this.save("discovery", value);
  }
  async saveCodeVerifier(value: string) {
    await this.save("codeVerifier", value);
  }
  codeVerifier() {
    const value = this.credential.oauth?.codeVerifier;
    if (typeof value !== "string") throw new AuthorizationRequiredError();
    return value;
  }

  async redirectToAuthorization(url: URL) {
    if (!this.flowState) throw new AuthorizationRequiredError();
    await assertPublicHttpsUrl(url.href);
    this.authorizationUrl = url.href;
  }

  async invalidateCredentials(
    scope: "all" | "client" | "tokens" | "verifier" | "discovery",
  ) {
    const oauth = this.credential.oauth ?? {};
    if (scope === "all") this.credential.oauth = {};
    else
      delete oauth[
        {
          client: "clientInformation",
          tokens: "tokens",
          verifier: "codeVerifier",
          discovery: "discovery",
        }[scope]
      ];
    await this.persist();
  }

  private async save(key: string, value: unknown) {
    this.credential.oauth = { ...this.credential.oauth, [key]: value };
    await this.persist();
  }

  private async persist() {
    await updateConnectionCredential(
      this.connection.userId,
      this.connection.id,
      this.credential,
    );
  }
}
