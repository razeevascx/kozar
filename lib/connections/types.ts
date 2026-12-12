export type ConnectionAuthType = "none" | "api_key" | "oauth";
export type ConnectionStatus = "untested" | "connected" | "error" | "authorization_required";

export interface ConnectionCredential {
  apiKey?: string;
  headerName?: string;
  headerPrefix?: string;
  oauth?: { [key: string]: unknown };
}

export interface PublicConnection {
  id: string;
  name: string;
  slug: string;
  url: string;
  authType: ConnectionAuthType;
  status: ConnectionStatus;
  toolCount: number;
  lastTestedAt: string | null;
  lastError: string | null;
  createdAt: string;
}

export interface Connection extends PublicConnection {
  userId: string;
  credential: ConnectionCredential | null;
}

export interface ConnectionHealth {
  status: ConnectionStatus;
  toolCount: number;
  lastError: string | null;
}

export function publicConnection(connection: Connection): PublicConnection {
  return {
    id: connection.id, name: connection.name, slug: connection.slug,
    url: connection.url, authType: connection.authType, status: connection.status,
    toolCount: connection.toolCount, lastTestedAt: connection.lastTestedAt,
    lastError: connection.lastError, createdAt: connection.createdAt,
  };
}
