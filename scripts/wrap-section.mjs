// Dev helper: turns a fully-static liquid2jsx draft into a section component.
// usage: node scripts/wrap-section.mjs <draft.txt> <ComponentName> <liquid-name> <out.tsx>
import { promises as fs } from "fs";
const [, , draft, name, liquid, out] = process.argv;
let src = await fs.readFile(draft, "utf8");
src = src.replace(/^\/\/ DRAFT.*\n/, "").replace(/\/\* ---- JS ----[\s\S]*$/, "").replace(/^﻿/, "").trim();
if (/LQ\(|\/\*%/.test(src)) { console.error("draft still has Liquid markers"); process.exit(1); }
// settings rendered unescaped may hold HTML: `>{str(s, "x")}<` with surrounding whitespace → innerHTML on parent is not trivial,
// so emit <Html/> fragments that render the string as markup without a wrapper.
src = src.replace(/\{str\(s, "(\w+)"\)\}/g, '<RawSetting html={str(s, "$1")} />');
src = src.replace(/<RawSetting html=\{(str\(s, "\w+"\))\} \/>/g, (m, expr) => m);
const body = src.split("\n").map((l) => "    " + l).join("\n");
const usesLink = false;
const code = `import type { SectionProps } from "../index";
import { str } from "@/lib/theme/settings";
import { RawSetting } from "@/components/ui/RichText";

/** sections/${liquid}.liquid */
export default function ${name}({ section }: SectionProps) {
  const s = section.settings;
  return (
    <>
${body}
    </>
  );
}
`;
await fs.writeFile(out, code);
console.log("wrote", out, usesLink);
