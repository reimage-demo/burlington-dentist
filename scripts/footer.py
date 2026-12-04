"""Render the shared static footer and its directory of public destinations."""
from datetime import date
from html import escape, unescape
import re

from site_layout import FILES, ROOT, ROUTES, translate

DIRECTORY = '/site-directory/'
FOOTER = re.compile(r'<footer class="site-footer">.*?</footer>', re.S)
GROUPS = {
    'practice': 'Practice and patient information',
    'services': 'Dental services',
    'local-care': 'Dental and sleep care by town',
    'dental-guides': 'Dental health guides',
    'sleep-guides': 'Sleep and jaw care guides',
    'archives': 'Blog topics and archives',
    'legal': 'Legal & privacy',
}


def shared_footer():
    template = (ROOT / 'scripts/templates/footer.html').read_text().strip()
    return template.replace('{{year}}', str(date.today().year))


def group_for(route, kind):
    if kind == 'Legal':
        return 'legal'
    if kind.startswith('Archive'):
        return 'archives'
    if kind == 'Local landing':
        return 'local-care'
    if kind in ('Service detail', 'Service hub', 'TMJ specialty'):
        return 'services'
    if kind in ('Education article', 'Blog article', 'Topic guide'):
        if re.search('sleep|apnea|snor|jaw|tmj|tmd|airway|cpap|bedwet|fatigue|breathing|vivos', route):
            return 'sleep-guides'
        return 'dental-guides'
    return 'practice'


def directory_page(footer):
    groups = {key: [] for key in GROUPS}
    for record in ROUTES:
        route = record['path']
        if route == DIRECTORY:
            continue
        doc = (ROOT / FILES[route]).read_text()
        title = re.search(r'<h1\b[^>]*>(.*?)</h1>', doc, re.S)[1]
        label = ' '.join(unescape(re.sub('<[^>]+>', ' ', title)).split())
        if '/page/' in route:
            label += ' — page ' + route.rstrip('/').split('/')[-1]
        if route.startswith(('/tag/', '/category/')):
            label = ('Tagged articles' if route.startswith('/tag/') else 'Category') + ' — ' + label
        groups[group_for(route, record['template'])].append((label, route))
    sections = []
    for key, title in GROUPS.items():
        items = ''.join(f'<li><a href="{url}">{escape(label)}</a></li>' for label, url in sorted(groups[key], key=lambda item: item[0].casefold()))
        sections.append(f'<section><h2 id="{key}">{escape(title)}</h2><ul>{items}</ul></section>')
    home = translate((ROOT / FILES['/']).read_text(), '/', publishing=True)
    header = re.search(r'<header class="site-header">.*?</header>', home, re.S)[0]
    return f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Site directory | The Burlington Dentist</title><link rel="canonical" href="https://theburlingtondentist.com/site-directory/"><link rel="stylesheet" href="/styles.css"><link rel="stylesheet" href="/navigation.css"><link rel="icon" href="/assets/brenner-mark.svg"><script defer src="/navigation.js"></script></head>
<body><a class="skip" href="#main">Skip to content</a>{header}<main id="main" class="section site-directory"><h1>Site directory</h1>{''.join(sections)}</main>{footer}</body></html>'''


def page_with_footer(route, footer):
    if route == DIRECTORY:
        return translate(directory_page(footer), route)
    page = (ROOT / FILES[route]).read_text()
    return FOOTER.sub(lambda _: translate(footer, route), page, count=1)


if __name__ == '__main__':
    footer = shared_footer()
    for route, filename in FILES.items():
        (ROOT / filename).write_text(page_with_footer(route, footer))
