import { gatewayConfig } from "@/lib/auth/gateway";
import { claimLogin, decideLogin } from "@/lib/auth/cli-login";
import { createLogin } from "@/lib/auth/cli-ticket";
import {
  sessionUser,
  privateHeaders,
  apiError,
  ApiError,
} from "@/lib/auth/session";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ action: string }> },
) {
  try {
    const { action } = await params;
    const { resource } = gatewayConfig();
    if (action === "approve") {
      const userId = await sessionUser(request);
      await decideLogin(userId, resource, await request.json());
      return Response.json({ ok: true }, { headers: privateHeaders });
    }
    if (request.headers.has("origin") || request.headers.has("sec-fetch-site"))
      throw new ApiError("Use the Kozar CLI.", 403);
    if (action === "start")
      return Response.json(
        createLogin(
          resource,
          request.headers.get("Kozar-Code-Format") === "3-3",
        ),
        { headers: privateHeaders },
      );
    if (action === "exchange") {
      const result = await claimLogin(resource, await request.json());
      return Response.json(result ?? { pending: true }, {
        status: result ? 200 : 202,
        headers: privateHeaders,
      });
    }
    throw new ApiError("Unknown login action.", 404);
  } catch (error) {
    return apiError(error);
  }
}
