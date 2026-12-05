// Collects every {% stylesheet %} block from the theme's sections/snippets/blocks
// into src/styles/theme-sections.css (Shopify bundles these the same way).
import { promises as fs } from "fs";
import path from "path";
const themeDir = process.argv[2] || path.resolve("../vappods shopify theme");
const out = path.resolve("src/styles/theme-sections.css");
let css = "/* Generated from theme {% stylesheet %} blocks by scripts/extract-theme-css.mjs */\n";
for (const dir of ["sections", "snippets", "blocks"]) {
  for (const f of (await fs.readdir(path.join(themeDir, dir))).sort()) {
    if (!f.endsWith(".liquid")) continue;
    const src = await fs.readFile(path.join(themeDir, dir, f), "utf8");
    const re = /\{%-?\s*stylesheet\s*-?%\}([\s\S]*?)\{%-?\s*endstylesheet\s*-?%\}/g;
    let m;
    while ((m = re.exec(src))) {
      if (/\{\{|\{%/.test(m[1])) console.warn("Liquid inside stylesheet:", dir, f);
      css += `\n/* ${dir}/${f} */\n${m[1].trim()}\n`;
    }
  }
}
await fs.writeFile(out, css);
console.log("wrote", out, css.length);
