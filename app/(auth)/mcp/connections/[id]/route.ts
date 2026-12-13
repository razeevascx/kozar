import {
  apiError,
  ApiError,
  privateHeaders,
  sessionUser,
} from "@/lib/auth/session";
import { readConnectionInput } from "@/lib/connections/request";
import {
  oauthClientInput,
  oauthCredential,
} from "@/lib/connections/validation";
import {
  deleteConnection,
  getConnection,
  updateConnectionCredential,
  updateConnectionHealth,
} from "@/lib/connections/store";

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const userId = await sessionUser(request);
    const { id } = await context.params;
    if (!(await deleteConnection(userId, id)))
      throw new ApiError("Connection not found.", 404);
    return Response.json({ ok: true }, { headers: privateHeaders });
  } catch (error) {
    return apiError(error);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const userId = await sessionUser(request);
    const { id } = await context.params;
    const connection = await getConnection(userId, id);
    if (!connection || connection.authType !== "oauth")
      throw new ApiError("OAuth connection not found.", 404);
    const input = await readConnectionInput(request, oauthClientInput);
    await updateConnectionCredential(userId, id, oauthCredential(input));
    await updateConnectionHealth(
      userId,
      id,
      { status: "authorization_required", toolCount: 0, lastError: null },
      "oauth",
    );
    return Response.json({ ok: true }, { headers: privateHeaders });
  } catch (error) {
    return apiError(error);
  }
}
