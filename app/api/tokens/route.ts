import { auth, clerkClient } from "@clerk/nextjs/server";

const noStore = { "Cache-Control": "private, no-store" };

export async function GET() {
  const { userId } = await auth();
  if (!userId) return Response.json({ error: "Sign in to manage gateway tokens." }, { status: 401 });
  const result = await (await clerkClient()).apiKeys.list({ subject: userId, limit: 100, offset: 0 });
  return Response.json({ tokens: result.data.map((key) => ({ id: key.id, name: key.name, createdAt: new Date(key.createdAt).toISOString(), lastUsedAt: key.lastUsedAt ? new Date(key.lastUsedAt).toISOString() : null })) }, { headers: noStore });
}

export async function POST(request: Request) {
  const { userId } = await auth();
  if (!userId) return Response.json({ error: "Sign in to create a gateway token." }, { status: 401 });
  let body: unknown;
  try { body = await request.json(); } catch { return Response.json({ error: "Provide a token name." }, { status: 400 }); }
  const name = typeof body === "object" && body !== null && "name" in body && typeof body.name === "string" ? body.name.trim() : "";
  if (!name || name.length > 80) return Response.json({ error: "Token name must be between 1 and 80 characters." }, { status: 400 });
  const key = await (await clerkClient()).apiKeys.create({ subject: userId, name, createdBy: userId, description: "Kozar MCP gateway access" });
  if (!key.secret) return Response.json({ error: "Clerk did not return the new token." }, { status: 502 });
  return Response.json({ id: key.id, token: key.secret }, { status: 201, headers: noStore });
}
