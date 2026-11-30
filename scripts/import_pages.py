"""Extract public editorial content from the practice's WordPress site. Requires bs4 and lxml."""
import hashlib
import json
import re
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urljoin, urlsplit, urlunsplit
from xml.etree import ElementTree
from bs4 import BeautifulSoup, Comment

ORIGIN = 'https://theburlingtondentist.com'
OUTPUT = Path('/tmp/burlington-pages')
OUTPUT.mkdir(exist_ok=True)
XML_NS = {'sm': 'http://www.sitemaps.org/schemas/sitemap/0.9'}
ALLOWED = set('a p h2 h3 h4 h5 h6 ul ol li table thead tbody tr th td blockquote strong b i em br hr img figure figcaption audio video source dl dt dd sub sup time'.split())


def fetch(url):
    return subprocess.check_output(['curl', '-fsSL', '--max-time', '40', '--retry', '2', url], stderr=subprocess.DEVNULL)


def locations(url):
    doc = ElementTree.fromstring(fetch(url))
    return [n.text for n in doc.findall('*/sm:loc', XML_NS)]


def extract(url):
    slug = urlsplit(url).path
    target = OUTPUT / (hashlib.sha256(slug.encode()).hexdigest()[:16]+'.json')
    if target.exists():
        return
    doc = BeautifulSoup(fetch(url), 'lxml')
    canonical = doc.select_one('link[rel=canonical]')
    root = doc.select_one('.main-content') or doc.select_one('main')
    if not root:
        raise ValueError(f'Missing content on {url}')
    if slug == '/':
        return
    title = doc.title.get_text(' ', strip=True) if doc.title else slug
    h1 = doc.select_one('h1')
    heading = h1.get_text(' ', strip=True) if h1 else ''
    heading = heading or title.split(' - ')[0].split(' | ')[0]
    meta = doc.select_one('meta[name=description]')
    robots = doc.select_one('meta[name=robots]')
    hero = root.select_one('.row-bg[data-nectar-img-src]')
    og = doc.select_one('meta[property="og:image"]')
    hero_url = hero['data-nectar-img-src'] if hero else (og.get('content','') if og else '')
    if hero:
        hero.decompose()
    for n in root.select('script, style, noscript, svg, form, #sidebar, #commentform, #respond, .comments-section, .comment-wrap, .screen-reader-text, .ti-reviewer-avatar, .ti-stars'):
        n.decompose()
    for n in root.select('.row-bg[data-nectar-img-src],[data-bg-image]'):
        src = n.get('data-nectar-img-src') or n.get('data-bg-image')
        img = doc.new_tag('img',src=src,alt='');n.replace_with(img)
    for n in root.select('iframe'):
        src=n.get('data-src') or n.get('src','')
        if 'maps/embed' in src:
            label,href='Get directions','https://www.google.com/maps/dir/?api=1&destination=8+Milford+St+Burlington+CT+06013'
        elif re.search('copiadms|letsengage|leadconnector|msgsndr',src):
            label,href='Call the office for assistance','tel:+18606737155'
        else:
            label,href=n.get('title') or 'Open media',src
        a=doc.new_tag('a',href=href);a.string=label;n.replace_with(a)
    for n in root.find_all(string=lambda s:isinstance(s,Comment)):
        n.extract()
    for n in reversed(root.find_all(True)):
        if n.name=='h1':
            if n.get_text(' ',strip=True)==heading:
                n.decompose();continue
            n.name='h2'
        if n.name not in ALLOWED:
            if n.get('id') and re.fullmatch('[A-Za-z][\\w-]*',n['id']):
                anchor=doc.new_tag('span',id=n['id']);n.insert_before(anchor)
            n.unwrap();continue
        attrs={k:n[k] for k in ('id','colspan','rowspan','datetime') if k in n.attrs}
        if n.name=='a':
            src=n.get('href','')
            if src.startswith(('javascript:','data:')) or not src or src=='#':
                n.unwrap();continue
            href=urljoin(url,src)
            if href.startswith('tel:'): href='tel:'+re.sub(r'[^+0-9]','',href[4:])
            if urlsplit(href).scheme not in ('http','https','tel','mailto'):
                n.unwrap();continue
            attrs['href']=href
            if not n.get_text(strip=True) and not n.find('img'):
                label=n.get('aria-label') or n.get('title')
                if label:n.string=label
                else:n.decompose();continue
        elif n.name in ('img','video','audio','source'):
            src=n.get('data-nectar-img-src') or n.get('data-src') or n.get('src','')
            if src and not src.startswith('data:'):
                attrs['src']=urljoin(url,src)
            elif n.name in ('img','source'):
                n.decompose();continue
            if n.name=='img':attrs.update(alt=n.get('alt',''),loading='lazy')
            if n.name in ('video','audio'):attrs.update(controls='',preload='none')
        n.attrs=attrs
        if n.name in ('h2','h3','h4','h5','h6','p') and not n.get_text(strip=True) and not n.find(['img','video','audio']):
            n.decompose()
    body=root.decode_contents()
    record=dict(path=slug,title=title,heading=heading,description=meta.get('content','') if meta else '',robots=robots.get('content','') if robots else '',canonical=canonical.get('href',url) if canonical else url,hero=hero_url,body=body)
    if len(root.get_text(strip=True))<10 and not root.find('img'):raise ValueError(f'Empty {url}')
    target.write_text(json.dumps(record,ensure_ascii=False))


if __name__=='__main__':
    urls=set()
    for sitemap in locations(ORIGIN+'/sitemap_index.xml'):
        urls.update(locations(sitemap))
    inventory=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).parent/'page-routes.json'
    urls.update(x['url'] for x in json.loads(inventory.read_text()))
    urls.discard(ORIGIN+'/')
    def run(url):
        try:extract(url)
        except Exception as ex: print('FAILED',url,str(ex),flush=True)
    print('Loading',len(urls),'routes',flush=True)
    with ThreadPoolExecutor(max_workers=10) as pool:list(pool.map(run,sorted(urls)))
    print('Extracted',len(list(OUTPUT.glob('*.json'))),flush=True)
