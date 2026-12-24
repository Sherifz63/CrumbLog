"""Small, dependency-free helpers for turning Cookie Run Wiki wikitext into clean data."""
import re, html

def find_templates(text, name):
    """Yield the inner body of every {{name|...}} (case-insensitive), nesting-aware."""
    out = []
    pat = re.compile(r'\{\{\s*' + re.escape(name) + r'\s*(\||\}\})', re.I)
    pos = 0
    while True:
        m = pat.search(text, pos)
        if not m:
            return out
        start = m.start()
        depth, i = 0, start
        while i < len(text):
            if text.startswith('{{', i):
                depth += 1; i += 2; continue
            if text.startswith('}}', i):
                depth -= 1; i += 2
                if depth == 0:
                    break
                continue
            i += 1
        body = text[start + 2:i - 2]
        out.append(body[body.find('|') + 1:] if '|' in body else '')
        pos = i

def split_params(body):
    """Split template body on top-level pipes; return (positional list, named dict)."""
    parts, depth_c, depth_s, cur = [], 0, 0, ''
    i = 0
    while i < len(body):
        two = body[i:i + 2]
        if two == '{{': depth_c += 1; cur += two; i += 2; continue
        if two == '}}': depth_c -= 1; cur += two; i += 2; continue
        if two == '[[': depth_s += 1; cur += two; i += 2; continue
        if two == ']]': depth_s -= 1; cur += two; i += 2; continue
        if body[i] == '|' and depth_c == 0 and depth_s == 0:
            parts.append(cur); cur = ''; i += 1; continue
        cur += body[i]; i += 1
    parts.append(cur)
    pos, named = [], {}
    for p in parts:
        m = re.match(r'\s*([A-Za-z0-9_ ]+?)\s*=(.*)$', p, re.S)
        if m and '{{' not in m.group(1):
            named[m.group(1).strip().lower()] = m.group(2).strip()
        else:
            pos.append(p.strip())
    return pos, named

def section(text, title):
    m = re.search(r'^==\s*' + re.escape(title) + r'\s*==\s*$(.*?)(?=^==[^=]|\Z)', text, re.M | re.S)
    return m.group(1).strip() if m else ''

def clean(s, names=None, keep_markup=True):
    """Wikitext -> safe minimal HTML (only <b>, <i>)."""
    if not s:
        return ''
    s = re.sub(r'<ref[^>]*/>', '', s)
    s = re.sub(r'<ref[^>]*>.*?</ref>', '', s, flags=re.S)
    s = re.sub(r'<!--.*?-->', '', s, flags=re.S)
    def tmpl(m):
        body = m.group(1)
        pos, named = split_params(body)
        head = pos[0].strip().lower() if pos else ''
        args = pos[1:]
        if head == 'tip' and args:
            return args[0]
        if head in ('osch', 'kch', 'gch', 'tch', 'ch', 'cookiehead') and args:
            raw = args[-1] if head == 'cookiehead' else args[0]
            if names:
                key = re.sub(r'[^a-z]', '', raw.lower().replace('cookie', ''))
                if key in names:
                    return names[key]
            t = raw.strip()
            return t if 'cookie' in t.lower() or t.lower() in ('gingerbrave', 'dj miya') else t.title() + ' Cookie'
        if head.startswith('status/') and args:      # {{Status/toa|ATK Up|ATK}} -> ATK
            vals = [a for a in args if a.strip()]
            return vals[-1] if vals else ''
        if head == 'nw' and args:
            return args[0]
        if head in ('rootpagename',):
            return ''
        if head == 'sic':
            return ''
        if head == 'game' and args:
            return {'cros': 'OvenSmash', 'crk': 'Kingdom', 'crob': 'OvenBreak', 'toa': 'Tower of Adventures'}.get(args[0].lower(), args[0])
        return args[0] if args else ''
    for _ in range(4):
        s2 = re.sub(r'\{\{([^{}]*)\}\}', tmpl, s)
        if s2 == s:
            break
        s = s2
    s = re.sub(r'\[\[(?:File|Image):[^\]]*\]\]', '', s)
    s = re.sub(r'\[\[(?:[^|\]]*\|)?([^\]]*)\]\]', r'\1', s)
    s = re.sub(r'\[https?://\S+\s+([^\]]*)\]', r'\1', s)
    s = re.sub(r'<br\s*/?>', '\n', s)
    s = re.sub(r'</?(center|span|div|small|big|abbr|blockquote|u|s|sup|sub|font|poem)[^>]*>', '', s)
    s = html.unescape(s)
    s = html.escape(s, quote=False)
    if keep_markup:
        s = re.sub(r"'''(.*?)'''", r'<b>\1</b>', s)
        s = re.sub(r"''(.*?)''", r'<i>\1</i>', s)
    else:
        s = s.replace("'''", '').replace("''", '')
    s = re.sub(r'[ \t]+', ' ', s)
    return s.strip()
