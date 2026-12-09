import "server-only";
import { sql } from "@/lib/db";
import { cached, TAGS } from "./cache";
import { mediaUrl } from "./media";
import { VISIBLE } from "./products";

export type BrandTile = {
  handle: string;
  title: string;
  url: string;
  count: number;
  /** Collection image if set, otherwise the photo of the brand's first kit. */
  image: string | null;
  minPrice: number | null;
};

/** Brand collections for the "Shop by brand" strip, in the order given. */
export const getBrandTiles = cached(
  async (handles: string[]): Promise<BrandTile[]> => {
    if (!handles.length) return [];
    const rows = await sql<{ handle: string; title: string; n: string; cfile: string | null; pfile: string | null; min_price: string | null }>(
      `SELECT c.handle, c.title,
              (SELECT count(*) FROM collection_products cp JOIN products p ON p.id = cp.product_id
                WHERE cp.collection_id = c.id AND ${VISIBLE}) AS n,
              cf.filename AS cfile,
              (SELECT f.filename FROM collection_products cp
                 JOIN products p ON p.id = cp.product_id AND ${VISIBLE}
                 JOIN product_images pi ON pi.product_id = p.id
                 JOIN files f ON f.id = pi.file_id
                WHERE cp.collection_id = c.id
                ORDER BY cp.position NULLS LAST, p.id, pi.position LIMIT 1) AS pfile,
              (SELECT min(v.price) FROM collection_products cp
                 JOIN products p ON p.id = cp.product_id AND ${VISIBLE}
                 JOIN variants v ON v.product_id = p.id
                WHERE cp.collection_id = c.id) AS min_price
         FROM collections c LEFT JOIN files cf ON cf.id = c.image_file_id
        WHERE c.published AND c.handle = ANY($1::text[])`,
      [handles],
    );
    const by = new Map(rows.map((r) => [r.handle, r]));
    return handles
      .map((h) => by.get(h))
      .filter((r): r is NonNullable<typeof r> => Boolean(r))
      .map((r) => ({
        handle: r.handle,
        title: r.title,
        url: `/collections/${r.handle}`,
        count: Number(r.n) || 0,
        image: r.cfile ? mediaUrl(r.cfile) : r.pfile ? mediaUrl(r.pfile) : null,
        minPrice: r.min_price != null ? Number(r.min_price) : null,
      }));
  },
  "brand-tiles",
  [TAGS.collections, TAGS.products],
);
