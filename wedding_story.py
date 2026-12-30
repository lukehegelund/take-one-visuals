"""Render a film collection and its three silent, scroll-activated scenes."""
from html import escape as h
from string import Template
from datetime import date
import json


def render(root, record, preview, cover):
    slug = record['slug']
    data = json.loads((root / 'data/stories' / (slug + '.json')).read_text())
    venue, city = data['venue'], data['location']
    where = ' · '.join(filter(None, [venue, city]))
    title = record['names'] + ' | ' + (venue or city or 'Take One Visuals') + ' Wedding Film'
    if not where:
        title = record['names'] + ' | Wedding Film | Take One Visuals'
    description = 'Watch ' + record['names'].replace(' & ', ' and ') + '’s wedding film'
    if venue:
        description += ' at ' + venue
    if city:
        description += ' in ' + city
    description += '. Explore the wedding collection and read excerpts from the day.'
    videos = record['videos']
    links = []
    for index, v in enumerate(videos):
        label = h(record['names'] + ' · ' + v['title'])
        path = f"/images/weddings/titles/{slug}/{v['id']}.jpg"
        image = f'<img src="{path}" alt="" loading="lazy" width="320" height="180">' if (root / path[1:]).is_file() else ''
        links.append(f'''<a href="#{h(v['id'])}" data-film="{h(v['id'])}" data-drive="{h(v['drive_id'])}" data-format="{h(v['format'])}" data-label="{label}" aria-current="{str(index==0).lower()}" aria-controls="screen">{image}<span class="film-title">{h(v['title'])}</span></a>''')
    if len(data['scenes']) != 3:
        raise ValueError(f'{slug} needs three scenes')
    scenes = []
    for i, caption in enumerate(data['scenes'], 1):
        for ext in ('mp4', 'jpg'):
            if not (root / 'weddings' / slug / 'story' / f'{i}.{ext}').is_file():
                raise ValueError(f'Missing {slug} scene {i}.{ext}')
        if not isinstance(caption, dict) or not all(
            isinstance(caption.get(field), str) and caption[field].strip()
            for field in ('speaker', 'quote')
        ):
            raise ValueError(f'{slug} scene {i} needs an attributed quote')
        scenes.append(f'''<figure class="scene">
<div class="art" inert aria-hidden="true"><video muted loop playsinline disablepictureinpicture disableremoteplayback preload="none" tabindex="-1" poster="story/{i}.jpg" src="story/{i}.mp4"></video></div>
<figcaption><span class="folio" aria-hidden="true">{'I'*i}</span><blockquote>“{h(caption['quote'])}”<cite>{h(caption['speaker'])}</cite></blockquote></figcaption></figure>''')
    credits = [('Venue', venue), ('Filmmaking', 'Luke Hegelund · Take One Visuals'), ('Location', city)]
    prompt = 'Getting married at ' + venue + '?' if venue else 'Planning your wedding?'
    explore, area = '/films.html', 'Explore more wedding films'
    if city in ('Spokane, Washington','Clayton, Washington','Colbert, Washington','Elk, Washington'):
        explore, area = '/spokane-wedding-videographer.html', 'Explore Spokane area films and pricing'
    elif 'Idaho' in city:
        explore, area = '/coeur-dalene-wedding-videographer.html', 'Explore Coeur d’Alene films and pricing'
    stamp = ''
    if record['date']:
        d = date.fromisoformat(record['date'])
        stamp = f'<time datetime="{d}">{d:%B} {d.day}, {d.year}</time>'
    count = len(videos)
    columns = 3 if count in (3,6,9) else min(4,count)
    return Template((root / 'templates/wedding-story.html').read_text()).substitute(
        robots='<meta name="robots" content="noindex">' if preview else '',
        analytics='' if preview else '<script defer src="/site-counts.js?v=2"></script>',
        title=h(title), description=h(description), canonical=f'https://takeonevisuals.com/weddings/{slug}/',
        cover='https://takeonevisuals.com'+cover, where=h(where or videos[0]['title']),
        names=h(record['names']).replace('&amp;', '<em>&amp;</em>'), date=stamp, initial=h(videos[0]['drive_id']),
        first=h(record['names']+' · '+videos[0]['title']), slots=(3 if count in (3,6,9) or count>9 else min(count,2)), columns=columns, mobile=min(2,count),
        links='\n'.join(links), heading=h(data['heading'][0]), sub=h(data['heading'][1]),
        scenes='\n'.join(scenes), prompt=h(prompt), explore=explore, area=h(area),
        credits=''.join(f'<div><dt>{key}</dt><dd>{h(value)}</dd></div>' for key,value in credits if value))
