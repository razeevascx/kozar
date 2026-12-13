import {
  setClientAccess,
  validatePermissions,
} from "@/lib/auth/client-permissions";
import { ApiError, apiError, sessionUser } from "@/lib/auth/session";

export async function POST(request: Request) {
  try {
    const userId = await sessionUser(request);
    const body = await request.json().catch(() => null);
    const clientId = body?.clientId;
    if (
      typeof clientId !== "string" ||
      !clientId.trim() ||
      clientId.length > 2048 ||
      clientId.startsWith("token:")
    ) {
      throw new ApiError("Invalid OAuth client.", 400);
    }
    const permissions =
      body.permissions === null
        ? null
        : await validatePermissions(userId, body.permissions);
    await setClientAccess(userId, clientId, permissions);
    return new Response(null, { status: 204 });
  } catch (error) {
    return apiError(error);
  }
}
