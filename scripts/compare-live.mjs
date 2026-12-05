// Compares the live sitemap (data-import/live-scrape/sitemaps/live-sitemap.json) with the local DB.
import fs from "fs"; import pg from "pg";
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]));
const live = JSON.parse(fs.readFileSync("data-import/live-scrape/sitemaps/live-sitemap.json", "utf8"));
const c = new pg.Client({ connectionString: env.DATABASE_URL }); await c.connect();
const q = async (s) => (await c.query(s)).rows.map((r) => r.u);
const local = {
  products: await q("SELECT '/products/' || handle u FROM products"),
  pages: await q("SELECT '/pages/' || handle u FROM pages"),
  collections: await q("SELECT '/collections/' || handle u FROM collections"),
  blogs: await q("SELECT '/blogs/' || handle u FROM blogs"),
  articles: await q("SELECT '/blogs/' || b.handle || '/' || a.handle u FROM articles a JOIN blogs b ON b.id = a.blog_id"),
};
for (const k of Object.keys(live)) {
  const miss = live[k].filter((u) => !local[k].includes(u));
  const extra = local[k].filter((u) => !live[k].includes(u));
  console.log(`${k}: live ${live[k].length}, local ${local[k].length}, missing ${miss.length}${extra.length ? `, local-only ${extra.length}` : ""}`);
  if (miss.length && process.argv[2] === "-v") console.log("  missing:", miss.join(" "));
  if (extra.length) console.log("  local-only:", extra.join(" "));
}
await c.end();
