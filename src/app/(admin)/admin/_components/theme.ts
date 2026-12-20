/* ------------------------------------------------------------------ */
/*  Light "soft pastel" theme for the new admin panel.                 */
/*                                                                     */
/*  The pages are written with plain Tailwind utilities (bg-white,     */
/*  text-slate-*, bg-slate-900 …). This sheet fine-tunes exactly those */
/*  utilities inside .admin-v2: a soft grey canvas, white rounded      */
/*  cards with gentle shadows, violet as the accent colour and pastel  */
/*  tints. It is plain (unlayered) CSS, so it wins over Tailwind's     */
/*  @layer utilities without !important. The storefront and            */
/*  /admin/classic are unaffected.                                     */
/* ------------------------------------------------------------------ */

const S = ".admin-v2";

const vars = `
${S}{
  --canvas:#eef0f2; --card:#ffffff; --soft:#f8f9fc; --soft2:#f1f3f8;
  --line:#dcdfe3; --line2:#e4e6ea; --line3:#d2d5da;
  --tx1:#1e2433; --tx2:#3f4657; --tx3:#6b7280; --tx4:#9aa1ae;
  --acc:#047857; --acc2:#065f46; --accSoft:#e7f6ef;
  /* The panel is written with violet-* utilities: re-map that whole scale to the store's green. */
  --color-violet-50:#ecf7f1; --color-violet-100:#d5eee1; --color-violet-200:#a9dcc2; --color-violet-300:#74c49d;
  --color-violet-400:#10b981; --color-violet-500:#059669; --color-violet-600:#047857; --color-violet-700:#065f46;
  --color-violet-800:#064e3b; --color-violet-900:#022c22; --color-violet-950:#0b0b0c;
  color-scheme: light;
  background: var(--canvas); color: var(--tx1);
  font-feature-settings: "cv11","ss01";
}
${S} *{scrollbar-width:thin;scrollbar-color:#d9dce5 transparent}
${S} *::-webkit-scrollbar{width:8px;height:8px}
${S} *::-webkit-scrollbar-thumb{background:#d9dce5;border-radius:8px}
${S} *::-webkit-scrollbar-track{background:transparent}
${S} ::selection{background:rgba(6,78,59,.18)}
${S} .vm-accent-grad{background-image:linear-gradient(135deg,#18181b 0%,#0b0b0c 100%);color:#fff}
${S} .vm-tile{position:relative;overflow:hidden;border-radius:18px;border:1px solid;padding:20px;transition:transform .15s ease, box-shadow .15s ease}
${S} .vm-tile:hover{transform:translateY(-2px);box-shadow:0 10px 24px -12px rgba(30,36,51,.25)}
${S} .vm-tile::after{content:"";position:absolute;right:-28px;top:-28px;width:110px;height:110px;border-radius:9999px;background:rgba(255,255,255,.45)}
${S} .vm-mint{background:linear-gradient(135deg,#ecfdf5 0%,#d1fae5 100%);border-color:#a7f3d0}
${S} .vm-sky{background:linear-gradient(135deg,#eff6ff 0%,#dbeafe 100%);border-color:#bfdbfe}
${S} .vm-lav{background:linear-gradient(135deg,#f1f8f3 0%,#dcefe3 100%);border-color:#bfe0cb}
${S} .vm-peach{background:linear-gradient(135deg,#fff7ed 0%,#ffedd5 100%);border-color:#fed7aa}
${S} .vm-rose{background:linear-gradient(135deg,#fff1f2 0%,#ffe4e6 100%);border-color:#fecdd3}
${S} .vm-side{background:#0b0b0c;color:#fff;border-right:1px solid #1f1f22}
${S} .vm-side *{scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.22) transparent}
${S} .vm-side *::-webkit-scrollbar{width:4px;height:4px}
${S} .vm-side *::-webkit-scrollbar-thumb{background:rgba(255,255,255,.22);border-radius:9999px}
${S} .vm-cyan{background:linear-gradient(135deg,#ecfeff 0%,#cffafe 100%);border-color:#a5f3fc}
`;

/* [selector-suffix, declaration] pairs; each becomes `.admin-v2 <sel>{decl}` */
const rules: [string, string][] = [
  // surfaces
  [".bg-\\[\\#e9edf2\\]", "background-color:var(--canvas)"],
  [".bg-\\[\\#e9edf2\\]\\/95", "background-color:rgba(226,233,229,.95)"],
  [".bg-\\[\\#f4f6f8\\]", "background-color:#fff"],
  [".bg-\\[\\#f4f6f8\\]\\/90", "background-color:rgba(255,255,255,.88)"],
  [".bg-slate-50", "background-color:var(--soft)"],
  [".bg-slate-100", "background-color:var(--soft2)"],
  [".hover\\:bg-slate-50:hover", "background-color:#f0f8f3"],
  [".hover\\:bg-slate-100:hover", "background-color:#e6f2eb"],
  // the dark "primary" utility becomes the violet accent
  [".bg-slate-900", "background-image:linear-gradient(135deg,#27272a,#0b0b0c);background-color:var(--acc);color:#fff;box-shadow:0 6px 16px -8px rgba(6,78,59,.7)"],
  [".bg-slate-900\\/30", "background-image:none;background-color:rgba(30,36,51,.35);box-shadow:none"],
  [".hover\\:bg-slate-700:hover", "background-image:linear-gradient(135deg,#3f3f46,#18181b)"],
  [".bg-slate-900 .text-slate-300", "color:rgba(255,255,255,.78)"],
  // primary green buttons get a soft gradient + glow
  [".bg-emerald-600", "background-image:linear-gradient(135deg,#059669,#047857);box-shadow:0 6px 16px -8px rgba(6,78,59,.6)"],
  [".hover\\:bg-emerald-700:hover", "background-image:linear-gradient(135deg,#047857,#065f46)"],
  // text
  [".text-slate-900", "color:var(--tx1)"],
  [".text-slate-800", "color:var(--tx1)"],
  [".text-slate-700", "color:var(--tx2)"],
  [".text-slate-600", "color:var(--tx2)"],
  [".text-slate-500", "color:var(--tx3)"],
  [".text-slate-400", "color:var(--tx4)"],
  // borders, dividers, rings: lighter hairlines
  [".border-slate-100", "border-color:var(--line2)"],
  [".border-slate-200", "border-color:var(--line)"],
  [".border-slate-300\\/70", "border-color:var(--line)"],
  [".divide-slate-100 > :not(:last-child)", "border-color:var(--line2)"],
  [".ring-slate-200", "--tw-ring-color:var(--line3)"],
  // focus colour follows the accent
  [".focus\\:border-emerald-500:focus", "border-color:#059669"],
  [".focus\\:ring-emerald-500\\/20:focus", "--tw-ring-color:rgba(18,136,90,.2)"],
  // cards: softer, deeper shadow
  [".shadow-sm", "box-shadow:0 1px 2px rgba(16,40,30,.06),0 8px 22px -10px rgba(16,40,30,.16)"],
  [".rounded-xl", "border-radius:14px"],
  // table heads: small caps look
  ["thead.bg-slate-50", "background-color:#fafbfd"],
  ["thead th", "font-weight:600;letter-spacing:.05em;color:#8a91a0"],
  // form fields use the panel font (the storefront gives textareas a monospace face)
  ["input, textarea, select, button", "font-family:inherit"],
  // The storefront's global `* { margin: 0 }` is unlayered and wipes Tailwind's
  // space-y-* gaps (zero-specificity :where()). Restore them for the panel.
  ...[1, 1.5, 2, 3, 4, 5, 6, 8].map(
    (n): [string, string] => [`.space-y-${String(n).replace(".", "\\.")} > :not(:last-child)`, `margin-bottom:${n * 0.25}rem`]
  ),
];

export const ADMIN_THEME_CSS =
  vars +
  rules.map(([sel, decl]) => `${S} ${sel}{${decl}}`).join("\n") +
  // The storefront does not reset border widths (Tailwind preflight is off), so
  // a "border-b border-dashed" element drew a 3px dashed box on every side.
  // Reset in the base layer so border utilities still win.
  `
@layer base{${S} *,${S} *::before,${S} *::after{border-width:0;border-style:solid}}` +
  // headings: plain sans (the storefront forces a serif with !important)
  // Gradient page headers (.vm-hero) and list-card headers (.vm-listhead), like the dashboard.
  `\n${S} .vm-hero,${S} .vm-listhead{position:relative;overflow:hidden;background:linear-gradient(120deg,#0b0b0c 0%,#18181b 60%,#1f2a25 100%)!important;color:#fff;border-color:transparent!important}` +
  `\n${S} .vm-hero{border-radius:16px;box-shadow:0 1px 2px rgba(15,23,42,.06)}` +
  `\n${S} .vm-listhead{border-radius:16px 16px 0 0;border-bottom:0!important}` +
  `\n${S} .vm-hero::after,${S} .vm-listhead::after{content:"";position:absolute;right:-40px;top:-60px;width:180px;height:180px;border-radius:9999px;background:rgba(255,255,255,.09);pointer-events:none}` +
  `\n${S} .vm-hero::before,${S} .vm-listhead::before{content:"";position:absolute;right:160px;bottom:-80px;width:140px;height:140px;border-radius:9999px;background:rgba(252,211,77,.10);pointer-events:none}` +
  `\n${S} .vm-hero > *,${S} .vm-listhead > *{position:relative;z-index:1}` +
  `\n${S} .vm-hero h1,${S} .vm-hero h2,${S} .vm-listhead h1,${S} .vm-listhead h2{color:#fff!important}` +
  `\n${S} .vm-hero p,${S} .vm-listhead p{color:rgba(236,253,245,.86)!important}` +
  `\n${S} .vm-hero .vm-hero-icon{background:rgba(255,255,255,.16)!important;color:#fff!important;box-shadow:inset 0 0 0 1px rgba(255,255,255,.22)}` +
  // primary buttons on the green band turn gold; white buttons stay white
  `\n${S} .vm-hero .bg-emerald-600,${S} .vm-listhead .bg-emerald-600,${S} .vm-hero .bg-sky-500,${S} .vm-listhead .bg-sky-500{background:#fbbf24!important;color:#022c22!important}` +
  `\n${S} .vm-hero .bg-emerald-600:hover,${S} .vm-listhead .bg-emerald-600:hover,${S} .vm-hero .bg-sky-500:hover,${S} .vm-listhead .bg-sky-500:hover{background:#fcd34d!important}` +
  // badges inside the band: glassy
  `\n${S} .vm-hero .rounded-full.px-2\\.5{background:rgba(255,255,255,.14)!important;color:#fff!important}` +
  // soft gradient for section / card headers (forms stay white and calm)
  `\n${S} .vm-sechead{background:linear-gradient(90deg,#e7f5ee 0%,#f3faf6 45%,#ffffff 100%);border-radius:16px 16px 0 0;box-shadow:inset 3px 0 0 #059669}` +
  `\n${S} h1,${S} h2,${S} h3{font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif!important;letter-spacing:-0.01em}`;
