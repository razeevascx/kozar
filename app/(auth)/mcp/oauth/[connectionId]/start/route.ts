import { apiError, ApiError, privateHeaders, sessionUser } from "@/lib/auth/session";
import { getConnection } from "@/lib/connections/store";
import { beginOAuth } from "@/lib/mcp/oauth";
import { oauthStartError } from "@/lib/mcp/oauth-errors";

export async function POST(request: Request, context: { params: Promise<{ connectionId: string }> }) {
  try {
    if (!request.headers.has("origin")) throw new ApiError("Invalid request origin.", 403);
    const userId = await sessionUser(request);
    const { connectionId } = await context.params;
    const connection = await getConnection(userId, connectionId);
    if (!connection || connection.authType !== "oauth") throw new ApiError("OAuth connection not found.", 404);
    if (connection.credentialUnavailable) throw new ApiError("Saved credentials are unavailable.", 409);
    const url = await beginOAuth(connection).catch((error) => {
      throw new ApiError(oauthStartError(error, new URL(connection.url).hostname === "mcp.figma.com"), 400);
    });
    return Response.json({ url }, { headers: privateHeaders });
  } catch (error) {
    return apiError(error);
  }
}
