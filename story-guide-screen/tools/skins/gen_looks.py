"""Makes the app's catalogue of the JavaScript-painted skins from the previews' styles.

Input: looks.json (from looks.js: each preview's computed text styles and colours) and
skins/README.md (names and eras, in the README's order). Output:
  - shared/.../screens/SkinLooks.kt: colours, fonts and text styles for each skin
  - the SkinId enum entries (printed, pasted into game/StoryPack.kt)
  - fonts.json: the font files the skins need (fetched by fetch_fonts.py)
Run from story-guide-screen/: python3 tools/skins/gen_looks.py <looks.json>
"""
import json, re, sys

looks = json.load(open(sys.argv[1]))
NATIVE = {'tavern-table': 'TavernTable', 'wildlands': 'Wildlands', 'hauler': 'DeepHauler'}
rows = []
for line in open('../skins/README.md'):
    m = re.match(r'\| \[([^\]]+)\]\(([^)/]+)/\) \| ([^|]+) \|', line)
    if m: rows.append((m.group(2), m.group(1), m.group(3).strip()))

def color(s, fallback=None):
    if not s: return fallback
    s = s.strip()
    m = re.match(r'rgba?\(([^)]*)\)', s)
    if m:
        p = [float(x) for x in re.split(r'[\s,/]+', m.group(1).strip()) if x]
        a = p[3] if len(p) > 3 else 1.0
        return (round(p[0]), round(p[1]), round(p[2]), a)
    m = re.match(r'color\(srgb ([^)]*)\)', s)
    if m:
        p = [x for x in re.split(r'[\s/]+', m.group(1).strip()) if x]
        a = float(p[3]) if len(p) > 3 else 1.0
        return (round(float(p[0]) * 255), round(float(p[1]) * 255), round(float(p[2]) * 255), a)
    m = re.match(r'#([0-9a-fA-F]{6})$', s)
    if m:
        h = m.group(1); return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), 1.0)
    return fallback

def k(c):
    r, g, b, a = c
    return 'Color(0x%02X%02X%02X%02X)' % (round(a * 255), r, g, b)

LOADED = set()
def fam(s):
    """The first family in the CSS list that the preview really loaded (skips system fonts such as Papyrus)."""
    if not s: return None
    for f in s['font-family'].split(','):
        f = f.strip().strip('"\'')
        if f in LOADED: return f
    return None

def weight(s): return int(s['font-weight']) if s else 400
def px(v):
    try: return float(v.replace('px', ''))
    except Exception: return 0.0

def shadow(s):
    """First CSS text-shadow as (colour, dx, dy, blur), or None."""
    if not s or s.get('text-shadow', 'none') == 'none': return None
    first = s['text-shadow'].split('),')[0] + ')'
    c = color(re.match(r'(rgba?\([^)]*\)|color\([^)]*\))', first).group(1)) if re.match(r'(rgba?|color)\(', first) else None
    nums = [float(x) for x in re.findall(r'(-?[\d.]+)px', s['text-shadow'].split('),')[0])]
    if not c or len(nums) < 2: return None
    return (c, nums[0], nums[1], nums[2] if len(nums) > 2 else 0)

fonts = {}   # family -> set of (weight, italic)
def need(f, w, it=False):
    if f: fonts.setdefault(f, set()).add((w, it))

def css(c):
    r, g, b, a = c
    return f'rgba({r},{g},{b},{round(a, 3)})'

def textjs(s, fallback_family, colour=None):
    """The same text style for the browser page."""
    f = fam(s) or fallback_family
    size = px(s['font-size']) if s else 15
    sh = shadow(s)
    return {'family': f, 'weight': weight(s), 'color': css(colour or color(s['color'], (0, 0, 0, 1))),
            'ls': round(px(s['letter-spacing']) / size, 3) if s and s['letter-spacing'] not in ('normal', '') and size else 0,
            'upper': bool(s and s['text-transform'] == 'uppercase'),
            'shadow': None if not sh else f'{sh[1]}px {sh[2]}px {sh[3]}px {css(sh[0])}'}

def textspec(s, fallback_family):
    f = fam(s) or fallback_family
    w = weight(s)
    need(f, w, s.get('font-style') == 'italic' if s else False)
    size = px(s['font-size']) if s else 15
    ls = px(s['letter-spacing']) / size if s and s['letter-spacing'] not in ('normal', '') and size else 0.0
    up = bool(s and s['text-transform'] == 'uppercase')
    sh = shadow(s)
    shs = 'null' if not sh else f'TextGlow({k(sh[0])}, {sh[1]}f, {sh[2]}f, {sh[3]}f)'
    return f'TextSpec("{f}", {w}, {k(color(s["color"], (0,0,0,1)))}, {round(ls, 3)}f, {str(up).lower()}, {shs}, {round(size,1)}f)'

# Hero cards whose preview letters are cut into the material (the app can't draw that yet): a plain
# colour that reads on it. Roman Villa's wax tablet: pale letters, as the tablet's scratched capitals.
HERO_TEXT = {'roman': (222, 204, 160, 1.0)}
# The same tablet's numbers: the preview's thin scratched hand is too faint on wax at the app's size (PC test 2026-12-10).
NUMBERS = {'roman': ('Cinzel', 800)}
# Titles carved into pale stone in the preview read too faint in the app: dark ink instead.
TITLE_INK = {'roman': (58, 42, 24)}

def bar_padding(d):
    """The title bar's top and bottom padding in the skin's preview (the last .bar rule), so a band painted
    along the header's foot (Roman Villa's key pattern, Greek frieze...) stays clear of the title."""
    try: src = open(f'../skins/{d}/index.html').read()
    except OSError: return (20.0, 20.0)
    pads = [pm.group(1).strip() for m in re.finditer(r'(?:^|[}\s])\.bar\{([^}]*)\}', src) for pm in [re.search(r'padding:([^;}]*)', m.group(1))] if pm]
    if not pads: return (20.0, 20.0)
    parts = re.findall(r'max\([^)]*\)|calc\([^)]*\)|[\d.]+px|0', pads[-1])
    v = lambda t: float(t[:-2]) if t.endswith('px') else 0.0
    if len(parts) >= 3: return (v(parts[0]), v(parts[2]))
    return (v(parts[0]), v(parts[0])) if parts else (20.0, 20.0)

out, enum, js = [], [], {}
for d, name, era in rows:
    if d in NATIVE: continue
    v = looks[d]
    LOADED.clear(); LOADED.update(x[0] for x in v['fonts'])
    body = fam(v['body']) or 'serif'
    head = fam(v['h2']) or body
    need(body, 400); need(body, 600 if any(w == 600 for w, _ in []) else 700); need(body, 400, True)
    need(head, weight(v['h2']))
    text = color(v['body']['color'])
    muted = color(v['note']['color'], text)
    accent = color(v['turnNow']['color'], text) if v['turnNow'] else color(v['vars']['--red'], text)
    live = color(v['ok']['color'], accent) if v['ok'] else accent
    ai = color(v['ai']['color'], text) if v['ai'] else text
    frame = color(v['rule']['border-top-color'], (text[0], text[1], text[2], 0.3)) if v['rule'] else (text[0], text[1], text[2], 0.3)
    if frame[3] == 0: frame = (text[0], text[1], text[2], 0.3)
    desk = color(v['vars']['--desk'], (30, 30, 30, 1))
    lum = (text[0] * 0.3 + text[1] * 0.59 + text[2] * 0.11)
    panel = (236, 230, 214, 1) if lum < 128 else (40, 42, 46, 1)
    field = (255, 255, 255, 0.3) if lum < 128 else (0, 0, 0, 0.3)
    cell = color(v['cell']['color'], text) if v['cell'] else text
    if cell[3] == 0: cell = text
    cellh3 = color(v['cellH3']['color'], cell) if v['cellH3'] else cell
    if cellh3[3] == 0: cellh3 = cell
    L = lambda c: c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11
    if abs(L(cellh3) - L(cell)) > 100: cellh3 = cell   # a gilt or clipped heading the app can't draw: use the card's text colour
    if d in HERO_TEXT: cell = cellh3 = HERO_TEXT[d]
    cellspan = color(v['cellSpan']['color'], cell) if v['cellSpan'] else cell
    if d in HERO_TEXT: cellspan = cell
    if cellspan[3] == 0: cellspan = cell
    hlum = cell[0] * 0.3 + cell[1] * 0.59 + cell[2] * 0.11
    hpanel = (20, 20, 22, 1) if hlum >= 128 else (236, 230, 214, 1)
    hfield = (255, 255, 255, 0.15) if hlum >= 128 else (255, 255, 255, 0.3)
    hmuted = (cellspan[0], cellspan[1], cellspan[2], 0.75) if cellspan == cell else cellspan
    numfam = fam(v['cellB']) or body
    numw = weight(v['cellB']) if v['cellB'] else 600
    if d in NUMBERS: numfam, numw = NUMBERS[d]
    need(numfam, numw)
    if d in TITLE_INK: v['h1'] = dict(v['h1'], color='rgb(%d,%d,%d)' % TITLE_INK[d], **{'text-shadow': 'rgba(255,255,255,0.45) 0px 1px 0px'})
    face = v['face'] or {}
    pad = round(px(face.get('padding-left', '28px')) * 0.75)
    btn = v['btn'] or v['body']
    btnbox = v['btnBox'] or {}
    js[d] = {'ink': {'text': css(text), 'muted': css(muted), 'accent': css(accent), 'live': css(live), 'frame': css(frame), 'field': css(field), 'desk': css(desk)},
             'hero': {'text': css(cell), 'muted': css(hmuted), 'head': css(cellh3), 'frame': css((cell[0], cell[1], cell[2], 0.3)), 'field': css(hfield)},
             'body': body, 'head': head, 'headWeight': weight(v['h2']), 'numbers': numfam, 'numbersWeight': numw,
             'title': textjs(v['h1'], head), 'button': textjs(btn, body), 'pagePad': pad,
             'buttonPadH': round(px(btnbox.get('padding-left', '24px')) * 0.55)}
    ident = ''.join(p.capitalize() for p in re.split(r'[^a-z0-9]+', d))
    enum.append(f'    @SerialName("{d}") {ident}("{name}", "{era}"),')
    out.append(f'''        "{d}" to JsLook(
            ink = Ink({k(desk)}, {k(panel)}, {k(frame)}, {k(text)}, {k(muted)}, {k(accent)}, {k(live)}, {k(ai)}, {k(field)}),
            heroInk = Ink({k(hpanel)}, {k(hpanel)}, {k((cell[0], cell[1], cell[2], 0.3))}, {k(cell)}, {k(hmuted)}, {k(cellh3)}, {k(cell)}, {k(cell)}, {k(hfield)}),
            body = "{body}", head = "{head}", headWeight = {weight(v['h2'])}, numbers = "{numfam}", numbersWeight = {numw},
            title = {textspec(v['h1'], head)},
            subtitle = {k(color(v['barSmall']['color'], (220, 220, 220, 1)) if v['barSmall'] else (220, 220, 220, 1))},
            button = {textspec(btn, body)},
            heroHead = {textspec(v['cellH3'] or v['h2'], head).replace(k(color((v['cellH3'] or v['h2'])['color'], (0,0,0,1))), k(cellh3))},
            pagePad = {pad},
            barTop = {round(bar_padding(d)[0])},
            barBottom = {round(bar_padding(d)[1])},
            buttonPadH = {round(px(btnbox.get('padding-left', '24px')) * 0.55)},
        ),''')

kt = '''package org.tellersforge.screen.screens

import androidx.compose.ui.graphics.Color

/*
 * The look of each skin painted by its own JavaScript (skins/<skin>/ in the Teller's Forge
 * project), read from the skin's preview page: ink colours on its pages and on its hero card,
 * fonts, and the text styles of the title bar and buttons.
 * Made by tools/skins/gen_looks.py; don't edit by hand, run that again instead.
 */

/** A text style read from a preview: font family and weight, colour, letter spacing (em), capitals, a shadow, size in px. */
class TextSpec(val family: String, val weight: Int, val color: Color, val letterSpacing: Float, val upper: Boolean, val glow: TextGlow?, val size: Float)

/** A CSS text-shadow: colour and offsets/blur in px. */
class TextGlow(val color: Color, val dx: Float, val dy: Float, val blur: Float)

class JsLook(
    val ink: Ink,
    val heroInk: Ink,
    val body: String,
    val head: String,
    val headWeight: Int,
    val numbers: String,
    val numbersWeight: Int,
    val title: TextSpec,
    val subtitle: Color,
    val button: TextSpec,
    val heroHead: TextSpec,
    /** Panel padding in dp. */
    val pagePad: Int,
    /** Button side padding in dp. */
    val buttonPadH: Int,
    /** The title bar's top and bottom padding in dp, as in the preview (room for bands painted along its edges). */
    val barTop: Int = 14,
    val barBottom: Int = 14,
)

object SkinLooks {
    val all: Map<String, JsLook> = mapOf(
''' + '\n'.join(out) + '''
    )

    /** Every font file the skins above use: family to (file, weight, italic). */
    val fonts: Map<String, List<Triple<String, Int, Boolean>>> = mapOf(
FONTS
    )
}
'''
fl = []
fjson = {}
for f in sorted(fonts):
    files = []
    for w, it in sorted(fonts[f]):
        fn = re.sub(r'[^A-Za-z0-9]', '', f) + f'-{w}' + ('i' if it else '') + '.ttf'
        files.append(f'Triple("{fn}", {w}, {str(it).lower()})')
        fjson.setdefault(f, []).append([w, it, fn])
    fl.append(f'        "{f}" to listOf(' + ', '.join(files) + '),')
kt = kt.replace('FONTS', '\n'.join(fl))
open('shared/src/commonMain/kotlin/org/tellersforge/screen/screens/SkinLooks.kt', 'w').write(kt)
json.dump(fjson, open('tools/skins/fonts.json', 'w'), indent=1)
open('hostApp/src/main/resources/web/skins/app/looks.js', 'w').write(
    '/* The look of each JavaScript skin for the browser page (colours, fonts, text styles), read from the\n'
    ' * skins\' previews. Made by tools/skins/gen_looks.py with SkinLooks.kt; don\'t edit by hand. */\n'
    'globalThis.TFLooks = ' + json.dumps({'skins': js, 'fonts': fjson}, separators=(',', ':')) + ';\n')
open('/tmp/enum.txt', 'w').write('\n'.join(enum))
print(len(out), 'skins,', sum(len(x) for x in fjson.values()), 'font files')
