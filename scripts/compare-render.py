"""Compares the local render of live URLs with the live capture in data-import/live-scrape/raw/html/.
For every template section (id="shopify-section-template--…__<key>") it compares the visible text
and the number of links/images, and reports differences.
Usage: python scripts/compare-render.py [--base http://localhost:3100] [-v] pages/contact blogs/news ...
       python scripts/compare-render.py all-pages | all-blog
"""
import sys, re, json, difflib, urllib.request, urllib.error
from bs4 import BeautifulSoup

args = sys.argv[1:]
base = "http://localhost:3100"
verbose = "-v" in args
args = [a for a in args if a != "-v"]
if "--base" in args:
    i = args.index("--base"); base = args[i + 1]; del args[i:i + 2]
sm = json.load(open("data-import/live-scrape/sitemaps/live-sitemap.json", encoding="utf8"))
urls = []
for a in args:
    if a == "all-pages": urls += sm["pages"]
    elif a == "all-blog": urls += sm["blogs"] + sm["articles"]
    elif a == "all-collections": urls += sm["collections"]
    else: urls.append("/" + a.lstrip("/"))


def sections(html):
    s = BeautifulSoup(html, "lxml")
    out = {}
    for e in s.select('[id^="shopify-section-template--"]'):
        key = re.sub(r"^shopify-section-template--[^_]+(?:_[^_]+)*?__", "", e["id"]).split("__")[-1]
        for x in e.select("script,style,svg,noscript"):
            x.decompose()
        text = re.sub(r"\s+", " ", e.get_text(" ")).strip()
        out[key] = {"text": text, "links": [a.get("href") for a in e.select("a[href]")], "imgs": len(e.select("img"))}
    return out


bad = 0
for u in urls:
    name = re.sub(r"[^a-z0-9._-]+", "_", u.strip("/").lower()) + ".html"
    live = sections(open(f"data-import/live-scrape/raw/html/{name}", encoding="utf8").read())
    try:
        local_html = urllib.request.urlopen(base + u, timeout=180).read().decode("utf8")
    except urllib.error.HTTPError as e:
        print(f"{u}: LOCAL HTTP {e.code}"); bad += 1; continue
    local = sections(local_html)
    issues = []
    for k in live:
        if k not in local:
            issues.append(f"section {k} missing locally"); continue
        lt, ot = live[k]["text"], local[k]["text"]
        # whitespace-only differences are not visible (React separates adjacent text with <!-- -->)
        if re.sub(r"\s+", "", lt) != re.sub(r"\s+", "", ot):
            r = difflib.SequenceMatcher(None, lt, ot).ratio()
            issues.append(f"section {k}: text differs (similarity {r:.3f})")
            if verbose:
                for op in difflib.SequenceMatcher(None, lt, ot, autojunk=False).get_opcodes():
                    if op[0] != "equal" and (lt[op[1]:op[2]] + ot[op[3]:op[4]]).strip():
                        issues.append(f"    {op[0]}: live={lt[op[1]:op[2]][:120]!r} local={ot[op[3]:op[4]][:120]!r}")
        if live[k]["links"] != local[k]["links"]:
            issues.append(f"section {k}: links differ live {len(live[k]['links'])} vs local {len(local[k]['links'])}")
            if verbose:
                issues.append(f"    live-only {sorted(set(live[k]['links']) - set(local[k]['links']))[:6]} local-only {sorted(set(local[k]['links']) - set(live[k]['links']))[:6]}")
        if live[k]["imgs"] != local[k]["imgs"]:
            issues.append(f"section {k}: images live {live[k]['imgs']} vs local {local[k]['imgs']}")
    for k in local:
        if k not in live:
            issues.append(f"section {k} only local")
    print(f"{u}: {'OK' if not issues else ''}")
    for i in issues:
        print("   ", i)
    bad += bool(issues)
print(f"\n{len(urls) - bad}/{len(urls)} match")
