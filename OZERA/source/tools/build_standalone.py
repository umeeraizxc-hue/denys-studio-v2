#!/usr/bin/env python3
"""Build a fully autonomous single-file OPEN_OZERA.html using Python's standard library only."""
import base64
import hashlib
import json
import re
import sys
from pathlib import Path

PLACEHOLDER_GIF = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'


def build():
    default_root = Path(__file__).resolve().parent.parent
    root = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else default_root
    out = Path(sys.argv[2]).resolve() if len(sys.argv) > 2 else (root.parent / 'OPEN_OZERA.html')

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
    webp_hashes = set()
    assets_dir = root / 'assets'
    for asset in sorted(assets_dir.iterdir()):
        if asset.suffix not in mime_map:
            continue
        raw_bytes = asset.read_bytes()
        if asset.suffix == '.webp':
            digest = hashlib.sha256(raw_bytes).hexdigest()
            assert digest not in webp_hashes, f'Duplicate WebP SHA-256 detected: {asset.name}'
            webp_hashes.add(digest)
        mime = mime_map[asset.suffix]
        b64 = base64.b64encode(raw_bytes).decode('ascii')
        asset_registry[f'assets/{asset.name}'] = f'data:{mime};base64,{b64}'

    assert len(webp_hashes) >= 13, f'Expected >= 13 unique WebP assets, got {len(webp_hashes)}'

    # Inline favicon directly in <head>
    if 'assets/favicon.svg' in asset_registry:
        html = html.replace('href="assets/favicon.svg"', f'href="{asset_registry["assets/favicon.svg"]}"')

    # Hydrate static <img src="assets/..."> synchronously from deduplicated window.OZERA_ASSETS
    html = re.sub(
        r'src="(assets/[^"]+)"',
        rf'src="{PLACEHOLDER_GIF}" data-ozera-src="\1"',
        html,
    )

    html = html.replace('<link rel="stylesheet" href="styles.css">', f'<style>\n{css}\n</style>')
    html = re.sub(r'\s*<script src="(?:data|app)\.js" defer></script>', '', html)

    assets_json = json.dumps(asset_registry, ensure_ascii=False)
    bootstrap_js = (
        f'window.OZERA_ASSETS = {assets_json};\n'
        'document.querySelectorAll("[data-ozera-src]").forEach(function(el){\n'
        '  var k = el.getAttribute("data-ozera-src");\n'
        '  if (k && window.OZERA_ASSETS[k]) el.src = window.OZERA_ASSETS[k];\n'
        '});'
    )

    html = html.replace(
        '</body>',
        f'<script>\n{bootstrap_js}\n</script>\n<script>\n{data_js}\n</script>\n<script>\n{app_js}\n</script>\n</body>',
    )

    # Sanity & uniqueness assertions
    assert not re.search(r'(?<![\w-])(?:src|href)="assets/', html), (
        'Unresolved local src/href assets/ reference left in OPEN_OZERA.html!'
    )
    for forbidden in [
        'Cormorant',
        'Playfair',
        'Forum',
        'Spectral',
        'Unbounded',
        '999px',
        'break-all',
        'overflow-wrap: anywhere',
        'font-style: italic',
        '#F6F2EA',
        '#FAF7F2',
        '#2B1626',
        '#1E1B18',
        'mountAutoSiteWidget',
        'unsplash.com',
        'picsum.photos',
    ]:
        assert forbidden.lower() not in html.lower(), f'Forbidden token found: {forbidden}'

    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(html, encoding='utf-8')

    size_bytes = out.stat().st_size
    size_mb = size_bytes / (1024 * 1024)
    print(f'Built {out} -> {size_bytes:,} bytes ({size_mb:.2f} MB), {len(webp_hashes)} unique WebP images')


if __name__ == '__main__':
    build()
