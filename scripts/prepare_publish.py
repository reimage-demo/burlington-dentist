"""Stage public site files for the Sites publisher. Run from any directory."""
from site_layout import FILES, translate
from footer import page_with_footer, shared_footer
import argparse
import hashlib
import re
import shutil
from pathlib import Path
from tempfile import TemporaryDirectory

root = Path(__file__).resolve().parents[1]

parser = argparse.ArgumentParser()
parser.add_argument('--base-path', default='', help='URL prefix for project hosting, such as /burlington-dentist')
base_path = parser.parse_args().base_path.rstrip('/')
# Returning visitors must receive the stylesheet and script versions for this HTML.
public_assets = [*root.glob("*.css"), *root.glob("*.js")]
versions = {asset.name: hashlib.sha256(asset.read_bytes()).hexdigest()[:12] for asset in public_assets}
asset_ref = re.compile(r'(\b(?:href|src)=")((?:[^":?#]+/)?([^"/?#]+\.(?:css|js)))(?:\?v=[^"]*)?"')

def version_assets(html):
    def replace(match):
        prefix, path, name = match.groups()
        return f'{prefix}{path}?v={versions[name]}"' if name in versions else match[0]
    return asset_ref.sub(replace, html)

with TemporaryDirectory(dir=root) as folder:
    stage = Path(folder)
    footer = shared_footer()
    for route in FILES:
        page = Path(route.strip("/")) / "index.html"
        (stage / page).parent.mkdir(parents=True, exist_ok=True)
        html = translate(page_with_footer(route, footer), route, publishing=True, base_path=base_path)
        (stage / page).write_text(version_assets(html))
    for public_file in [*public_assets, root / "robots.txt", root / "sitemap.xml"]:
        shutil.copy2(public_file, stage)
    shutil.copytree(root / "assets", stage / "assets")
    output = root / "dist"
    if output.exists():
        shutil.rmtree(output)
    stage.rename(output)
