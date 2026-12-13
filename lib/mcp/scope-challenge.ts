import { extractWWWAuthenticateParams } from "@modelcontextprotocol/sdk/client/auth.js";

export class ScopeChallenge extends Error {
  constructor(readonly scopes: string[]) {
    super(
      "This action needs additional permissions. Review access in Connections.",
    );
  }
}

export function scopeChallenge(response: Response, advertised: string[]) {
  if (response.status !== 403) return;
  const { error, scope } = extractWWWAuthenticateParams(response);
  if (error !== "insufficient_scope") return;
  const requested = new Set(scope?.split(" "));
  // Only persist known scope identifiers, never the provider's raw challenge.
  return new ScopeChallenge(
    advertised
      .filter((s) => requested.has(s) && /^[\w:./-]{1,100}$/.test(s))
      .slice(0, 32),
  );
}
