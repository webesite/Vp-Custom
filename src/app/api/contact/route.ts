import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";

/**
 * Theme `{% form 'contact' %}` (contact page, wholesale application). Shopify emailed these to the
 * store; here they are stored in `contact_messages` and read in /admin/messages.
 * Body: { fields: { "email": "...", "body": "...", "First name": "...", ... }, page: "/pages/contact" }
 */
export async function POST(req: NextRequest) {
  const input = (await req.json().catch(() => ({}))) as { fields?: Record<string, unknown>; page?: unknown };
  const raw = input.fields && typeof input.fields === "object" ? input.fields : {};
  const entries = Object.entries(raw)
    .slice(0, 30)
    .map(([k, v]) => [String(k).slice(0, 100), String(v ?? "").slice(0, 5000)] as const);
  const fields = Object.fromEntries(entries);
  const email = (fields.email ?? "").trim().toLowerCase().slice(0, 200);
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: "Email is invalid." }, { status: 400 });
  const body = (fields.body ?? "").trim();
  delete fields.email;
  delete fields.body;
  const page = String(input.page ?? "").slice(0, 300);
  await sql(`INSERT INTO contact_messages (email, body, fields, page) VALUES ($1, $2, $3, $4)`, [email, body, JSON.stringify(fields), page]);
  return NextResponse.json({ ok: true });
}
