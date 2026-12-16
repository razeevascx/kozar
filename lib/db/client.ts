import "server-only";
import { neon } from "@neondatabase/serverless";

export function database(userId: string) {
  if (!userId?.trim()) throw new Error("A verified database user is required.");
  return scopedDatabase(userId, "");
}

export function loginDatabase(challenge: string) {
  if (!/^[a-f0-9]{64}$/.test(challenge))
    throw new Error("Invalid login challenge.");
  return scopedDatabase("", challenge);
}

function scopedDatabase(userId: string, challenge: string) {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not configured.");
  const sql = neon(url);

  return async (strings: TemplateStringsArray, ...values: unknown[]) => {
    // Both settings must expire before Neon reuses the pooled connection.
    const [, , rows] = await sql.transaction([
      sql`SET LOCAL ROLE kozar_runtime`,
      sql`SELECT set_config('kozar.user_id', ${userId}, true), set_config('kozar.cli_challenge', ${challenge}, true), set_config('search_path', 'public', true)`,
      sql(strings, ...values),
    ]);
    return rows;
  };
}
