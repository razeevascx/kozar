import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { neon } from "@neondatabase/serverless";
import { loadEnvConfig } from "@next/env";

if (existsSync(".env.migration.local"))
  process.loadEnvFile(".env.migration.local");
loadEnvConfig(process.cwd());
const databaseUrl =
  process.env.DATABASE_MIGRATION_URL ?? process.env.DATABASE_URL;
if (!databaseUrl)
  throw new Error("Set DATABASE_URL before running the migration.");
const sql = neon(databaseUrl);
const schema = await readFile(
  new URL("../lib/db/schema.sql", import.meta.url),
  "utf8",
);
const statements = schema
  .split(";")
  .map((statement) => statement.trim())
  .filter(Boolean);
const [role] = await sql`
  SELECT rolsuper, rolbypassrls, rolcreaterole, rolcreatedb, rolcanlogin,
    EXISTS (SELECT 1 FROM pg_auth_members WHERE member = pg_roles.oid) AS has_memberships
  FROM pg_roles WHERE rolname = 'kozar_runtime'
`;
if (role && Object.values(role).some(Boolean)) {
  throw new Error(
    "kozar_runtime must be an unprivileged NOLOGIN role with no memberships.",
  );
}
await sql.transaction([
  sql`SET LOCAL search_path = public`,
  ...(role ? [] : [sql`CREATE ROLE kozar_runtime NOLOGIN NOINHERIT`]),
  ...statements.map((statement) => sql.query(statement)),
]);
console.log("Database schema is ready.");
