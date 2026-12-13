import { clerkClient } from "@clerk/nextjs/server";
import { revokeGatewayToken } from "@/lib/auth/gateway-tokens";
import {
  ApiError,
  apiError,
  privateHeaders,
  sessionUser,
} from "@/lib/auth/session";

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const userId = await sessionUser(request);
    const { id } = await context.params;
    const { apiKeys } = await clerkClient();
    if (!(await revokeGatewayToken(apiKeys, userId, id))) {
      throw new ApiError("Token not found.", 404);
    }
    return Response.json({ ok: true }, { headers: privateHeaders });
  } catch (error) {
    return apiError(error);
  }
}
