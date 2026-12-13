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

export async function startOAuth(id: string) {
  const result = await apiRequest<{ url: string }>(
    `/mcp/oauth/${encodeURIComponent(id)}/start`,
    { method: "POST" },
  );
  const url = new URL(result.url);
  if (url.protocol !== "https:" || url.username || url.password || url.hash)
    throw new Error("Invalid sign-in address.");
  window.location.assign(url.href);
}
