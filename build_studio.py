"""Stamp shared Studio HTML with a content version. Run before every Studio release."""
import hashlib, json, re
from pathlib import Path
root=Path(__file__).resolve().parent
pages=['studio/index.html','studio/heatmap.html','studio/dashboard.html','cam-b/index.html','editor-preview/index.html']
assets=sorted(f for d in ('studio','cam-b','editor-preview') for f in (root/d).iterdir()
              if f.suffix in ('.css','.js','.json') and f.name!='version.json')
def normalize(html):
    html=re.sub(r'<meta name="studio-build" content="[^"]*">','',html)
    html=re.sub(r'<script defer src="/studio/release.js[^"]*"></script>','',html)
    html=html.replace('</head>','<meta name="studio-build" content="BUILD"><script defer src="/studio/release.js"></script></head>')
    return re.sub(r'((?:src|href)="(?!https://|[^"]*vendor/)[^"]+\.(?:css|js))(?:\?v=[^"]*)?"',r'\1?v=BUILD"',html)
templates={p:normalize((root/p).read_text()) for p in pages}
h=hashlib.sha256()
for f in assets:h.update(f.read_bytes())
for html in templates.values():h.update(html.encode())
version=h.hexdigest()[:14]
for p,html in templates.items():(root/p).write_text(html.replace('v=BUILD','v='+version).replace('content="BUILD"','content="'+version+'"'))
(root/'studio/version.json').write_text(json.dumps(dict(version=version))+'\n')
print('Studio',version)
