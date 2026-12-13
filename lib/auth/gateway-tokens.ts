import type { ClerkClient } from "@clerk/backend";

type Keys = ClerkClient["apiKeys"];
type Key = Awaited<ReturnType<Keys["verify"]>>;
const scope = "kozar:mcp";
const description = "Kozar MCP gateway access";

function isGatewayKey(key: Key, resource: string) {
  return key.description === description && key.subject.startsWith("user_") && key.createdBy === key.subject &&
    key.claims?.resource === resource && key.scopes.includes(scope) &&
    !key.revoked && !key.expired;
}

export async function verifyGatewayToken(
  keys: Pick<Keys, "verify">,
  token: string,
  resource: string,
) {
  try {
    const key = await keys.verify(token);
    if (!isGatewayKey(key, resource)) return null;
    return { userId: key.subject, clientId: `token:${key.id}` };
  } catch {
    return null;
  }
}

export async function issueGatewayToken(
  keys: Pick<Keys, "create">,
  userId: string,
  name: string,
  resource: string,
) {
  const key = await keys.create({
    name, subject: userId, createdBy: userId, description,
    scopes: [scope], claims: { resource },
  });
  if (!key.secret || key.subject !== userId || !isGatewayKey(key, resource)) {
    throw new Error("Failed to issue gateway token.");
  }
  return { id: key.id, token: key.secret };
}

// Older Kozar keys remain revocable without gaining access to the gateway.
function managedBy(key: Key, userId: string) {
  return key.subject === userId && key.createdBy === userId && key.description === description;
}

export async function listGatewayTokens(keys: Pick<Keys, "list">, userId: string, resource: string) {
  const tokens = [];
  let offset = 0;
  do {
    const { data, totalCount } = await keys.list({ subject: userId, limit: 100, offset });
    for (const key of data) {
      if (!managedBy(key, userId)) continue;
      tokens.push({
        id: key.id,
        name: key.name,
        createdAt: new Date(key.createdAt).toISOString(),
        lastUsedAt: key.lastUsedAt ? new Date(key.lastUsedAt).toISOString() : null,
        usable: isGatewayKey(key, resource),
      });
    }
    offset += data.length;
    if (!data.length || offset >= totalCount) break;
  } while (true);
  return tokens;
}

export async function revokeGatewayToken(
  keys: Pick<Keys, "get" | "revoke">, userId: string, id: string,
) {
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(id)) return false;
  const key = await keys.get(id);
  if (!managedBy(key, userId)) return false;
  await keys.revoke({ apiKeyId: id, revocationReason: "Revoked by Kozar user" });
  return true;
}
