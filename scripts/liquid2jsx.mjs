// Dev helper: converts a theme .liquid file's markup into draft JSX.
// Liquid output/tags are left as {/*LQ ... */} markers to be rewritten by hand.
// usage: node scripts/liquid2jsx.mjs <file.liquid> [out]
import { promises as fs } from "fs";
const [, , file, out] = process.argv;
let src = await fs.readFile(file, "utf8");
src = src.replace(/\{%-?\s*schema\s*-?%\}[\s\S]*?\{%-?\s*endschema\s*-?%\}/g, "")
  .replace(/\{%-?\s*stylesheet\s*-?%\}[\s\S]*?\{%-?\s*endstylesheet\s*-?%\}/g, "")
  .replace(/\{%-?\s*comment\s*-?%\}[\s\S]*?\{%-?\s*endcomment\s*-?%\}/g, "")
  .replace(/\{%-?\s*doc\s*-?%\}[\s\S]*?\{%-?\s*enddoc\s*-?%\}/g, "")
  .replace(/<!--[\s\S]*?-->/g, "");
let js = "";
src = src.replace(/\{%-?\s*javascript\s*-?%\}([\s\S]*?)\{%-?\s*endjavascript\s*-?%\}/g, (_, j) => { js += j; return ""; });
src = src.replace(/<script\b[^>]*>([\s\S]*?)<\/script>/g, (_, j) => { js += j; return ""; });
let css = "";
src = src.replace(/<style\b[^>]*>([\s\S]*?)<\/style>/g, (_, c) => { css += c; return ""; });
src = src.replace(/\{%-?\s*style\s*-?%\}([\s\S]*?)\{%-?\s*endstyle\s*-?%\}/g, (_, c) => { css += c; return ""; });

const camel = (s) => s.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
const KEEP = /^(data-|aria-)/;
const MAP = { class: "className", for: "htmlFor", tabindex: "tabIndex", readonly: "readOnly", maxlength: "maxLength", srcset: "srcSet", crossorigin: "crossOrigin", autocomplete: "autoComplete", enctype: "encType", "xlink:href": "xlinkHref", "xmlns:xlink": "xmlnsXlink", allowfullscreen: "allowFullScreen", referrerpolicy: "referrerPolicy", frameborder: "frameBorder", playsinline: "playsInline", autoplay: "autoPlay", novalidate: "noValidate", viewbox: "viewBox", colspan: "colSpan", inputmode: "inputMode" };
function styleToObj(s) {
  const parts = s.split(/;(?![^(]*\))/).map((p) => p.trim()).filter(Boolean);
  return "{{ " + parts.map((p) => {
    const i = p.indexOf(":"); const k = p.slice(0, i).trim(); const v = p.slice(i + 1).trim();
    const key = k.startsWith("--") ? `["${k}" as string]` : camel(k);
    return `${key}: ${JSON.stringify(v)}`;
  }).join(", ") + " }}";
}
// Liquid output → markers
src = src.replace(/\{\{-?([\s\S]*?)-?\}\}/g, (_, x) => `⟦${x.trim()}⟧`);
src = src.replace(/\{%-?([\s\S]*?)-?%\}/g, (_, x) => `⟪${x.trim().replace(/\s+/g, " ")}⟫`);
// attributes inside tags
src = src.replace(/<([a-zA-Z][\w-]*)(\s[^<>]*?)?(\/?)>/g, (m, tag, attrs = "", self) => {
  attrs = attrs.replace(/([:\w-]+)(?:=("[^"]*"|'[^']*'))?/g, (am, name, val) => {
    if (name.startsWith("⟪") ) return am;
    let n = name.toLowerCase();
    let nn = MAP[n] || (KEEP.test(n) ? n : n.includes("-") ? camel(n) : name);
    if (val === undefined) return nn;
    const raw = val.slice(1, -1);
    if (n === "style" && !raw.includes("⟦") && !raw.includes("⟪")) return `style=${styleToObj(raw)}`;
    if (raw.includes("⟦") || raw.includes("⟪")) return `${nn}={\`${raw.replace(/⟦([^⟧]*)⟧/g, "${LQ(\"$1\")}").replace(/⟪([^⟫]*)⟫/g, "${/*%$1%*/\"\"}")}\`}`;
    return `${nn}=${val}`;
  });
  const voids = /^(img|input|br|hr|meta|link|source|area|col|embed|param|track|wbr|path|circle|rect|line|polyline|polygon|ellipse|stop|use)$/i;
  const close = self || voids.test(tag) ? " /" : "";
  return `<${tag}${attrs}${close}>`;
});
src = src.replace(/<\/(path|circle|rect|line|polyline|polygon|ellipse|stop|use)>/g, "");
src = src.replace(/⟦([^⟧]*)⟧/g, "{LQ(\"$1\")}").replace(/⟪([^⟫]*)⟫/g, "{/*%$1%*/}");
src = src.replace(/LQ\("(section|block)\.settings\.(\w+)(?: \| escape)?"\)/g, (_, w, k) => w === "section" ? 'str(s, "' + k + '")' : 'str(b.settings, "' + k + '")');
const result = `// DRAFT from ${file}\n${src}\n/* ---- JS ----\n${js}\n---- CSS ----\n${css}\n*/\n`;
if (out) await fs.writeFile(out, result); else process.stdout.write(result);
