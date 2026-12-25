#!/usr/bin/env python3
"""Check a locally extracted GoFix rev7 site before integration. No writes."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit, unquote
import argparse
import sys

class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.robots = []
        self.canon = []
        self.refs = []
        self.ids = []
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if a.get('id'): self.ids.append(a['id'])
        if tag == 'meta' and a.get('name') == 'robots':
            self.robots.append(a.get('content', ''))
        if tag == 'link' and a.get('rel') == 'canonical':
            self.canon.append(a.get('href', ''))
        key = 'href' if tag in ('a', 'link') else 'src' if tag in ('script', 'img', 'video', 'source') else None
        if key and a.get(key): self.refs.append(a[key])

ap = argparse.ArgumentParser()
ap.add_argument('directory', type=Path)
ap.add_argument('--production', action='store_true')
args = ap.parse_args()
root = args.directory.resolve()
errors = []
pages = sorted(root.rglob('*.html'))
canon = {}
for f in pages:
    rel = f.relative_to(root)
    p = Page()
    p.feed(f.read_text(encoding='utf-8'))
    excluded = rel.parts[0] == 'staging' or f.name == '404.html'
    if len(set(p.ids)) != len(p.ids): errors.append(f'{rel}: duplicate IDs')
    if not excluded:
        if len(p.canon) != 1 or not p.canon[0].startswith('https://gofixtoday.com/'):
            errors.append(f'{rel}: missing or invalid canonical')
        elif p.canon[0] in canon:
            errors.append(f'{rel}: canonical duplicates {canon[p.canon[0]]}')
        else: canon[p.canon[0]] = rel
        if args.production and any('noindex' in s for s in p.robots):
            errors.append(f'{rel}: production page is noindex')
    for ref in p.refs:
        u = urlsplit(ref)
        if not u.path or u.scheme or u.netloc: continue
        target = root / unquote(u.path.lstrip('/')) if u.path.startswith('/') else f.parent / unquote(u.path)
        if target.is_dir(): target /= 'index.html'
        if not target.exists(): errors.append(f'{rel}: missing {ref}')
if not pages: errors.append('No HTML pages found')
if args.production:
    for path in ('vercel.json', 'api/home.js', 'templates/home.html', 'lib/location.js', 'robots.txt', 'sitemap.xml'):
        if not (root/path).exists(): errors.append(f'Production integration missing {path}')
    robots = root/'robots.txt'
    if robots.exists() and any(line.strip() == 'Disallow: /' for line in robots.read_text().splitlines()):
        errors.append('robots.txt blocks all crawlers')
    if (root/'staging').exists(): errors.append('Exclude internal staging material from production')
print(f'{len(pages)} HTML pages; {len(errors)} issues')
for e in errors: print(e)
sys.exit(bool(errors))
