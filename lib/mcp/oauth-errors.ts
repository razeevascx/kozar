function unauthorizedMessage(isFigma: boolean): string {
  return isFigma
    ? "Figma denied Kozar's OAuth client registration. Figma currently limits its remote MCP server to approved clients; Kozar needs approval in Figma's MCP catalog before this connection can authorize."
    : "The OAuth provider denied client registration (HTTP 403). It must approve Kozar as an MCP client, or issue client credentials that are authorized for this MCP server.";
}

export function oauthStartError(error: unknown, isFigma: boolean): string {
  const message = error instanceof Error ? error.message : "";
  if (message.includes("does not support dynamic client registration")) {
    return "This server does not support automatic OAuth client registration. Add its registered client ID and secret to this connection, then retry.";
  }
  if (
    message.includes("resolve exclusively to public") ||
    message.includes("Private and local network")
  ) {
    return "OAuth discovery resolved to a private or local address. Kozar can only connect to public HTTPS OAuth endpoints.";
  }
  if (message.includes("redirect")) {
    return "An OAuth discovery endpoint redirected the request. Configure its HTTPS metadata endpoint to respond directly without redirects.";
  }
  const isUnauthorized =
    message.includes("HTTP 403") ||
    (error instanceof Error && error.name === "UnauthorizedClientError");
  if (isUnauthorized) {
    return unauthorizedMessage(isFigma);
  }
  const metadataStatus =
    /HTTP (\d{3}) trying to load (?:OAuth|OpenID provider) metadata/.exec(
      message,
    );
  if (metadataStatus) {
    return `The OAuth metadata endpoint returned HTTP ${metadataStatus[1]}. Check the provider's OAuth discovery URL and access rules.`;
  }
  if (message.includes("fetch failed") || error instanceof TypeError) {
    return "Kozar could not reach the OAuth metadata endpoint. Check its DNS, TLS certificate, firewall rules, and HTTPS availability.";
  }
  if (message.includes("ZodError") || message.includes("Invalid input")) {
    return "The server returned invalid OAuth discovery metadata. Check its protected-resource and authorization-server metadata.";
  }
  return "OAuth discovery failed. The MCP server must publish valid OAuth metadata or point to a publicly reachable authorization server.";
}
