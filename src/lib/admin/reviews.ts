import "server-only";
import { sql } from "@/lib/db";

export interface ReviewRow {
  id: string;
  productId: string;
  productTitle: string;
  authorName: string;
  authorEmail: string;
  rating: number;
  title: string;
  body: string;
  verified: boolean;
  status: "pending" | "approved" | "hidden";
  createdAt: string;
}

export async function listReviews(): Promise<ReviewRow[]> {
  const rows = await sql<{
    id: string;
    product_id: string;
    product_title: string;
    author_name: string;
    author_email: string;
    rating: number;
    title: string;
    body: string;
    verified: boolean;
    status: "pending" | "approved" | "hidden";
    created_at: Date;
  }>(
    `SELECT r.id::text, r.product_id::text, p.title AS product_title, r.author_name, r.author_email,
            r.rating, r.title, r.body, r.verified, r.status, r.created_at
       FROM product_reviews r
       JOIN products p ON p.id = r.product_id
      ORDER BY r.created_at DESC
      LIMIT 300`,
  );
  return rows.map((r) => ({
    id: r.id,
    productId: r.product_id,
    productTitle: r.product_title,
    authorName: r.author_name,
    authorEmail: r.author_email,
    rating: r.rating,
    title: r.title,
    body: r.body,
    verified: r.verified,
    status: r.status,
    createdAt: r.created_at.toISOString(),
  }));
}

export async function listProductOptions(): Promise<{ id: string; title: string }[]> {
  return sql<{ id: string; title: string }>("SELECT id::text, title FROM products ORDER BY title ASC LIMIT 500");
}

export async function createReview(input: {
  productId: number;
  authorName: string;
  authorEmail?: string;
  rating: number;
  title: string;
  body: string;
  verified?: boolean;
}): Promise<void> {
  await sql(
    `INSERT INTO product_reviews (product_id, author_name, author_email, rating, title, body, verified, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, 'approved')`,
    [
      input.productId,
      input.authorName.trim(),
      input.authorEmail?.trim() || "",
      Math.min(5, Math.max(1, Math.round(input.rating))),
      input.title.trim(),
      input.body.trim(),
      Boolean(input.verified ?? true),
    ],
  );
}

export async function setReviewStatus(id: string, status: "pending" | "approved" | "hidden"): Promise<void> {
  await sql("UPDATE product_reviews SET status = $1 WHERE id = $2", [status, Number(id)]);
}

export async function deleteReview(id: string): Promise<void> {
  await sql("DELETE FROM product_reviews WHERE id = $1", [Number(id)]);
}
