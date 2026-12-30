import datetime
import json
import re
import unittest
from xml.etree import ElementTree as ET
from build_weddings import ROOT


class VideoSearch(unittest.TestCase):
    def test_page_and_sitemap_match(self):
        tree = ET.parse(ROOT / 'weddings/sitemap.xml')
        ns = {'s':'http://www.sitemaps.org/schemas/sitemap/0.9',
              'v':'http://www.google.com/schemas/sitemap-video/1.1'}
        manifest = json.loads((ROOT / 'data/wedding-publications.json').read_text())
        found = set()
        for node in tree.findall('s:url', ns):
            url = node.findtext('s:loc', namespaces=ns)
            slug = url.rstrip('/').split('/')[-1]
            if slug not in manifest:
                continue
            found.add(slug)
            page = (ROOT / 'weddings' / slug / 'index.html').read_text()
            scripts = re.findall(r'id="lead-film">(.+?)</script>', page, re.S)
            self.assertEqual(len(scripts), 1)
            film = json.loads(scripts[0])
            self.assertEqual(film['@type'], 'VideoObject')
            self.assertEqual(film['mainEntityOfPage'], url)
            self.assertTrue(datetime.datetime.fromisoformat(film['uploadDate'].replace('Z','+00:00')).tzinfo)
            item = node.find('v:video', ns)
            for field, key in [('title','name'),('thumbnail_loc','thumbnailUrl'),
                               ('publication_date','uploadDate'),('description','description'),
                               ('content_loc','contentUrl'),('player_loc','embedUrl')]:
                self.assertEqual(item.findtext('v:'+field,namespaces=ns),film.get(key))
            self.assertTrue((ROOT / film['thumbnailUrl'].split('.com/')[1]).is_file())
            self.assertIn('contentUrl',film) if 'media/film.mp4' in page else self.assertIn('embedUrl',film)
        self.assertEqual(found,{s for s in manifest if json.loads((ROOT/'data/weddings'/(s+'.json')).read_text())['status']=='published'})
