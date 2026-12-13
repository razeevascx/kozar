import { createHash } from "node:crypto";
import { encryptSecret, decryptSecret } from "../security/encryption";
import { CallbackError } from "./oauth-result";

export const authorizationLifetime = 600;
const context = "kozar:oauth-browser:v1";

export function stateCookie(state: string, secure: boolean) {
  const digest = createHash("sha256").update(state).digest("hex");
  return {
    name: `${secure ? "__Host-" : ""}kozar-state-${digest.slice(0, 32)}`,
    path: "/",
    httpOnly: true,
    secure,
    sameSite: "lax" as const,
    maxAge: authorizationLifetime,
  };
}

export function bindState(state: string) {
  return encryptSecret(
    { state, expires: Date.now() + authorizationLifetime * 1000 },
    context,
  );
}

export function verifyBrowser(params: URLSearchParams, binding?: string) {
  if (
    ["state", "code", "iss", "error"].some(
      (key) => params.getAll(key).length > 1,
    )
  )
    throw new CallbackError("invalid");
  const state = params.get("state");
  if (!state || !binding) throw new CallbackError("browser");
  try {
    const record = decryptSecret<{ state: string; expires: number }>(
      binding,
      context,
    );
    if (record.state === state && record.expires > Date.now()) return;
  } catch {
    // The encrypted cookie is specific to the browser that started authorization.
  }
  throw new CallbackError("browser");
}
