export type TokenPermissions = {
  runTools: boolean;
  servers: "all" | string[];
};

export const fullAccess: TokenPermissions = { runTools: true, servers: "all" };

export function parsePermissions(value: unknown): TokenPermissions | null {
  if (
    !value ||
    typeof value !== "object" ||
    !("runTools" in value) ||
    !("servers" in value)
  )
    return null;
  const { runTools, servers } = value;
  if (typeof runTools !== "boolean") return null;
  if (servers === "all") return { runTools, servers };
  if (
    !Array.isArray(servers) ||
    !servers.length ||
    !servers.every((id) => typeof id === "string" && id.length > 0)
  )
    return null;
  return { runTools, servers: [...new Set(servers)] };
}

export function permittedServers<T extends { id: string }>(
  connections: T[],
  { servers }: TokenPermissions,
) {
  if (servers === "all") return connections;
  const allowed = new Set(servers);
  return connections.filter((connection) => allowed.has(connection.id));
}
