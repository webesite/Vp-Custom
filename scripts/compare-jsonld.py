"""Compares our JSON-LD (snippets/seo-schema.liquid port) with the live capture in
data-import/live-scrape/live-jsonld.json. Image URLs are compared by file name (Shopify CDN vs /media)
and Shopify variant ids (masked as <ID> in the capture) are ignored.
Usage: python scripts/compare-jsonld.py [--base http://localhost:3100] [--map imgmap.json] [-v] [url-prefix ...]
"""
import sys, re, json, urllib.request, os
if os.environ.get("SITE_UNLOCK"):  # storefront lock (SITE_LOCK_PASSWORD) cookie
    _o = urllib.request.build_opener(); _o.addheaders = [("Cookie", "vp_site_unlock=" + os.environ["SITE_UNLOCK"])]
    urllib.request.install_opener(_o)
from bs4 import BeautifulSoup

args = sys.argv[1:]
base = "http://localhost:3100"
verbose = "-v" in args
args = [a for a in args if a != "-v"]
if "--base" in args:
    i = args.index("--base"); base = args[i + 1]; del args[i:i + 2]
# --map file.json: {local media file name: original Shopify file name} (files.source_url), so a
# self-hosted image is compared by the file it was imported from
imgmap = {}
if "--map" in args:
    i = args.index("--map"); imgmap = json.load(open(args[i + 1], encoding="utf8")); del args[i:i + 2]
live_all = json.load(open("data-import/live-scrape/live-jsonld.json", encoding="utf8"))
SKIP = ("/search", "/agents.md")  # no /search route yet

def norm(v, key=""):
    if isinstance(v, dict):
        return {k: norm(x, k) for k, x in v.items()}
    if isinstance(v, list):
        return [norm(x, key) for x in v]
    if isinstance(v, str):
        if re.search(r"/(cdn/shop/(files|articles|products|collections)|media)/", v):
            name = re.sub(r"[?#].*$", "", v).rsplit("/", 1)[-1]
            return "IMG:" + re.sub(r"\d{10,}", "<ID>", imgmap.get(name, name))  # capture masks long digit runs
        v = re.sub(r"(#offer-|\?variant=)(<ID>|\d+)", r"\1<ID>", v)
        v = re.sub(r"\d{10,}", "<ID>", v)  # the capture masks digit runs of 10+
        if key == "sku" and (v == "<ID>" or v.isdigit()):
            return "<ID>"
        if key == "priceValidUntil":
            return "<DATE>"
    if key == "sku" and isinstance(v, int):
        return "<ID>"
    if isinstance(v, float) and v.is_integer():
        return int(v)
    return v

def diff(a, b, path, out):
    if isinstance(a, dict) and isinstance(b, dict):
        for k in a.keys() | b.keys():
            if k not in b: out.append(f"{path}.{k}: missing locally (live={json.dumps(a[k], ensure_ascii=False)[:100]})")
            elif k not in a: out.append(f"{path}.{k}: only local ({json.dumps(b[k], ensure_ascii=False)[:100]})")
            else: diff(a[k], b[k], f"{path}.{k}", out)
    elif isinstance(a, list) and isinstance(b, list):
        if len(a) != len(b): out.append(f"{path}: {len(a)} items live vs {len(b)} local")
        for i, (x, y) in enumerate(zip(a, b)): diff(x, y, f"{path}[{i}]", out)
    elif a != b:
        out.append(f"{path}: live={json.dumps(a, ensure_ascii=False)[:160]} local={json.dumps(b, ensure_ascii=False)[:160]}")

urls = [u for u in live_all if not u.startswith(SKIP) and (not args or any(u.startswith(p) for p in args))]
bad = 0
for u in sorted(urls):
    live = [norm(json.loads(re.sub(r'(:\s*)<ID>(\s*[,}\]])', r'\1"<ID>"\2', t))) for t in live_all[u]]
    html = urllib.request.urlopen(base + u, timeout=180).read().decode("utf8")
    local = [norm(json.loads(s.string)) for s in BeautifulSoup(html, "lxml").select('script[type="application/ld+json"]')]
    out = []
    diff(live, local, "", out)
    print(f"{u}: {'OK' if not out else f'{len(out)} differences'}")
    if out:
        bad += 1
        for o in out[: (40 if verbose else 5)]: print("   ", o)
print(f"\n{len(urls) - bad}/{len(urls)} match")
