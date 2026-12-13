import { NextResponse } from "next/server";
import { appUrl } from "@/lib/config";
import { bindState, stateCookie } from "@/lib/mcp/oauth-browser";
import {
  apiError,
  ApiError,
  privateHeaders,
  sessionUser,
} from "@/lib/auth/session";
import { getConnection } from "@/lib/connections/store";
import { beginOAuth } from "@/lib/mcp/oauth";
import { oauthStartError } from "@/lib/mcp/oauth-errors";

export async function POST(
  request: Request,
  context: { params: Promise<{ connectionId: string }> },
) {
  try {
    const userId = await sessionUser(request);
    const { connectionId } = await context.params;
    const connection = await getConnection(userId, connectionId);
    if (!connection || connection.authType !== "oauth")
      throw new ApiError("OAuth connection not found.", 404);
    if (connection.credentialUnavailable)
      throw new ApiError("Saved credentials are unavailable.", 409);
    const approval = await request.json().catch(() => null);
    if (!approval)
      throw new ApiError("Review the server permissions first.", 400);
    const url = await beginOAuth(connection, approval).catch((error) => {
      if (error instanceof ApiError) throw error;
      throw new ApiError(
        oauthStartError(
          error,
          new URL(connection.url).hostname === "mcp.figma.com",
        ),
        400,
      );
    });
    const state = new URL(url).searchParams.get("state");
    if (!state) throw new ApiError("Missing authorization state.", 400);
    const response = NextResponse.json({ url }, { headers: privateHeaders });
    response.cookies.set({
      ...stateCookie(state, appUrl().protocol === "https:"),
      value: bindState(state),
    });
    return response;
  } catch (error) {
    return apiError(error);
  }
}
