import { categories } from "@/lib/apps/catalog";

export function GET() {
  return Response.json(
    { categories },
    {
      headers: { "Cache-Control": "public, max-age=300" },
    },
  );
}
