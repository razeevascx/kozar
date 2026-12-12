import { apiError, ApiError, privateHeaders, sessionUser } from "@/lib/auth/session";
import { getConnection } from "@/lib/connections/store";
import { publicConnection } from "@/lib/connections/types";
import { testConnection } from "@/lib/mcp/client";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const userId = await sessionUser(request);
    const { id } = await context.params;
    if (!await getConnection(userId, id)) throw new ApiError("Connection not found.", 404);
    await testConnection(userId, id);
    const connection = await getConnection(userId, id);
    if (!connection) throw new ApiError("Connection not found.", 404);
    return Response.json({ connection: publicConnection(connection) }, { headers: privateHeaders });
  } catch (error) { return apiError(error); }
}
