"use server";

import { promises as fs } from "node:fs";
import path from "node:path";
import { revalidatePath } from "next/cache";
import sharp from "sharp";
import { gid, sql, tx } from "@/lib/db";
import { requirePerm } from "@/lib/admin/auth";
import { cleanHandle, like, uniqueHandle } from "@/lib/admin/common";
import { purge } from "@/lib/admin/purge";

const MEDIA_DIR = process.env.MEDIA_DIR || path.join(process.cwd(), "media");
const MAX_BYTES = 20 * 1024 * 1024;
const ALLOWED_FMT: Record<string, { mime: string; ext: string }> = {
  png: { mime: "image/png", ext: ".png" },
  jpeg: { mime: "image/jpeg", ext: ".jpg" },
  webp: { mime: "image/webp", ext: ".webp" },
  gif: { mime: "image/gif", ext: ".gif" },
  avif: { mime: "image/avif", ext: ".avif" },
  heif: { mime: "image/avif", ext: ".avif" },
};

async function importImageFromUrl(url: string, alt: string): Promise<number> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Could not fetch image URL (${res.status}).`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (!buf.length || buf.length > MAX_BYTES) throw new Error("Image is empty or exceeds 20 MB.");
  let meta: Awaited<ReturnType<ReturnType<typeof sharp>["metadata"]>>;
  try {
    meta = await sharp(buf).metadata();
  } catch {
    throw new Error("URL did not return a valid PNG, JPG, WebP, GIF, or AVIF image.");
  }
  const info = ALLOWED_FMT[meta.format ?? ""];
  if (!info) throw new Error("Only PNG, JPG, WebP, GIF, or AVIF images are supported.");

  const rawName = path.basename(new URL(url).pathname).replace(/\.[^.]*$/, "").replace(/[^A-Za-z0-9_-]+/g, "_").slice(0, 60) || "image";
  let filename = `${rawName}${info.ext}`;
  for (let i = 0; i < 500; i++) {
    const candidate = i ? `${rawName}_${i}${info.ext}` : filename;
    const inDb = (await sql("SELECT 1 FROM files WHERE filename = $1", [candidate])).length > 0;
    const onDisk = await fs.stat(/*turbopackIgnore: true*/ path.join(/*turbopackIgnore: true*/ MEDIA_DIR, candidate)).then(() => true, () => false);
    if (!inDb && !onDisk) {
      filename = candidate;
      break;
    }
  }

  await fs.mkdir(MEDIA_DIR, { recursive: true });
  await fs.writeFile(/*turbopackIgnore: true*/ path.join(/*turbopackIgnore: true*/ MEDIA_DIR, filename), buf, { flag: "wx" });
  const rows = await sql<{ id: string }>(
    "INSERT INTO files (filename, alt, mime_type, width, height, bytes, source_url) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id",
    [filename, alt.slice(0, 500), info.mime, meta.width ?? null, meta.height ?? null, buf.length, url],
  );
  return Number(rows[0].id);
}

export interface SaveMediaInput {
  key: string;
  id?: string; // existing product_images.id
  fileId?: string; // newly uploaded files.id
  sourceUrl?: string; // external https:// URL
  alt: string;
}

export interface SaveVariantInput {
  id?: string;
  options: string[];
  price: string;
  compareAtPrice: string;
  sku: string;
  stock: string;
  imageKey: string;
}

export interface SaveProductInput {
  id?: string;
  title: string;
  handle?: string;
  descriptionHtml: string;
  vendor: string;
  productType: string;
  tags: string;
  status: "ACTIVE" | "DRAFT" | "ARCHIVED";
  seoTitle: string;
  seoDescription: string;
  collectionIds: string[];
  options: { name: string; values: string[] }[];
  variants: SaveVariantInput[];
  deleteVariantIds: string[];
  media: SaveMediaInput[];
  deleteMediaIds: string[];
  vape: Record<string, unknown>;
  vapeDeleteKeys: string[];
  faqs: { question: string; answer: string; position: number }[];
  contentHtml?: string;
  reviews: { id?: string; author: string; rating: number; title: string; body: string; verified: boolean }[];
  relatedHandles: string[];
  addonHandles?: string[];
}

const NUMBER_SPECS = new Set(["puffs", "sweetness", "cooling", "throat_hit"]);

export async function saveProductEditorAction(
  input: SaveProductInput,
): Promise<{ ok: boolean; id?: string; message?: string; error?: string }> {
  try {
    const me = await requirePerm("catalog");
    const title = input.title.trim();
    if (!title) return { ok: false, error: "Title is required." };
    if (!input.collectionIds.length) {
      return { ok: false, error: "Pick at least one collection so the product shows in the store." };
    }
    if (!input.variants.length || input.variants.some((v) => v.price.trim() === "" || !Number.isFinite(Number(v.price)))) {
      return { ok: false, error: "Every variant needs a valid price." };
    }

    const existingId = input.id ? Number(input.id) : null;
    const baseHandle = cleanHandle(input.handle || "", title);
    const handle = await uniqueHandle("products", baseHandle, existingId ?? undefined);
    const dbStatus = input.status.toLowerCase();
    const tagsArr = input.tags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    // Pre-fetch any external URL images before entering DB transaction
    const resolvedExternalFileIds = new Map<string, number>();
    for (const m of input.media) {
      if (!m.id && !m.fileId && m.sourceUrl && /^https?:\/\//.test(m.sourceUrl)) {
        const fid = await importImageFromUrl(m.sourceUrl, m.alt);
        resolvedExternalFileIds.set(m.key, fid);
      }
    }

    const savedId = await tx(async (c) => {
      let pid: number;
      if (existingId) {
        const up = await c.query<{ id: string }>(
          `UPDATE products
              SET title = $2, handle = $3, body_html = $4, status = $5,
                  product_type = $6, vendor = $7, tags = $8,
                  seo_title = $9, seo_description = $10,
                  published_at = CASE WHEN $5 = 'active' THEN coalesce(published_at, now()) ELSE published_at END,
                  updated_at = now()
            WHERE id = $1
            RETURNING id`,
          [
            existingId,
            title,
            handle,
            input.descriptionHtml,
            dbStatus,
            input.productType.trim(),
            input.vendor.trim(),
            tagsArr,
            input.seoTitle.trim() || null,
            input.seoDescription.trim() || null,
          ],
        );
        if (!up.rows[0]) throw new Error("Product not found.");
        pid = existingId;
      } else {
        const ins = await c.query<{ id: string }>(
          `INSERT INTO products (handle, title, body_html, vendor, product_type, tags, status, seo_title, seo_description, published_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
           RETURNING id`,
          [
            handle,
            title,
            input.descriptionHtml,
            input.vendor.trim(),
            input.productType.trim(),
            tagsArr,
            dbStatus,
            input.seoTitle.trim() || null,
            input.seoDescription.trim() || null,
            dbStatus === "active" ? new Date() : null,
          ],
        );
        pid = Number(ins.rows[0].id);
      }

      // 1. Delete removed media
      const delMedia = input.deleteMediaIds.map(Number).filter((n) => n > 0);
      if (delMedia.length) {
        await c.query("DELETE FROM product_images WHERE id = ANY($1::bigint[]) AND product_id = $2", [delMedia, pid]);
      }

      // 2. Upsert & reorder media, building MediaItem.key -> product_images.id map
      const mediaKeyToImageId = new Map<string, number>();
      for (let idx = 0; idx < input.media.length; idx++) {
        const m = input.media[idx];
        const pos = idx + 1;
        if (m.id) {
          const mid = Number(m.id);
          await c.query("UPDATE product_images SET position = $1, alt = $2 WHERE id = $3 AND product_id = $4", [
            pos,
            m.alt.slice(0, 500),
            mid,
            pid,
          ]);
          mediaKeyToImageId.set(m.key, mid);
        } else {
          const fid = m.fileId ? Number(m.fileId) : resolvedExternalFileIds.get(m.key);
          if (fid) {
            const insImg = await c.query<{ id: string }>(
              "INSERT INTO product_images (product_id, file_id, position, alt) VALUES ($1, $2, $3, $4) RETURNING id",
              [pid, fid, pos, m.alt.slice(0, 500)],
            );
            mediaKeyToImageId.set(m.key, Number(insImg.rows[0].id));
          }
        }
      }

      // 3. Sync product_options
      await c.query("DELETE FROM product_options WHERE product_id = $1", [pid]);
      const liveOptions = input.options.filter((o) => o.name.trim() && o.values.length).slice(0, 3);
      if (liveOptions.length) {
        for (let i = 0; i < liveOptions.length; i++) {
          await c.query("INSERT INTO product_options (product_id, position, name) VALUES ($1, $2, $3)", [
            pid,
            i + 1,
            liveOptions[i].name.trim(),
          ]);
        }
      } else {
        await c.query("INSERT INTO product_options (product_id, position, name) VALUES ($1, 1, 'Title')", [pid]);
      }

      // 4. Delete orphan variants
      const delVars = input.deleteVariantIds.map(Number).filter((n) => n > 0);
      if (delVars.length) {
        await c.query("DELETE FROM variants WHERE id = ANY($1::bigint[]) AND product_id = $2", [delVars, pid]);
      }

      // 5. Upsert variants in order
      for (let idx = 0; idx < input.variants.length; idx++) {
        const v = input.variants[idx];
        const pos = idx + 1;
        const priceNum = Number(v.price).toFixed(2);
        const cmpNum = v.compareAtPrice.trim() && Number.isFinite(Number(v.compareAtPrice)) && Number(v.compareAtPrice) > 0
          ? Number(v.compareAtPrice).toFixed(2)
          : null;
        const qty = Math.max(0, Math.round(Number(v.stock || 0)));
        const opt1 = liveOptions.length ? (v.options[0] ?? null) : "Default Title";
        const opt2 = liveOptions.length > 1 ? (v.options[1] ?? null) : null;
        const opt3 = liveOptions.length > 2 ? (v.options[2] ?? null) : null;
        const vTitle = liveOptions.length ? v.options.filter(Boolean).join(" / ") || "Default Title" : "Default Title";
        const imageId = v.imageKey ? (mediaKeyToImageId.get(v.imageKey) ?? null) : null;

        if (v.id) {
          await c.query(
            `UPDATE variants
                SET position = $1, title = $2, option1 = $3, option2 = $4, option3 = $5,
                    sku = $6, price = $7, compare_at_price = $8, inventory_qty = $9, image_id = $10
              WHERE id = $11 AND product_id = $12`,
            [pos, vTitle, opt1, opt2, opt3, v.sku.trim(), priceNum, cmpNum, qty, imageId, Number(v.id), pid],
          );
        } else {
          await c.query(
            `INSERT INTO variants (product_id, position, title, option1, option2, option3, sku, price, compare_at_price, inventory_qty, image_id)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
            [pid, pos, vTitle, opt1, opt2, opt3, v.sku.trim(), priceNum, cmpNum, qty, imageId],
          );
        }
      }

      // 6. Sync collections
      await c.query("DELETE FROM collection_products WHERE product_id = $1", [pid]);
      for (const cidStr of input.collectionIds) {
        const cid = Number(cidStr);
        if (cid > 0) {
          await c.query(
            "INSERT INTO collection_products (collection_id, product_id, position) VALUES ($1, $2, 0) ON CONFLICT DO NOTHING",
            [cid, pid],
          );
        }
      }

      // 7. Sync vape metafields + FAQs
      if (input.vapeDeleteKeys.length) {
        await c.query(
          "DELETE FROM metafields WHERE owner_type = 'product' AND owner_id = $1 AND namespace = 'vape' AND key = ANY($2::text[])",
          [pid, input.vapeDeleteKeys],
        );
      }

      const upsertMf = async (ns: string, key: string, type: string, value: string) => {
        await c.query(
          `INSERT INTO metafields (owner_type, owner_id, namespace, key, type, value)
           VALUES ('product', $1, $2, $3, $4, $5)
           ON CONFLICT (owner_type, owner_id, namespace, key)
           DO UPDATE SET type = EXCLUDED.type, value = EXCLUDED.value, updated_at = now()`,
          [pid, ns, key, type, value],
        );
      };

      for (const [k, val] of Object.entries(input.vape)) {
        if (val === undefined || val === null) continue;
        if (typeof val === "boolean") {
          await upsertMf("vape", k, "boolean", val ? "true" : "false");
        } else if (Array.isArray(val) || typeof val === "object") {
          await upsertMf("vape", k, "json", JSON.stringify(val));
        } else {
          const str = String(val).trim();
          if (str !== "") {
            await upsertMf("vape", k, NUMBER_SPECS.has(k) ? "number_integer" : "single_line_text_field", str);
          }
        }
      }

      if (input.faqs.length) {
        await upsertMf("vape", "faqs", "json", JSON.stringify(input.faqs));
      } else {
        await c.query("DELETE FROM metafields WHERE owner_type = 'product' AND owner_id = $1 AND namespace = 'vape' AND key = 'faqs'", [pid]);
      }

      if (input.contentHtml !== undefined) {
        if (input.contentHtml.trim()) await upsertMf("vape", "content_html", "multi_line_text_field", input.contentHtml.trim());
        else await c.query("DELETE FROM metafields WHERE owner_type = 'product' AND owner_id = $1 AND namespace = 'vape' AND key = 'content_html'", [pid]);
      }

      // 8. Related products -> custom.related_products (list.product_reference)
      if (input.relatedHandles.length) {
        const relRows = await c.query<{ id: string; handle: string }>(
          "SELECT id::text, handle FROM products WHERE handle = ANY($1::text[])",
          [input.relatedHandles],
        );
        const byHandle = new Map(relRows.rows.map((r) => [r.handle, gid("Product", r.id)]));
        const gids = input.relatedHandles.map((h) => byHandle.get(h)).filter((x): x is string => Boolean(x));
        if (gids.length) {
          await upsertMf("custom", "related_products", "list.product_reference", JSON.stringify(gids));
        }
      } else {
        await c.query(
          "DELETE FROM metafields WHERE owner_type = 'product' AND owner_id = $1 AND namespace = 'custom' AND key = 'related_products'",
          [pid],
        );
      }

      // 8b. Add-ons -> custom.addons (list.product_reference)
      if (input.addonHandles) {
        const addRows = input.addonHandles.length
          ? (await c.query<{ id: string; handle: string }>("SELECT id::text, handle FROM products WHERE handle = ANY($1::text[])", [input.addonHandles])).rows
          : [];
        const addBy = new Map(addRows.map((r) => [r.handle, gid("Product", r.id)]));
        const addGids = input.addonHandles.map((h) => addBy.get(h)).filter((x): x is string => Boolean(x));
        if (addGids.length) await upsertMf("custom", "addons", "list.product_reference", JSON.stringify(addGids));
        else await c.query("DELETE FROM metafields WHERE owner_type = 'product' AND owner_id = $1 AND namespace = 'custom' AND key = 'addons'", [pid]);
      }

      // 9. Sync product_reviews
      const keepRevIds = input.reviews.map((r) => Number(r.id)).filter((n) => n > 0);
      if (keepRevIds.length) {
        await c.query("DELETE FROM product_reviews WHERE product_id = $1 AND NOT (id = ANY($2::bigint[]))", [pid, keepRevIds]);
      } else {
        await c.query("DELETE FROM product_reviews WHERE product_id = $1", [pid]);
      }
      for (const r of input.reviews) {
        const rating = Math.min(5, Math.max(1, Math.round(Number(r.rating || 5))));
        if (r.id && Number(r.id) > 0) {
          await c.query(
            "UPDATE product_reviews SET author_name = $1, rating = $2, title = $3, body = $4, verified = $5 WHERE id = $6 AND product_id = $7",
            [r.author.trim(), rating, r.title.trim(), r.body.trim(), Boolean(r.verified), Number(r.id), pid],
          );
        } else {
          await c.query(
            "INSERT INTO product_reviews (product_id, author_name, rating, title, body, verified, status) VALUES ($1, $2, $3, $4, $5, $6, 'approved')",
            [pid, r.author.trim(), rating, r.title.trim(), r.body.trim(), Boolean(r.verified)],
          );
        }
      }

      await c.query(
        "INSERT INTO audit_log (actor, action, entity, entity_id, detail) VALUES ($1, $2, 'products', $3, $4)",
        [me.name, existingId ? "product.update" : "product.create", String(pid), JSON.stringify({ handle })],
      );

      return String(pid);
    });

    purge({ kind: "product", handle });
    revalidatePath("/admin/products");
    revalidatePath(`/admin/products/${savedId}`);

    return { ok: true, id: savedId, message: "Saved — the store shows the change now." };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Save failed." };
  }
}

export async function deleteProductEditorAction(id: string): Promise<{ ok: boolean; error?: string }> {
  try {
    const me = await requirePerm("catalog");
    const pid = Number(id);
    if (!Number.isInteger(pid) || pid <= 0) return { ok: false, error: "Invalid product ID." };

    await tx(async (c) => {
      await c.query("DELETE FROM metafields WHERE owner_type = 'product' AND owner_id = $1", [pid]);
      await c.query("DELETE FROM products WHERE id = $1", [pid]);
      await c.query("INSERT INTO audit_log (actor, action, entity, entity_id) VALUES ($1, 'product.delete', 'products', $2)", [
        me.name,
        String(pid),
      ]);
    });

    purge({ kind: "product" });
    revalidatePath("/admin/products");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Delete failed." };
  }
}

export async function searchRelatedProductsAction(
  query: string,
  excludeHandle?: string,
): Promise<{ ok: boolean; products: { handle: string; title: string }[]; error?: string }> {
  try {
    await requirePerm("catalog");
    const q = query.trim();
    if (!q) return { ok: true, products: [] };
    const rows = await sql<{ handle: string; title: string }>(
      "SELECT handle, title FROM products WHERE (title ILIKE $1 OR handle ILIKE $1) AND handle <> $2 ORDER BY title ASC LIMIT 20",
      [like(q), excludeHandle || ""],
    );
    return { ok: true, products: rows };
  } catch (e) {
    return { ok: false, products: [], error: e instanceof Error ? e.message : "Search failed." };
  }
}
