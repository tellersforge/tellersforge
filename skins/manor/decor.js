/* Gothic Manor page decor (a Victorian manor library in mourning: black crepe, jet, laudanum and letters).
 * Things left lying on the mourning paper, each drawn from the view that reads at a glance: round wire-rimmed
 * spectacles, a black-bordered mourning envelope closed with a red wax seal (no writing), a small amber laudanum
 * bottle with a cork and a blank label (each once, random page); loose polished jet beads several times; a folded
 * straight razor with ivory scales only about a quarter of the time.
 * Painted per pixel by skins/lib/decor.js (TFDecor.layers): every curved part has its own height field, lit from
 * the top left, with tight contact shadows.
 */
(function (global) {
  'use strict';
  const ITEMS = { specs: { L: 38, T: 16 }, letter: { L: 30, T: 20 }, bottle: { L: 24, T: 11 }, jet: { L: 5, T: 5 }, razor: { L: 40, T: 8 } };
  const SIZE = { specs: 1.5, letter: 1.5, bottle: 1.75, jet: 1.6, razor: 1.45 };
  for (const k in ITEMS) { ITEMS[k].L *= SIZE[k] || 1; ITEMS[k].T *= SIZE[k] || 1; }
  const lay = (...a) => global.TFDecor.layers(...a);
  const hs = (i, j) => { let q = Math.imul(i * 374761393 + j * 668265263 + 977, 1274126177); q ^= q >>> 13; q = Math.imul(q, 1103515245); return ((q ^ (q >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy); return (hs(i, j) * (1 - ux) + hs(i + 1, j) * ux) * (1 - uy) + (hs(i, j + 1) * (1 - ux) + hs(i + 1, j + 1) * ux) * uy; };
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const cyl = (v) => Math.sqrt(Math.max(0, 1 - v * v));
  const GOLD = [206, 166, 92], STEEL = [190, 196, 204];
  const JET = [[4, 4, 6], [12, 12, 14], [24, 24, 28], [46, 46, 52], [120, 122, 130]];
  const IVORY = [[150, 132, 100], [196, 180, 146], [226, 214, 184], [242, 234, 212], [252, 248, 236]];
  const CORK = [[90, 58, 30], [136, 96, 56], [176, 134, 86], [206, 170, 120], [232, 206, 164]];
  const WAX = [[60, 6, 8], [100, 14, 14], [140, 26, 22], [176, 52, 42], [220, 120, 100]];

  function strew(g, kind, r) { const s = SIZE[kind] || 1; g.save(); g.scale(s, s); paint(g, kind, r); g.restore(); }

  function paint(g, kind, r) {
    const off = r() * 300;
    if (kind === 'specs') {
      // round spectacles in thin gilt wire, folded: two round lenses with a faint window glint, a keyhole bridge, and
      // the two temples folded back across behind the lenses, their curled ends showing
      const C = [-8.2, 8.2], R = 6, w = 0.45;
      const rim = (x, y) => { for (const cx of C) { const d = Math.hypot(x - cx, y); if (Math.abs(d - R) < w) return { c: GOLD, h: 2.2 + 0.6 * cyl((d - R) / w), m: 'gold' }; } return null; };
      const bridge = (x, y) => { if (Math.abs(x) > 2.3) return null; const yy = -1.6 - 1.4 * Math.cos(x / 2.3 * Math.PI / 2); return Math.abs(y - yy) < w ? { c: GOLD, h: 2.4, m: 'gold' } : null; };
      const temple = (x, y) => { for (const [yy, s] of [[1.6, 1], [3.0, -1]]) { if (Math.abs(x) < 14.3 && Math.abs(y - yy - 0.03 * s * x) < w * 0.9) return { c: GOLD, h: 1.6, m: 'gold' };
          const ex = s * 14.3, d = Math.hypot(x - ex - s * 1.2, y - yy - 1.2); if (s * (x - ex) > 0 && Math.abs(d - 1.4) < w * 0.9) return { c: GOLD, h: 1.6, m: 'gold' }; } return null; };
      const lens = (x, y) => { for (const cx of C) { const d = Math.hypot(x - cx, y); if (d < R - w) { const gl = Math.exp(-(((x - cx + 2.2) * 0.7 + (y + 2.6)) ** 2) * 0.6) * (d < R - 1.5 ? 1 : 0);
          return { c: mix([238, 240, 236], [255, 255, 255], gl), h: 2.2, m: 'raw', a: 0.1 + 0.55 * gl }; } } return null; };
      lay(g, -17, -8, 17, 8, [temple, lens, rim, bridge]);
    } else if (kind === 'letter') {
      // a mourning envelope, back up: heavy cream paper with the black border of mourning stationery, the pointed flap
      // shown by a soft fold shadow, and a red wax seal pressed where the flap meets (a plain ring, no initials)
      const W = 13, H = 8.6, sy = 1.4;
      const paper = (x, y) => { if (Math.abs(x) > W || Math.abs(y) > H) return null; const e = Math.min(W - Math.abs(x), H - Math.abs(y));
        if (e > 0.55 && e < 1.15) return { c: [22, 20, 22], h: 1.1, m: 'matte' };
        const flapEdge = Math.abs(y + H - (H + sy) * (1 - Math.abs(x) / W)), fold = flapEdge < 0.35 ? -0.12 : 0, under = y < -H + (H + sy) * (1 - Math.abs(x) / W) ? 0.02 : 0;
        return { c: mix([236, 228, 210], [190, 176, 150], 0.1 * vn(x * 0.7 + off, y * 0.7) - fold + under), h: 1 + (flapEdge < 0.35 ? 0.15 : 0), m: 'matte' }; };
      const seal = (x, y) => { const d = Math.hypot(x, y - sy) / (3 + 0.35 * Math.sin(Math.atan2(y - sy, x) * 5 + off)); if (d > 1) return null; const ring = Math.abs(d - 0.62) < 0.08;
        return { c: [0, 0, 0], rp: WAX, t: 0.5 - (ring ? 0.18 : 0), h: 1.8 + 1.1 * cyl(d) * (d > 0.7 ? 1 : 0.55) - (ring ? 0.25 : 0), sp: 0.6, sx: 30 }; };
      lay(g, -15, -11, 15, 11, [paper, seal]);
    } else if (kind === 'bottle') {
      // a small apothecary bottle of laudanum lying on its side: amber glass, darker where the tincture lies, a lit
      // highlight streak along the top, a blank paper label, a rolled lip and a cork
      const glass = (x, y) => { let R; if (x > -9 && x < 4) R = 4 - Math.max(0, x - 2) * 0.4 - Math.max(0, -8 - x) * 0.8; else if (x >= 4 && x < 7.4) R = 1.7 + (x > 6.4 ? 0.55 : 0); else return null;
        if (Math.abs(y) > R) return null; const v = y / R, label = x > -6.5 && x < 0.5 && Math.abs(v) < 0.82;
        if (label) return { c: mix([226, 214, 186], [180, 160, 124], 0.18 * vn(x + off, y)), h: 2.6 * cyl(v) + 0.1, m: 'matte' };
        const liquid = v > -0.35 && x < 3, hi = Math.exp(-((v + 0.55) ** 2) * 60);
        return { c: mix(liquid ? [96, 40, 8] : [168, 92, 26], [255, 236, 200], hi * 0.85).map((c, k) => c * (0.7 + 0.3 * cyl(v))), h: 2.6 * cyl(v), m: 'raw' }; };
      const cork = (x, y) => (x >= 7.4 && x < 10 && Math.abs(y) < 1.55) ? { c: [0, 0, 0], rp: CORK, t: 0.55 - 0.15 * (hs(Math.floor(x * 3 + off), Math.floor(y * 3)) > 0.8 ? 1 : 0), h: 2 * cyl(y / 1.55), sp: 0.05, sx: 8 } : null;
      lay(g, -11, -5, 11, 5, [glass, cork]);
    } else if (kind === 'jet') {
      // a loose bead of polished Whitby jet from a broken mourning necklace: deep black, a hard bright window glint
      const R = 1.5 + r() * 0.3;
      const bead = (x, y) => { const d = Math.hypot(x, y) / R; if (d > 1) return null; if (Math.hypot(x, y) < 0.3 && r() < 0) return null;
        return { c: [0, 0, 0], rp: JET, t: 0.45, h: 1.8 * cyl(d), sp: 1.2, sx: 70 }; };
      lay(g, -2.5, -2.5, 2.5, 2.5, [bead]);
    } else if (kind === 'razor') {
      // a folded straight razor: two ivory scales riveted at each end with the steel blade folded between them, its
      // spine showing along the top edge, and the curled tang standing out at the pivot end
      const scale = (x, y) => { if (Math.abs(x) > 16) return null; const t = x / 16, top = -2.1 + 0.25 * t * t, bot = 1.9 - 0.35 * t * t - 0.2 * t; if (y < top || y > bot) return null;
        const v = (y - (top + bot) / 2) / ((bot - top) / 2);
        for (const px of [-14, 13.4]) { const d = Math.hypot(x - px, y + 0.1); if (d < 0.9) return { c: d < 0.55 ? mix(GOLD, [255, 240, 200], 0.2) : [150, 120, 70], h: 2.6 + 0.4 * cyl(d / 0.9), m: 'gold' }; }
        return { c: [0, 0, 0], rp: IVORY, t: 0.55 + 0.06 * (vn(x * 0.25 + off, y * 2) - 0.5), h: 2.2 * cyl(v * 0.9), sp: 0.35, sx: 24 }; };
      const spine = (x, y) => { if (!(x > -15.5 && x < 13 && y > -3.2 + 0.2 * (x / 16) ** 2 && y < -1.6)) return null; const v = (y + 2.4) / 0.8; return { c: mix([70, 74, 82], [230, 234, 240], Math.max(0, -v) * 0.9), h: 1.9 * cyl(v * 0.8), m: 'raw' }; };
      const tang = (x, y) => { if (x < 13 || x > 21) return null; const neck = x < 17.5 && y > -2.6 && y < 0.4 - (x - 13) * 0.25, hook = Math.hypot(x - 18.6, y - 0.6) < 2.1 && Math.hypot(x - 18.6, y - 0.6) > 0.9 && y > -0.6;
        if (!neck && !hook) return null; const jimp = neck && x > 14.5 && Math.sin(x * 9) > 0.4 && y < -2; return { c: STEEL.map(c => c * (jimp ? 0.5 : 0.78)), h: 1.5, m: 'gold' }; };
      lay(g, -17, -4, 21.5, 4, [spine, tang, scale]);
    }
  }

  global.TFManorDecor = { items: ITEMS, strew, repeat: 'jet', repeatN: [4, 6], rare: ['razor'], prefer: {}, areaPer: 80000, block: '.display,.hero,.keys,.console' };
})(window);
