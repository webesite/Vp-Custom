import "server-only";
import { sql, tx } from "@/lib/db";
import { mediaUrl } from "@/lib/data/media";
import { cleanHandle, getMetafields, gid, idOf, like, offsetOf, paged, uniqueHandle, type MetafieldValue, type PageInfo } from "./common";

export type CollectionRow = { id: string; legacyId: string; title: string; handle: string; productsCount: number; smart: boolean; templateSuffix: string | null; updatedAt: string; image: string | null; published: boolean };
export type CollectionDetail = CollectionRow & {
  descriptionHtml: string;
  sortOrder: string;
  imageFileId: string | null;
  imageAlt: string;
  seo: { title: string | null; description: string | null };
  metafields: MetafieldValue[];
  products: { id: string; title: string; handle: string; image: string | null; status: string }[];
};

export const SORT_ORDERS = ["manual", "best-selling", "title-ascending", "title-descending", "price-ascending", "price-descending", "created-ascending", "created-descending"] as const;

type Raw = { id: string; title: string; handle: string; template_suffix: string | null; updated_at: Date; n: number; filename: string | null; published: boolean };
const ROW = `SELECT c.id, c.title, c.handle, c.template_suffix, c.updated_at, c.published,
    (SELECT count(*)::int FROM collection_products WHERE collection_id = c.id) AS n, f.filename
  FROM collections c LEFT JOIN files f ON f.id = c.image_file_id`;
const toRow = (c: Raw): CollectionRow => ({
  id: gid("Collection", c.id), legacyId: String(c.id), title: c.title, handle: c.handle, templateSuffix: c.template_suffix, updatedAt: c.updated_at.toISOString(),
  productsCount: c.n, smart: false, image: c.filename ? mediaUrl(c.filename) : null, published: c.published,
});

export async function listCollections(opts: { query?: string; after?: string | null } = {}): Promise<{ rows: CollectionRow[]; pageInfo: PageInfo }> {
  const offset = offsetOf(opts);
  const size = 100;
  const rows = opts.query
    ? await sql<Raw>(`${ROW} WHERE c.title ILIKE $1 OR c.handle ILIKE $1 ORDER BY c.title OFFSET $2 LIMIT $3`, [like(opts.query), offset, size + 1])
    : await sql<Raw>(`${ROW} ORDER BY c.title OFFSET $1 LIMIT $2`, [offset, size + 1]);
  return paged(rows.map(toRow), offset, size);
}

export async function getCollection(legacyId: string): Promise<CollectionDetail | null> {
  const id = Number(legacyId);
  const c = (await sql<Raw & { description_html: string; sort_order: string; seo_title: string | null; seo_description: string | null; image_file_id: string | null; image_alt: string }>(
    `${ROW.replace("FROM collections c", ", c.description_html, c.sort_order, c.seo_title, c.seo_description, c.image_file_id, c.image_alt FROM collections c")} WHERE c.id = $1`,
    [id],
  ))[0];
  if (!c) return null;
  const [metafields, products] = await Promise.all([
    getMetafields("collection", id),
    sql<{ id: string; title: string; handle: string; status: string; filename: string | null }>(
      `SELECT p.id, p.title, p.handle, p.status,
              (SELECT f.filename FROM product_images pi JOIN files f ON f.id = pi.file_id WHERE pi.product_id = p.id ORDER BY pi.position LIMIT 1) AS filename
         FROM collection_products cp JOIN products p ON p.id = cp.product_id WHERE cp.collection_id = $1 ORDER BY cp.position, p.id`,
      [id],
    ),
  ]);
  return {
    ...toRow(c),
    descriptionHtml: c.description_html,
    sortOrder: c.sort_order,
    imageFileId: c.image_file_id,
    imageAlt: c.image_alt,
    seo: { title: c.seo_title, description: c.seo_description },
    metafields,
    products: products.map((p) => ({ id: gid("Product", p.id), title: p.title, handle: p.handle, status: p.status.toUpperCase(), image: p.filename ? mediaUrl(p.filename) : null })),
  };
}

export type CollectionUpdate = {
  id: string; title: string; handle: string; descriptionHtml: string; templateSuffix: string | null; sortOrder: string; published: boolean;
  seo: { title: string; description: string };
};

export async function updateCollection(input: CollectionUpdate): Promise<{ handle: string }> {
  const id = idOf(input.id, "Collection");
  if (!input.title) throw new Error("Title is required.");
  if (!(SORT_ORDERS as readonly string[]).includes(input.sortOrder)) throw new Error("Invalid sort order.");
  const handle = cleanHandle(input.handle, input.title);
  if ((await sql("SELECT 1 FROM collections WHERE handle = $1 AND id <> $2", [handle, id])).length) throw new Error(`Handle "${handle}" is already used.`);
  const rows = await sql<{ handle: string }>(
    `UPDATE collections SET title = $2, handle = $3, description_html = $4, template_suffix = $5, sort_order = $6, published = $7,
            seo_title = $8, seo_description = $9, updated_at = now() WHERE id = $1 RETURNING handle`,
    [id, input.title, handle, input.descriptionHtml, input.templateSuffix || null, input.sortOrder, input.published, input.seo.title || null, input.seo.description || null],
  );
  if (!rows[0]) throw new Error("Collection not found.");
  return rows[0];
}

export async function createCollection(title: string): Promise<{ legacyId: string; handle: string }> {
  const handle = await uniqueHandle("collections", cleanHandle("", title));
  const r = await sql<{ id: string }>("INSERT INTO collections (handle, title, published) VALUES ($1, $2, false) RETURNING id", [handle, title]);
  return { legacyId: String(r[0].id), handle };
}

export async function deleteCollection(id: string): Promise<void> {
  const n = idOf(id, "Collection");
  await sql("DELETE FROM metafields WHERE owner_type = 'collection' AND owner_id = $1", [n]);
  await sql("DELETE FROM collections WHERE id = $1", [n]);
}

export async function setCollectionImage(id: string, fileId: number | null, alt: string): Promise<void> {
  await sql("UPDATE collections SET image_file_id = $2, image_alt = $3, updated_at = now() WHERE id = $1", [idOf(id, "Collection"), fileId, alt]);
}

export async function addProductsToCollection(id: string, productIds: string[]): Promise<void> {
  const cid = idOf(id, "Collection");
  await tx(async (c) => {
    for (const p of productIds) {
      await c.query(
        `INSERT INTO collection_products (collection_id, product_id, position)
         VALUES ($1, $2, coalesce((SELECT max(position) + 1 FROM collection_products WHERE collection_id = $1), 0)) ON CONFLICT DO NOTHING`,
        [cid, idOf(p, "Product")],
      );
    }
    await c.query("UPDATE collections SET updated_at = now() WHERE id = $1", [cid]);
  });
}

export async function removeProductsFromCollection(id: string, productIds: string[]): Promise<void> {
  const cid = idOf(id, "Collection");
  await sql("DELETE FROM collection_products WHERE collection_id = $1 AND product_id = ANY($2::bigint[])", [cid, productIds.map((p) => idOf(p, "Product"))]);
  await sql("UPDATE collections SET updated_at = now() WHERE id = $1", [cid]);
}

/** Manual sort: product ids in their new order. */
export async function reorderCollection(id: string, productIds: string[]): Promise<void> {
  const cid = idOf(id, "Collection");
  await tx(async (c) => {
    for (const [i, p] of productIds.entries()) await c.query("UPDATE collection_products SET position = $3 WHERE collection_id = $1 AND product_id = $2", [cid, idOf(p, "Product"), i]);
  });
}

export async function searchCollectionRefs(query: string): Promise<{ id: string; title: string; handle: string }[]> {
  const rows = await sql<{ id: string; title: string; handle: string }>(
    `SELECT id, title, handle FROM collections ${query ? "WHERE title ILIKE $1 OR handle ILIKE $1" : ""} ORDER BY title LIMIT 50`,
    query ? [like(query)] : [],
  );
  return rows.map((r) => ({ id: gid("Collection", r.id), title: r.title, handle: r.handle }));
}
