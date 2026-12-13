import {
  apiError,
  ApiError,
  privateHeaders,
  sessionUser,
} from "@/lib/auth/session";
import { getConnection } from "@/lib/connections/store";
import { listUpstreamTools, withUpstreamClient } from "@/lib/mcp/client";
import { gatewayToolName } from "@/lib/mcp/tool-names";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const userId = await sessionUser(request);
    const { id } = await context.params;
    const connection = await getConnection(userId, id);
    if (!connection) throw new ApiError("Connection not found.", 404);

    const tools = await withUpstreamClient(connection, listUpstreamTools);
    return Response.json(
      {
        tools: tools.map(({ name, description }) => ({
          name,
          description,
          gatewayName: gatewayToolName(connection.slug, name),
        })),
      },
      { headers: privateHeaders },
    );
  } catch (error) {
    return apiError(error);
  }
}
