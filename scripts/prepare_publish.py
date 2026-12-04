"""Stage public site files for the Sites publisher. Run from any directory."""
from site_layout import FILES, translate
from footer import page_with_footer, shared_footer
import argparse
import shutil
from pathlib import Path
from tempfile import TemporaryDirectory

root = Path(__file__).resolve().parents[1]

parser = argparse.ArgumentParser()
parser.add_argument('--base-path', default='', help='URL prefix for project hosting, such as /burlington-dentist')
base_path = parser.parse_args().base_path.rstrip('/')
with TemporaryDirectory(dir=root) as folder:
    stage = Path(folder)
    footer = shared_footer()
    for route in FILES:
        page = Path(route.strip("/")) / "index.html"
        (stage / page).parent.mkdir(parents=True, exist_ok=True)
        (stage / page).write_text(translate(page_with_footer(route, footer), route, publishing=True, base_path=base_path))
    for public_file in [*root.glob("*.css"), *root.glob("*.js"), root / "robots.txt", root / "sitemap.xml"]:
        shutil.copy2(public_file, stage)
    shutil.copytree(root / "assets", stage / "assets")
    output = root / "dist"
    if output.exists():
        shutil.rmtree(output)
    stage.rename(output)
