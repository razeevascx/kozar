import { createHash, randomBytes } from "node:crypto";
import { encryptSecret, decryptSecret } from "../security/encryption";
import { ApiError } from "./api-error";

const lifetime = 5 * 60 * 1000;
const challengeFor = (secret: string) =>
  createHash("sha256").update(secret).digest("hex");

export function createLogin(resource: string, compact = true) {
  const secret = randomBytes(32).toString("base64url");
  const challenge = challengeFor(secret);
  const code = loginCode(challenge, compact);
  const ticket = Buffer.from(
    encryptSecret(
      { challenge, code, expires: Date.now() + lifetime },
      "cli-login:" + resource,
    ),
  ).toString("base64url");
  return { secret, ticket, code };
}

export function loginCode(challenge: string, compact = true) {
  const size = compact ? 3 : 4;
  const short = challenge.slice(0, size * 2).toUpperCase();
  return short.slice(0, size) + "-" + short.slice(size);
}

export function readLogin(ticket: unknown, resource: string, now = Date.now()) {
  try {
    if (typeof ticket !== "string" || !/^[\w-]{1,512}$/.test(ticket))
      throw new Error();
    const login = decryptSecret<{
      challenge: string;
      code?: string;
      expires: number;
    }>(Buffer.from(ticket, "base64url").toString(), "cli-login:" + resource);
    if (login.expires <= now) throw new Error();
    return { ...login, code: login.code ?? loginCode(login.challenge, false) };
  } catch {
    throw new ApiError(
      "This sign-in link is invalid or expired. Run kozar auth login again.",
      410,
    );
  }
}

export function proveLogin(ticket: unknown, secret: unknown, resource: string) {
  const login = readLogin(ticket, resource);
  if (
    typeof secret !== "string" ||
    secret.length !== 43 ||
    challengeFor(secret) !== login.challenge
  )
    throw new ApiError("Invalid device request.", 403);
  return { ...login, code: login.code ?? loginCode(login.challenge, false) };
}
