"""Refresh the shared website form, preserving page-specific editorial changes."""
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parent
PAGES = {'index.html':'home', 'films.html':'films',
         'spokane-wedding-videographer.html':'spokane',
         'coeur-dalene-wedding-videographer.html':'cda'}
PRICE = '<p class="price-line">Wedding films from $1,400. <span>Full-day coverage for $2,000.</span></p>'
LINK = '<a class="btn date-link" href="#inquire">Check my date</a>'
INVITE = f'<div class="after-films">{PRICE}{LINK}</div>'


def inquiry(filename):
    return (ROOT / 'inquiry.html.inc').read_text().strip().replace('PAGE_KEY', PAGES[filename])


def update(html, filename):
    html, matches = re.subn(r'<section class="cta" id="inquire".*?</section>',
                            lambda _: inquiry(filename), html, flags=re.S)
    assert matches == 1
    html = html.replace('Packages from $1,000', 'Highlight packages from $1,400')
    html = html.replace('index.html#inquire', '#inquire')
    html = html.replace('href="styles.css"', 'href="styles.css?v=inquiry1"')
    html = html.replace('/site-counts.js?v=2','/site-counts.js?v=3')
    if 'src="/inquiry.js"' not in html:
        html = html.replace('</body>', '<script defer src="/inquiry.js"></script>\n</body>')
    if filename != 'films.html':
        html = html.replace('  <div class="hero-scroll">Scroll</div>\n','')
        hero, end_header, rest = html.partition('</header>')
        if filename == 'index.html':
            hero = hero.replace('    '+PRICE+'\n', '')
        if 'class="btn date-link"' not in hero:
            offer = '' if filename == 'index.html' else PRICE+'\n    '
            hero = hero.replace('</h1>', '</h1>\n    '+offer+LINK,1)
        html = hero + end_header + rest
        if 'class="after-films"' not in html:
            end = html.index('  </div>\n</section>',html.index('id="films"'))
            html = html[:end]+'    '+INVITE+'\n'+html[end:]
    return html


if __name__=='__main__':
    for name in ('index.html','films.html'):
        page = ROOT/name
        page.write_text(update(page.read_text(),name))
