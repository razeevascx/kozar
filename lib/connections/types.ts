export type ConnectionAuthType = "none" | "api_key" | "oauth";
export type ConnectionStatus =
  "untested" | "connected" | "error" | "authorization_required";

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
  credentialUnavailable?: boolean;
}

export interface ConnectionHealth {
  requestedScopes?: string[];
  status: ConnectionStatus;
  toolCount: number;
  lastError: string | null;
}

function publicServerUrl(value: string): string {
  const url = URL.parse(value);
  if (!url || url.protocol !== "https:") return "Invalid server URL";
  return url.origin + url.pathname;
}

export function publicConnection(connection: Connection): PublicConnection {
  return {
    id: connection.id,
    name: connection.name,
    slug: connection.slug,
    url: publicServerUrl(connection.url),
    authType: connection.authType,
    status: connection.status,
    toolCount: connection.toolCount,
    lastTestedAt: connection.lastTestedAt,
    lastError: connection.lastError,
    createdAt: connection.createdAt,
  };
}

export type HealthEvent = "test" | "oauth" | "discovery" | "call" | "status";

export type ConnectionLogEntry = {
  requestedScopes?: string[];
  event: HealthEvent;
  status: ConnectionStatus;
  toolCount: number;
  at: string;
};

export type ToolCallLog = {
  tool: string;
  sentAt: string;
  finishedAt: string;
  durationMs: number;
  argumentCount: number;
  outcome:
    | "success"
    | "tool_error"
    | "protocol_error"
    | "cancelled"
    | "timeout"
    | "failed";
  response?: {
    count: number;
    types: string[];
    structured: boolean;
  };
};
