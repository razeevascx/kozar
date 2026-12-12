import { auth, clerkClient } from "@clerk/nextjs/server";

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { userId } = await auth();
  if (!userId) return Response.json({ error: "Sign in to revoke gateway tokens." }, { status: 401 });
  const { id } = await context.params;
  const client = await clerkClient();
  const key = await client.apiKeys.get(id).catch(() => null);
  if (!key || key.subject !== userId) return Response.json({ error: "Token not found." }, { status: 404 });
  await client.apiKeys.revoke({ apiKeyId: id, revocationReason: "Revoked by Kozar user" });
  return Response.json({ ok: true });
}
