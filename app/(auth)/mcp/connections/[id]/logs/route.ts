import {
  ApiError,
  apiError,
  privateHeaders,
  sessionUser,
} from "@/lib/auth/session";
import { getConnectionLogs } from "@/lib/connections/store";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const userId = await sessionUser(request);
    const { id } = await context.params;
    const history = await getConnectionLogs(userId, id);
    if (!history) throw new ApiError("Connection not found.", 404);
    return Response.json(
      { logs: history.logs, calls: history.calls },
      { headers: privateHeaders },
    );
  } catch (error) {
    return apiError(error);
  }
}
