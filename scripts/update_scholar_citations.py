#!/usr/bin/env python3
"""Update the Google Scholar citation count used by the homepage badge.

Writes _data/gs_data_shieldsio.json in shields.io "endpoint" format:
    {"schemaVersion": 1, "label": "citations", "message": "<count>"}

Modelled on assets/get_scholar_github.py in github.com/w-r-s/w-r-s.github.io,
but standard-library only and limited to this site's own Scholar profile.

Sources, in order:
  1. SerpApi (google_scholar_author) when the SERPAPI_KEY env var is set;
  2. otherwise the public Scholar profile page.

The file is only replaced when a valid, non-negative integer was retrieved
and it differs from the stored value. Any failure leaves the last good count
in place and exits with status 1, so the caller can report it.
"""

import json
import os
import re
import sys
import urllib.parse
import urllib.request
from pathlib import Path

SCHOLAR_ID = os.environ.get("SCHOLAR_ID", "8MsC-v0AAAAJ")
OUTPUT = Path(__file__).resolve().parent.parent / "_data" / "gs_data_shieldsio.json"
TIMEOUT = 30
USER_AGENT = ("Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 "
              "(KHTML, like Gecko) Chrome/130.0 Safari/537.36")


def fetch(url):
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT, "Accept-Language": "en"})
    with urllib.request.urlopen(request, timeout=TIMEOUT) as response:
        return response.read().decode("utf-8", "replace")


def from_serpapi(key):
    query = urllib.parse.urlencode({"engine": "google_scholar_author", "author_id": SCHOLAR_ID, "api_key": key})
    data = json.loads(fetch("https://serpapi.com/search.json?" + query))
    table = data.get("cited_by", {}).get("table", [])
    return table[0].get("citations", {}).get("all") if table else None


def from_profile_page():
    page = fetch(f"https://scholar.google.com/citations?user={SCHOLAR_ID}&hl=en")
    # The stats table lists Citations (All, Since), h-index, i10-index;
    # the first cell is total citations.
    cells = re.findall(r'class="gsc_rsb_std">(\d+)<', page)
    if not cells:
        raise RuntimeError("citation table not found (blocked or page layout changed)")
    return cells[0]


def valid_count(value):
    try:
        count = int(str(value).replace(",", ""))
    except (TypeError, ValueError):
        return None
    return count if count >= 0 else None


def main():
    key = os.environ.get("SERPAPI_KEY")
    try:
        raw = from_serpapi(key) if key else from_profile_page()
    except Exception as exc:  # network errors, HTTP 429, JSON errors, ...
        print(f"::warning::Scholar update failed, keeping the stored count: {exc}")
        return 1
    count = valid_count(raw)
    if count is None:
        print(f"::warning::Scholar returned no valid citation count ({raw!r}); keeping the stored count")
        return 1

    new = {"schemaVersion": 1, "label": "citations", "message": str(count)}
    try:
        old = json.loads(OUTPUT.read_text())
    except (OSError, ValueError):
        old = None
    if old == new:
        print(f"Citation count unchanged ({count}); nothing to write")
        return 0

    tmp = OUTPUT.with_suffix(".json.tmp")
    tmp.write_text(json.dumps(new) + "\n")
    tmp.replace(OUTPUT)  # atomic: never leave a half-written file
    print(f"Citation count updated: {old and old.get('message')} -> {count}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
