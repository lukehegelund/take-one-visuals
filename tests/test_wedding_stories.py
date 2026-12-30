import json
import unittest

import build_weddings as site
from wedding_story import render


class WeddingStories(unittest.TestCase):
    def test_titled_collection_images(self):
        titles = json.loads((site.ROOT / 'data/wedding-titles.json').read_text())
        for slug, film in titles.items():
            data = json.loads((site.ROOT / 'data/weddings' / (slug + '.json')).read_text())
            if data['status'] != 'published':
                continue
            page = (site.ROOT / 'weddings' / slug / 'index.html').read_text()
            self.assertIn(f'/images/weddings/titles/{slug}/{film}.jpg', page)
            for video in data['videos']:
                url = f"/images/weddings/titles/{slug}/{video['id']}.jpg"
                self.assertIn(f'src="{url}"', page)
                self.assertTrue((site.ROOT / url[1:]).is_file())

    def test_published_stories(self):
        for path in (site.ROOT / 'data/stories').glob('*.json'):
            with self.subTest(slug=path.stem):
                r = json.loads((site.ROOT / 'data/weddings' / path.name).read_text())
                page = render(site.ROOT, r, False, site.thumbnail_path(r))
                self.assertIn(site.MARKER, page)
                self.assertIn('noindex', render(site.ROOT, r, True, site.thumbnail_path(r)))
                self.assertNotIn('noindex', page)
                self.assertEqual(page.count('<iframe '), 1)
                self.assertEqual(page.count('data-film='), len(r['videos']))
                for v in r['videos']:
                    self.assertIn(f'href="#{v["id"]}"', page)
                    self.assertIn(f'data-drive="{v["drive_id"]}"', page)
                    self.assertIn(f'data-format="{v["format"]}"', page)
                if r.get('drive_folder_id'):
                    self.assertNotIn(r['drive_folder_id'], page)
                self.assertEqual(page.count('<video muted loop playsinline'), 3)
                for i in range(1, 4):
                    self.assertIn(f'poster="story/{i}.jpg" src="story/{i}.mp4"', page)
                self.assertIn("clip.addEventListener('playing'", page)
                self.assertIn("prefers-reduced-motion", page)
