#!/usr/bin/env python3
"""Build a fully self-contained, deduplicated OPEN_KORA.html with Python's standard library only."""
import base64
import json
import re
import sys
from pathlib import Path

PLACEHOLDER_GIF = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'


def build():
    default_root = Path(__file__).resolve().parent.parent
    root = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else default_root
    out = Path(sys.argv[2]).resolve() if len(sys.argv) > 2 else (root.parent / 'OPEN_KORA.html')

    html = (root / 'index.html').read_text(encoding='utf-8')
    css = (root / 'styles.css').read_text(encoding='utf-8')
    data_js = (root / 'data.js').read_text(encoding='utf-8')
    app_js = (root / 'app.js').read_text(encoding='utf-8')

    mime_map = {
        '.webp': 'image/webp',
        '.svg': 'image/svg+xml',
        '.woff2': 'font/woff2',
        '.ttf': 'font/ttf',
    }

    asset_registry = {}
    assets_dir = root / 'assets'
    for asset in sorted(assets_dir.iterdir()):
        if asset.suffix not in mime_map:
            continue
        mime = mime_map[asset.suffix]
        b64 = base64.b64encode(asset.read_bytes()).decode('ascii')
        asset_registry[f'assets/{asset.name}'] = f'data:{mime};base64,{b64}'

    # Inline favicon directly in <head>
    if 'assets/favicon.svg' in asset_registry:
        html = html.replace('href="assets/favicon.svg"', f'href="{asset_registry["assets/favicon.svg"]}"')

    # Convert static <img src="assets/..."> in HTML to deduplicated data-kora-src hydrated synchronously
    html = re.sub(
        r'src="(assets/[^"]+)"',
        rf'src="{PLACEHOLDER_GIF}" data-kora-src="\1"',
        html,
    )

    html = html.replace('<link rel="stylesheet" href="styles.css">', f'<style>\n{css}\n</style>')
    html = re.sub(r'\s*<script src="(?:data|app)\.js" defer></script>', '', html)

    assets_json = json.dumps(asset_registry, ensure_ascii=False)
    bootstrap_js = (
        f'window.KORA_ASSETS = {assets_json};\n'
        'document.querySelectorAll("[data-kora-src]").forEach(function(el){\n'
        '  var k = el.getAttribute("data-kora-src");\n'
        '  if (k && window.KORA_ASSETS[k]) el.src = window.KORA_ASSETS[k];\n'
        '});'
    )

    html = html.replace(
        '</body>',
        f'<script>\n{bootstrap_js}\n</script>\n<script>\n{data_js}\n</script>\n<script>\n{app_js}\n</script>\n</body>',
    )

    # Sanity & uniqueness assertions
    assert not re.search(r'(?<![\w-])(?:src|href)="assets/', html), (
        'Unresolved local src/href assets/ reference left in standalone HTML!'
    )
    for forbidden in [
        'Cormorant Garamond',
        'Playfair Display',
        'Plus Jakarta Sans',
        'Manrope',
        '#F6F2EA',
        '#FAF7F2',
        '#2B1626',
        '#141617',
        'unsplash.com',
        'picsum.photos',
    ]:
        assert forbidden.lower() not in html.lower(), f'Forbidden token found: {forbidden}'

    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(html, encoding='utf-8')

    size_bytes = out.stat().st_size
    size_mb = size_bytes / (1024 * 1024)
    assert size_mb <= 5.0, f'OPEN_KORA.html exceeds 5.0 MB limit: {size_mb:.2f} MB'
    print(f'Built {out} -> {size_bytes:,} bytes ({size_mb:.2f} MB)')


if __name__ == '__main__':
    build()
