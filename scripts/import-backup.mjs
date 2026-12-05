// One-time import of the Shopify backup + live capture into the local database.
//
//   node scripts/import-backup.mjs            (refuses if products already exist)
//   node scripts/import-backup.mjs --reset    (wipes catalog/content tables first)
//
// Sources (git-ignored, under data-import/):
//   vappods-data-backup/   products, images, articles index, content
//   live-capture/          feature cards, articles + menus, review scores, images
//   shop-images/           theme `shopify://shop_images/*` files from the Shopify CDN
// plus theme-snapshot/ (templates, section groups, settings_data).
//
// Never invents content: only values present in those files are written.
// Collections, orders and customers are not part of the backup.

import fs from "node:fs";
import path from "node:path";
import pg from "pg";
import sharp from "sharp";
import { loadEnv } from "./env.mjs";

loadEnv();
const ROOT = process.cwd();
const DI = path.join(ROOT, "data-import");
const BK = path.join(DI, "vappods-data-backup");
const LC = path.join(DI, "live-capture");
const MEDIA = process.env.MEDIA_DIR || path.join(ROOT, "media");
const RESET = process.argv.includes("--reset");
const gid = (t, id) => `gid://vappods/${t}/${id}`;
const readJson = (p) => JSON.parse(fs.readFileSync(p, "utf8").replace(/^\uFEFF/, ""));
const stripComment = (s) => s.replace(/^\uFEFF?\s*\/\*[\s\S]*?\*\/\s*/, "");
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const slug = (s) => String(s).toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const report = { heldBack: [], warnings: [] };

const products = readJson(path.join(BK, "01-products/products.json"));
const featureCards = readJson(path.join(LC, "feature-cards.json")).products;
const live = readJson(path.join(LC, "articles-menus.json"));
const scores = readJson(path.join(LC, "review-scores.json")).scores;
const backupArticles = readJson(path.join(BK, "03-content/articles.json"));
const assignments = readJson(path.join(ROOT, "theme-snapshot/template-assignments.json"));
const imageIndex = Object.fromEntries(
  fs.readFileSync(path.join(BK, "02-images/products/image-index.csv"), "utf8").trim().split(/\r?\n/).slice(1)
    .map((l) => l.split(",")).map(([h, url, file]) => [h, { url, file }]),
);

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
const q = (text, params = []) => client.query(text, params);

/* ---------------------------------------------------------------- files */
fs.mkdirSync(MEDIA, { recursive: true });
const fileIds = new Map(); // filename → id
async function addFile(src, filename, { alt = "", sourceUrl = null } = {}) {
  if (fileIds.has(filename)) return fileIds.get(filename);
  if (!fs.existsSync(src)) throw new Error(`missing image ${src}`);
  const dest = path.join(MEDIA, filename);
  fs.copyFileSync(src, dest);
  let meta = {};
  try { meta = await sharp(dest).metadata(); } catch {}
  const mime = meta.format ? (meta.format === "svg" ? "image/svg+xml" : `image/${meta.format === "jpg" ? "jpeg" : meta.format}`) : "";
  const { rows } = await q(
    `INSERT INTO files (filename, alt, mime_type, width, height, bytes, source_url) VALUES ($1,$2,$3,$4,$5,$6,$7)
     ON CONFLICT (filename) DO UPDATE SET alt=EXCLUDED.alt, mime_type=EXCLUDED.mime_type, width=EXCLUDED.width, height=EXCLUDED.height, bytes=EXCLUDED.bytes, source_url=EXCLUDED.source_url
     RETURNING id`,
    [filename, alt, mime, meta.width ?? null, meta.height ?? null, fs.statSync(dest).size, sourceUrl],
  );
  fileIds.set(filename, Number(rows[0].id));
  return Number(rows[0].id);
}

/* ----------------------------------------------------------- definitions */
const MO_DEFS = [
  { type: "feature_card", name: "Feature card", display: "heading_top", fields: [
    ["eyebrow", "Eyebrow", "single_line_text_field"], ["heading_top", "Heading top", "single_line_text_field"],
    ["heading_accent", "Heading accent", "single_line_text_field"], ["header_tag", "Heading tag", "single_line_text_field", { choices: ["h2", "h3"] }],
    ["gradient", "Gradient", "single_line_text_field", { choices: ["orange", "green"] }], ["body", "Body", "rich_text_field"],
    ["flip", "Flip layout", "boolean"], ["image", "Image", "file_reference"], ["fallback_asset", "Fallback asset", "single_line_text_field"],
    ["extras_style", "Extras style", "single_line_text_field", { choices: ["none", "tiles", "checklist", "steps"] }], ["extras", "Extras", "rich_text_field"],
  ] },
  { type: "product_faq", name: "Product FAQ", display: "question", fields: [
    ["question", "Question", "single_line_text_field"], ["answer", "Answer", "rich_text_field"],
  ] },
  { type: "product_specs", name: "Product specs", display: "label", fields: [
    ["icon", "Icon", "single_line_text_field"], ["label", "Label", "single_line_text_field"], ["spec_value", "Value", "single_line_text_field"],
  ] },
  { type: "product_review", name: "Product review", display: "customer_name", fields: [
    ["customer_name", "Customer name", "single_line_text_field"], ["stars", "Stars", "rating", { scale_min: "1", scale_max: "5" }],
    ["timestamp", "Date", "date"], ["quote", "Quote", "multi_line_text_field"], ["tag", "Tag", "single_line_text_field"], ["helpful", "Helpful count", "number_integer"],
  ] },
];
const PRODUCT_MF = [
  ["product_short_description", "Short description", "rich_text_field"],
  ["product_featured_card", "Featured cards", "list.metaobject_reference", { metaobject_type: "feature_card" }],
  ["product_faq", "Product FAQ", "list.metaobject_reference", { metaobject_type: "product_faq" }],
  ["product_specs", "Product specification", "list.metaobject_reference", { metaobject_type: "product_specs" }],
  ["product_reviews", "Product reviews", "list.metaobject_reference", { metaobject_type: "product_review" }],
  ["addons", "Addons", "list.product_reference"],
  ["product_recommendations", "Product recommendations", "list.product_reference"],
  ["specs_eyebrow", "Specs eyebrow", "single_line_text_field"],
  ["specs_heading_top", "Specs heading line 1", "single_line_text_field"],
  ["specs_heading_accent", "Specs heading accent", "single_line_text_field"],
  ["specs_subtitle_before", "Specs subtitle before", "single_line_text_field"],
  ["specs_subtitle_after", "Specs subtitle after", "single_line_text_field"],
  ["faq_text", "FAQ text", "multi_line_text_field"],
  ["technical_specs_text", "Technical specs text", "multi_line_text_field"],
];
const OTHER_MF = [
  ["collection", "collection_reviews", "Collection reviews", "list.metaobject_reference", { metaobject_type: "product_review" }],
  ["article", "blog_related_product", "Related products", "list.product_reference"],
];

/* ------------------------------------------------------------------ run */
await q("BEGIN");
try {
  const { rows: [{ n }] } = await q("SELECT count(*)::int AS n FROM products");
  if (n > 0 && !RESET) throw new Error(`products already has ${n} rows; re-run with --reset to wipe catalog/content tables`);
  if (RESET) {
    await q(`TRUNCATE product_images, variants, product_options, collection_products, products, metafields, metaobjects,
             articles, blogs, menus, theme_files, files RESTART IDENTITY CASCADE`);
  }

  for (const d of MO_DEFS) {
    const fields = d.fields.map(([key, name, type, validations]) => ({ key, name, type, ...(validations ? { validations } : {}) }));
    await q(`INSERT INTO metaobject_definitions (type, name, display_name_key, fields) VALUES ($1,$2,$3,$4)
             ON CONFLICT (type) DO UPDATE SET name=EXCLUDED.name, display_name_key=EXCLUDED.display_name_key, fields=EXCLUDED.fields`,
      [d.type, d.name, d.display, JSON.stringify(fields)]);
  }
  const defs = [...PRODUCT_MF.map((d) => ["product", ...d]), ...OTHER_MF];
  for (const [i, [owner, key, name, type, validations]] of defs.entries()) {
    await q(`INSERT INTO metafield_definitions (owner_type, namespace, key, name, type, validations, position) VALUES ($1,'custom',$2,$3,$4,$5,$6)
             ON CONFLICT (owner_type, namespace, key) DO UPDATE SET name=EXCLUDED.name, type=EXCLUDED.type, validations=EXCLUDED.validations, position=EXCLUDED.position`,
      [owner, key, name, type, JSON.stringify(validations ?? {}), i]);
  }

  const moIds = new Map(); // `${type}/${handle}` → id
  const moContent = new Map(); // `${type}/${handle}` → JSON of fields (to detect conflicting duplicates)
  async function metaobject(type, handle, fields) {
    const k = `${type}/${handle}`;
    const body = JSON.stringify(fields);
    if (moIds.has(k)) {
      if (moContent.get(k) === body) return moIds.get(k);
      // Same handle, different content → separate entry with a suffix.
      for (let i = 2; ; i++) {
        const k2 = `${type}/${handle}-${i}`;
        if (!moIds.has(k2)) return metaobject(type, `${handle}-${i}`, fields);
        if (moContent.get(k2) === body) return moIds.get(k2);
      }
    }
    const { rows } = await q("INSERT INTO metaobjects (type, handle, fields) VALUES ($1,$2,$3) RETURNING id", [type, handle, body]);
    moIds.set(k, Number(rows[0].id));
    moContent.set(k, body);
    return Number(rows[0].id);
  }
  async function setMf(owner, ownerId, key, type, value) {
    if (value == null || value === "" || (Array.isArray(value) && !value.length)) return;
    const v = Array.isArray(value) ? JSON.stringify(value) : String(value);
    await q(`INSERT INTO metafields (owner_type, owner_id, namespace, key, type, value) VALUES ($1,$2,'custom',$3,$4,$5)
             ON CONFLICT (owner_type, owner_id, namespace, key) DO UPDATE SET type=EXCLUDED.type, value=EXCLUDED.value, updated_at=now()`,
      [owner, ownerId, key, type, v]);
  }

  /* products (first pass: rows, so product references can resolve) */
  const productIds = new Map();
  for (const p of products) {
    const tpl = assignments.products?.[p.handle] || null;
    const { rows } = await q(
      `INSERT INTO products (handle, title, body_html, vendor, product_type, category, tags, status, template_suffix, seo_title, seo_description, published_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING id`,
      [p.handle, p.title, p.bodyHtml ?? "", p.vendor ?? "", p.type ?? "", p.category ?? "", p.tags ?? [], p.status || "draft",
       tpl || null, p.seo?.title || null, p.seo?.description || null, p.published ? new Date() : null],
    );
    const id = Number(rows[0].id);
    productIds.set(p.handle, id);

    let imageRowId = null;
    const idx = imageIndex[p.handle];
    if (idx) {
      const fid = await addFile(path.join(BK, "02-images/products", idx.file), idx.file, { alt: p.image?.alt ?? "", sourceUrl: idx.url || p.image?.src || null });
      const r = await q("INSERT INTO product_images (product_id, file_id, position, alt) VALUES ($1,$2,1,$3) RETURNING id", [id, fid, p.image?.alt ?? ""]);
      imageRowId = Number(r.rows[0].id);
    } else report.warnings.push(`${p.handle}: no product image in backup`);

    await q(`INSERT INTO product_options (product_id, position, name) VALUES ($1,1,'Title')`, [id]);
    await q(
      `INSERT INTO variants (product_id, position, title, option1, sku, price, compare_at_price, inventory_qty, inventory_policy, image_id)
       VALUES ($1,1,'Default Title','Default Title',$2,$3,$4,$5,$6,$7)`,
      [id, p.sku ?? "", p.price || "0", p.compareAt ? p.compareAt : null, Number(p.inventoryQty ?? 0), p.inventoryPolicy === "continue" ? "continue" : "deny", imageRowId],
    );
  }

  /* product metafields + metaobjects */
  for (const p of products) {
    const id = productIds.get(p.handle);
    const m = p.metafields ?? {};

    // Feature cards (live capture, same order as the CSV handles)
    const cards = featureCards[p.handle] ?? [];
    const cardHandles = m.featured_card ?? [];
    if (cardHandles.length && cards.length !== cardHandles.length) report.warnings.push(`${p.handle}: ${cardHandles.length} feature card handles but ${cards.length} captured`);
    const cardRefs = [];
    for (const [i, c] of cards.entries()) {
      const f = {
        eyebrow: c.eyebrow || undefined, heading_top: c.heading_top || undefined, heading_accent: c.heading_accent || undefined,
        header_tag: c.heading_tag || undefined, gradient: c.gradient || undefined, body: c.body_html || undefined,
        flip: c.flip ? "true" : "false", fallback_asset: c.fallback_asset || undefined, extras_style: c.extras_style || undefined,
        extras: (c.extras ?? []).length ? c.extras.map((l) => `<p>${l}</p>`).join("") : undefined,
      };
      if (c.image_src) {
        const base = decodeURIComponent(c.image_src.split("?")[0].split("/").pop());
        f.image = gid("MediaImage", await addFile(path.join(LC, "images", base), base, { alt: c.image_alt ?? "", sourceUrl: c.image_src.split("?")[0] }));
      }
      cardRefs.push(gid("Metaobject", await metaobject("feature_card", cardHandles[i] ?? `${p.handle}-card-${i + 1}`, JSON.parse(JSON.stringify(f)))));
    }
    await setMf("product", id, "product_featured_card", "list.metaobject_reference", cardRefs);

    // FAQ: "Question|Answer" lines, handles in order
    const faqLines = (m.faq_text ?? "").split("\n").map((l) => l.trim()).filter(Boolean);
    const faqHandles = m.product_faq ?? [];
    if (faqHandles.length !== faqLines.length) report.warnings.push(`${p.handle}: ${faqHandles.length} FAQ handles vs ${faqLines.length} lines`);
    const faqRefs = [];
    for (const [i, line] of faqLines.entries()) {
      const cut = line.indexOf("|");
      const question = line.slice(0, cut).trim(), answer = line.slice(cut + 1).trim();
      faqRefs.push(gid("Metaobject", await metaobject("product_faq", faqHandles[i] ?? slug(question), { question, answer: `<p>${esc(answer)}</p>` })));
    }
    await setMf("product", id, "product_faq", "list.metaobject_reference", faqRefs);

    // Specs: "icon|Label|Value" lines, mapped to handles by label slug
    const specHandles = m.specs ?? [];
    const specLines = (m.technical_specs_text ?? "").split("\n").map((l) => l.trim()).filter(Boolean).map((l) => l.split("|").map((s) => s.trim()));
    const byLabel = new Map(specLines.map(([icon, label, value]) => [slug(label), { icon, label, spec_value: value }]));
    const specRefs = [];
    for (const h of specHandles) {
      const s = byLabel.get(h);
      if (!s) { report.warnings.push(`${p.handle}: spec ${h} has no line in technical_specs_text`); continue; }
      specRefs.push(gid("Metaobject", await metaobject("product_specs", h, s)));
    }
    await setMf("product", id, "product_specs", "list.metaobject_reference", specRefs);

    // Reviews: backup items in handle order; stars from the live score rule
    const revHandles = m.reviews ?? [];
    const items = m.reviews_data?.items ?? [];
    if (revHandles.length && !items.length) report.heldBack.push(`${p.handle}: review ${revHandles.join(", ")} (no review text in the backup)`);
    const revRefs = [];
    const [score, count] = scores[p.handle] ?? [null, 0];
    for (const [i, r] of items.entries()) {
      const f = { customer_name: r.reviewer, quote: r.text };
      if (score != null && i < count) f.stars = JSON.stringify({ scale_min: "1.0", scale_max: "5.0", value: score.toFixed(1) });
      revRefs.push(gid("Metaobject", await metaobject("product_review", revHandles[i] ?? slug(r.reviewer), f)));
    }
    await setMf("product", id, "product_reviews", "list.metaobject_reference", revRefs);

    const prodRefs = (hs) => (hs ?? []).map((h) => productIds.get(h)).filter(Boolean).map((n) => gid("Product", n));
    await setMf("product", id, "addons", "list.product_reference", prodRefs(m.addons));
    await setMf("product", id, "product_recommendations", "list.product_reference", prodRefs(m.recommendations));
    for (const k of ["specs_eyebrow", "specs_heading_top", "specs_heading_accent", "specs_subtitle_before", "specs_subtitle_after"]) await setMf("product", id, k, "single_line_text_field", m[k]);
    await setMf("product", id, "faq_text", "multi_line_text_field", m.faq_text);
    await setMf("product", id, "technical_specs_text", "multi_line_text_field", m.technical_specs_text);
    if (!specHandles.length && p.metafields && (p.handle === "buy-juul-charger-in-uae" || p.handle === "buy-juul-pods-virginia-tobacco-3-in-uae")) report.heldBack.push(`${p.handle}: specs (not in the backup)`);
  }

  /* blog + articles (live capture; blog SEO from the backup) */
  const bm = backupArticles.blog ?? {};
  const { rows: [blog] } = await q("INSERT INTO blogs (handle, title, seo_title, seo_description) VALUES ($1,$2,$3,$4) RETURNING id",
    [live.blog?.handle || bm.handle || "news", bm.title || "News", bm.seoTitle || null, bm.seoDescription || null]);
  for (const a of live.articles) {
    let imageId = null;
    if (a.image_src) {
      const base = decodeURIComponent(a.image_src.split("?")[0].split("/").pop());
      imageId = await addFile(path.join(LC, "images", `article__${base}`), base, { alt: a.image_alt ?? "", sourceUrl: a.image_src.split("?")[0] });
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
  }

  /* menus */
  const MENU_TITLES = { "new-menu": "Main menu", "quick-links": "Quick links", collections: "Collections" };
  for (const [handle, items] of Object.entries(live.menus)) {
    await q("INSERT INTO menus (handle, title, items) VALUES ($1,$2,$3) ON CONFLICT (handle) DO UPDATE SET title=EXCLUDED.title, items=EXCLUDED.items",
      [handle, MENU_TITLES[handle] ?? handle, JSON.stringify(items.map((i) => ({ title: i.title, url: i.url, items: i.items ?? [] })))]);
  }

  /* theme files + the shop images they reference */
  const TS = path.join(ROOT, "theme-snapshot");
  const themeFiles = [
    ...fs.readdirSync(path.join(TS, "templates")).map((f) => `templates/${f}`),
    ...fs.readdirSync(path.join(TS, "sections")).filter((f) => f.endsWith(".json")).map((f) => `sections/${f}`),
    "config/settings_data.json",
    "locales/en.default.json",
  ];
  const shopImageRefs = new Set();
  const BS = String.fromCharCode(92);
  for (const f of themeFiles) {
    const content = stripComment(fs.readFileSync(path.join(TS, f), "utf8"));
    JSON.parse(content); // validate
    await q("INSERT INTO theme_files (filename, content) VALUES ($1,$2) ON CONFLICT (filename) DO UPDATE SET content=EXCLUDED.content, updated_at=now()", [f, content]);
    for (const mt of content.split(BS + "/").join("/").matchAll(/shopify:\/\/shop_images\/([^"\\]+)/g)) shopImageRefs.add(mt[1]);
  }
  for (const name of shopImageRefs) {
    const src = [path.join(DI, "shop-images", name), path.join(BK, "02-images/theme", name)].find((p) => fs.existsSync(p));
    if (!src) { report.warnings.push(`theme image ${name} not found`); continue; }
    await addFile(src, name, { sourceUrl: `https://cdn.shopify.com/s/files/1/0649/3306/8875/files/${name}` });
  }

  /* shop settings (kept if already edited in the admin) */
  const content = readJson(path.join(BK, "03-content/content.json"));
  await q(`INSERT INTO settings (key, value) VALUES ('shop', $1) ON CONFLICT (key) DO NOTHING`, [
    JSON.stringify({ name: "Vape Pods", homeTitle: content.meta?.title ?? "", description: content.meta?.description ?? "", currency: "AED" }),
  ]);

  await q("COMMIT");
} catch (e) {
  await q("ROLLBACK");
  await client.end();
  console.error("import failed:", e.message);
  process.exit(1);
}

const counts = await q(`SELECT
  (SELECT count(*) FROM products) products, (SELECT count(*) FROM variants) variants, (SELECT count(*) FROM files) files,
  (SELECT count(*) FROM metafields) metafields, (SELECT count(*) FROM articles) articles, (SELECT count(*) FROM menus) menus,
  (SELECT count(*) FROM theme_files) theme_files`);
const mo = await q("SELECT type, count(*)::int n FROM metaobjects GROUP BY type ORDER BY type");
await client.end();
console.log("imported:", counts.rows[0]);
console.log("metaobjects:", Object.fromEntries(mo.rows.map((r) => [r.type, r.n])));
if (report.heldBack.length) console.log("held back:\n  " + report.heldBack.join("\n  "));
if (report.warnings.length) console.log("warnings:\n  " + report.warnings.join("\n  "));
