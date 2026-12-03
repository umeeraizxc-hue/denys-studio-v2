#!/usr/bin/env python3
import base64, mimetypes, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parents[1]
OUT = ROOT.parent / "OPEN_AURELIA.html"
html = (ROOT / "index.html").read_text(encoding="utf-8")

def inline_asset(match):
    rel = match.group(1)
    p = ROOT / rel
    if not p.exists():
        return match.group(0)
    mime = mimetypes.guess_type(p.name)[0] or "image/webp"
    b64 = base64.b64encode(p.read_bytes()).decode("ascii")
    return f"data:{mime};base64,{b64}"

bundled = re.sub(r'(assets/[a-zA-Z0-9_.-]+)', inline_asset, html)
OUT.write_text(bundled, encoding="utf-8")
print(f"Built {OUT} ({OUT.stat().st_size // 1024} KB)")
