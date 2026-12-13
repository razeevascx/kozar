import "server-only";
import type { ZodType } from "zod";
import { ApiError } from "@/lib/auth/session";

export async function readConnectionInput<T>(
  request: Request,
  schema: ZodType<T>,
): Promise<T> {
  const body = await request.text();
  if (body.length > 16_384)
    throw new ApiError("Connection details are too large.", 413);
  let json: unknown;
  try {
    json = JSON.parse(body);
  } catch {
    throw new ApiError("Provide valid JSON connection details.", 400);
  }
  const parsed = schema.safeParse(json);
  if (!parsed.success) throw new ApiError(parsed.error.issues[0].message, 400);
  return parsed.data;
}
