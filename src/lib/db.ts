import "server-only";
import { Pool, type PoolClient, type QueryResultRow } from "pg";

/* PostgreSQL pool (server-only). DATABASE_URL in .env.local.
   One pool per Node process, reused across dev hot reloads. */

const g = globalThis as unknown as { __vpPool?: Pool };

function createPool(): Pool {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not configured");
  const isRemoteSsl = /supabase\.(co|com)|sslmode=require/i.test(url);
  const pool = new Pool({
    connectionString: url,
    ssl: isRemoteSsl ? { rejectUnauthorized: false } : undefined,
    max: Number(process.env.DATABASE_POOL_MAX || (process.env.NEXT_PHASE === "phase-production-build" ? 5 : 10)),
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 20_000,
    statement_timeout: 15_000,
  });
  pool.on("error", (err) => console.error("[db] idle client error:", err.message));
  return pool;
}

export function pool(): Pool {
  if (!g.__vpPool) g.__vpPool = createPool();
  return g.__vpPool;
}

export async function sql<T extends QueryResultRow = QueryResultRow>(text: string, params: unknown[] = []): Promise<T[]> {
  return (await pool().query<T>(text, params)).rows;
}

export async function sqlOne<T extends QueryResultRow = QueryResultRow>(text: string, params: unknown[] = []): Promise<T | null> {
  return (await sql<T>(text, params))[0] ?? null;
}

export async function tx<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool().connect();
  try {
    await client.query("BEGIN");
    const out = await fn(client);
    await client.query("COMMIT");
    return out;
  } catch (e) {
    await client.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}

/* Public ids: gid://vappods/<Type>/<n> */
export type GidType = "Product" | "ProductVariant" | "Collection" | "Metaobject" | "MediaImage" | "Article" | "Blog" | "Page" | "Order" | "Customer";
export const gid = (type: GidType, id: number | string | bigint) => `gid://vappods/${type}/${id}`;
export function parseGid(v: string | null | undefined, type?: GidType): number | null {
  const m = /^gid:\/\/(?:vappods|shopify)\/([A-Za-z]+)\/(\d+)$/.exec(String(v ?? ""));
  if (!m || (type && m[1] !== type)) return null;
  return Number(m[2]);
}
