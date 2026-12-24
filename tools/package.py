#!/usr/bin/env python3
"""Package CrumbLog for sharing.

  dist/crumblog.html       one self-contained file: CSS, JS and every image inlined
  dist/crumblog-site.zip   the site folder (open index.html, or upload to any static host)
  dist/artifact/            the same pages with images inside each script, for hosts that limit file counts

Only files tracked by git are packaged, which is exactly what the pages load.
Run from the repository root:  python3 tools/package.py
"""
import base64, os, re, subprocess, zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = os.path.join(ROOT, 'dist')
SKIP = ('tools/', 'sources/', 'README.md', '.gitignore')

files = [f for f in subprocess.check_output(['git', 'ls-files'], cwd=ROOT, text=True).split('\n')
         if f and not f.startswith(SKIP)]
os.makedirs(DIST, exist_ok=True)
read = lambda p: open(os.path.join(ROOT, p), encoding='utf-8').read()

# 1) zip of the site folder
zpath = os.path.join(DIST, 'crumblog-site.zip')
with zipfile.ZipFile(zpath, 'w', zipfile.ZIP_DEFLATED) as z:
    for f in files:
        z.write(os.path.join(ROOT, f), 'crumblog/' + f)

# 2) single HTML file
images = {f: 'data:image/webp;base64,' + base64.b64encode(open(os.path.join(ROOT, f), 'rb').read()).decode()
          for f in files if f.endswith('.webp')}
pat = re.compile(r'assets/img/[\w./-]+\.webp')
fonts = {f: 'data:font/woff2;base64,' + base64.b64encode(open(os.path.join(ROOT, f), 'rb').read()).decode()
         for f in files if f.endswith('.woff2')}
inline = lambda text: pat.sub(lambda m: images.get(m.group(0), m.group(0)), text)

html = read('index.html')
# CSS: inline it, and its fonts (url("../fonts/X.woff2") is relative to the CSS file)
inline_css = lambda css, at: re.sub(r'url\("?([^")]+\.woff2)"?\)', lambda m: 'url("' + fonts[os.path.normpath(os.path.join(os.path.dirname(at), m.group(1)))] + '")', inline(css))
html = re.sub(r'<link rel="stylesheet" href="(assets/[\w/.-]+\.css)">',
              lambda m: '<style>\n' + inline_css(read(m.group(1)), m.group(1)) + '\n</style>', html)
html = re.sub(r'<link rel="preload" href="[^"]+\.woff2"[^>]*>\n?', '', html)   # the font is inside the file now
def script(m):
    js = inline(read(m.group(1)))
    assert '</script' not in js.lower(), m.group(1)
    return '<script>\n' + js + '\n</script>'
html = re.sub(r'<script src="([^"]+\.js)"></script>', script, html)
html = inline(html)
hpath = os.path.join(DIST, 'crumblog.html')
open(hpath, 'w', encoding='utf-8').write(html)

# 3) few-file folder: each page file keeps its own path, with its images inlined
import shutil
adir = os.path.join(DIST, 'artifact')
shutil.rmtree(adir, ignore_errors=True)
page_files = ['index.html'] + re.findall(r'<link rel="stylesheet" href="([^"]+)">', read('index.html')) + re.findall(r'<script src="([^"]+)"></script>', read('index.html'))
for f in page_files:
    text = read(f)
    text = inline_css(text, f) if f.endswith('.css') else inline(text)
    os.makedirs(os.path.dirname(os.path.join(adir, f)) or adir, exist_ok=True)
    open(os.path.join(adir, f), 'w', encoding='utf-8').write(text)
big = max((os.path.getsize(os.path.join(adir, f)), f) for f in page_files)
print(f'{adir}: {len(page_files)} files, largest {big[1]} {big[0] / 1e6:.1f} MB')

left = sorted(set(pat.findall(html)) - set(images))
print(f'{hpath}: {os.path.getsize(hpath) / 1e6:.1f} MB, {len(images)} images inlined')
print(f'{zpath}: {os.path.getsize(zpath) / 1e6:.1f} MB, {len(files)} files')
print(f'{len(left)} image paths left un-inlined (build intermediates the pages never load)')
