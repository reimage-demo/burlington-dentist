"""Remove the legacy promotional boilerplate from imported practice pages."""
from bs4 import BeautifulSoup, NavigableString


def clean(html):
    soup=BeautifulSoup(html,'html.parser')
    reading=soup.select_one('.reading')
    if not reading:return html
    headings={'Your Health is Our Passion','Get Started in 4 Easy Steps….','Smile & Be Happy',
              'We Work Around Your Needs and Schedule!','Book Your Consultation Today!'}
    for h in reading.select('h2,h3,h4'):
        if h.parent is None:continue
        label=' '.join(h.stripped_strings).replace('\xa0',' ')
        if label=='Get Started in 4 Easy Steps….':
            for sib in list(h.next_siblings):
                if getattr(sib,'name',None)=='h4' and sib.get_text(strip=True)=='Smile & Be Happy':
                    following=sib.next_sibling
                    if isinstance(following,NavigableString):following.extract()
                    sib.decompose();break
                if getattr(sib,'name',None) in ('img','h2','h3'):break
                sib.extract()
        if label in headings:
            if h.get('id'):
                for link in reading.select('.contents a'):
                    if link.get('href')=='#'+h['id']:link.parent.decompose()
            h.decompose()
    for p in reading.select('p'):
        if p.get_text(' ',strip=True).startswith(('Your dental care should be as unique as your smile.', 'At our practice, your health and happiness are at the heart of everything we do.')):p.decompose()
    return str(soup)
