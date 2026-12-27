#!/usr/bin/env python3
"""Refresh chart-rank.json from Reason.fm's Apple Podcasts chart page.

The homepage badge and the Reason.fm destination page must show the same
rank. Transient HTTP, network, or parse failures leave a valid
chart-rank.json unchanged.
"""
from __future__ import annotations

import datetime
import html
import json
import re
import sys
import urllib.error
import urllib.request
from pathlib import Path

SOURCE_URL = "https://reason.fm/podcast/the-kyle-seraphin-show/"
CHART_FILE = Path("chart-rank.json")
USER_AGENT = "KyleSeraphinSite/1.0"
TIMEOUT = 30

CHART_HEADING_RE = re.compile(r"<h2>\s*Chart positions\s*</h2>", re.I)
NEXT_HEADING_RE = re.compile(r"<h2[\s>]", re.I)
RANK_TABLE_RE = re.compile(r'<div class="rank-table">', re.I)
RANK_ROW_RE = re.compile(r'<div class="rank-row">(.*?)</div>', re.S)
POS_RE = re.compile(r'<span class="pos">#(\d+)</span>')
CAT_RE = re.compile(r'<a class="catn"[^>]*>(.*?)</a>', re.S)
RANK_PILL_RE = re.compile(
    r'<a class="rankpill([^"]*)"[^>]*>\s*'
    r'<span class="num">#(\d+)</span>\s*'
    r'<span class="cat">(.*?)<br>',
    re.S,
)
DATE_RE = re.compile(
    r"Apple Podcasts chart \(US,\s*([A-Za-z]{3,9}\s+\d{1,2},\s+\d{4})\)",
    re.I,
)


def load_old():
    try:
        return json.loads(CHART_FILE.read_text())
    except Exception:
        return None


def keep_old(reason):
    print(f"{reason}; keeping old file")
    return 0


def fetch_html(url=SOURCE_URL):
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=TIMEOUT) as resp:
        status = getattr(resp, "status", None) or resp.getcode()
        if status != 200:
            raise urllib.error.HTTPError(url, status, f"HTTP {status}", resp.headers, None)
        charset = resp.headers.get_content_charset() or "utf-8"
        return resp.read().decode(charset, errors="replace")


def clean_text(value):
    return html.unescape(re.sub(r"<[^>]+>", "", value)).strip()


def parse_date(page_html):
    match = DATE_RE.search(page_html)
    if not match:
        return datetime.date.today().isoformat()
    raw = match.group(1)
    for fmt in ("%b %d, %Y", "%B %d, %Y"):
        try:
            return datetime.datetime.strptime(raw, fmt).date().isoformat()
        except ValueError:
            continue
    return datetime.date.today().isoformat()


def chart_section(page_html):
    heading = CHART_HEADING_RE.search(page_html)
    if not heading:
        return None
    rest = page_html[heading.end() :]
    nxt = NEXT_HEADING_RE.search(rest)
    return rest[: nxt.start()] if nxt else rest


def parse_chart_rows(page_html):
    section = chart_section(page_html)
    if section is None or not RANK_TABLE_RE.search(section):
        return None
    rows = []
    for block in RANK_ROW_RE.findall(section):
        pos = POS_RE.search(block)
        cat = CAT_RE.search(block)
        if not pos or not cat:
            continue
        name = clean_text(cat.group(1))
        if name:
            rows.append((int(pos.group(1)), name))
    return rows


def parse_header_pills(page_html):
    pills = []
    top_category = None
    for classes, rank, category in RANK_PILL_RE.findall(page_html):
        name = clean_text(category)
        if not name:
            continue
        pills.append((int(rank), name))
        if "top" in classes.split() and top_category is None:
            top_category = name
    return pills, top_category


def pick_best(rows, top_category=None):
    def sort_key(row):
        rank, category = row
        prefer_top = 0 if top_category and category == top_category else 1
        prefer_specific = 0 if category != "All Podcasts" else 1
        return (rank, prefer_top, prefer_specific, category)

    return min(rows, key=sort_key)


def parse_rank(page_html):
    rows = parse_chart_rows(page_html)
    pills, top_category = parse_header_pills(page_html)
    if rows is None and not pills:
        raise ValueError("chart markup not found")
    candidates = rows if rows else pills
    if not candidates:
        return None
    rank, category = pick_best(candidates, top_category)
    return {
        "rank": rank,
        "category": category,
        "country": "US",
        "platform": "Apple Podcasts",
        "date": parse_date(page_html),
    }


def write_if_changed(data, old):
    comparable_keys = ("rank", "category", "country", "platform", "date")
    if old and all(old.get(key) == data.get(key) for key in comparable_keys):
        print("no change:", data)
        return
    CHART_FILE.write_text(json.dumps(data, indent=2) + "\n")
    print("updated:", data)


def main():
    old = load_old()
    try:
        page_html = fetch_html()
    except Exception as exc:
        return keep_old(f"reason.fm fetch failed ({exc})")

    try:
        data = parse_rank(page_html)
    except Exception as exc:
        return keep_old(f"reason.fm parse failed ({exc})")

    if data is None:
        # Chart section loaded, but the show is not on any US Apple chart today.
        data = {
            "rank": None,
            "category": (old or {}).get("category") or "News Commentary",
            "country": "US",
            "platform": "Apple Podcasts",
            "date": parse_date(page_html),
        }

    write_if_changed(data, old)
    return 0


if __name__ == "__main__":
    sys.exit(main())
