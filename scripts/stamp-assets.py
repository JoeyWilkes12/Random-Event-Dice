#!/usr/bin/env python3
"""Stamp each local script and stylesheet in index.html with a hash of its content.

GitHub Pages lets browsers cache files for 10 minutes, so a new page could
otherwise run with an old script. Run after changing any .js or .css file.
With --check, change nothing and exit 1 if a stamp is out of date.
"""
import hashlib
import re
import sys
from pathlib import Path

root = Path(__file__).resolve().parent.parent
page = root / "index.html"


def stamp(match):
    name = match[2]
    digest = hashlib.sha256((root / name).read_bytes()).hexdigest()[:10]
    return f'{match[1]}="{name}?v={digest}"'


old = page.read_text(encoding="utf-8")
new = re.sub(r'\b(src|href)="([\w.-]+\.(?:js|css))(?:\?v=\w+)?"', stamp, old)
if new == old:
    print("Asset versions are current")
elif "--check" in sys.argv:
    sys.exit("Asset versions are out of date: run python3 scripts/stamp-assets.py")
else:
    page.write_text(new, encoding="utf-8")
    print("Updated asset versions in index.html")
