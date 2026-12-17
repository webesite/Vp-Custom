"use server";

import { revalidatePath } from "next/cache";
import { gid, sql, tx } from "@/lib/db";
import { requirePerm } from "@/lib/admin/auth";
import { like } from "@/lib/admin/common";
import { purge } from "@/lib/admin/purge";

export interface BulkSpecItem {
  id: string;
  title: string;
  handle: string;
  featuredImage?: string;
  status: string;
  vape: Record<string, string>;
  related: { handle: string; title: string; image?: string }[];
}

export interface PickerProduct {
  id: string;
  handle: string;
  title: string;
  image?: string;
}

export async function searchBulkProductsAction(q: string): Promise<PickerProduct[]> {
  await requirePerm("catalog");
  const term = q.trim();
  const rows = term
    ? await sql<{ id: string; handle: string; title: string; image: string }>(
        `SELECT p.id::text, p.handle, p.title,
                COALESCE((SELECT '/media/' || f.filename FROM product_images pi JOIN files f ON f.id = pi.file_id WHERE pi.product_id = p.id ORDER BY pi.position LIMIT 1), '') AS image
           FROM products p
          WHERE p.status = 'active' AND (p.title ILIKE $1 OR p.handle ILIKE $1 OR p.vendor ILIKE $1)
          ORDER BY lower(p.title) ASC
          LIMIT 40`,
        [like(term)],
      )
    : await sql<{ id: string; handle: string; title: string; image: string }>(
        `SELECT p.id::text, p.handle, p.title,
                COALESCE((SELECT '/media/' || f.filename FROM product_images pi JOIN files f ON f.id = pi.file_id WHERE pi.product_id = p.id ORDER BY pi.position LIMIT 1), '') AS image
           FROM products p
          WHERE p.status = 'active'
          ORDER BY lower(p.title) ASC
          LIMIT 40`,
      );
  return rows.map((r) => ({ id: r.id, handle: r.handle, title: r.title, image: r.image || undefined }));
}

const PER_PAGE = 25;
const NUMBER_SPECS = new Set(["puffs", "sweetness", "cooling", "throat_hit"]);

export async function listBulkSpecsAction(opts: {
  pageIdx: number;
  search: string;
  status: string;
}): Promise<{ ok: true; products: BulkSpecItem[]; hasNext: boolean } | { ok: false; error: string }> {
  try {
    await requirePerm("catalog");
    const pageIdx = Math.max(0, Number(opts.pageIdx) || 0);
    const offset = pageIdx * PER_PAGE;
    const where: string[] = [];
    const params: unknown[] = [];
    let i = 1;

    const stNorm = String(opts.status || "").toLowerCase();
    if (["active", "draft", "archived"].includes(stNorm)) {
      where.push(`p.status = $${i++}`);
      params.push(stNorm);
    }
    if (opts.search?.trim()) {
      where.push(`(p.title ILIKE $${i} OR p.handle ILIKE $${i} OR p.vendor ILIKE $${i})`);
      params.push(like(opts.search.trim()));
      i++;
    }
    const wSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

    const rows = await sql<{
      id: string;
      title: string;
      handle: string;
      status: string;
      image: string;
    }>(
      `SELECT p.id::text, p.title, p.handle, upper(p.status) AS status,
              COALESCE((SELECT '/media/' || f.filename FROM product_images pi JOIN files f ON f.id = pi.file_id WHERE pi.product_id = p.id ORDER BY pi.position LIMIT 1), '') AS image
         FROM products p
         ${wSql}
        ORDER BY lower(p.title) ASC, p.id ASC
        LIMIT $${i} OFFSET $${i + 1}`,
      [...params, PER_PAGE + 1, offset],
    );

    const hasNext = rows.length > PER_PAGE;
    const pageRows = rows.slice(0, PER_PAGE);
    const pids = pageRows.map((r) => Number(r.id)).filter(Boolean);
    if (!pids.length) return { ok: true, products: [], hasNext: false };

    const mfRows = await sql<{ owner_id: string; namespace: string; key: string; value: string }>(
      `SELECT owner_id::text, namespace, key, value
         FROM metafields
        WHERE owner_type = 'product'
          AND owner_id = ANY($1::bigint[])
          AND (namespace = 'vape' OR (namespace = 'custom' AND key = 'related_products'))`,
      [pids],
    );

    const vapeByPid = new Map<string, Record<string, string>>();
    const relatedIdsByPid = new Map<string, number[]>();
    const allRelatedIds = new Set<number>();

    for (const m of mfRows) {
      if (m.namespace === "vape") {
        const cur = vapeByPid.get(m.owner_id) ?? {};
        cur[m.key] = m.value;
        vapeByPid.set(m.owner_id, cur);
      } else if (m.namespace === "custom" && m.key === "related_products") {
        try {
          const arr = JSON.parse(m.value) as unknown[];
          if (Array.isArray(arr)) {
            const ids = arr
              .map((x) => Number(String(x).split("/").pop() || 0))
              .filter((n) => n > 0);
            relatedIdsByPid.set(m.owner_id, ids);
            for (const id of ids) allRelatedIds.add(id);
          }
        } catch {
          // ignore invalid json
        }
      }
    }

    const relProdMap = new Map<number, { handle: string; title: string; image?: string }>();
    if (allRelatedIds.size) {
      const relProds = await sql<{ id: string; handle: string; title: string; image: string }>(
        `SELECT p.id::text, p.handle, p.title,
                COALESCE((SELECT '/media/' || f.filename FROM product_images pi JOIN files f ON f.id = pi.file_id WHERE pi.product_id = p.id ORDER BY pi.position LIMIT 1), '') AS image
           FROM products p
          WHERE p.id = ANY($1::bigint[])`,
        [[...allRelatedIds]],
      );
      for (const rp of relProds) {
        relProdMap.set(Number(rp.id), { handle: rp.handle, title: rp.title, image: rp.image || undefined });
      }
    }

    const products: BulkSpecItem[] = pageRows.map((p) => {
      const relIds = relatedIdsByPid.get(p.id) ?? [];
      return {
        id: p.id,
        title: p.title,
        handle: p.handle,
        featuredImage: p.image || undefined,
        status: p.status,
        vape: vapeByPid.get(p.id) ?? {},
        related: relIds.map((rid) => relProdMap.get(rid)).filter((x): x is { handle: string; title: string; image?: string } => Boolean(x)),
      };
    });

    return { ok: true, products, hasNext };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not load products." };
  }
}

export async function saveBulkSpecsAction(
  changes: { id: string; title?: string; values: Record<string, string> }[],
): Promise<{ ok: true; updated: number } | { ok: false; error: string }> {
  try {
    const me = await requirePerm("catalog");
    if (!changes.length) return { ok: true, updated: 0 };

    await tx(async (c) => {
      for (const ch of changes) {
        const pid = Number(ch.id);
        if (!pid) continue;

        for (const [k, raw] of Object.entries(ch.values)) {
          const val = (raw ?? "").trim();
          if (k === "related") {
            const handles = val
              .split(",")
              .map((h) => h.trim())
              .filter(Boolean);
            if (handles.length) {
              const relRows = await c.query<{ id: string; handle: string }>(
                "SELECT id::text, handle FROM products WHERE handle = ANY($1::text[])",
                [handles],
              );
              const byHandle = new Map(relRows.rows.map((r) => [r.handle, gid("Product", r.id)]));
              const gids = handles.map((h) => byHandle.get(h)).filter((x): x is string => Boolean(x));
              if (gids.length) {
                await c.query(
                  `INSERT INTO metafields (owner_type, owner_id, namespace, key, type, value, updated_at)
                   VALUES ('product', $1, 'custom', 'related_products', 'list.product_reference', $2, now())
                   ON CONFLICT (owner_type, owner_id, namespace, key)
                   DO UPDATE SET type = EXCLUDED.type, value = EXCLUDED.value, updated_at = now()`,
                  [pid, JSON.stringify(gids)],
                );
              } else {
                await c.query(
                  "DELETE FROM metafields WHERE owner_type = 'product' AND owner_id = $1 AND namespace = 'custom' AND key = 'related_products'",
                  [pid],
                );
              }
            } else {
              await c.query(
                "DELETE FROM metafields WHERE owner_type = 'product' AND owner_id = $1 AND namespace = 'custom' AND key = 'related_products'",
                [pid],
              );
            }
          } else {
            if (val === "") {
              await c.query(
                "DELETE FROM metafields WHERE owner_type = 'product' AND owner_id = $1 AND namespace = 'vape' AND key = $2",
                [pid, k],
              );
            } else {
              const type = NUMBER_SPECS.has(k) ? "number_integer" : "single_line_text_field";
              await c.query(
                `INSERT INTO metafields (owner_type, owner_id, namespace, key, type, value, updated_at)
                 VALUES ('product', $1, 'vape', $2, $3, $4, now())
                 ON CONFLICT (owner_type, owner_id, namespace, key)
                 DO UPDATE SET type = EXCLUDED.type, value = EXCLUDED.value, updated_at = now()`,
                [pid, k, type, val],
              );
            }
          }
        }
        await c.query("UPDATE products SET updated_at = now() WHERE id = $1", [pid]);
      }

      await c.query("INSERT INTO audit_log (actor, action, entity, detail) VALUES ($1, 'products.bulk_specs', 'products', $2)", [
        me.name,
        JSON.stringify({ count: changes.length }),
      ]);
    });

    purge({ kind: "product" });
    revalidatePath("/admin/products/bulk");
    return { ok: true, updated: changes.length };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Save failed." };
  }
}
