import { apiError, ApiError, privateHeaders, sessionUser } from "@/lib/auth/session";
import { createConnection, listConnections } from "@/lib/connections/store";
import { publicConnection } from "@/lib/connections/types";
import { connectionInput } from "@/lib/connections/validation";
import { assertPublicHttpsUrl } from "@/lib/security/remote-url";

export async function GET(request: Request) {
  try {
    const userId = await sessionUser(request);
    const connections = await listConnections(userId);
    return Response.json({ connections: connections.map(publicConnection) }, { headers: privateHeaders });
  } catch (error) { return apiError(error); }
}

export async function POST(request: Request) {
  try {
    const userId = await sessionUser(request);
    const body = await request.text();
    if (body.length > 16_384) throw new ApiError("Connection details are too large.", 413);
    let json: unknown;
    try { json = JSON.parse(body); } catch { throw new ApiError("Provide valid JSON connection details.", 400); }
    const parsed = connectionInput.safeParse(json);
    if (!parsed.success) throw new ApiError(parsed.error.issues[0].message, 400);
    const input = parsed.data;
    try { await assertPublicHttpsUrl(input.url); }
    catch { throw new ApiError("Use an accessible public HTTPS server URL. Private networks are not supported.", 400); }
    const connection = await createConnection(userId, {
      name: input.name, url: input.url, authType: input.authType,
      credential: input.authType === "api_key" ? {
        apiKey: input.apiKey, headerName: input.headerName, headerPrefix: input.headerPrefix,
      } : input.authType === "oauth" && input.oauthClientId ? {
        oauth: { clientInformation: { client_id: input.oauthClientId, ...(input.oauthClientSecret ? { client_secret: input.oauthClientSecret } : {}) } },
      } : null,
    });
    return Response.json({ connection: publicConnection(connection) }, { status: 201, headers: privateHeaders });
  } catch (error) { return apiError(error); }
}
