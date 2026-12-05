// Applies db/schema.sql (idempotent). Usage: node scripts/db-migrate.mjs
import { readFileSync } from "node:fs";
import pg from "pg";
import { loadEnv } from "./env.mjs";
loadEnv();
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
await client.query(readFileSync(new URL("../db/schema.sql", import.meta.url), "utf8"));
const { rows } = await client.query("SELECT count(*)::int AS n FROM information_schema.tables WHERE table_schema = 'public'");
console.log(`schema applied: ${rows[0].n} tables`);
await client.end();
