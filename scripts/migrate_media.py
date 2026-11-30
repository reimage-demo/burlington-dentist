"""Localize article imagery using curl, ffprobe and cwebp. Safe to run again."""
import argparse
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor, as_completed
import hashlib
from html.parser import HTMLParser
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
from urllib.parse import urljoin, urlsplit


ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT
MEDIA = Path(os.environ.get("BURLINGTON_MEDIA_OUTPUT", DIST / "assets/media"))
SITE = "https://theburlingtondentist.com/"
IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif", ".svg"}
MIB = 1024 * 1024

# Exact assets recovered from the WordPress media library and its former template provider.
LEGACY_UPLOADS = {
    "/custom/images/tmj_symptoms.jpg": "/wp-content/uploads/2024/08/tmj_symptoms.jpg",
    "/custom/images/emface.jpg": "/wp-content/uploads/2024/09/emface.jpg",
    "/custom/images/emface-beforeafter.jpg": "/wp-content/uploads/2024/09/emface-beforeafter.jpg",
    "/custom/images/exion-beforeafter.jpg": "/wp-content/uploads/2024/09/exion-beforeafter.jpg",
}
# All five surviving 1024px versions of each original UUID have identical pixels.
for prefix, old_version in [
    ("a-a-bright-modern-dental-clinic-821cffa5-5ca0-4ff1-9d6a-3e4ed8341f93", "6-1"),
    ("a-a-bright-and-inviting-dental-83843819-6cef-4bd5-8c3e-582fd74c0e5b", "7-1"),
]:
    old_path = f"/wp-content/uploads/2025/09/{prefix}-{old_version}-1024x384.webp"
    LEGACY_UPLOADS[old_path] = f"/wp-content/uploads/2025/08/{prefix}-1-1-1024x384.webp"


def source_for(url):
    path = urlsplit(url).path
    if path in LEGACY_UPLOADS:
        return urljoin(SITE, LEGACY_UPLOADS[path])
    if path.startswith("/_content/_services/_dental/_images/_updated/"):
        return urljoin("https://thor20.doctorsinternet.com/", path)
    return url



class ArticleImages(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.sources = set()

    def handle_starttag(self, tag, attrs):
        if tag != "img":
            return
        attrs = dict(attrs)
        for key in ("src", "data-src", "data-lazy-src", "data-nectar-img-src"):
            value = attrs.get(key)
            if value:
                self.sources.add(value)


def article_sources(pages):
    aliases = defaultdict(set)
    scanned = 0
    for file in sorted(pages.glob("*.json")):
        try:
            page = json.loads(file.read_text())
        except json.JSONDecodeError:
            continue  # Extraction can still be writing this file.
        parser = ArticleImages()
        parser.feed(page.get("body") or "")
        if isinstance(page.get("hero"), str):
            parser.sources.add(page["hero"])
        for value in parser.sources:
            url = urljoin(SITE, value)
            parts = urlsplit(url)
            if parts.hostname not in {"theburlingtondentist.com", "www.theburlingtondentist.com", "drbethaneybre1.wpenginepowered.com"}:
                continue
            if parts.path.startswith(("/wp-content/uploads/", "/custom/images/", "/_content/_services/_dental/_images/")) and Path(parts.path).suffix.lower() in IMAGE_EXTENSIONS:
                canonical = SITE.rstrip("/") + parts.path
                aliases[canonical].update([value, url, canonical])
        scanned += 1
    return scanned, aliases


def download(url, path):
    subprocess.run([
        "curl", "--silent", "--show-error", "--fail", "--location", "--max-redirs", "4",
        "--proto", "=https", "--connect-timeout", "8", "--max-time", "30", "--retry", "1",
        "--max-filesize", str(12 * MIB), "--referer", SITE, "--output", str(path), url,
    ], check=True, capture_output=True)


def convert(source, target):
    data = source.read_bytes()
    header = data[:2048]
    if header.startswith((b"GIF87a", b"GIF89a")):
        return source, ".gif"
    if header.startswith(b"RIFF") and b"ANIM" in header:
        return source, ".webp"
    if header.startswith(b"\x89PNG") and b"acTL" in data:
        return source, ".png"
    if b"<svg" in header.lower():
        # Keep vector resources linked externally instead of hosting third-party markup.
        raise ValueError("vector")
    cmd = ["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "json", str(source)]
    streams = json.loads(subprocess.check_output(cmd, stderr=subprocess.PIPE))["streams"]
    if not streams:
        raise ValueError("No image stream")
    w, h = streams[0]["width"], streams[0]["height"]
    ratio = min(1, 1280 / max(w, h))
    cmd = ["cwebp", "-quiet", "-q", "80"]
    if ratio < 1:
        cmd.extend(["-resize", str(max(1, round(w * ratio))), str(max(1, round(h * ratio)))])
    cmd.extend([str(source), "-o", str(target)])
    subprocess.run(cmd, check=True, capture_output=True)
    return target, ".webp"


def localize(url):
    if shutil.disk_usage(MEDIA).free < 32 * MIB:
        raise OSError("less than 32 MiB free")
    suffix = Path(urlsplit(url).path).suffix
    with tempfile.TemporaryDirectory(prefix="burlington-image-") as folder:
        src = Path(folder) / ("source" + suffix)
        try:
            download(source_for(url), src)
        except subprocess.CalledProcessError:
            # Some generated WordPress thumbnails have disappeared while the full image remains.
            original = re.sub(r"-\d+x\d+(?=\.[^.]+$)", "", url)
            if original == url:
                raise
            download(original, src)
        converted, ext = convert(src, Path(folder) / "converted.webp")
        digest = hashlib.sha256(converted.read_bytes()).hexdigest()[:24]
        destination = MEDIA / (digest + ext)
        if not destination.exists():
            shutil.copyfile(converted, destination)
        return "/assets/media/" + destination.name


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--pages", type=Path, default=Path("/tmp/burlington-pages"))
    cli.add_argument("--map", type=Path, default=Path("/tmp/burlington-media.json"))
    args = cli.parse_args()
    MEDIA.mkdir(parents=True, exist_ok=True)
    scanned, aliases = article_sources(args.pages)
    existing = json.loads(args.map.read_text()) if args.map.exists() else {}
    mapping = {url: path for url, path in existing.items() if (MEDIA / Path(path).name).is_file()}
    failed = {}
    with ThreadPoolExecutor(max_workers=2) as pool:
        futures = {}
        for url, keys in aliases.items():
            if url in mapping:
                mapping.update(dict.fromkeys(keys, mapping[url]))
            else:
                futures[pool.submit(localize, url)] = url
        for future in as_completed(futures):
            url = futures[future]
            try:
                mapping.update(dict.fromkeys(aliases[url], future.result()))
            except (ValueError, OSError, subprocess.CalledProcessError) as error:
                failed[url] = (getattr(error, "stderr", b"") or str(error).encode()).decode(errors="replace").strip()[:320]
    temp = args.map.with_suffix(".tmp")
    temp.write_text(json.dumps(mapping, sort_keys=True, indent=2) + "\n")
    temp.replace(args.map)
    print(f"Scanned {scanned} pages. Localized {len(aliases)-len(failed)}/{len(aliases)} distinct upload URLs.")
    for url, reason in failed.items():
        print(url, reason)
    return len(failed) > 0


if __name__ == "__main__":
    raise SystemExit(main())
