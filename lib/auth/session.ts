import "server-only";
import { auth } from "@clerk/nextjs/server";

export class ApiError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

export async function sessionUser(request: Request): Promise<string> {
  if (request.method !== "GET") {
    const origin = request.headers.get("origin");
    const expectedOrigin = new URL(process.env.APP_URL || request.url).origin;
    if (origin && origin !== expectedOrigin) throw new ApiError("Request origin is not allowed.", 403);
    if (request.headers.get("sec-fetch-site") === "cross-site") throw new ApiError("Request origin is not allowed.", 403);
  }
  const { userId } = await auth({ acceptsToken: "session_token" });
  if (!userId) throw new ApiError("Sign in to manage your connections.", 401);
  return userId;
}

export function apiError(error: unknown): Response {
  if (error instanceof ApiError) return Response.json({ error: error.message }, { status: error.status });
  // Database/transport errors can contain upstream credentials; never serialize them.
  return Response.json({ error: "The request could not be completed. Check your configuration and try again." }, { status: 500 });
}

export const privateHeaders = { "Cache-Control": "private, no-store" };
