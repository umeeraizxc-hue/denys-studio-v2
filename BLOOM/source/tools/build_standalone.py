"""Build autonomous single-file BLOOM/OPEN_BLOOM.html from Vite dist/ output."""
import base64
import json
import re
import sys
from pathlib import Path

SRC = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parents[1]
OUT = Path(sys.argv[2]) if len(sys.argv) > 2 else SRC.parent / "OPEN_BLOOM.html"
DIST = SRC / "dist"

html = (DIST / "index.html").read_text(encoding="utf-8")
css_files = sorted((DIST / "assets").glob("*.css"))
js_files = sorted((DIST / "assets").glob("*.js"))
assert len(css_files) == 1 and len(js_files) == 1, f"Expected 1 css & 1 js, got {css_files}, {js_files}"

css_code = css_files[0].read_text(encoding="utf-8")
js_code = js_files[0].read_text(encoding="utf-8")

fav_bytes = (SRC / "public" / "favicon.svg").read_bytes()
fav_uri = "data:image/svg+xml;base64," + base64.b64encode(fav_bytes).decode("ascii")
html = html.replace('href="/favicon.svg"', f'href="{fav_uri}"')

asset_map = {}
for img_path in sorted((SRC / "public" / "images").glob("*.webp")):
    b64 = base64.b64encode(img_path.read_bytes()).decode("ascii")
    asset_map[f"/images/{img_path.name}"] = f"data:image/webp;base64,{b64}"

assert len(asset_map) == 14, f"Expected 14 WebP images, got {len(asset_map)}"

html = re.sub(r'\s*<script[^>]*src="/assets/[^"]+"[^>]*></script>', "", html)
html = re.sub(r'\s*<link[^>]*href="/assets/[^"]+"[^>]*>', "", html)

html = html.replace("</head>", f"    <style>{css_code}</style>\n  </head>")
assets_script = f"<script>window.__BLOOM_INLINE_ASSETS={json.dumps(asset_map, separators=(',', ':'))};</script>"
safe_js = js_code.replace("</script", "<\\/script")
bundle_script = f'<script>(function(){{"use strict";\n{safe_js}\n}})();</script>'
html = html.replace("</body>", f"    {assets_script}\n    {bundle_script}\n  </body>")

OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(html, encoding="utf-8")
size_mb = OUT.stat().st_size / (1024 * 1024)
print(f"Built {OUT}: {OUT.stat().st_size:,} bytes ({size_mb:.2f} MB), {len(asset_map)} deduplicated WebP images")
