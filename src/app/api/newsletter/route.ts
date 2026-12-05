import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";

/** Theme `{% form 'customer' %}` (tag "newsletter") → customer with email marketing consent. */
export async function POST(req: NextRequest) {
  const { email: raw } = (await req.json().catch(() => ({}))) as { email?: string };
  const email = String(raw ?? "").trim().toLowerCase().slice(0, 200);
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: "Email is invalid." }, { status: 400 });
  await sql(
    `INSERT INTO customers (email, accepts_marketing, tags) VALUES ($1, true, '{newsletter}')
     ON CONFLICT (lower(email)) WHERE email IS NOT NULL DO UPDATE
       SET accepts_marketing = true,
           tags = CASE WHEN 'newsletter' = ANY(customers.tags) THEN customers.tags ELSE array_append(customers.tags, 'newsletter') END,
           updated_at = now()`,
    [email],
  );
  return NextResponse.json({ ok: true });
}
