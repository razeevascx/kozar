export function isLoopback(hostname: string) {
  return ["localhost", "127.0.0.1", "[::1]"].includes(hostname);
}

export function validConsentRedirect(value: string) {
  const url = URL.parse(value);
  if (
    !/^https?:\/\/[^/]/i.test(value) ||
    /\p{Cc}/u.test(value) ||
    !url ||
    url.username ||
    url.password ||
    value.includes("#") ||
    /[\s\\]/.test(value)
  )
    return false;
  return (
    url.protocol === "https:" ||
    (url.protocol === "http:" && isLoopback(url.hostname))
  );
}

export function allowedGatewayOrigin(
  origin: string,
  resource: string,
  configured = process.env.MCP_ALLOWED_ORIGINS ?? "",
) {
  if (origin === new URL(resource).origin) return true;
  const url = URL.parse(origin);
  if (!url || url.origin !== origin || !validConsentRedirect(origin))
    return false;
  return configured.split(",").some((value) => value.trim() === origin);
}
