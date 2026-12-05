// Adds product reviews that exist on vappods.ae but were missing from the backup
// (data-import/live-scrape/live-product-reviews.json → "missing_locally"). Idempotent.
// Usage: node scripts/import-live-reviews.mjs
import pg from "pg";
import fs from "fs";

const env = Object.fromEntries(
  fs.readFileSync(new URL("../.env.local", import.meta.url), "utf8").split(/\r?\n/)
    .filter((l) => l.includes("=") && !l.startsWith("#"))
    .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).replace(/^"|"$/g, "")]),
);
const data = JSON.parse(fs.readFileSync(new URL("../data-import/live-scrape/live-product-reviews.json", import.meta.url), "utf8"));
const c = new pg.Client({ connectionString: env.DATABASE_URL });
await c.connect();
const gid = (n) => `gid://vappods/Metaobject/${n}`;
const report = [];
try {
  await c.query("BEGIN");
  for (const r of data.missing_locally) {
    const { rows: [p] } = await c.query("SELECT id FROM products WHERE handle = $1", [r.product]);
    if (!p) throw new Error(`product not found: ${r.product}`);
    const fields = {
      customer_name: r.customer_name,
      stars: JSON.stringify({ scale_min: "1.0", scale_max: "5.0", value: r.stars }),
      quote: r.quote,
    };
    const { rows: [mo] } = await c.query(
      `INSERT INTO metaobjects (type, handle, fields) VALUES ('product_review', $1, $2)
       ON CONFLICT (type, handle) DO UPDATE SET fields = EXCLUDED.fields, updated_at = now() RETURNING id`,
      [r.handle, fields],
    );
    const { rows: [mf] } = await c.query(
      "SELECT value FROM metafields WHERE owner_type = 'product' AND owner_id = $1 AND namespace = 'custom' AND key = 'product_reviews'", [p.id]);
    const list = mf ? JSON.parse(mf.value) : [];
    if (!list.includes(gid(mo.id))) {
      list.push(gid(mo.id));
      await c.query(
        `INSERT INTO metafields (owner_type, owner_id, namespace, key, type, value) VALUES ('product', $1, 'custom', 'product_reviews', 'list.metaobject_reference', $2)
         ON CONFLICT (owner_type, owner_id, namespace, key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`,
        [p.id, JSON.stringify(list)],
      );
      report.push(`${r.product}: linked review ${r.handle} (${r.stars})`);
    } else report.push(`${r.product}: already linked`);
  }
  await c.query("COMMIT");
} catch (e) {
  await c.query("ROLLBACK");
  throw e;
} finally {
  await c.end();
}
console.log(report.join("\n"));
