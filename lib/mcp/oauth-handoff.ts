import { decryptSecret, encryptSecret } from "../security/encryption";
import { CallbackError } from "./oauth-result";

const context = "kozar:oauth-return:v1";
export const lifetime = 300;

export function sealCallback(params: URLSearchParams) {
  if (params.has("error"))
    throw new CallbackError(
      params.get("error") === "access_denied" ? "denied" : "provider",
    );
  const state = params.get("state");
  const code = params.get("code");
  const issuer = params.get("iss") ?? undefined;
  if (
    !state ||
    state.length > 300 ||
    !code ||
    code.length > 4096 ||
    (issuer?.length ?? 0) > 2048
  )
    throw new CallbackError("invalid");
  const value = encryptSecret(
    { state, code, issuer, expires: Date.now() + lifetime * 1000 },
    context,
  );
  if (value.length > 10500) throw new CallbackError("invalid");
  return value;
}

export function openCallback(value: string) {
  try {
    const result = decryptSecret<{
      state: string;
      code: string;
      issuer?: string;
      expires: number;
    }>(value, context);
    if (result.expires > Date.now()) return result;
  } catch {
    // Missing or modified cookies cannot resume an authorization.
  }
  throw new CallbackError("expired");
}
