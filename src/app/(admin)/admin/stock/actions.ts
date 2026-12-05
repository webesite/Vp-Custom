"use server";

import { revalidatePath } from "next/cache";
import { tx } from "@/lib/db";
import { requirePerm } from "@/lib/admin/auth";
import { purge } from "@/lib/admin/purge";

export interface QuickVariantUpdate {
  variantId: string;
  price?: number;
  compareAt?: number | null;
  stock?: number;
}

export async function quickEditVariants(
  updates: QuickVariantUpdate[],
): Promise<{ ok: true; message: string } | { ok: false; error: string }> {
  try {
    const me = await requirePerm("catalog");
    if (!updates.length) return { ok: true, message: "No changes to save." };

    await tx(async (c) => {
      for (const u of updates) {
        const vid = Number(u.variantId);
        if (!vid) continue;
        const sets: string[] = [];
        const vals: unknown[] = [];
        let i = 1;
        if ("price" in u && u.price !== undefined) {
          sets.push(`price = $${i++}`);
          vals.push(Math.max(0, Number(u.price)));
        }
        if ("compareAt" in u) {
          sets.push(`compare_at_price = $${i++}`);
          vals.push(u.compareAt === null || u.compareAt === undefined ? null : Math.max(0, Number(u.compareAt)));
        }
        if ("stock" in u && u.stock !== undefined) {
          sets.push(`inventory_qty = $${i++}`);
          vals.push(Math.max(0, Math.round(Number(u.stock))));
        }
        if (sets.length) {
          vals.push(vid);
          await c.query(`UPDATE variants SET ${sets.join(", ")} WHERE id = $${i}`, vals);
        }
      }
      await c.query("INSERT INTO audit_log (actor, action, entity, detail) VALUES ($1, 'stock.bulk', 'variants', $2)", [
        me.name,
        JSON.stringify({ count: updates.length }),
      ]);
    });

    purge({ kind: "product" });
    revalidatePath("/admin/stock");
    revalidatePath("/admin/products/bulk");
    return { ok: true, message: `Saved ${updates.length} change${updates.length === 1 ? "" : "s"}.` };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not save changes." };
  }
}
