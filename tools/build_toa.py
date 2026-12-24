#!/usr/bin/env python3
"""Build games/toa/data.js (CookieRun: Tower of Adventures) from the Cookie Run Wiki.

Usage:  python3 tools/build_toa.py [--cache DIR] [--refresh]

Reads every playable Tower of Adventures Cookie, its costumes, the artifacts (for each
Cookie's signature artifact) and the element equipment sets through the public MediaWiki
API, localises the official art to assets/img/toa/ and writes a plain JS file.
Files in sources/toa/illustrations/<id>.png and sources/toa/models/<id>.png win over the
wiki's images (sources/toa/ids.txt lists the ids).
"""
import json, os, re, sys, datetime, urllib.parse
sys.path.insert(0, os.path.dirname(__file__))
from wikiparse import find_templates, split_params, section, clean
from wikiapi import Wiki, Images, file_key

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'games', 'toa', 'data.js')
args = sys.argv[1:]
CACHE = args[args.index('--cache') + 1] if '--cache' in args else os.path.join(ROOT, '.cache', 'toa')
w = Wiki(CACHE, '--refresh' in args)
IM = Images(ROOT, 'toa', CACHE)

# ---------------------------------------------------------------- fetch
titles = w.cached('titles.json', lambda: w.catmembers('Playable Cookies (Tower of Adventures)'))
pages = w.cached('cookies.json', lambda: w.contents(titles))
cos_pages = w.cached('costumes.json', lambda: w.contents([t + '/Costumes' for t in titles]))
art_titles = w.cached('artifact-titles.json', lambda: {r: w.catmembers(f'{r} Artifacts') for r in ('Common', 'Rare', 'Epic', 'Legendary')})
art_pages = w.cached('artifacts.json', lambda: w.contents(sorted({t for v in art_titles.values() for t in v})))
misc = w.cached('misc.json', lambda: w.contents(['Elements/Tower of Adventures', 'Cookie Run: Tower of Adventures']))
elements_page, main_page = misc['Elements/Tower of Adventures'], misc['Cookie Run: Tower of Adventures']


def slugify(s):
    return re.sub(r'[^a-z0-9]+', '-', s.lower().replace(' cookie', '')).strip('-')

def key_of(title):
    base = title.replace('/Tower of Adventures', '')
    return base, re.sub(r'\s*Cookie$', '', base)

def letters(s):
    return re.sub(r'[^a-z]', '', s.lower().replace('ñ', 'n').replace('é', 'e'))

names = {}
for t in titles:
    base, short = key_of(t)
    names[letters(short)] = base
names.update({'gb': 'GingerBrave', 'gingerbrave': 'GingerBrave', 'dc': 'Dark Choco Cookie'})

def gallery_files(text):
    out = []
    for g in re.findall(r'<gallery[^>]*>(.*?)</gallery>', text, re.S):
        for ln in g.strip().split('\n'):
            parts = [x.strip() for x in ln.split('|')]
            if parts[0]: out.append((parts[0], parts[-1] if len(parts) > 1 else ''))
    return out

def infobox_raw(v):
    return (find_templates(v, 'Toa cookie infobox') or [''])[0]

ELEMENTS = ['fire', 'water', 'wind', 'earth', 'light', 'dark', 'mystic']

def equipment_sets():
    sets = {}
    for el in ELEMENTS:
        sec = re.search(r'===\s*%s Equipment\s*===(.*?)(?=\n==|\Z)' % el.title(), elements_page, re.S | re.I)
        if not sec: continue
        for m in re.finditer(r'\{\{gallery header\|([^|]+)\|[^<]*(<gallery.*?</gallery>)', sec.group(1), re.S):
            pieces = [(f, re.sub(r'[\[\]]', '', cap)) for f, cap in gallery_files(m.group(2))]
            sets.setdefault(el, []).append({'name': clean(m.group(1), names, False), 'pieces': pieces})
    return sets

EQUIP = equipment_sets()

def files_wanted():
    f = []
    for v in pages.values():
        f += [file_key(x) for x, _ in gallery_files(infobox_raw(v))]
    for v in cos_pages.values():
        f += [file_key(m.strip()) for m in re.findall(r'image1\s*=\s*([^|}\n]+)', v)]
    for t in art_pages:
        f.append(file_key(f'Toa artifact {t.replace("/Tower of Adventures", "").lower()} thumbnail.png'))
    f += [file_key(f'Toa rarity {r}.png') for r in ('common', 'rare', 'epic', 'legendary')]
    f += [file_key(f'Toa element {e}.png') for e in ELEMENTS]
    f += [file_key(f'Toa role {r}.png') for r in ('fighter', 'tagger', 'support')]
    f += [file_key(x) for x in ('Tower of adventures logo.png', 'App icon tower of adventures.png', 'Toa illustration mode Story Mode.png',
                                'Toa illustration mode raid mode.png', 'Toa illustration mode Glass Labyrinth.png', 'Toa illustration 2.png')]
    for sets in EQUIP.values():
        for s in sets: f += [file_key(p) for p, _ in s['pieces']]
    return f

urls = w.cached('images.json', lambda: w.imageurls(files_wanted()))
def img(name):
    return urls.get(file_key(name)) if name else None


# ---------------------------------------------------------------- parse
def iso_date(s):
    s = re.sub(r'(\d)(st|nd|rd|th)', r'\1', s or '')
    m = re.search(r'([A-Z][a-z]+) (\d{1,2}),? (\d{4})', s)
    if not m: return None
    try: return datetime.datetime.strptime(' '.join(m.groups()), '%B %d %Y').date().isoformat()
    except ValueError: return None

def split_desc(raw):
    """Skill text -> (prose, [[label, value], ...]) from the 'Label: value' lines."""
    txt = clean(raw, names)
    prose, eff = [], []
    for ln in [l.strip() for l in txt.split('\n') if l.strip()]:
        m = re.match(r'^([^:<]{2,70}?):\s*(.+)$', ln)
        if m and re.search(r'\d', m.group(2)) and len(m.group(2)) < 90:
            eff.append([m.group(1).strip(), m.group(2).strip()])
        else:
            prose.append(ln)
    return ' '.join(prose), eff

SKILLS = [('p', 'passive', 'Passive'), ('b', 'basic', 'Basic attack'), ('c', 'charge', 'Charge-up attack'), ('e', 'enhanced', 'Enhanced attack'),
          ('s', 'special', 'Special skill'), ('se', 'special2', 'Enhanced special skill'), ('u', 'ultimate', 'Ultimate'), ('h', 'extra', 'Extra'), ('chain', 'chain', 'Chain')]

def parse_skills(v):
    out = []
    for body in find_templates(v, 'Toa skill box')[:1]:
        _, p = split_params(body)
        for k, kind, label in SKILLS:
            for n in ('', '2', '3'):
                name = p.get(f'{k}title{n}')
                if not name: continue
                prose, eff = split_desc(p.get(f'{k}desc{n}', ''))
                cd = next((x[1] for x in eff if x[0].lower() == 'cooldown'), None)
                out.append({'kind': kind, 'label': label, 'name': clean(name, names, False), 'desc': prose,
                            'effects': [x for x in eff if x[0].lower() != 'cooldown'], 'cd': cd})
        if p.get('dash'):
            prose, eff = split_desc(p['dash'])
            out.append({'kind': 'dash', 'label': 'Dash', 'name': clean(p.get('dashtitle', ''), names, False) or 'Dash', 'desc': prose, 'effects': eff, 'cd': None})
    return out

def parse_promotions(v):
    body = (find_templates(v, 'Promotion Effects') or [None])[0]
    if body is None: return []
    _, p = split_params(body)
    out = []
    for lv in ('2', '3', '4', '5'):
        if p.get(lv + 'b'):
            prose, eff = split_desc(p[lv + 'b'])
            out.append({'stars': int(lv), 'name': clean(p.get(lv + 'a', ''), names, False) or 'Stat increase',
                        'desc': ' '.join([prose] + [f'{a}: {b}' for a, b in eff]).strip()})
    return out

def parse_log(v):
    body = (find_templates(v, 'Boarding Log') or [None])[0]
    if body is None: return None
    _, p = split_params(body)
    g = lambda *ks: [clean(p[k], names, False) for k in ks if p.get(k)]
    return {'loves': g('fav1', 'fav2', 'fav3'), 'likes': g('like1', 'like2', 'like3'), 'dislikes': g('dis1', 'dis2'),
            'bonus': {lv: {s: int(re.sub(r'\D', '', p.get(f'{lv}{s}', '0')) or 0) for s in ('hp', 'atk', 'def')} for lv in ('3', '6', '9') if p.get(f'{lv}hp')}}

def parse_changelog(v):
    # A depth-1 bullet with an update link or a date starts an entry; other depth-1 bullets are
    # group headings inside it, deeper bullets are the changes.
    out = []
    for body in find_templates(v, 'Changelog'):
        cur = None
        for ln in body.split('\n'):
            s = ln.strip()
            if not s.startswith('*'): continue
            depth = len(s) - len(s.lstrip('*'))
            text = s.lstrip('*').strip()
            upd = re.search(r"\[\[[^|\]]*\|([^\]]+)\]\]", text) if depth == 1 else None
            if depth == 1 and (upd or iso_date(text)):
                cur = {'update': clean(upd.group(1), names, False) if upd else clean(text.split(' - ')[0], names, False), 'date': iso_date(text), 'changes': []}
                out.append(cur); continue
            if cur is None: continue
            c = clean(text, names)
            if not c: continue
            cur['changes'].append(f'<b>{c}</b>' if depth == 1 else ('↳ ' + c if depth >= 3 else c))
    return [c for c in out if c['changes']]

def parse_costumes(text, cid):
    if not text: return []
    out = []
    parts = re.split(r'^=([^=].*?)=\s*$', text, flags=re.M)
    for i in range(1, len(parts), 2):
        b = parts[i + 1]
        body = (find_templates(b, 'Costumes') or [None])[0]
        if body is None: continue
        _, p = split_params(body)
        name = clean(p.get('title1') or parts[i], names, False)
        story = re.search(r'==\s*Story\s*==\s*(.*?)(?=\n==|\Z)', b, re.S)
        gal = gallery_files(b)
        stand = next((f for f, cap in gal if cap.lower() in ('standing', 'default render')), None)
        out.append({'id': cid + '--' + slugify(name), 'name': name, 'rarity': (p.get('rarity') or '').strip().lower() or None,
                    'released': iso_date(p.get('release_date')), 'limited': (p.get('limited') or '').strip().lower() == 'yes',
                    'how': clean(p.get('obtained_via', ''), names, False) or None,
                    'story': clean(story.group(1), names, False) if story else '',
                    'art': img(p.get('image1', '').strip()), 'img': img(stand)})
    return out

def parse_artifacts():
    sig, all_ = {}, []
    for t, v in art_pages.items():
        body = (find_templates(v, 'Artifacts') or [None])[0]
        if body is None: continue
        _, p = split_params(body)
        name = t.replace('/Tower of Adventures', '')
        owner = re.search(r'signature \[\[[^\]]*\]\] of \{\{\s*nw\s*\|\s*\{\{\s*Tch\s*\|([^}|]+)', v, re.I) or re.search(r'signature \[\[[^\]]*\]\] of \{\{\s*Tch\s*\|([^}|]+)', v, re.I)
        ability_txt = ''
        hm = re.search(r'^!.*Unique Ability.*$', v, re.M)
        if hm:
            body = v[hm.end():]
            body = body[:body.find('\n|}')] if '\n|}' in body else body
            rows = []
            for row in re.split(r'\n\|-[^\n]*', body):
                row = row.strip()
                if not row or row.startswith('!'): continue
                row = re.sub(r'^\|\s*(?:[\w-]+\s*=\s*"[^"]*"\s*)+\|', '', row)   # cell attributes
                rows.append(row.lstrip('|').strip())
            ability_txt = re.sub(r'\n{2,}', '\n', '\n'.join(r for r in rows if r))
        a = {'name': name, 'rarity': (p.get('rarity') or '').strip().lower(), 'stat': clean(p.get('stat', ''), names, False),
             'value': clean(p.get('value', ''), names, False), 'ability': clean(ability_txt, names),
             'img': img(f'Toa artifact {name.lower()} thumbnail.png'), 'wiki': 'https://cookierun.wiki/w/' + urllib.parse.quote(t.replace(' ', '_'))}
        if owner:
            who = names.get(letters(owner.group(1)))
            if who: a['for'] = slugify(who); sig.setdefault(a['for'], a)
        all_.append(a)
    return sig, all_

SIG, ARTIFACTS = parse_artifacts()

cookies = []
for t in titles:
    v = pages[t]
    base, short = key_of(t)
    cid = slugify(base)
    raw = infobox_raw(v)
    info = split_params(re.sub(r'<gallery.*?</gallery>', '', raw, flags=re.S))[1]
    gal = gallery_files(raw)
    pick_g = lambda *caps: next((f for f, c in gal if c.lower() in caps), None)
    quote = find_templates(v, 'Quote')
    ko = re.search(r'\(Korean:\s*([^,)]+)', v)
    trivia = [clean(re.sub(r'^\*+', '', l), names) for l in section(v, 'Trivia').split('\n') if l.strip().startswith('*') and not l.strip().startswith('**')]
    story = re.search(r'==\s*Story\s*==\s*(.*?)(?=\n==|\Z)', v, re.S)
    cookies.append({
        'id': cid, 'name': base, 'short': short,
        'rarity': info.get('rarity', '').strip().lower(), 'element': info.get('element', '').strip().lower(),
        'role': info.get('role', '').strip().lower(), 'type': info.get('type', '').strip().lower(),
        'released': iso_date(info.get('release_date')), 'move': int(re.sub(r'\D', '', info.get('movement_speed', '')) or 0) or None,
        'ascension': clean(info.get('stat_bonus_(ascension)', ''), names, False).replace('\n', ' ') or None,
        'ko': ko.group(1).strip() if ko else None,
        'va': {'ko': clean(info.get('va_kor', ''), names, False) or None, 'ja': clean(info.get('va_jpn', ''), names, False) or None},
        'quote': clean(split_params(quote[0])[0][0], names, False) if quote and split_params(quote[0])[0] else None,
        'story': clean(story.group(1), names).replace("''", '') if story else '',
        'img': {'art': img(pick_g('illustration') or (gal[0][0] if gal else f'Toa portrait {short.lower()}.png')),
                'stand': img(pick_g('standing', 'standard', 'model') or f'Toa standard {short.lower()}.png')},
        'skills': parse_skills(v), 'promotions': parse_promotions(v), 'log': parse_log(v),
        'changelog': parse_changelog(v), 'trivia': [x for x in trivia if x],
        'costumes': parse_costumes(cos_pages.get(t + '/Costumes'), cid),
        'artifact': SIG.get(cid),
        'wiki': 'https://cookierun.wiki/w/' + urllib.parse.quote(t.replace(' ', '_')),
    })
cookies.sort(key=lambda c: (c['released'] or '9999', c['name']))

# ---------------------------------------------------------------- images
def head_crop(cut, cid):
    """A square crop around the head of the illustration, used as the small avatar in lists."""
    if not cut: return None
    from PIL import Image
    im = Image.open(os.path.join(ROOT, cut['src'])).convert('RGBA')
    w_, h_ = im.size
    side = int(min(w_, h_ * .62, max(w_ * .62, h_ * .42)))
    cx = int(cut['fx'] * w_)
    x0 = max(0, min(w_ - side, cx - side // 2))
    im = im.crop((x0, 0, x0 + side, side))
    im.thumbnail((160, 160), Image.LANCZOS)
    rel = f'assets/img/toa/head-{cid}.webp'
    im.save(os.path.join(ROOT, rel), 'WEBP', quality=82, method=6)
    return rel

ids = []
for c in cookies:
    art, art_by = IM.pick('illustrations', c['id'], c['img']['art'], 1100, 'src-art-' + c['id'])
    stand, stand_by = IM.pick('models', c['id'], c['img']['stand'], 640, 'src-model-' + c['id'])
    ids.append(f"{c['id']}\t{c['name']}")
    c['img'] = {'art': art, 'stand': stand, 'by': {'art': art_by, 'stand': stand_by}}
    c['img']['cut'] = {'art': IM.cut(art, c['id']), 'stand': IM.cut(stand, c['id'] + '-stand')}
    c['img']['head'] = head_crop(c['img']['cut']['art'] or c['img']['cut']['stand'], c['id'])
    for o in c['costumes']:
        ids.append(f"{o['id']}\t{c['name']}: {o['name']}")
        o['art'], a_by = IM.pick('illustrations', o['id'], o['art'], 1100, 'src-art-' + o['id'])
        o['img'], i_by = IM.pick('models', o['id'], o['img'], 640, 'src-model-' + o['id'])
        o['by'] = {'art': a_by, 'img': i_by}
        o['cut'] = {'art': IM.cut(o['art'], 'cos-' + o['id']), 'img': IM.cut(o['img'], 'cos-' + o['id'] + '-stand')}
    if c['artifact']: c['artifact'] = dict(c['artifact'], img=IM.localize(c['artifact']['img'], 192))

for a in ARTIFACTS: a['img'] = IM.localize(a['img'], 192) if a.get('for') else None
equipment = {el: [{'name': s['name'], 'pieces': [{'name': n, 'img': IM.localize(img(f), 128)} for f, n in s['pieces']]} for s in sets] for el, sets in EQUIP.items()}
rarityIcons = {r: IM.localize(img(f'Toa rarity {r}.png'), 160) for r in ('common', 'rare', 'epic', 'legendary')}
elementIcons = {e: IM.localize(img(f'Toa element {e}.png'), 96) for e in ELEMENTS}
roleIcons = {r: IM.localize(img(f'Toa role {r}.png'), 96) for r in ('fighter', 'tagger', 'support')}
promo = {k: IM.localize(img(f), 1400) for k, f in {
    'logo': 'Tower of adventures logo.png', 'appicon': 'App icon tower of adventures.png', 'story': 'Toa illustration mode Story Mode.png',
    'raid': 'Toa illustration mode raid mode.png', 'labyrinth': 'Toa illustration mode Glass Labyrinth.png', 'seasoning': 'Toa illustration 2.png'}.items()}

os.makedirs(os.path.join(ROOT, 'sources', 'toa'), exist_ok=True)
open(os.path.join(ROOT, 'sources', 'toa', 'ids.txt'), 'w').write('# id<TAB>name: name files in sources/toa/models/ and sources/toa/illustrations/ after these ids\n' + '\n'.join(ids) + '\n')

data = {'generated': datetime.date.today().isoformat(), 'source': 'https://cookierun.wiki/w/List_of_Cookies/Tower_of_Adventures',
        'version': (re.search(r'\|\s*version\s*=\s*([\d.]+)', main_page) or [None, None])[1],
        'cookies': cookies, 'artifacts': ARTIFACTS, 'equipment': equipment, 'rarityIcons': rarityIcons, 'elementIcons': elementIcons,
        'roleIcons': roleIcons, 'promo': promo, 'credits': IM.credits,
        'imageSources': {'wiki': 'Cookie Run Wiki', 'models': 'CookieRun Comic Studio', 'illustrations': 'Devsisters (official assets)'}}
import html as _html
def unescape(x):   # the page escapes text itself (BB.esc / BB.rich)
    if isinstance(x, str): return _html.unescape(x)
    if isinstance(x, list): return [unescape(i) for i in x]
    if isinstance(x, dict): return {k: unescape(i) for k, i in x.items()}
    return x
data = unescape(data)
IM.save_cuts()
os.makedirs(os.path.dirname(OUT), exist_ok=True)
with open(OUT, 'w') as f:
    f.write('/* Generated by tools/build_toa.py from cookierun.wiki (CC BY-SA). Do not edit by hand. */\n')
    f.write('window.BB_DATA = window.BB_DATA || {};\nwindow.BB_DATA.toa = ')
    json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
    f.write(';\n')
print('wrote', OUT, len(cookies), 'cookies', sum(len(c['costumes']) for c in cookies), 'costumes', len(ARTIFACTS), 'artifacts',
      sum(1 for c in cookies if c['artifact']), 'signatures', {k: len(v) for k, v in equipment.items()})
print('missing art:', [c['name'] for c in cookies if not c['img']['art']], 'missing model:', [c['name'] for c in cookies if not c['img']['stand']])
print('costumes without art:', [o['id'] for c in cookies for o in c['costumes'] if not o['art']])
