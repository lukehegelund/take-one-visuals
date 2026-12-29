import unittest

import build_inquiry as shared
import build_location_pages as cities


class InquiryTests(unittest.TestCase):
    def test_public_entry_points(self):
        for filename, key in shared.PAGES.items():
            with self.subTest(filename=filename):
                page = (shared.ROOT / filename).read_text()
                self.assertEqual(page, shared.update(page, filename))
                self.assertEqual(1, page.count('id="date-request"'))
                self.assertIn(f'data-page="{key}"',page)
                self.assertIn('mailto:luke@takeonevisuals.com?subject=',page)
                self.assertEqual(1,page.count('src="/inquiry.js"'))
                self.assertNotIn('honey'+'book.com',page.lower())
                if key!='films':
                    self.assertEqual(2,page.count(shared.LINK))
                    self.assertEqual(1 if key=='home' else 2,page.count(shared.PRICE))
                if key=='home':
                    hero,rest=page.split('</header>',1)
                    self.assertNotIn('$',hero.split('<header class="hero">')[1])
                    self.assertIn(shared.LINK,hero)
                    self.assertIn(shared.INVITE,rest)
                    self.assertLess(rest.index('id="films"'),rest.index(shared.PRICE))
                    self.assertIn('$1,000',rest.split('id="inquire"')[1])

    def test_generator_preserves_new_intake(self):
        for city in cities.PAGES:
            page = shared.update(cities.build(city),city['file'])
            self.assertEqual(1,page.count('id="date-request"'))
            self.assertEqual(1,page.count('src="/inquiry.js"'))
            self.assertEqual(2,page.count(shared.LINK))
            self.assertNotIn('honey'+'book.com',page.lower())
