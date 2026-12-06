"""Render extracted practice pages into static, crawlable pages at the original URLs."""
from site_layout import FILES, translate
from footer import DIRECTORY, shared_footer
from clean_copy import clean
import csv
import json
import re
import sys
from html import escape
from pathlib import Path
from urllib.parse import urlsplit
from xml.etree.ElementTree import Element, SubElement, ElementTree
from bs4 import BeautifulSoup, Tag

ROOT=Path(__file__).resolve().parents[1]
ORIGIN='https://theburlingtondentist.com'
HOME=BeautifulSoup(translate((ROOT/'index.html').read_text(), '/', publishing=True),'lxml')
MEDIA=json.loads(Path('/tmp/burlington-media.json').read_text()) if Path('/tmp/burlington-media.json').exists() else {r['Original URL']:r['Rebuilt asset'] for r in csv.DictReader((Path(__file__).parent/'media-paths.csv').open())}
DATA={p['path']:p for f in Path('/tmp/burlington-pages').glob('*.json') if (p:=json.loads(f.read_text()))}
TYPES={p['path']:p['template'] for p in json.loads((Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).parent/'page-routes.json').read_text())}
HEADER=str(HOME.header)
FOOTER=shared_footer()


def local(url):
    if url in MEDIA:return MEDIA[url]
    parts=urlsplit(url)
    if parts.hostname in ('theburlingtondentist.com','www.theburlingtondentist.com','burlingtondent.wpenginepowered.com'):
        path=parts.path.rstrip('/')+'/'
        aliases={'/staff/bethaney-b-brenner-dmd/':'/bethaney-b-brenner-dmd/','/blog/our-office/2024/7494/vivos-treatment/':'/vivos-sleep-apnea-treatment/','/library/ceramic-crowns/':'/services/crowns-caps/','/emergency-treatment/':'/services/emergency-treatment/','/blog/our-office/2024/7496/pediatric-sleep-apnea/':'/pediatric-sleep-disorders-burlington-ct/'}
        path=aliases.get(path,path)
        if path in DATA or path=='/':
            return path+('?' + parts.query if parts.query and 'customize' not in parts.query else '')+('#'+parts.fragment if parts.fragment else '')
    return url


def archive_cards(s):
    items=[]
    paths=set()
    for a in s.select('h2 a[href],h3 a[href],h4 a[href]'):
        path=local(a['href'])
        if path in paths or path not in DATA:continue
        paths.add(path)
        p=DATA[path]
        photo=p['hero'] or next((i.get('src') for i in BeautifulSoup(p['body'],'lxml').select('img[src]') if 'gravatar' not in i['src']),None)
        img=f'<img loading="lazy" alt="" src="{escape(MEDIA.get(photo,photo))}">' if photo else ''
        items.append(f'<article>{img}<h2><a href="{escape(path)}">{escape(p["heading"])}</a></h2><p>{escape(p["description"])}</p></article>')
    if not items:return ''
    navigation={}
    for a in s.select('a[href]'):
        path=local(a['href'])
        if path in DATA and TYPES.get(path) in ('Archive','Archive pagination','Blog index'):
            navigation[path]=DATA[path]['title'].split(' | ')[0]
    nav=''.join(f'<li><a href="{escape(k)}">{escape(v)}</a></li>' for k,v in navigation.items())
    return '<div class="archive-grid">'+''.join(items)+'</div>'+('<details><summary>Browse related archives</summary><ul>'+nav+'</ul></details>' if nav else '')


def story(p):
    s=BeautifulSoup(p['body'],'lxml')
    typ=TYPES.get(p['path'],'Practice information')
    if typ in ('Archive','Archive pagination','Blog index'):
        cards=archive_cards(s)
        if cards:return cards,''
    for a in s.select('a[href]'):
        a['href']=local(a['href'])
    for img in s.select('img'):
        url=img['src']
        if url in MEDIA:img['src']=MEDIA[url]
        elif '/custom/images/' in url or ('/wp-content/uploads/' in url and urlsplit(url).hostname=='theburlingtondentist.com') or 'gravatar.com' in url or 'themenectar.com' in url:
            img.decompose()
    for n in s.select('span[id^="fws_"]'):n.decompose()
    external_forms={
        '/invisalign-questionnaire/':('Open the Invisalign questionnaire','https://link.letsengage.online/widget/survey/tCvPc92kBXThBqm0037t'),
        '/terms-conditions/':('Open the privacy request form','https://link.letsengage.online/widget/form/qS3LcmsIgIAkmghEarKf'),
        '/privacy-policy/':('Open the privacy request form','https://link.letsengage.online/widget/form/qS3LcmsIgIAkmghEarKf'),
        '/contact-us/':('Open the practice contact form','https://link.copiadms.com/widget/form/oq8j00NMyXvXb0YZ3evv')
    }
    for a in s.select('a[href]'):
        name=a.get_text(' ',strip=True)
        if name=='Call the office for assistance' and p['path'] in external_forms:
            label,href=external_forms[p['path']];a['href']=href;a.string=label
        elif name=='Call the office for assistance' and p['path']=='/request-appointment/':a.decompose()
        elif urlsplit(a.get('href','')).path in ('/dental-treatment-cost-estimator/','/pediatric-sleep-apnea-quiz/','/sleep-apnea-quiz/'):
            target=urlsplit(a['href']).path
            if 'estimator' in target:a['href']='/contact-us/';a.string='Ask about treatment costs'
            elif 'pediatric' in target:a['href']='/pediatric-sleep-disorders-burlington-ct/';a.string='Pediatric sleep information'
            else:a['href']='/services/sleep-apnea/';a.string='Sleep apnea information' 
    for h in s.select('h2,h3,h4,h5,p'):
        t=' '.join(h.stripped_strings)
        if t in ('Dr. Bethaney Brenner DMD','Building Trust and Comfort with Every Smile We Create!'):h.decompose()
    # The legacy footer repeats an older weekly schedule on some routes.
    for h in s.select('h2,h3,h4,h5'):
        if h.get_text(' ',strip=True)=='Practice Hours':
            for n in list(h.next_siblings):n.extract()
            h.decompose()
            break
    for a in s.select('a[href]'):
        if a.parent and a.parent.name=='body' and a.get_text(' ',strip=True).lower() in ('request appointment','call (860) 673-7155','schedule appointment online'):
            a.decompose()
    if p['path']=='/request-appointment/':
        intro=s.new_tag('p');intro.string='Request a visit through the practice’s existing appointment form, or call the office to arrange a time.'
        link=s.new_tag('a',href='https://link.copiadms.com/widget/survey/QpZTs1cGtv5lJxJTb8NQ');link.string='Open the appointment form';link['class']='button'
        s.body.insert(0,link);s.body.insert(0,intro)
    if p['path']=='/services/':
        directory=BeautifulSoup('<section class="care-directory"><h2>Find a service</h2><div class="linklist"></div></section>','html.parser')
        core=HOME.select('.cards article h3 a, #treatments a')
        for a in core:
            link=directory.new_tag('a',href=a['href']);link.string=a.get_text(' ',strip=True).replace('Explore ','').capitalize()
            directory.div.append(link)
        s.body.insert(0,directory.section)
    if p['path']=='/contact-us/':
        s.body.append(BeautifulSoup(str(HOME.select_one('#visit')), 'html.parser'))
    contents=[]
    for i,h in enumerate(s.select('h2')):
        label=h.get_text(' ',strip=True)
        if label and label not in [l for _,l in contents] and len(contents)<9:
            h['id']=h.get('id') or 'section-'+str(i+1);contents.append((h['id'],label))
    quick=''
    if len(contents)>2:
        quick='<details class="contents"><summary>On this page</summary><ul>'+''.join(f'<li><a href="#{escape(k)}">{escape(v)}</a></li>' for k,v in contents)+'</ul></details>'
    return s.body.decode_contents() if s.body else '',quick


def render(p):
    body,toc=story(p)
    typ=TYPES.get(p['path'],'Practice')
    hero=p['hero']
    # The SEO plugin often supplies the practice logo as a generic social thumbnail.
    if 'gravatar.com' in hero.lower() or 'logo' in hero.lower() or typ in ('Legal','Archive','Archive pagination','Blog index'):hero=''
    if p['path']=='/bethaney-b-brenner-dmd/':hero='/assets/dr-brenner.webp'
    photo=f'<img class="page-photo" src="{escape(MEDIA.get(hero,hero))}" alt="">' if hero else ''
    content=f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><title>{escape(p['title'])}</title><meta name="description" content="{escape(p['description'])}"><link rel="canonical" href="{escape(p['canonical'])}"><meta name="robots" content="{escape(p['robots'] or 'index,follow')}"><link rel="stylesheet" href="/styles.css"><link rel="stylesheet" href="/navigation.css"><link rel="stylesheet" href="/pages.css"><script defer src="/navigation.js"></script><link rel="icon" type="image/svg+xml" href="/assets/brenner-mark.svg"></head><body><a class="skip" href="#main">Skip to content</a>{HEADER}<main id="main"><section class="page-heading"><div><h1>{escape(p['heading'])}</h1></div>{photo}</section><div class="reading">{toc}{body}</div></main>{FOOTER}</body></html>'''
    target=ROOT/FILES[p['path']];target.parent.mkdir(parents=True,exist_ok=True);target.write_text(translate(clean(content),p['path']))


if __name__=='__main__':
    for record in DATA.values():
        if record["path"] != "/sleep-show/":  # Custom episode layout is maintained directly.
            render(record)
    sitemap=Element('urlset',xmlns='http://www.sitemaps.org/schemas/sitemap/0.9',attrib={'xmlns:image':'http://www.google.com/schemas/sitemap-image/1.1'})
    for path in ['/', *sorted(DATA), "/videos/", DIRECTORY]:
        if 'noindex' in DATA.get(path,{}).get('robots',''):continue
        entry=SubElement(sitemap,'url');SubElement(entry,'loc').text=ORIGIN+path
        doc=BeautifulSoup(translate((ROOT/FILES[path]).read_text(),path,publishing=True),'lxml')
        seen=set()
        for i in doc.select('main img[src]'):
            src=i['src']
            if src.startswith('/') and src not in seen:
                SubElement(SubElement(entry,'image:image'),'image:loc').text=ORIGIN+src
                seen.add(src)
    ElementTree(sitemap).write(ROOT/'sitemap.xml',encoding='utf-8',xml_declaration=True)
    print('Rendered',len(DATA),'interior pages')
