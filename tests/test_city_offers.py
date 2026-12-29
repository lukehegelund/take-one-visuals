import json
import re
import unittest
from pathlib import Path

import build_location_pages as cities


class CityOffers(unittest.TestCase):
    def test_public_and_generated_pages_agree(self):
        for city in cities.PAGES:
            live = (Path(__file__).resolve().parents[1] / city['file']).read_text()
            for page in (live, cities.build(city)):
                with self.subTest(city=city['file'], published=page is live):
                    items = [json.loads(x) for x in re.findall(
                        r'<script type="application/ld\+json">(.*?)</script>', page, re.S)]
                    service = next(x for x in items if x.get('@type') == 'Service')
                    offers = service['offers']
                    self.assertEqual(['2000', '1400', '1000'], [o['price'] for o in offers])
                    self.assertIn('highlight film with your vows', offers[0]['description'])
                    self.assertIn('$2,000', service['description'])
                    self.assertIn('I’ll film up to 10 hours of your wedding day.', page)
                    self.assertIn('in writing in your contract.', page)
                    self.assertNotIn('two weeks', page)
                    self.assertNotIn('same night at their reception', page)
                    self.assertIn('at $200 each', page)
