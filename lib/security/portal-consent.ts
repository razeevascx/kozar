// Clerk's development portal returns to the homepage before showing consent.
export function portalConsentTarget(targets: readonly string[]) {
  if (targets.length !== 1) return null;
  const [target] = targets;
  if (!target || /[\s\\#]/.test(target) || !URL.canParse(target)) return null;
  const url = new URL(target);
  if (
    url.origin !== "https://immense-boar-7022.accounts.dev" ||
    url.pathname !== "/oauth-consent" ||
    url.username ||
    url.password
  )
    return null;

  return url.searchParams.has("client_id") &&
    url.searchParams.has("redirect_uri")
    ? `/oauth-consent${url.search}`
    : url.href;
}
