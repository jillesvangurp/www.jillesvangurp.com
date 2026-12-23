from pathlib import Path
from urllib.parse import quote
from xml.etree import ElementTree as ET

public = Path('public')
base = 'https://www.jillesvangurp.com/'
sitemap = ET.parse(public / 'sitemap.xml')
ET.parse(public / 'atom.xml')
ns = '{http://www.sitemaps.org/schemas/sitemap/0.9}'
assert sitemap.getroot().tag == ns + 'urlset'
urls = [node.text for node in sitemap.findall(f'{ns}url/{ns}loc')]
expected = set()
for file in public.rglob('*.html'):
  path = file.relative_to(public).as_posix()
  path = path.removesuffix('index.html') if file.name == 'index.html' else path.removesuffix('.html')
  expected.add(base + quote(path, safe="/!'()*"))
assert urls == sorted(expected) and urls, 'Missing, duplicate or incorrect sitemap URLs'
assert f'Sitemap: {base}sitemap.xml' in (public / 'robots.txt').read_text().splitlines()
for directory, target in [('articles', public / 'blog'), ('pages', public)]:
  for source in Path(directory).glob('*.md'):
    assert (target / (source.stem + '.html')).stat().st_size, source
for name in ['style.css', 'blog/index.html', '_redirects']:
  assert (public / name).stat().st_size, name
print(f'Validated {len(urls)} sitemap URLs, HTML output, robots.txt and Atom.')
