"use server";

import { revalidatePath } from "next/cache";
import { requirePerm } from "@/lib/admin/auth";
import { purge } from "@/lib/admin/purge";
import { sql, tx } from "@/lib/db";

export async function bulkSetProductStatus(ids: string[], status: "ACTIVE" | "DRAFT" | "ARCHIVED"): Promise<{ ok: boolean; message?: string; error?: string }> {
  try {
    const me = await requirePerm("catalog");
    const dbStatus = status.toLowerCase();
    const numIds = ids.map((x) => Number(x)).filter(Boolean);
    if (!numIds.length) return { ok: false, error: "Select at least one product." };
    await sql("UPDATE products SET status = $1, updated_at = now() WHERE id = ANY($2::bigint[])", [dbStatus, numIds]);
    await sql("INSERT INTO audit_log (actor, action, entity, detail) VALUES ($1, 'products.status', 'products', $2)", [
      me.name,
      JSON.stringify({ status: dbStatus, count: numIds.length }),
    ]);
    purge({ kind: "product" });
    revalidatePath("/admin/products");
    return { ok: true, message: `Updated ${numIds.length} product(s).` };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

export async function setStockForProducts(ids: string[], mode: "out" | "in", qty = 10): Promise<{ ok: boolean; message?: string; error?: string }> {
  try {
    const me = await requirePerm("catalog");
    const numIds = ids.map((x) => Number(x)).filter(Boolean);
    if (!numIds.length) return { ok: false, error: "Select at least one product." };
    const nextQty = mode === "out" ? 0 : Math.max(1, Math.round(qty));
    await sql("UPDATE variants SET inventory_qty = $1 WHERE product_id = ANY($2::bigint[])", [nextQty, numIds]);
    await sql("INSERT INTO audit_log (actor, action, entity, detail) VALUES ($1, 'products.stock', 'variants', $2)", [
      me.name,
      JSON.stringify({ mode, nextQty, count: numIds.length }),
    ]);
    purge({ kind: "product" });
    revalidatePath("/admin/products");
    return { ok: true, message: `Stock set to ${nextQty} for ${numIds.length} product(s).` };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

export async function quickEditVariants(list: { variantId: string; price: number; stock?: number }[]): Promise<{ ok: boolean; error?: string }> {
  try {
    const me = await requirePerm("catalog");
    await tx(async (c) => {
      for (const v of list) {
        if (v.stock !== undefined) {
          await c.query("UPDATE variants SET price = $1, inventory_qty = $2 WHERE id = $3", [v.price, Math.max(0, Math.round(v.stock)), Number(v.variantId)]);
        } else {
          await c.query("UPDATE variants SET price = $1 WHERE id = $2", [v.price, Number(v.variantId)]);
        }
      }
      await c.query("INSERT INTO audit_log (actor, action, entity, detail) VALUES ($1, 'variants.quick', 'variants', $2)", [
        me.name,
        JSON.stringify({ count: list.length }),
      ]);
    });
    purge({ kind: "product" });
    revalidatePath("/admin/products");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}
