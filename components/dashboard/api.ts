import type { PublicConnection } from "@/lib/connections/types";

export async function apiRequest<T>(
  path: string,
  options?: RequestInit,
): Promise<T> {
  const response = await fetch(path, {
    ...options,
    headers: { "Content-Type": "application/json", ...options?.headers },
  });
  const data = await response.json().catch(() => null);
  if (!response.ok)
    throw new Error(data?.error || "Something went wrong. Please try again.");
  return data as T;
}
export function errorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
}

export async function checkServer(id: string) {
  const { connection } = await apiRequest<{ connection: PublicConnection }>(
    `/mcp/connections/${id}/test`,
    { method: "POST" },
  );
  return connection;
}

export async function authorizeServer(id: string) {
  const { url } = await apiRequest<{ url: string }>(`/mcp/oauth/${id}/start`, {
    method: "POST",
  });
  window.location.assign(url);
}
