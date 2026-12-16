import { apiError, privateHeaders, sessionUser } from "@/lib/auth/session";
import { localServers } from "@/lib/connections/local-store";

// Older CLI releases still publish to this path.
export { receiveCliServers as POST } from "@/lib/connections/cli-inventory";

export async function GET(request: Request) {
  try {
    const userId = await sessionUser(request);
    return Response.json(await localServers(userId), {
      headers: privateHeaders,
    });
  } catch (error) {
    return apiError(error);
  }
}
