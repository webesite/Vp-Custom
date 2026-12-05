"""Unpacks a browser javascript_tool capture ({captured_at, json:{url:[status,text]}, html:{url:[status,text]}})
into data-import/live-scrape/raw/. Usage: python scripts/unpack-browser-capture.py <tool-result-file>"""
import json, sys, os, re
src = sys.argv[1]
outer = json.load(open(src, encoding="utf8"))
text = outer[0]["text"] if isinstance(outer, list) else outer
if "[cut off here" in text:
    sys.exit("capture was truncated - use a smaller batch")
data, _ = json.JSONDecoder().raw_decode(text.lstrip())
if isinstance(data, str):
    data = json.loads(data)
base = os.path.join("data-import", "live-scrape", "raw")
for kind in ("json", "html"):
    for url, (status, body) in data.get(kind, {}).items():
        name = re.sub(r"[^a-z0-9._-]+", "_", url.strip("/").lower()) or "index"
        ext = ".json" if kind == "json" else ".html"
        if not name.endswith(ext):
            name += ext
        d = os.path.join(base, kind)
        os.makedirs(d, exist_ok=True)
        open(os.path.join(d, name), "w", encoding="utf8").write(body)
        print(status, kind, url, len(body))
