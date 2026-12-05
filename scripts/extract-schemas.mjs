// Extracts `{% schema %}` from every theme section (and theme block) into
// theme-snapshot/schemas/<type>.json and theme-snapshot/schemas/blocks/<type>.json:
//   { settings: {id: default}, blocks: {type: {id: default}}, schema: {name, settings, blocks} }
// Used when the Admin API is unavailable (defaults + admin theme editor field definitions).
import fs from "node:fs";
import path from "node:path";

const THEME = process.argv[2] || "../vappods shopify theme";
const OUT = "theme-snapshot/schemas";

export function extract(liquid) {
  const m = /\{%-?\s*schema\s*-?%\}([\s\S]*?)\{%-?\s*endschema\s*-?%\}/.exec(liquid);
  if (!m) return null;
  const schema = JSON.parse(m[1]);
  const pick = (settings = []) => Object.fromEntries(settings.filter((s) => s.id && "default" in s).map((s) => [s.id, s.default]));
  return {
    settings: pick(schema.settings),
    blocks: Object.fromEntries((schema.blocks || []).filter((b) => b.type && b.settings).map((b) => [b.type, pick(b.settings)])),
    schema: { name: schema.name, settings: schema.settings || [], blocks: schema.blocks || [] },
  };
}

let n = 0;
for (const [dir, out] of [["sections", OUT], ["blocks", path.join(OUT, "blocks")]]) {
  const src = path.join(THEME, dir);
  if (!fs.existsSync(src)) continue;
  fs.mkdirSync(out, { recursive: true });
  for (const f of fs.readdirSync(src)) {
    if (!f.endsWith(".liquid")) continue;
    const d = extract(fs.readFileSync(path.join(src, f), "utf8"));
    if (!d) continue;
    fs.writeFileSync(path.join(out, f.replace(/\.liquid$/, ".json")), JSON.stringify(d, null, 2));
    n++;
  }
}
console.log(`wrote ${n} schema files`);
