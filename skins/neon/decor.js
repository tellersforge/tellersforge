/* Neon Alley page decor (a rain-wet megacity back alley at night: cheap street food, worn tech, stims).
 * Things left lying on the smoked polycarbonate, each drawn from the view that reads at a glance: a pair of
 * disposable wooden chopsticks, a single white wireless earbud, a black USB data stick with a small lit cyan LED,
 * folded mirrored sunglasses that reflect the neon (each once, random page); stubbed-out cigarette butts several
 * times; a stim autoinjector only about a quarter of the time.
 * Painted per pixel by skins/lib/decor.js (TFDecor.layers): every curved part has its own height field, lit from
 * the top left, with tight contact shadows.
 */
(function (global) {
  'use strict';
  const ITEMS = { sticks: { L: 46, T: 10 }, earbud: { L: 18, T: 16 }, drive: { L: 30, T: 10 }, shades: { L: 40, T: 16 }, butt: { L: 15, T: 5 }, stim: { L: 34, T: 8 } };
  const SIZE = { sticks: 1.5, earbud: 1.4, drive: 1.4, shades: 1.5, butt: 1.3, stim: 1.4 };
  for (const k in ITEMS) { ITEMS[k].L *= SIZE[k] || 1; ITEMS[k].T *= SIZE[k] || 1; }
  const lay = (...a) => global.TFDecor.layers(...a);
  const hs = (i, j) => { let q = Math.imul(i * 374761393 + j * 668265263 + 977, 1274126177); q ^= q >>> 13; q = Math.imul(q, 1103515245); return ((q ^ (q >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy); return (hs(i, j) * (1 - ux) + hs(i + 1, j) * ux) * (1 - uy) + (hs(i, j + 1) * (1 - ux) + hs(i + 1, j + 1) * ux) * uy; };
  const cyl = (y, r) => Math.sqrt(Math.max(0, 1 - (y / r) ** 2));
  const WOOD = [[96, 70, 40], [150, 116, 72], [196, 160, 110], [226, 198, 150], [246, 232, 200]];
  const WHITE = [[120, 124, 132], [176, 180, 188], [214, 218, 224], [236, 238, 242], [252, 252, 252]];
  const BLACK = [[10, 10, 12], [24, 25, 28], [40, 42, 46], [64, 66, 72], [120, 124, 132]];
  const STEEL = [[60, 62, 68], [104, 108, 116], [150, 154, 162], [196, 200, 206], [240, 242, 246]];
  const ORANGE = [[110, 36, 6], [170, 64, 14], [220, 100, 28], [244, 146, 70], [255, 206, 150]];
  const CORK = [[90, 52, 20], [140, 88, 40], [184, 128, 70], [212, 166, 108], [236, 206, 160]];
  const CYAN = [120, 240, 255], PINK = [255, 70, 190];

  function strew(g, kind, r) { const s = SIZE[kind] || 1; g.save(); g.scale(s, s); paint(g, kind, r); g.restore(); }

  function paint(g, kind, r) {
    const off = r() * 300;
    if (kind === 'sticks') {
      // a pair of cheap split-wood chopsticks, still joined near the top end and pulled apart toward the tips, square
      // in section (a flat top face and one lit bevel), fine grain along the length
      const stick = (sgn) => (x, y) => { if (x < -22 || x > 22) return null; const t = (x + 22) / 44, spread = sgn * (0.9 + 3.2 * Math.max(0, t - 0.25)), w = 1.05 - 0.45 * t, v = y - spread;
        if (Math.abs(v) > w) return null; const grain = 0.08 * (vn(x * 0.35 + off + sgn * 40, v * 6) - 0.5);
        return { c: [0, 0, 0], rp: WOOD, t: 0.55 + grain + (v < -w * 0.4 ? 0.12 : 0) - (v > w * 0.5 ? 0.1 : 0), h: 1.2, sp: 0.05, sx: 8 }; };
      lay(g, -24, -7, 24, 7, [stick(1), stick(-1)]);
    } else if (kind === 'earbud') {
      // one white wireless earbud lying on its side: a glossy round head with a dark mesh grille and a short stem
      const head = (x, y) => { const d = Math.hypot(x + 3, y + 2) / 5.2; if (d > 1) return null; const grille = Math.hypot((x + 4.6) / 1.5, (y + 1.4) / 0.8) < 1;
        return grille ? { c: [0, 0, 0], rp: BLACK, t: 0.35 + 0.15 * ((Math.floor(x * 4) + Math.floor(y * 4)) & 1), h: 1.8, sp: 0.1, sx: 10 } : { c: [0, 0, 0], rp: WHITE, t: 0.55, h: 3.2 * Math.sqrt(1 - d * d), sp: 0.9, sx: 50 }; };
      const stem = (x, y) => { const u = (x - 0) * 0.6 + (y - 0) * 0.8, v = -(x - 0) * 0.8 + (y - 0) * 0.6; if (u < 0 || u > 9.5 || Math.abs(v) > 1.5) return null;
        const cap = u > 8.6; return { c: [0, 0, 0], rp: cap ? STEEL : WHITE, t: cap ? 0.6 : 0.52, h: 2.6 * cyl(v, 1.5), sp: 0.9, sx: 50 }; };
      lay(g, -9, -8, 8, 10, [stem, head]);
    } else if (kind === 'drive') {
      // a black USB data stick: soft-touch plastic body, a steel plug with its two square holes, a key-ring loop at
      // the back and a small cyan LED lit in the body
      const body = (x, y) => { const ex = Math.max(0, Math.abs(x - 1) - 8), ey = Math.max(0, Math.abs(y) - 1.6), d = Math.hypot(ex, ey); if (d > 2.2) return null;
        const ld = Math.hypot(x - 6.5, y); if (ld < 0.7) return { c: [220, 255, 255], h: 2.4, m: 'raw' };
        if (ld < 2.6) { const k = (1 - ld / 2.6) ** 2; return { c: [52 + 80 * k, 54 + 190 * k, 60 + 195 * k], h: 2.4 * cyl(d, 2.2), m: 'raw' }; }
        return { c: [0, 0, 0], rp: BLACK, t: 0.5 + 0.04 * (vn(x * 2 + off, y * 2) - 0.5), h: 2.4 * cyl(d, 2.2), sp: 0.25, sx: 14 }; };
      const plug = (x, y) => { if (x < -14 || x > -6 || Math.abs(y) > 2.6) return null; const hole = x > -12.6 && x < -10.8 && Math.abs(Math.abs(y) - 1.1) < 0.55 || x > -9.4 && x < -7.6 && Math.abs(Math.abs(y) - 1.1) < 0.55;
        return { c: [0, 0, 0], rp: STEEL, t: hole ? 0.05 : 0.5 + (y < 0 ? 0.15 : -0.1), h: hole ? 0.6 : 1.4, sp: 0.6, sx: 30 }; };
      const loop = (x, y) => { const d = Math.hypot(x - 12.4, y); return d < 1.6 && d > 0.8 ? { c: [0, 0, 0], rp: BLACK, t: 0.45, h: 1.6, sp: 0.2, sx: 12 } : null; };
      lay(g, -15, -5, 15, 5, [plug, loop, body]);
    } else if (kind === 'shades') {
      // folded mirrored sunglasses, lenses up: two rounded lenses in a thin black frame and bridge, the folded arms
      // showing as thin black bars across the lower lens edge; the mirror coating holds a pink-to-cyan neon reflection
      const lens = (cx) => (x, y) => { const u = (x - cx) / 8.6, v = (y + 0.5) / 6.4, d = Math.pow(Math.abs(u), 2.6) + Math.pow(Math.abs(v), 2.6); if (d > 1) return null;
        if (d > 0.78) return { c: [0, 0, 0], rp: BLACK, t: 0.5, h: 1.8, sp: 0.4, sx: 20 };
        const s = (y + 6) / 12 + 0.25 * (x - cx) / 9, mx = Math.min(1, Math.max(0, s)), c = PINK.map((p, k) => p * (1 - mx) + CYAN[k] * mx).map(c => c * 0.62);
        const glint = Math.exp(-(((x - cx + 3.6) * 0.6 + (y + 3.6)) ** 2) * 0.5) * (Math.abs((x - cx) - (y + 0.5)) < 6 ? 1 : 0);
        return { c: c.map(v => Math.min(255, v + 150 * glint)), h: 1.4, m: 'raw' }; };
      const bridge = (x, y) => (Math.abs(x) < 2.6 && y > -4.2 - 0.3 * Math.cos(x) && y < -2.8) ? { c: [0, 0, 0], rp: BLACK, t: 0.5, h: 1.6, sp: 0.4, sx: 20 } : null;
      const arm = (x, y) => (Math.abs(y - 3.4 - 0.05 * x) < 0.75 && Math.abs(x) < 17.5) ? { c: [0, 0, 0], rp: BLACK, t: 0.45 + (y < 3.4 ? 0.1 : 0), h: 2.2, sp: 0.4, sx: 20 } : null;
      lay(g, -20, -8, 20, 8, [lens(-9.8), lens(9.8), bridge, arm]);
    } else if (kind === 'butt') {
      // a stubbed-out cigarette butt: a cork-coloured speckled filter, a short length of white paper bent and crushed
      // at the end, grey ash and a dark scorched rim
      const bend = r() * 0.5 - 0.25;
      g.rotate(r() * Math.PI * 2);
      const filt = (x, y) => (x > -7 && x < 0 && Math.abs(y) < 1.4) ? { c: [0, 0, 0], rp: CORK, t: 0.58 - 0.22 * (hs(Math.floor(x * 4 + off), Math.floor(y * 4)) > 0.8 ? 1 : 0), h: 1.4 * cyl(y, 1.4), sp: 0.05, sx: 8 } : null;
      const paper = (x, y) => { if (x < 0 || x > 6) return null; const yy = y - bend * x * x * 0.12, w = 1.4 - (x > 4 ? (x - 4) * 0.25 : 0); if (Math.abs(yy) > w) return null;
        const ash = x > 5, crease = Math.abs(Math.sin(x * 2.2 + off)) < 0.15 && x > 3;
        return { c: [0, 0, 0], rp: ash ? STEEL : WHITE, t: ash ? 0.25 : 0.5 - (crease ? 0.18 : 0) - (x > 4.6 ? 0.12 : 0), h: 1.4 * cyl(yy, w), sp: 0.05, sx: 8 }; };
      lay(g, -8, -3, 7.5, 3, [filt, paper]);
    } else if (kind === 'stim') {
      // a stim autoinjector pen: a white plastic barrel, a clear window showing the amber dose, an orange safety cap at
      // the back and a steel needle shroud at the tip
      const barrel = (x, y) => { if (x < -12 || x > 12 || Math.abs(y) > 2.8) return null; const win = x > -2 && x < 6 && Math.abs(y) < 1.6;
        if (win) return { c: [255, 170, 40].map(c => c * (0.55 + 0.4 * cyl(y, 1.6))), h: 2.6, m: 'raw' };
        return { c: [0, 0, 0], rp: WHITE, t: 0.48 - (Math.abs(x + 6) < 0.25 ? 0.2 : 0), h: 2.8 * cyl(y, 2.8), sp: 0.6, sx: 30 }; };
      const cap = (x, y) => (x <= -12 && x > -17 && Math.abs(y) < 3.1) ? { c: [0, 0, 0], rp: ORANGE, t: 0.55 - (Math.abs(x + 14.5) < 0.3 ? 0.15 : 0), h: 3 * cyl(y, 3.1), sp: 0.4, sx: 20 } : null;
      const tip = (x, y) => (x >= 12 && x < 16 && Math.abs(y) < 2.2 - (x - 12) * 0.2) ? { c: [0, 0, 0], rp: STEEL, t: 0.55, h: 2.2 * cyl(y, 2.2), sp: 0.8, sx: 40 } : null;
      lay(g, -18, -5, 17, 5, [barrel, cap, tip]);
    }
  }

  global.TFNeonDecor = { items: ITEMS, strew, repeat: 'butt', repeatN: [3, 5], rare: [], prefer: { sticks: { page: 1, x0: 0.62, x1: 0.86, y0: 0.33, y1: 0.37, ang: 0.12 } }, areaPer: 30000, block: '.display,.hero,.keys,.console' };
})(window);
