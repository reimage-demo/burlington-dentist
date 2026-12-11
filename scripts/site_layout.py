"""Map editable HTML filenames to their published URLs."""
import json
import posixpath
import re
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
ROUTES = json.loads((ROOT / 'scripts/page-routes.json').read_text())
PRIMARY = {'/':'index.html', '/about-us/':'about.html', '/services/':'services.html',
           '/contact-us/':'contact.html', '/bethaney-b-brenner-dmd/':'doctor.html',
           '/about-us/new-patients/':'new-patients.html', '/request-appointment/':'appointments.html',
           '/privacy-policy/':'privacy.html', '/terms-conditions/':'terms.html'}
FILES = {r['path']:PRIMARY.get(r['path'], 'pages/' + r['path'].strip('/') + '.html') for r in ROUTES}
URLS = {filename:path for path,filename in FILES.items()}
assert len(URLS) == len(FILES)
ATTR = re.compile(r'(\b(?:href|src)=")([^"]+)(")')


def translate(html, route, publishing=False, base_path=""):
    parent = posixpath.dirname(FILES[route]) or '.'

    def replace(match):
        prefix, value, suffix = match.groups()
        link = urlsplit(value)
        if link.scheme or link.netloc or not link.path:
            return match.group()
        if publishing:
            filename = posixpath.normpath(posixpath.join(parent, link.path))
            target = URLS.get(filename, '/' + filename.lstrip('/') + ('/' if link.path.endswith('/') else ''))
            if base_path:
                path = base_path + target
            else:
                path = posixpath.relpath(target, route)
                if target.endswith('/'):
                    path += '/'
        else:
            if not link.path.startswith('/'):
                return match.group()
            filename = FILES.get(link.path, link.path.lstrip('/'))
            path = posixpath.relpath(filename, parent)
        return prefix + path + value[len(link.path):] + suffix

    return ATTR.sub(replace, html)
