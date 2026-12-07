#!/usr/bin/env python3
"""Self-host the two webfonts so the site renders identically offline.

Writes assets/fonts/*.woff2 and assets/css/fonts.css (@font-face only).
"""
import re
import pathlib
import urllib.request
import hashlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
FONTS = ROOT / "assets" / "fonts"
CSS_OUT = ROOT / "assets" / "css" / "fonts.css"

UA = ("Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/124.0 Safari/537.36")

URLS = [
    # display serif with optical-size + soft/wonk axes
    ("https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,300..700;1,9..144,300..700&display=swap",
     "Fraunces"),
    # body sans
    ("https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap",
     "Inter"),
    ("https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500&display=swap",
     "JetBrains Mono"),
]


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=25) as r:
        return r.read().decode("utf-8")


def main():
    FONTS.mkdir(parents=True, exist_ok=True)
    blocks = []
    for url, family in URLS:
        css = fetch(url)
        blocks.append(f"/* {family} — self-hosted */")
        for m in re.finditer(r"@font-face\s*\{[^}]*\}", css):
            block = m.group(0)
            for u in re.findall(r"url\((https://[^)]+\.woff2)\)", block):
                name = hashlib.sha1(u.encode()).hexdigest()[:16] + ".woff2"
                dest = FONTS / name
                if not dest.exists():
                    data = urllib.request.urlopen(
                        urllib.request.Request(u, headers={"User-Agent": UA}), timeout=30).read()
                    dest.write_bytes(data)
                block = block.replace(u, f"../fonts/{name}")
            blocks.append(block)
    CSS_OUT.write_text("\n".join(blocks) + "\n")
    print(f"wrote {CSS_OUT} with {len(blocks) // 2} faces, "
          f"{len(list(FONTS.glob('*.woff2')))} files")


if __name__ == "__main__":
    main()
