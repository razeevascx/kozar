import { readFile } from "node:fs/promises";
import { neon } from "@neondatabase/serverless";
import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd());
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("Set DATABASE_URL before running the migration.");
const sql = neon(databaseUrl);
const schema = await readFile(new URL("../lib/db/schema.sql", import.meta.url), "utf8");
const statements = schema.split(";").map((statement) => statement.trim()).filter(Boolean);
await sql.transaction(statements.map((statement) => sql.query(statement)));
console.log("Database schema is ready.");
