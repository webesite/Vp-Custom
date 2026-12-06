"""Compares the local render of live URLs with the live capture in data-import/live-scrape/raw/html/.
For every template section (id="shopify-section-template--…__<key>") it compares the visible text
and the number of links/images, and reports differences.
Usage: python scripts/compare-render.py [--base http://localhost:3100] [-v] pages/contact blogs/news ...
       python scripts/compare-render.py all-pages | all-blog
"""
import sys, re, json, difflib, urllib.request, urllib.error, os
if os.environ.get("SITE_UNLOCK"):  # storefront lock (SITE_LOCK_PASSWORD) cookie
    _o = urllib.request.build_opener(); _o.addheaders = [("Cookie", "vp_site_unlock=" + os.environ["SITE_UNLOCK"])]
    urllib.request.install_opener(_o)
from bs4 import BeautifulSoup, Comment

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


def unstream(s):
    """Apply React streaming swaps: <template id="B:n"> (Suspense fallback slot) gets the content
    streamed later in <div hidden id="S:n">, as the browser does with $RC("B:n", "S:n")."""
    for _ in range(50):
        chunks = s.select('div[hidden][id^="S:"]')
        done = False
        for d in chunks:
            n = d["id"][2:]
            t = s.find("template", id="B:" + n)  # $RC: Suspense boundary (fallback follows the template)
            seg = t is None
            if seg:
                t = s.find("template", id="P:" + n)  # $RS: plain segment placeholder
            if t is None:
                continue
            if not seg:
                # drop the fallback that follows the template up to the boundary end marker
                nxt = t.next_sibling
                while nxt is not None and not (isinstance(nxt, Comment) and nxt.strip() == "/$"):
                    cur, nxt = nxt, nxt.next_sibling
                    cur.extract()
            for child in list(d.contents):
                t.insert_before(child.extract())
            t.decompose(); d.decompose(); done = True
            break
        if not done:
            break
    return s


def sections(html):
    s = unstream(BeautifulSoup(html, "lxml"))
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
