// Imports what the backup did not have, from the live-site capture (data-import/live-scrape/live-scrape.json,
// built by scripts/parse-live-scrape.py): collections + their products, pages, and missing blog articles.
// Safe to re-run: rows are matched by handle and updated in place; existing articles are left untouched.
//   node scripts/import-live-scrape.mjs
import fs from "node:fs";
import path from "node:path";
import pg from "pg";
import sharp from "sharp";
import { loadEnv } from "./env.mjs";

loadEnv();
const ROOT = process.cwd();
const LS = path.join(ROOT, "data-import", "live-scrape");
const LC = path.join(ROOT, "data-import", "live-capture");
const MEDIA = process.env.MEDIA_DIR || path.join(ROOT, "media");
const gid = (t, id) => `gid://vappods/${t}/${id}`;
const data = JSON.parse(fs.readFileSync(path.join(LS, "live-scrape.json"), "utf8"));
const liveProducts = JSON.parse(fs.readFileSync(path.join(LS, "live-products.json"), "utf8")).products;
const report = { collections: 0, collectionProducts: 0, pages: 0, articlesAdded: 0, articlesKept: 0, stock: [], warnings: [] };

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
const q = (text, params = []) => client.query(text, params);
fs.mkdirSync(MEDIA, { recursive: true });

async function addFile(src, filename, { alt = "", sourceUrl = null } = {}) {
  const existing = await q("SELECT id FROM files WHERE filename = $1", [filename]);
  if (existing.rows[0]) return Number(existing.rows[0].id);
  if (!fs.existsSync(src)) throw new Error(`missing image ${src}`);
  const dest = path.join(MEDIA, filename);
  fs.copyFileSync(src, dest);
  let meta = {};
  try { meta = await sharp(dest).metadata(); } catch {}
  const mime = meta.format ? `image/${meta.format === "jpg" ? "jpeg" : meta.format}` : "";
  const { rows } = await q(
    `INSERT INTO files (filename, alt, mime_type, width, height, bytes, source_url) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
    [filename, alt, mime, meta.width ?? null, meta.height ?? null, fs.statSync(dest).size, sourceUrl],
  );
  return Number(rows[0].id);
}

async function setMf(owner, ownerId, key, type, value) {
  if (value == null || (Array.isArray(value) && !value.length)) {
    await q("DELETE FROM metafields WHERE owner_type=$1 AND owner_id=$2 AND namespace='custom' AND key=$3", [owner, ownerId, key]);
    return;
  }
  await q(`INSERT INTO metafields (owner_type, owner_id, namespace, key, type, value) VALUES ($1,$2,'custom',$3,$4,$5)
           ON CONFLICT (owner_type, owner_id, namespace, key) DO UPDATE SET type=EXCLUDED.type, value=EXCLUDED.value, updated_at=now()`,
    [owner, ownerId, key, type, Array.isArray(value) ? JSON.stringify(value) : String(value)]);
}

try {
  await q("BEGIN");
  const productIds = new Map((await q("SELECT id, handle FROM products")).rows.map((r) => [r.handle, Number(r.id)]));

  /* collections + membership (live order -> manual positions) */
  for (const c of data.collections) {
    let imageId = null;
    if (c.image) report.warnings.push(`collection ${c.handle} has an image on live that is not imported: ${c.image.src}`);
    const { rows: [row] } = await q(
      `INSERT INTO collections (handle, title, description_html, image_file_id, sort_order, template_suffix, seo_title, seo_description, published)
       VALUES ($1,$2,$3,$4,'manual',$5,$6,$7,true)
       ON CONFLICT (handle) DO UPDATE SET title=EXCLUDED.title, description_html=EXCLUDED.description_html, template_suffix=EXCLUDED.template_suffix,
         seo_title=EXCLUDED.seo_title, seo_description=EXCLUDED.seo_description, published=true, updated_at=now()
       RETURNING id`,
      [c.handle, c.title, c.description_html, imageId, c.template_suffix, c.seo_title, c.seo_description],
    );
    await q("DELETE FROM collection_products WHERE collection_id = $1", [row.id]);
    let pos = 0;
    for (const h of c.product_handles) {
      const pid = productIds.get(h);
      if (!pid) { report.warnings.push(`collection ${c.handle}: product ${h} not in catalog`); continue; }
      await q("INSERT INTO collection_products (collection_id, product_id, position) VALUES ($1,$2,$3)", [row.id, pid, ++pos]);
      report.collectionProducts++;
    }
    report.collections++;
  }

  /* pages (content lives mostly in the page.* theme templates; body_html as served) */
  for (const p of data.pages) {
    await q(
      `INSERT INTO pages (handle, title, body_html, template_suffix, seo_title, seo_description, published)
       VALUES ($1,$2,$3,$4,$5,$6,true)
       ON CONFLICT (handle) DO UPDATE SET title=EXCLUDED.title, body_html=EXCLUDED.body_html, template_suffix=EXCLUDED.template_suffix,
         seo_title=EXCLUDED.seo_title, seo_description=EXCLUDED.seo_description, published=true, updated_at=now()`,
      [p.handle, p.title, p.body_html, p.template_suffix, p.seo_title, p.seo_description],
    );
    report.pages++;
  }

  /* articles missing locally */
  const { rows: [blog] } = await q("SELECT id FROM blogs WHERE handle = 'news'");
  if (!blog) throw new Error("blog 'news' missing - run import-backup first");
  const have = new Set((await q("SELECT handle FROM articles WHERE blog_id = $1", [blog.id])).rows.map((r) => r.handle));
  for (const a of data.articles) {
    if (have.has(a.handle)) {
      report.articlesKept++;
      /* the feed's publish time (with its +04:00 offset) is the source of truth for dates shown on the site */
      if (a.published_at) {
        const { rowCount } = await q(
          `UPDATE articles SET published_at = $2 WHERE blog_id = $3 AND handle = $1 AND published_at IS DISTINCT FROM $2::timestamptz`,
          [a.handle, a.published_at, blog.id]);
        if (rowCount) (report.datesFixed ??= []).push(a.handle);
      }
      continue;
    }
    let imageId = null;
    if (a.image_src) {
      const base = decodeURIComponent(a.image_src.split("?")[0].split("/").pop());
      const src = [path.join(LS, "article-images", `article__${base}`), path.join(LC, "images", `article__${base}`)].find((f) => fs.existsSync(f));
      if (!src) throw new Error(`missing cover image for ${a.handle}`);
      imageId = await addFile(src, base, { alt: a.image_alt ?? "", sourceUrl: a.image_src.split("?")[0] });
    }
    const { rows: [art] } = await q(
      `INSERT INTO articles (blog_id, handle, title, author, body_html, excerpt_html, image_file_id, image_alt, tags, seo_title, seo_description, published_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING id`,
      [blog.id, a.handle, a.title, a.author ?? "", a.body_html ?? "", a.excerpt ?? "", imageId, a.image_alt ?? "", a.tags ?? [],
       a.seo_title || null, a.seo_description || null, a.published_at || null, a.modified_at || new Date()],
    );
    const rel = (a.related_product_handles ?? []).map((h) => productIds.get(h)).filter(Boolean).map((n) => gid("Product", n));
    const missing = (a.related_product_handles ?? []).filter((h) => !productIds.has(h));
    if (missing.length) report.warnings.push(`article ${a.handle}: related products not in catalog: ${missing.join(", ")}`);
    await setMf("article", Number(art.id), "blog_related_product", "list.product_reference", rel);
    report.articlesAdded++;
  }

  /* stock: a product sold out on live but in stock locally is set to 0 (live is the current state) */
  for (const lp of liveProducts) {
    if (lp.avail) continue;
    const { rows } = await q(
      `UPDATE variants v SET inventory_qty = 0 FROM products p
       WHERE p.id = v.product_id AND p.handle = $1 AND v.track_inventory AND v.inventory_policy = 'deny' AND v.inventory_qty > 0
       RETURNING v.id`, [lp.h]);
    if (rows.length) report.stock.push(`${lp.h}: sold out on live -> stock set to 0`);
  }

  await q("COMMIT");
} catch (e) {
  await q("ROLLBACK");
  console.error("Import failed, nothing was changed:", e.message);
  process.exitCode = 1;
}
await client.end();
console.log(JSON.stringify(report, null, 1));
