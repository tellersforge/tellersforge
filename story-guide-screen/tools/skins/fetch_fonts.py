"""Fetches the skins' fonts from Google Fonts (all SIL Open Font Licence), keeps only the
Latin letters and the signs the app shows, and removes overlapping outlines (without that,
Compose on the desktop draws pale patches where strokes cross). Writes them to
hostApp/src/main/resources/web/fonts/. Run from story-guide-screen/: python3 tools/skins/fetch_fonts.py
"""
import json, os, re, urllib.request, io
from fontTools.ttLib import TTFont
from fontTools import subset
from fontTools.ttLib.removeOverlaps import removeOverlaps

OUT = 'hostApp/src/main/resources/web/fonts'
fonts = json.load(open('tools/skins/fonts.json'))
TEXT = ''.join(chr(c) for c in list(range(0x20, 0x7f)) + list(range(0xa0, 0x180))) + '‘’“”–—…•·−×÷→←↑↓▸▾◂►★☆✓✗°′″€£'
def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'curl/8'}), timeout=60).read()
done = 0
for fam, files in fonts.items():
    for w, it, fn in files:
        dest = os.path.join(OUT, fn)
        if os.path.exists(dest): continue
        q = fam.replace(' ', '+')
        css = None
        for spec in ([f'ital,wght@{1 if it else 0},{w}'] + ([f'wght@{w}'] if not it else []) + [f'ital@{1 if it else 0}', '']):
            try:
                css = get(f'https://fonts.googleapis.com/css2?family={q}' + (':' + spec if spec else '')).decode(); break
            except Exception:
                continue
        if not css: print('MISSING', fam, w, it); continue
        url = re.search(r'url\((https://[^)]+\.ttf)\)', css).group(1)
        f = TTFont(io.BytesIO(get(url)))
        opts = subset.Options(); opts.layout_features = ['*']; opts.name_IDs = ['*']; opts.notdef_outline = True
        sub = subset.Subsetter(opts); sub.populate(text=TEXT); sub.subset(f)
        if 'glyf' in f:
            try: removeOverlaps(f)
            except Exception as e: print('overlaps', fn, e)
        f.save(dest); done += 1
print('fetched', done)
