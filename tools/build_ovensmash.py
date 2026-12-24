#!/usr/bin/env python3
"""Build games/ovensmash/data.js from the Cookie Run Wiki (cookierun.wiki).

Usage:  python3 tools/build_ovensmash.py [--cache DIR] [--refresh]

Pulls every playable OvenSmash Cookie page, its costume page, the patch notes and
the image URLs through the public MediaWiki API, then writes a plain JS file the
site loads with a classic <script> tag (so it also works from file://).
"""
import json, os, re, sys, time, urllib.parse, urllib.request, datetime
sys.path.insert(0, os.path.dirname(__file__))
from wikiparse import find_templates, split_params, section, clean

API = 'https://cookierun.wiki/mw/api.php'
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'games', 'ovensmash', 'data.js')
args = sys.argv[1:]
CACHE = args[args.index('--cache') + 1] if '--cache' in args else os.path.join(ROOT, '.cache')
REFRESH = '--refresh' in args
os.makedirs(CACHE, exist_ok=True)


def q(**p):
    p.setdefault('format', 'json'); p.setdefault('formatversion', '2')
    req = urllib.request.Request(API + '?' + urllib.parse.urlencode(p), headers={'User-Agent': 'CrumbLog-fan-site-builder'})
    for i in range(4):
        try:
            return json.load(urllib.request.urlopen(req, timeout=60))
        except Exception as e:  # noqa
            err = e; time.sleep(2 * (i + 1))
    raise err


def cached(name, fn):
    path = os.path.join(CACHE, name)
    if os.path.exists(path) and not REFRESH:
        return json.load(open(path))
    data = fn(); json.dump(data, open(path, 'w'), indent=1); return data


def catmembers(cat):
    out, cont = [], {}
    while True:
        d = q(action='query', list='categorymembers', cmtitle='Category:' + cat, cmlimit=500, **cont)
        out += [m['title'] for m in d['query']['categorymembers']]
        if 'continue' not in d: return out
        cont = d['continue']


def contents(titles):
    res = {}
    for i in range(0, len(titles), 50):
        d = q(action='query', prop='revisions', rvprop='content', rvslots='main', titles='|'.join(titles[i:i + 50]))
        for p in d['query']['pages']:
            if 'revisions' in p: res[p['title']] = p['revisions'][0]['slots']['main']['content']
    return res


def imageurls(files):
    res = {}
    files = sorted(set(files))
    for i in range(0, len(files), 50):
        d = q(action='query', prop='imageinfo', iiprop='url', titles='|'.join(files[i:i + 50]))
        for p in d['query']['pages']:
            if 'imageinfo' in p: res[p['title']] = p['imageinfo'][0]['url']
    return res


# ---------------------------------------------------------------- fetch
titles = cached('titles.json', lambda: catmembers('Playable Cookies (OvenSmash)'))
pages = cached('cookies.json', lambda: contents(titles))
cos_pages = cached('costumes.json', lambda: contents([t + '/Costumes' for t in titles]))
main_page = cached('main.json', lambda: contents(['Cookie Run: OvenSmash']))['Cookie Run: OvenSmash']

def first_file(v):
    v = re.sub(r'</?gallery[^>]*>', '', v or '').strip()
    return v.split('|')[0].split('\n')[0].strip()

def key_of(title):
    base = title.replace('/OvenSmash', '')
    short = re.sub(r'\s*Cookie$', '', base)
    return base, short

names = {}
for t in titles:
    base, short = key_of(t)
    names[re.sub(r'[^a-z]', '', short.lower())] = base

def files_wanted():
    f = []
    for t in titles:
        _, short = key_of(t); s = short.lower()
        f += [f'File:Cros head {s}.png', f'File:Cros illustration {s}.png', f'File:Cros standard {s}.png']
    for v in cos_pages.values():
        f += ['File:' + first_file(m) for m in re.findall(r'image1\s*=\s*([^|}\n]+)', v)]
        f += ['File:' + m.strip()[:1].upper() + m.strip()[1:] for m in re.findall(r'([^\n|<>=]+\.(?:png|jpg|webp))\|', v)]   # every gallery file
        f += ['File:' + m.strip() for m in re.findall(r'\|\s*image\d?\s*=\s*([^|}\n]+\.(?:png|jpg|webp))', v)]
        for t in re.findall(r'title2\s*=\s*([^|}\n]+)', v):
            l = t.strip().lower()
            f += [f'File:Cros standard {l}.png', f'File:Cros illustration {l}.png', f'File:Cros profile icon {l}.png']
    f += ['File:' + m.strip().replace('_', ' ') for m in re.findall(r'File:([^|\]\n]+\.(?:png|jpg|webp))', main_page)]
    f += ['File:Cros rarity %s.png' % r for r in ('common', 'rare', 'epic', 'legendary')]
    f += ['File:Cros icon cooldown.png', 'File:Cros icon range.png', 'File:Cros icon ammo.png', 'File:Icon summon hunter.png']
    for v in pages.values():
        for g in re.findall(r'<gallery>(.*?)</gallery>', v, re.S):
            f += ['File:' + l.split('|')[0].strip() for l in g.strip().split('\n') if l.strip()]
    return f

urls = cached('images.json', lambda: imageurls(files_wanted()))
def img(name):
    if not name: return None
    n = name.strip().replace('_', ' ')
    n = 'File:' + n[0].upper() + n[1:] if not n.startswith('File:') else n
    return urls.get(n)


# ---------------------------------------------------------------- parse
def slugify(s):
    return re.sub(r'[^a-z0-9]+', '-', s.lower().replace(' cookie', '')).strip('-')

def parse_effects(desc):
    """Split a skill desc into prose + [label, value] pairs from '* '''DMG''': 950' lines."""
    lines = desc.split('\n'); prose, eff = [], []
    for ln in lines:
        m = re.match(r"\s*\*+\s*'''(.+?)'''\s*:?\s*(.*)$", ln)
        if m:
            eff.append([clean(m.group(1), names, False).rstrip(':'), clean(m.group(2), names, False)])
        elif ln.strip():
            prose.append(ln.strip())
    return clean(' '.join(prose), names), eff

def parse_skill(body):
    _, p = split_params(body)
    kind = p.get('type', 'basic').lower()
    kind = 'ultimate' if kind.startswith('ult') else kind
    variants = []
    for n in ('', '2', '3'):
        if not p.get('name' + n): continue
        desc, eff = parse_effects(p.get('desc' + n, ''))
        variants.append({
            'name': clean(p['name' + n], names, False),
            'cd': p.get('cd' + n) or p.get('cd') or None,
            'range': (p.get('range' + n) or p.get('range') or '').strip().lower() or None,
            'charge': p.get('charge' + n) or (p.get('charge') if not n else None) or None,
            'desc': desc, 'effects': eff,
        })
    return kind, {'demolition': bool(p.get('summon_hunter')), 'notes': clean(p.get('notes', ''), names), 'variants': variants}

def parse_changelog(text):
    out = []
    for body in find_templates(text, 'Changelog'):
        cur = None
        for ln in body.split('\n'):
            m = re.match(r"\s*\*\s*(?!\*)(.*)$", ln)
            if m and not ln.strip().startswith('**'):
                head = m.group(1)
                ver = re.search(r'\|\s*(v[\d.]+)', head) or re.search(r'(v[\d.]+)', head)
                date = re.search(r"''\s*([A-Z][a-z]+ \d{1,2}(?:st|nd|rd|th)?,? \d{4})\s*''", head)
                cur = {'version': ver.group(1) if ver else '', 'date': date.group(1) if date else '', 'changes': []}
                out.append(cur)
            elif ln.strip().startswith('**') and cur is not None:
                c = clean(re.sub(r'^\s*\*+', '', ln), names)
                if c: cur['changes'].append(c)
    return [c for c in out if c['changes']]

def iso_date(s):
    s = re.sub(r'(\d)(st|nd|rd|th)', r'\1', s or '')
    m = re.search(r'([A-Z][a-z]+) (\d{1,2}),? (\d{4})', s)
    if not m: return None
    try: return datetime.datetime.strptime(' '.join(m.groups()), '%B %d %Y').date().isoformat()
    except ValueError: return None

def parse_costumes(text):
    if not text: return []
    out = []
    for body in find_templates(text, 'CostumeInfoboxCROS'):
        _, p = split_params(body)
        title = clean(p.get('title2') or p.get('title') or '', names, False)
        l = title.lower()
        # image1 is a gallery: 'file|Standing' and 'file|Illustration' (the illustration often has its own name)
        gal = [(f.strip(), c.strip().lower()) for f, c in re.findall(r'([^\n|<>=]+\.(?:png|jpg|webp))\|([^\n<|]*)', body)]   # raw text: the gallery's own pipes split params
        art_file = next((f for f, c in gal if 'illustration' in c), None)
        std_file = next((f for f, c in gal if c in ('standing', 'default', 'model', 'in-game')), None) or first_file(p.get('image1'))
        out.append({'name': title, 'rarity': (p.get('rarity') or '').lower() or None,
                    'img': img(std_file) or img(f'Cros standard {l}.png'),
                    'art': img(art_file) or img(f'Cros illustration {l}.png'), 'icon': img(f'Cros profile icon {l}.png'), 'released': iso_date(p.get('release_date')),
                    'series': clean(p.get('costume_set', ''), names, False) or None})
    # descriptions: first italic paragraph after each infobox
    blocks = re.split(r'^=[^=].*?=\s*$', text, flags=re.M)[1:]
    for c, b in zip(out, blocks):
        d = re.search(r"===\s*Costume Set Description\s*===\s*(.*?)(?:\n\{\{|\n==|\Z)", b, re.S)
        c['desc'] = re.sub(r'\s*Category:.*$', '', clean(d.group(1), names, False), flags=re.S).strip() if d else ''
    return [c for c in out if c['name']]

cookies = []
for t in titles:
    v = pages[t]
    base, short = key_of(t)
    info = split_params(find_templates(v, 'Cros cookie infobox')[0])[1]
    stats = split_params((find_templates(v, 'Cros stats') or [''])[0])[1]
    gallery = re.findall(r'<gallery>(.*?)</gallery>', info.get('image', ''), re.S)
    gal = [l.split('|')[0].strip() for l in (gallery[0].strip().split('\n') if gallery else []) if l.strip()]
    skills = {}
    for body in find_templates(v, 'Cros skill box'):
        kind, s = parse_skill(body)
        skills[kind] = s
    quote = find_templates(v, 'Quote')
    ko = re.search(r'\(Korean:\s*([^,)]+)', v)
    trivia = [clean(re.sub(r'^\*+', '', l), names) for l in section(v, 'Trivia').split('\n') if l.strip().startswith('*')]
    s = short.lower()
    cookies.append({
        'id': slugify(base), 'name': base, 'short': short,
        'rarity': info.get('rarity', '').strip().lower(), 'role': info.get('role', '').strip().lower(),
        'released': iso_date(info.get('release')), 'releaseText': clean(info.get('release', ''), names, False),
        'ko': ko.group(1).strip() if ko else None,
        'va': {'ko': clean(info.get('va_kor', ''), names, False) or None, 'en': clean(info.get('va_eng', ''), names, False) or None},
        'quote': clean(split_params(quote[0])[0][0], names, False) if quote and split_params(quote[0])[0] else None,
        'story': clean(section(v, 'Story'), names),
        'base': {'hp': int(re.sub(r'\D', '', stats.get('basehp', '0')) or 0), 'atk': int(re.sub(r'\D', '', stats.get('baseatk', '0')) or 0)},
        'img': {'head': img(f'Cros head {s}.png'), 'art': img(gal[0]) if gal else img(f'Cros illustration {s}.png'),
                'stand': img(gal[1]) if len(gal) > 1 else img(f'Cros standard {s}.png')},
        'skills': skills, 'changelog': parse_changelog(v), 'trivia': [x for x in trivia if x],
        'costumes': parse_costumes(cos_pages.get(t + '/Costumes')),
        'wiki': 'https://cookierun.wiki/w/' + urllib.parse.quote(t.replace(' ', '_')),
    })
cookies.sort(key=lambda c: (c['released'] or '9999', c['name']))

# Spell cards from the main page gallery
spells = []
for g in re.findall(r'<gallery[^>]*>(.*?)</gallery>', main_page, re.S)[:1]:
    for ln in g.strip().split('\n'):
        m = re.match(r'\s*File:([^|]+)\|(.*)$', ln)
        if not m: continue
        cap = m.group(2)
        nm = re.search(r"'''(.*?)'''", cap); rar = re.search(r'<br>\((.*?)\)', cap); ds = re.search(r'<small>(.*?)(?:</small>|$)', cap)
        note = re.search(r'<!--(.*?)-->', ln)
        spells.append({'name': clean(nm.group(1), names, False) if nm else '', 'rarity': rar.group(1) if rar else '',
                       'desc': clean(ds.group(1), names, False) if ds else '', 'img': img(m.group(1)),
                       'note': note.group(1).strip() if note else None})

promo = {k: img(v) for k, v in {
    'keyart': 'Cookie Run OvenSmash key art.jpg', 'logo': 'Ovensmash logo.png', 'appicon': 'App icon ovensmash.png',
    'platter': 'Platter city.png', 'title': 'Cros version 1.0 title screen.png'}.items()}
rarityIcons = {r: img(f'Cros rarity {r}.png') for r in ('common', 'rare', 'epic', 'legendary')}
uiIcons = {k: img(f) for k, f in {'cooldown': 'Cros icon cooldown.png', 'range': 'Cros icon range.png', 'ammo': 'Cros icon ammo.png', 'demolition': 'Icon summon hunter.png'}.items()}

# ---------------------------------------------------------------- local images
# Remote hotlinks are blocked on some hosts (and are rude to the wiki), so every
# image is downloaded once, resized and stored as WebP under assets/img/os/.
IMG_DIR = os.path.join(ROOT, 'assets', 'img', 'os')
os.makedirs(IMG_DIR, exist_ok=True)
credits = {}

def localize(url, size):
    if not url: return None
    from PIL import Image
    import io, hashlib
    name = re.sub(r'[^a-z0-9]+', '-', urllib.parse.unquote(url.rsplit('/', 1)[-1]).lower().rsplit('.', 1)[0]).strip('-')
    rel = f'assets/img/os/{name}.webp'
    path = os.path.join(ROOT, rel)
    if not os.path.exists(path):
        raw_path = os.path.join(CACHE, 'img', hashlib.md5(url.encode()).hexdigest())
        os.makedirs(os.path.dirname(raw_path), exist_ok=True)
        if not os.path.exists(raw_path):
            req = urllib.request.Request(url, headers={'User-Agent': 'CrumbLog-fan-site-builder'})
            for i in range(3):
                try:
                    open(raw_path, 'wb').write(urllib.request.urlopen(req, timeout=60).read()); break
                except Exception as e:  # noqa
                    print('retry', url, e); time.sleep(2)
            else:
                return None
        im = Image.open(raw_path)
        im = im.convert('RGBA') if im.mode in ('P', 'LA', 'RGBA', 'L') else im.convert('RGB')
        im.thumbnail((size, size), Image.LANCZOS)
        im.save(path, 'WEBP', quality=82, method=6)
    credits[rel] = url
    return rel

def card(rel, cid, size=560, pad=0.06):
    """Trim transparent edges and fit the figure into a uniform square, bottom-aligned,
    so every Cookie reads at the same scale in grids."""
    if not rel: return None
    from PIL import Image
    out = f'assets/img/os/card-{cid}.webp'
    im = Image.open(os.path.join(ROOT, rel)).convert('RGBA')
    bbox = im.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox()
    if bbox: im = im.crop(bbox)
    inner = int(size * (1 - 2 * pad))
    k = inner / max(im.width, im.height)  # scale up small sprites too, not just down
    im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
    canvas = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    canvas.alpha_composite(im, ((size - im.width) // 2, size - int(size * pad) - im.height))
    canvas.save(os.path.join(ROOT, out), 'WEBP', quality=84, method=6)
    return out

CUTS_PATH = os.path.join(CACHE, 'cuts.json')
CUTS = json.load(open(CUTS_PATH)) if os.path.exists(CUTS_PATH) else {}

def cut(rel, cid, maxside=820):
    if not rel: return None
    out_rel = f'assets/img/os/cut-{cid}.webp'
    key = f'{rel}|{os.path.getmtime(os.path.join(ROOT, rel))}|{maxside}'
    if CUTS.get(out_rel, {}).get('key') == key and os.path.exists(os.path.join(ROOT, out_rel)):
        return CUTS[out_rel]['m']
    m = _cut(rel, cid, maxside)
    if m: CUTS[out_rel] = {'key': key, 'm': m}
    return m

def _cut(rel, cid, maxside=820):
    """Trim a figure to its own silhouette and measure it, so the site can stage each
    Cookie to its shape: ar = width/height of the figure, (fx, fy) = where the head sits
    (alpha centroid of the top third), both 0..1 of the trimmed image."""
    if not rel: return None
    from PIL import Image
    im = Image.open(os.path.join(ROOT, rel)).convert('RGBA')
    a = im.getchannel('A').point(lambda v: 255 if v > 40 else 0)
    bbox = a.getbbox()
    if not bbox: return None
    im, a = im.crop(bbox), a.crop(bbox)
    w, h = im.size
    band = a.crop((0, 0, w, max(1, h // 3)))
    cols = [0] * w
    px = band.load()
    for y in range(0, band.height, 2):
        for x in range(0, w, 2):
            if px[x, y]: cols[x] += 1
    tot = sum(cols) or 1
    fx = sum(i * v for i, v in enumerate(cols)) / tot / w
    rows = [sum(1 for x in range(0, w, 3) if px[x, y]) for y in range(band.height)]
    rt = sum(rows) or 1
    fy = sum(i * v for i, v in enumerate(rows)) / rt / h
    im.thumbnail((maxside, maxside), Image.LANCZOS)
    out = f'assets/img/os/cut-{cid}.webp'
    im.save(os.path.join(ROOT, out), 'WEBP', quality=80, method=6)
    return {'src': out, 'ar': round(w / h, 3), 'fx': round(fx, 3), 'fy': round(fy, 3)}

# ---- preferred image sources --------------------------------------------------------------
# Files placed in sources/<kind>/<id>.png (or .webp/.jpg) win over the wiki:
#   sources/models/         3D models (standard Cookie and outfits), e.g. from CookieRun Comic Studio
#   sources/illustrations/  official illustrations, e.g. Devsisters' Dropbox assets
# <id> is a Cookie id (peach) or an outfit id (peach--martial-paragon); sources/ids.txt lists them all.
IMAGE_SOURCES = {'wiki': 'Cookie Run Wiki', 'models': 'CookieRun Comic Studio', 'illustrations': 'Devsisters (official OvenSmash fan kit)'}

# outfits whose in-game picture on the wiki shows a different outfit
WRONG_MODEL = {'cream-ferret--guardian-of-dreams'}

def local_src(kind, key):
    for ext in ('png', 'webp', 'jpg', 'jpeg'):
        p = os.path.join(ROOT, 'sources', kind, f'{key}.{ext}')
        if os.path.exists(p): return p
    return None

def localize_file(path, name, size):
    from PIL import Image
    rel = f'assets/img/os/{name}.webp'
    im = Image.open(path)
    im = im.convert('RGBA') if im.mode in ('P', 'LA', 'RGBA', 'L') else im.convert('RGB')
    im.thumbnail((size, size), Image.LANCZOS)
    im.save(os.path.join(ROOT, rel), 'WEBP', quality=84, method=6)
    credits[rel] = os.path.relpath(path, ROOT)
    return rel

def pick(kind, key, wiki_url, size, name):
    """(image path, source key): a local file from sources/<kind>/ if there is one, else the wiki's."""
    f = local_src(kind, key)
    return (localize_file(f, name, size), kind) if f else (localize(wiki_url, size), 'wiki')

ids = []
for c in cookies:
    art, art_by = pick('illustrations', c['id'], c['img']['art'], 1100, 'src-art-' + c['id'])
    stand, stand_by = pick('models', c['id'], c['img']['stand'], 640, 'src-model-' + c['id'])
    ids.append(f"{c['id']}\t{c['name']}")
    c['img'] = {'head': localize(c['img']['head'], 192), 'art': art, 'stand': stand, 'by': {'art': art_by, 'stand': stand_by}}
    c['img']['card'] = card(c['img']['stand'] or c['img']['art'], c['id'])
    c['img']['cut'] = {'art': cut(c['img']['art'], c['id']), 'stand': cut(c['img']['stand'], c['id'] + '-stand')}
    for cos in c['costumes']:
        cos['id'] = c['id'] + '--' + slugify(cos['name'])
        ids.append(f"{cos['id']}\t{c['name']}: {cos['name']}")
        cos['img'], img_by = pick('models', cos['id'], cos['img'], 640, 'src-model-' + cos['id'])
        if img_by == 'wiki' and cos['img'] and 'illustration' in cos['img']:   # the wiki sometimes files the illustration as the model
            cos['img'] = None
        if cos['id'] in WRONG_MODEL: cos['img'] = None
        cos['art'], art_by = pick('illustrations', cos['id'], cos['art'], 1100, 'src-art-' + cos['id'])
        cos['by'] = {'art': art_by, 'img': img_by}
        cos['icon'] = localize(cos['icon'], 160)
        cos['card'] = card(cos['art'] or cos['img'], 'cos-' + cos['id'])
        cos['cut'] = {'art': cut(cos['art'], 'cos-' + cos['id']), 'img': cut(cos['img'], 'cos-' + cos['id'] + '-stand')}
os.makedirs(os.path.join(ROOT, 'sources'), exist_ok=True)
open(os.path.join(ROOT, 'sources', 'ids.txt'), 'w').write('# id<TAB>name: name files in sources/models/ and sources/illustrations/ after these ids\n' + '\n'.join(ids) + '\n')
for sp in spells:
    sp['img'] = localize(sp['img'], 128)
promo = {k: localize(v, 1600) for k, v in promo.items()}
rarityIcons = {k: localize(v, 320) for k, v in rarityIcons.items()}
uiIcons = {k: localize(v, 64) for k, v in uiIcons.items()}

json.dump(CUTS, open(CUTS_PATH, 'w'))
data = {'generated': datetime.date.today().isoformat(), 'source': 'https://cookierun.wiki/w/List_of_Cookies/OvenSmash',
        'cookies': cookies, 'spells': spells, 'promo': promo, 'rarityIcons': rarityIcons, 'uiIcons': uiIcons, 'credits': credits, 'imageSources': IMAGE_SOURCES}
with open(OUT, 'w') as f:
    f.write('/* Generated by tools/build_ovensmash.py from cookierun.wiki (CC BY-SA). Do not edit by hand. */\n')
    f.write('window.BB_DATA = window.BB_DATA || {};\nwindow.BB_DATA.ovensmash = ')
    json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
    f.write(';\n')
print('wrote', OUT, len(cookies), 'cookies', sum(len(c['costumes']) for c in cookies), 'costumes', len(spells), 'spells')
missing = [c['name'] for c in cookies if not c['img']['head'] or not c['img']['art']]
print('missing images:', missing)
