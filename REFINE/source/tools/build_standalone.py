"""Build a fully offline HTML file with Python's standard library only."""
import base64, re, sys
from pathlib import Path

root = Path(sys.argv[1] if len(sys.argv) > 1 else '.')
out = Path(sys.argv[2] if len(sys.argv) > 2 else 'REFINE_DETAILING.html')

html = (root / 'index.html').read_text(encoding='utf-8')
css = (root / 'styles.css').read_text(encoding='utf-8')
data = (root / 'data.js').read_text(encoding='utf-8')
app = (root / 'app.js').read_text(encoding='utf-8')

html = html.replace('<link rel="stylesheet" href="styles.css">', '<style>' + css + '</style>')
html = re.sub(r'\s*<script src="(?:data|app)\.js" defer></script>', '', html)
html = html.replace('</body>', '<script>' + data + '</script>\n<script>' + app + '</script>\n</body>')

# Strip any hosting widget injection if ever present
html = re.sub(r'<script[^>]*>[^<]*mountAutoSiteWidget[\s\S]*?</script>', '', html)

for asset in sorted((root / 'assets').iterdir()):
    if asset.suffix not in ['.webp', '.svg', '.ttf', '.woff2']:
        continue
    mime = {'.ttf': 'font/ttf', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.webp': 'image/webp'}[asset.suffix]
    uri = 'data:' + mime + ';base64,' + base64.b64encode(asset.read_bytes()).decode('ascii')
    html = html.replace('assets/' + asset.name, uri)

assert 'mountAutoSiteWidget' not in html, 'Forbidden hosting widget found in standalone HTML'
assert '/_sites/' not in html, 'Forbidden /_sites/ dependency found in standalone HTML'

out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(html, encoding='utf-8')
print(out, out.stat().st_size)
