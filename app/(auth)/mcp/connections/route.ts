import {
  apiError,
  ApiError,
  privateHeaders,
  sessionUser,
} from "@/lib/auth/session";
import { createConnection, listConnections } from "@/lib/connections/store";
import { publicConnection } from "@/lib/connections/types";
import { readConnectionInput } from "@/lib/connections/request";
import {
  connectionCredential,
  connectionInput,
} from "@/lib/connections/validation";
import { assertPublicHttpsUrl } from "@/lib/security/remote-url";

export async function GET(request: Request) {
  try {
    const userId = await sessionUser(request);
    const connections = await listConnections(userId);
    return Response.json(
      { connections: connections.map(publicConnection) },
      { headers: privateHeaders },
    );
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const userId = await sessionUser(request);
    const input = await readConnectionInput(request, connectionInput);
    try {
      await assertPublicHttpsUrl(input.url);
    } catch {
      throw new ApiError(
        "Use an accessible public HTTPS server URL. Private networks are not supported.",
        400,
      );
    }
    const connection = await createConnection(userId, {
      name: input.name,
      url: input.url,
      authType: input.authType,
      credential: connectionCredential(input),
    });
    return Response.json(
      { connection: publicConnection(connection) },
      { status: 201, headers: privateHeaders },
    );
  } catch (error) {
    return apiError(error);
  }
}
