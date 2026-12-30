"""Only describe the film initially playable on each canonical collection."""
import html
import json
import re
from xml.etree import ElementTree as ET

SITE = 'https://takeonevisuals.com'
TAG = '<script type="application/ld+json" id="lead-film">'
VIDEO = 'http://www.google.com/schemas/sitemap-video/1.1'


def add_video_metadata(root, records, outputs, preview):
    manifest = root / 'data/wedding-publications.json'
    dates = json.loads(manifest.read_text()) if manifest.exists() else {}
    sitemap = ET.Element('urlset', {'xmlns': 'http://www.sitemaps.org/schemas/sitemap/0.9',
                                    'xmlns:video': VIDEO})
    ET.SubElement(ET.SubElement(sitemap, 'url'), 'loc').text = SITE + '/weddings/'
    for r in records:
        slug = r['slug']
        url = f'{SITE}/weddings/{slug}/'
        node = ET.SubElement(sitemap, 'url')
        ET.SubElement(node, 'loc').text = url
        info = dates.get(slug)
        if not info or preview:
            continue
        v = r['videos'][0]
        if (info['id'], info['drive_id']) != (v['id'], v['drive_id']):
            raise ValueError(f'Check lead film publication details for {slug}')
        path = root / 'weddings' / slug / 'index.html'
        page = outputs[path]
        page = re.sub(re.escape(TAG) + r'.*?</script>\n?', '', page, flags=re.S)
        description = html.unescape(re.search(r'<meta name="description" content="([^"]+)"', page)[1])
        name = r['names'] + ' — ' + v['title']
        story = root / 'data/stories' / f'{slug}.json'
        data = json.loads(story.read_text()) if story.exists() else {}
        location = data.get('venue') or data.get('location')
        if slug == 'katharine-theo':
            location = 'The Blackwell Boutique Hotel'
        if slug == 'brianna-caleb':
            location = 'Belle Gardens'
        if location:
            name += ' · ' + location
        thumbnail = f"/images/weddings/titles/{slug}/{v['id']}.jpg"
        if not (root / thumbnail[1:]).is_file() or thumbnail not in page:
            raise ValueError(f'Check the thumbnail for {slug}')
        if 'src="media/film.mp4"' in page:
            key, tag, src = 'contentUrl', 'content_loc', url+'media/film.mp4'
        else:
            key, tag, src = 'embedUrl', 'player_loc', f"https://drive.google.com/file/d/{v['drive_id']}/preview"
            if src not in page:
                raise ValueError(f'Wrong embed for {slug}')
        video = {'@context':'https://schema.org','@type':'VideoObject','@id':url+'#lead-video',
                 'name':name,'description':description,'thumbnailUrl':SITE+thumbnail,
                 'uploadDate':info['published'],'duration':f"PT{info['seconds']}S",
                 'mainEntityOfPage':url,'publisher':{'@type':'Organization','name':'Take One Visuals','url':SITE+'/'},
                 key:src}
        script = TAG + json.dumps(video, ensure_ascii=False,indent=2).replace('<', r'\u003c') + '</script>\n'
        outputs[path] = page.replace('<style>',script+'<style>',1)
        entry = ET.SubElement(node,'video:video')
        for field, value in [('thumbnail_loc',SITE+thumbnail),('title',name),('description',description),
                             (tag,src),('duration',info['seconds']),('publication_date',info['published'])]:
            ET.SubElement(entry,'video:'+field).text = str(value)
    ET.indent(sitemap)
    return '<?xml version="1.0" encoding="UTF-8"?>\n'+ET.tostring(sitemap,encoding='unicode')+'\n'
