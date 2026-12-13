import { NextRequest, NextResponse } from "next/server";
import { sessionUser } from "@/lib/auth/session";
import { appUrl } from "@/lib/config";
import { completeOAuth } from "@/lib/mcp/oauth";
import { testConnection } from "@/lib/mcp/client";
import { lifetime, openCallback, sealCallback } from "@/lib/mcp/oauth-handoff";
import { CallbackError } from "@/lib/mcp/oauth-result";

const names = ["kozar-return-0", "kozar-return-1", "kozar-return-2"];

function redirect(destination: URL, value = "") {
  const response = NextResponse.redirect(destination, 303);
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  names.forEach((name, index) => {
    const part = value.slice(index * 3500, (index + 1) * 3500);
    response.cookies.set(name, part, {
      httpOnly: true,
      secure: destination.protocol === "https:",
      sameSite: "lax",
      path: "/mcp/oauth/callback",
      maxAge: part ? lifetime : 0,
    });
  });
  return response;
}

export async function GET(request: NextRequest) {
  try {
    const value = sealCallback(request.nextUrl.searchParams);
    return redirect(new URL("/oauth-return", appUrl()), value);
  } catch (error) {
    const destination = new URL("/dashboard/connections", appUrl());
    destination.searchParams.set(
      "oauth",
      error instanceof CallbackError ? error.reason : "error",
    );
    return redirect(destination);
  }
}

export async function POST(request: NextRequest) {
  const destination = new URL("/dashboard/connections", appUrl());
  if (request.headers.get("origin") !== destination.origin)
    return new Response(null, { status: 403 });
  destination.searchParams.set("oauth", "error");
  try {
    const ownerId = await sessionUser(request).catch(() => {
      throw new CallbackError("session");
    });
    const { state, code, issuer } = openCallback(
      names.map((name) => request.cookies.get(name)?.value ?? "").join(""),
    );
    const connectionId = await completeOAuth(ownerId, state, code, issuer);
    destination.hash = `server-${connectionId}`;
    destination.searchParams.set("oauth", "test_failed");
    const connection = await testConnection(ownerId, connectionId);
    if (connection?.status === "connected")
      destination.searchParams.set("oauth", "success");
  } catch (error) {
    if (error instanceof CallbackError)
      destination.searchParams.set("oauth", error.reason);
  }
  return redirect(destination);
}
