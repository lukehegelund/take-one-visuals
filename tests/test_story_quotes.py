import re
import unittest
from pathlib import Path


class WeddingQuoteTests(unittest.TestCase):
    def test_each_story_has_three_scenes_with_attributed_quotes(self):
        root = Path(__file__).resolve().parents[1] / 'weddings'
        for path in root.glob('*/index.html'):
            page = path.read_text()
            if 'id="story"' not in page:
                continue
            with self.subTest(slug=path.parent.name):
                captions = re.findall(r'<figcaption>(.*?)</figcaption>', page, re.S)
                self.assertEqual(len(captions), 3)
                for caption in captions:
                    self.assertRegex(caption, r'^<span [^>]+>I{1,3}</span>(?:<blockquote>“[^<]+”<cite>[^<]+</cite></blockquote>)+$')
