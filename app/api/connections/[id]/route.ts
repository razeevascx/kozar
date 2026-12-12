import { apiError, ApiError, privateHeaders, sessionUser } from "@/lib/auth/session";
import { deleteConnection, getConnection, updateConnectionCredential, updateConnectionHealth } from "@/lib/connections/store";

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const userId = await sessionUser(request);
    const { id } = await context.params;
    if (!await deleteConnection(userId, id)) throw new ApiError("Connection not found.", 404);
    return Response.json({ ok: true }, { headers: privateHeaders });
  } catch (error) { return apiError(error); }
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const userId = await sessionUser(request);
    const { id } = await context.params;
    const connection = await getConnection(userId, id);
    if (!connection || connection.authType !== "oauth") throw new ApiError("OAuth connection not found.", 404);
    const body = await request.json();
    const clientId = typeof body.oauthClientId === "string" ? body.oauthClientId.trim() : "";
    const clientSecret = typeof body.oauthClientSecret === "string" ? body.oauthClientSecret : "";
    if (!clientId || clientId.length > 1024 || clientSecret.length > 8192 || /[\r\n]/.test(clientId + clientSecret)) {
      throw new ApiError("Enter a valid OAuth client ID and optional client secret.", 400);
    }
    const credential = connection.credential ?? {};
    const oauth = { ...credential.oauth };
    delete oauth.clientInformation;
    delete oauth.tokens;
    delete oauth.codeVerifier;
    oauth.clientInformation = { client_id: clientId, ...(clientSecret ? { client_secret: clientSecret } : {}) };
    await updateConnectionCredential(userId, id, { ...credential, oauth });
    await updateConnectionHealth(userId, id, { status: "authorization_required", toolCount: 0, lastError: null });
    return Response.json({ ok: true }, { headers: privateHeaders });
  } catch (error) { return apiError(error); }
}
