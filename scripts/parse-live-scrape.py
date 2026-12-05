"""Turns the raw live capture (data-import/live-scrape/raw/) into data-import/live-scrape/live-scrape.json.

Sources, all read from the public live site vappods.ae in a browser session:
  raw/json/collections_<h>.json           Shopify /collections/<h>.json (title, description HTML, published_at, image)
  raw/json/collections_<h>_products.json  /collections/<h>/products.json - only the product handles (in order) are used
  raw/json/pages_<h>.json                 /pages/<h>.json (title, body HTML, published_at)
  raw/blogs_news.atom                     /blogs/news.atom - original article body HTML, author, dates
  raw/html/*.html                         rendered pages (scripts/styles removed) - SEO <title>/meta description,
                                          article cover image, "Shop the Article" products, section layout
Nothing is rewritten: values are copied as the live site serves them.
Usage: python scripts/parse-live-scrape.py
"""
import json, re, os, glob, sys
from bs4 import BeautifulSoup

ROOT = os.path.join("data-import", "live-scrape")
RAW = os.path.join(ROOT, "raw")
sitemap = json.load(open(os.path.join(ROOT, "sitemaps", "live-sitemap.json"), encoding="utf8"))


def load_theme_json(p):
    s = open(p, encoding="utf8").read()
    return json.loads(re.sub(r"^\s*/\*.*?\*/", "", s, flags=re.S))


def html(name):
    return BeautifulSoup(open(os.path.join(RAW, "html", name + ".html"), encoding="utf8").read(), "lxml")


def seo(s):
    t = s.title.get_text().strip() if s.title else None
    m = s.find("meta", attrs={"name": "description"})
    return t, (m.get("content").strip() if m and m.get("content") else None)


def section_keys(s):
    return [re.sub(r"^shopify-section-template--\d+__", "", e["id"]) for e in s.select('[id^="shopify-section-template--"]')]


def template_for(kind, keys):
    """Finds the theme template (suffix) whose enabled section order equals the live page's."""
    hits = []
    for p in glob.glob(os.path.join("theme-snapshot", "templates", f"{kind}*.json")):
        t = load_theme_json(p)
        order = [k for k in t.get("order", []) if not t["sections"][k].get("disabled")]
        if order == keys:
            name = os.path.basename(p)[:-5]
            hits.append(name[len(kind) + 1:] if name != kind else "")
    return hits


warnings = []
out = {"source": "https://vappods.ae (public pages, browser session)", "collections": [], "pages": [], "articles": []}

# ---------------------------------------------------------------- collections
assign = load_theme_json(os.path.join("theme-snapshot", "template-assignments.json"))["collections"]
for url in sitemap["collections"]:
    h = url.split("/")[-1]
    c = json.load(open(os.path.join(RAW, "json", f"collections_{h}.json"), encoding="utf8"))["collection"]
    raw_products = open(os.path.join(RAW, "json", f"collections_{h}_products.json"), encoding="utf8").read()
    # top-level product handles, in the order the live collection lists them
    handles = list(dict.fromkeys(re.findall(r'"handle":"([^"]+)"', raw_products)))
    if len(handles) != c.get("products_count", len(handles)):
        warnings.append(f"collection {h}: {len(handles)} handles vs products_count {c.get('products_count')}")
    s = html(f"collections_{h}")
    title_tag, meta = seo(s)
    tpl = template_for("collection", section_keys(s))
    suffix = assign.get(h, tpl[0] if tpl else "")
    if tpl and suffix not in tpl:
        warnings.append(f"collection {h}: assignment '{suffix}' but live layout matches {tpl}")
    out["collections"].append({
        "handle": h, "title": c["title"], "description_html": c.get("description") or "",
        "published_at": c.get("published_at"),
        "image": {"src": c["image"]["src"], "alt": c["image"].get("alt") or ""} if c.get("image") else None,
        "template_suffix": suffix or None, "product_handles": handles,
        "seo_title": title_tag if title_tag and title_tag != c["title"] else None, "seo_description": meta,
    })

# ---------------------------------------------------------------------- pages
for url in sitemap["pages"]:
    h = url.split("/")[-1]
    p = json.load(open(os.path.join(RAW, "json", f"pages_{h}.json"), encoding="utf8"))["page"]
    s = html(f"pages_{h}")
    title_tag, meta = seo(s)
    tpl = template_for("page", section_keys(s))
    if len(tpl) != 1:
        warnings.append(f"page {h}: template match {tpl} for sections {section_keys(s)}")
    out["pages"].append({
        "handle": h, "title": p["title"], "body_html": p.get("body_html") or "", "published_at": p.get("published_at"),
        "template_suffix": (tpl[0] if tpl else None) or None,
        "seo_title": title_tag if title_tag and title_tag != p["title"] else None, "seo_description": meta,
    })

# ------------------------------------------------------------------- articles
atom = BeautifulSoup(open(os.path.join(RAW, "blogs_news.atom"), encoding="utf8").read(), "xml")
entries = {e.find("link")["href"].rstrip("/").split("/")[-1]: e for e in atom.find_all("entry")}
for url in sitemap["articles"]:
    h = url.split("/")[-1]
    e = entries.get(h)
    if e is None:
        warnings.append(f"article {h}: not in atom feed")
        continue
    s = html(f"blogs_news_{h}")
    title_tag, meta = seo(s)
    cover = next((i for i in s.select("img") if "/cdn/shop/articles/" in (i.get("src") or "")), None)
    h2 = s.find(lambda t: t.name == "h2" and "Shop the" in t.get_text())
    sec = h2.find_parent(id=re.compile("shopify-section")) if h2 else None
    related = list(dict.fromkeys(a["href"].split("/products/")[1].split("?")[0] for a in sec.select('a[href^="/products/"]'))) if sec else []
    ld = next((json.loads(j.get_text()) for j in s.select('script[type="application/ld+json"]') if '"BlogPosting"' in j.get_text()), {})
    src = None
    if cover:
        src = "https:" + cover["src"] if cover["src"].startswith("//") else cover["src"]
        src = re.sub(r"[?&]width=\d+", "", src)
    title = e.find("title").get_text().strip()
    out["articles"].append({
        "handle": h, "title": title, "author": e.find("author").get_text().strip(),
        "published_at": e.find("published").get_text().strip(), # the theme prints dateModified in shop time (Asia/Dubai) followed by a literal "Z"
        "modified_at": re.sub(r"Z$", "+04:00", ld["dateModified"]) if ld.get("dateModified") else e.find("updated").get_text().strip(),
        "body_html": e.find("content").get_text(), "excerpt": "", "tags": [],
        "image_src": src, "image_alt": cover.get("alt", "") if cover else "",
        "seo_title": title_tag if title_tag and title_tag != title else None, "seo_description": meta,
        "related_product_handles": related,
    })

out["warnings"] = warnings
json.dump(out, open(os.path.join(ROOT, "live-scrape.json"), "w", encoding="utf8"), ensure_ascii=False, indent=1)
print(f"collections {len(out['collections'])}, pages {len(out['pages'])}, articles {len(out['articles'])}")
for w in warnings:
    print("WARN", w)
