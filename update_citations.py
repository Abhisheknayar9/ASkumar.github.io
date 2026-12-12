"""Reads the citation count from a public Google Scholar profile and saves it to citations.json.
If Scholar blocks the request, the previous number is kept."""
import json, re, sys, datetime, urllib.request
USER = "Qb6TmysAAAAJ"
url = f"https://scholar.google.com/citations?user={USER}&hl=en"
req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/124 Safari/537.36", "Accept-Language": "en"})
try:
    html = urllib.request.urlopen(req, timeout=30).read().decode("utf-8", "ignore")
    m = re.search(r'gsc_rsb_std">(\d+)', html)   # first number in the table is "All" citations
    if not m: raise ValueError("count not found (Scholar may have shown a CAPTCHA)")
    data = {"citations": int(m.group(1)), "updated": datetime.date.today().isoformat()}
    json.dump(data, open("citations.json", "w")); print(data)
except Exception as e:
    print("Kept previous value:", e); sys.exit(0)
