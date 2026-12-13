import { stateCookie, verifyBrowser } from "@/lib/mcp/oauth-browser";
import { NextRequest, NextResponse } from "next/server";
import { publicConnection } from "@/lib/connections/types";
import { privateHeaders, sessionUser } from "@/lib/auth/session";
import { appUrl } from "@/lib/config";
import { completeOAuth } from "@/lib/mcp/oauth";
import { testConnection } from "@/lib/mcp/client";
import { lifetime, openCallback, sealCallback } from "@/lib/mcp/oauth-handoff";
import { CallbackError, callbackErrors } from "@/lib/mcp/oauth-result";

const names = ["kozar-return-0", "kozar-return-1", "kozar-return-2"];

function setHandoff(response: NextResponse, value = "") {
  const secure = appUrl().protocol === "https:";
  names.forEach((name, index) => {
    const part = value.slice(index * 3500, (index + 1) * 3500);
    response.cookies.set(name, part, {
      httpOnly: true,
      secure,
      sameSite: "lax",
      path: "/mcp/oauth/callback",
      maxAge: part ? lifetime : 0,
    });
  });
  return response;
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const cookie = stateCookie(
    params.get("state") ?? "",
    appUrl().protocol === "https:",
  );
  try {
    verifyBrowser(params, request.cookies.get(cookie.name)?.value);
    const destination = new URL("/dashboard/connections", appUrl());
    destination.searchParams.set("oauth", "pending");
    const id = params.get("state")!.split(".")[0];
    destination.searchParams.set("server", id);
    destination.hash = `server-${id}`;
    const response = setHandoff(
      NextResponse.redirect(destination, {
        status: 303,
        headers: privateHeaders,
      }),
      sealCallback(params),
    );
    response.cookies.set({ ...cookie, value: "", maxAge: 0 });
    return response;
  } catch (error) {
    const destination = new URL("/dashboard/connections", appUrl());
    destination.searchParams.set(
      "oauth",
      error instanceof CallbackError ? error.reason : "error",
    );
    return NextResponse.redirect(destination, 303);
  }
}

export async function POST(request: NextRequest) {
  if (request.headers.get("origin") !== appUrl().origin)
    return new Response(null, { status: 403 });
  let reason: keyof typeof callbackErrors = "error";
  try {
    const ownerId = await sessionUser(request).catch(() => {
      throw new CallbackError("session");
    });
    const { state, code, issuer } = openCallback(
      names.map((name) => request.cookies.get(name)?.value ?? "").join(""),
    );
    const connectionId = await completeOAuth(ownerId, state, code, issuer);
    reason = "test_failed";
    const connection = await testConnection(ownerId, connectionId);
    if (connection)
      return setHandoff(
        NextResponse.json(
          { connection: publicConnection(connection) },
          { headers: privateHeaders },
        ),
      );
  } catch (error) {
    if (error instanceof CallbackError) reason = error.reason;
  }
  return setHandoff(
    NextResponse.json(
      { error: callbackErrors[reason] },
      { status: 400, headers: privateHeaders },
    ),
  );
}
