"""Shared helpers for the game builders: MediaWiki API access with an on-disk cache,
and image localising (download once, resize, store as WebP, trim figures)."""
import json, os, re, time, urllib.parse, urllib.request, hashlib

API = 'https://cookierun.wiki/mw/api.php'
UA = {'User-Agent': 'Batchbook-fan-site-builder'}


class Wiki:
    def __init__(self, cache, refresh=False):
        self.cache, self.refresh = cache, refresh
        os.makedirs(cache, exist_ok=True)

    def q(self, **p):
        p.setdefault('format', 'json'); p.setdefault('formatversion', '2')
        req = urllib.request.Request(API + '?' + urllib.parse.urlencode(p), headers=UA)
        for i in range(4):
            try:
                return json.load(urllib.request.urlopen(req, timeout=60))
            except Exception as e:  # noqa
                err = e; time.sleep(2 * (i + 1))
        raise err

    def cached(self, name, fn):
        path = os.path.join(self.cache, name)
        if os.path.exists(path) and not self.refresh:
            return json.load(open(path))
        data = fn(); json.dump(data, open(path, 'w'), indent=1); return data

    def catmembers(self, cat):
        out, cont = [], {}
        while True:
            d = self.q(action='query', list='categorymembers', cmtitle='Category:' + cat, cmlimit=500, **cont)
            out += [m['title'] for m in d['query']['categorymembers']]
            if 'continue' not in d: return out
            cont = d['continue']

    def contents(self, titles):
        res = {}
        for i in range(0, len(titles), 50):
            d = self.q(action='query', prop='revisions', rvprop='content', rvslots='main', redirects=1, titles='|'.join(titles[i:i + 50]))
            back = {r['to']: r['from'] for r in d['query'].get('redirects', [])}
            for p in d['query']['pages']:
                if 'revisions' in p: res[back.get(p['title'], p['title'])] = p['revisions'][0]['slots']['main']['content']
        return res

    def imageurls(self, files):
        res = {}
        files = sorted(set(files))
        for i in range(0, len(files), 50):
            d = self.q(action='query', prop='imageinfo', iiprop='url', titles='|'.join(files[i:i + 50]))
            norm = {n['to']: n['from'] for n in d['query'].get('normalized', [])}
            for p in d['query']['pages']:
                if 'imageinfo' in p:
                    res[p['title']] = p['imageinfo'][0]['url']
                    if p['title'] in norm: res[norm[p['title']]] = p['imageinfo'][0]['url']
        return res


def file_key(name):
    """'toa portrait x.png' -> 'File:Toa portrait x.png' (MediaWiki capitalises the first letter)."""
    n = name.strip().replace('_', ' ')
    if n.lower().startswith('file:'): n = n[5:].strip()
    return 'File:' + n[:1].upper() + n[1:]


class Images:
    """Localises images into assets/img/<sub>/ as WebP. credits maps each file to where it came from."""
    def __init__(self, root, sub, cache):
        self.root, self.sub, self.cache = root, sub, cache
        self.dir = os.path.join(root, 'assets', 'img', sub)
        os.makedirs(self.dir, exist_ok=True)
        self.credits = {}
        self._cuts_path = os.path.join(cache, 'cuts.json')
        self._cuts = json.load(open(self._cuts_path)) if os.path.exists(self._cuts_path) else {}

    def save_cuts(self):
        json.dump(self._cuts, open(self._cuts_path, 'w'))

    def _save(self, im, rel, quality=82):
        im.save(os.path.join(self.root, rel), 'WEBP', quality=quality, method=6)

    def localize(self, url, size):
        if not url: return None
        from PIL import Image
        name = re.sub(r'[^a-z0-9]+', '-', urllib.parse.unquote(url.rsplit('/', 1)[-1]).lower().rsplit('.', 1)[0]).strip('-')
        rel = f'assets/img/{self.sub}/{name}.webp'
        if not os.path.exists(os.path.join(self.root, rel)):
            raw = os.path.join(self.cache, 'img', hashlib.md5(url.encode()).hexdigest())
            os.makedirs(os.path.dirname(raw), exist_ok=True)
            if not os.path.exists(raw):
                for i in range(3):
                    try:
                        open(raw, 'wb').write(urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60).read()); break
                    except Exception as e:  # noqa
                        print('retry', url, e); time.sleep(2)
                else:
                    return None
            im = Image.open(raw)
            im = im.convert('RGBA') if im.mode in ('P', 'LA', 'RGBA', 'L') else im.convert('RGB')
            im.thumbnail((size, size), Image.LANCZOS)
            self._save(im, rel)
        self.credits[rel] = url
        return rel

    def localize_file(self, path, name, size):
        from PIL import Image
        rel = f'assets/img/{self.sub}/{name}.webp'
        im = Image.open(path)
        im = im.convert('RGBA') if im.mode in ('P', 'LA', 'RGBA', 'L') else im.convert('RGB')
        im.thumbnail((size, size), Image.LANCZOS)
        self._save(im, rel, 84)
        self.credits[rel] = os.path.relpath(path, self.root)
        return rel

    def local_src(self, kind, key):
        for ext in ('png', 'webp', 'jpg', 'jpeg'):
            p = os.path.join(self.root, 'sources', self.sub, kind, f'{key}.{ext}')
            if os.path.exists(p): return p
        return None

    def pick(self, kind, key, wiki_url, size, name):
        """(image path, source key): a file from sources/<sub>/<kind>/ wins over the wiki's."""
        f = self.local_src(kind, key)
        return (self.localize_file(f, name, size), kind) if f else (self.localize(wiki_url, size), 'wiki')

    def cut(self, rel, cid, maxside=820):
        """Trim a figure to its silhouette; ar = width/height, (fx, fy) = head position (0..1)."""
        if not rel: return None
        out = f'assets/img/{self.sub}/cut-{cid}.webp'
        key = f'{rel}|{os.path.getmtime(os.path.join(self.root, rel))}|{maxside}'
        if self._cuts.get(out, {}).get('key') == key and os.path.exists(os.path.join(self.root, out)):
            return self._cuts[out]['m']
        from PIL import Image
        im = Image.open(os.path.join(self.root, rel)).convert('RGBA')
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
        fy = sum(i * v for i, v in enumerate(rows)) / (sum(rows) or 1) / h
        im.thumbnail((maxside, maxside), Image.LANCZOS)
        self._save(im, out, 80)
        m = {'src': out, 'ar': round(w / h, 3), 'fx': round(fx, 3), 'fy': round(fy, 3)}
        self._cuts[out] = {'key': key, 'm': m}
        return m
