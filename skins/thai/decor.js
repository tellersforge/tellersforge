/* Teak House page decor (TFThaiDecor): fruit, flowers and kitchen things left on the pages: a mangosteen broken open
 * to show its white segments, a jasmine flower, two red chillies, half a lime, a stalk of lemongrass, rambutans (the
 * repeated item, 3-5) and, rarely, a small fruit-carving knife. Painted per pixel through TFDecor.layers (light top
 * left, contact and layer shadows). No lettering, no religious objects.
 */
(function (global) {
  'use strict';
  const ITEMS = { mango: { L: 20, T: 20 }, jasmine: { L: 14, T: 14 }, chilli: { L: 26, T: 12 }, lime: { L: 16, T: 16 }, grass: { L: 40, T: 8 }, ramb: { L: 11, T: 11 }, knife: { L: 34, T: 8 } };
  const SIZE = { mango: 1.5, jasmine: 1.6, chilli: 1.5, lime: 1.5, grass: 1.4, ramb: 1.7, knife: 1.45 };
  for (const k in ITEMS) { ITEMS[k].L *= SIZE[k] || 1; ITEMS[k].T *= SIZE[k] || 1; }
  const lay = (...a) => global.TFDecor.layers(...a);
  const hs = (i, j) => { let q = Math.imul(i * 374761393 + j * 668265263 + 977, 1274126177); q ^= q >>> 13; q = Math.imul(q, 1103515245); return ((q ^ (q >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy); return (hs(i, j) * (1 - ux) + hs(i + 1, j) * ux) * (1 - uy) + (hs(i, j + 1) * (1 - ux) + hs(i + 1, j + 1) * ux) * uy; };
  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const cyl = (v) => Math.sqrt(Math.max(0, 1 - v * v));
  const segD = (x, y, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, t = clamp01(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)); return [Math.hypot(x - ax - dx * t, y - ay - dy * t), t]; };
  const RIND = [[36, 10, 24], [62, 18, 40], [92, 30, 58], [130, 60, 90], [190, 140, 170]];
  const FLESH = [[180, 176, 160], [214, 210, 196], [236, 234, 222], [246, 246, 238], [255, 255, 252]];
  const SEPAL = [[34, 48, 22], [56, 74, 34], [84, 104, 52], [120, 136, 82], [176, 186, 140]];
  const PET = [[190, 186, 170], [220, 218, 206], [238, 238, 230], [248, 248, 244], [255, 255, 255]];
  const CHIL = [[100, 8, 8], [160, 16, 14], [206, 34, 26], [232, 80, 60], [255, 170, 150]];
  const LIME = [[40, 80, 20], [70, 120, 30], [110, 160, 50], [160, 196, 90], [220, 236, 170]];
  const GRASS = [[90, 110, 60], [130, 150, 90], [170, 186, 124], [204, 214, 160], [236, 240, 206]];
  const RAMB = [[110, 14, 18], [170, 30, 30], [210, 60, 46], [232, 110, 80], [250, 190, 160]];

  function strew(g, kind, r) { const s = SIZE[kind] || 1; g.save(); g.scale(s, s); paint(g, kind, r); g.restore(); }

  function paint(g, kind, r) {
    const off = r() * 300;
    if (kind === 'mango') {
      // a mangosteen broken open: a thick dark purple rind round a ring of glossy white segments, the green calyx
      // left on the half lying beside it
      const fr = (x, y) => { const d = Math.hypot(x + 2, y + 1); if (d > 8) return null;
        if (d > 5.6) return { c: [0, 0, 0], rp: RIND, t: 0.45 + 0.1 * (vn(x + off, y) - 0.5), h: 3.6 * cyl((d - 5.6) / 2.4 * 0.8), sp: 0.4, sx: 26 };
        if (d > 5) return { c: [176, 60, 90], h: 2.6, m: 'matte' };                      // the pink inner rind
        const a = Math.atan2(y + 1, x + 2), seg = Math.abs(Math.sin(a * 3)) < 0.06 || d < 0.6;
        return { c: [0, 0, 0], rp: FLESH, t: seg ? 0.3 : 0.6, h: 2.6 + 0.8 * Math.abs(Math.cos(a * 3)), sp: 0.6, sx: 40 }; };
      const cal = (x, y) => { const dx = x - 7.5, dy = y - 6, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx), lf = 2.6 * Math.abs(Math.cos(a * 2)) + 0.8; if (d > lf) return null; return { c: [0, 0, 0], rp: SEPAL, t: 0.45, h: 1.4, sp: 0.1, sx: 10 }; };
      lay(g, -10.5, -10, 11, 9.5, [fr, cal]);
    } else if (kind === 'jasmine') {
      // a jasmine flower: five to six slim white petals round a small yellow-green eye, petals a little cupped
      g.rotate(r() * Math.PI * 2);
      const fl = (x, y) => { const d = Math.hypot(x, y), a = Math.atan2(y, x), p = Math.abs(Math.cos(a * 3)), len = 2.2 + 3.8 * Math.pow(p, 0.6); if (d > len) return null;
        if (d < 1) return { c: [200, 210, 120], h: 1.4, m: 'matte' };
        return { c: [0, 0, 0], rp: PET, t: 0.55 - (1 - p) * 0.15, h: 1.1 + 0.4 * p, sp: 0.2, sx: 16 }; };
      lay(g, -6.5, -6.5, 6.5, 6.5, [fl]);
    } else if (kind === 'chilli') {
      // two slim red bird's-eye chillies lying across each other, glossy, each with a little green cap and stalk
      const one = (ax, ay, bx, by) => (x, y) => { const [d, t] = segD(x, y, ax, ay, bx, by), w = 1.5 * Math.sin(Math.PI * Math.min(1, 0.15 + t * 0.95)) + 0.2; if (d > w) return null;
        if (t < 0.1) return { c: [0, 0, 0], rp: SEPAL, t: 0.45, h: 1.6, sp: 0.1, sx: 10 }; return { c: [0, 0, 0], rp: CHIL, t: 0.5, h: 2 * cyl(d / w), sp: 0.8, sx: 50 }; };
      const stalk = (ax, ay, bx, by) => (x, y) => { const [d] = segD(x, y, ax, ay, bx, by); return d < 0.4 ? { c: [0, 0, 0], rp: SEPAL, t: 0.5, h: 1, sp: 0.05, sx: 8 } : null; };
      lay(g, -13, -6, 13, 6, [stalk(-12, -2, -10, -1), one(-10, -1, 10, 3), stalk(-11, 4, -8.5, 3), one(-8.5, 3, 12, -4)]);
    } else if (kind === 'lime') {
      // half a lime, cut face up: a thin dark green rind, a pale pith ring, juicy pale green segments with fine
      // radiating cells and a white centre
      const R = 7;
      const lm = (x, y) => { const d = Math.hypot(x, y); if (d > R) return null; if (d > R - 0.8) return { c: [0, 0, 0], rp: LIME, t: 0.25, h: 2.2, sp: 0.3, sx: 20 };
        if (d > R - 1.6) return { c: [226, 234, 196], h: 2.2, m: 'matte' };
        const a = Math.atan2(y, x), mem = Math.abs(Math.sin(a * 5)) < 0.07 || d < 0.9; if (mem) return { c: [232, 238, 210], h: 2.2, m: 'matte' };
        const cell = Math.sin(d * 4 + a * 20) * 0.05; return { c: [0, 0, 0], rp: LIME, t: 0.68 + cell, h: 2.1, sp: 0.8, sx: 50 }; };
      lay(g, -8, -8, 8, 8, [lm]);
    } else if (kind === 'grass') {
      // a stalk of lemongrass: a pale bulbous base, tight pale green leaf sheaths with fine lengthwise lines, cut end
      const st = (x, y) => { if (x < -19 || x > 19) return null; const t = (x + 19) / 38, w = 2.4 - t * 1 + (t < 0.15 ? (0.15 - t) * 4 : 0); if (Math.abs(y) > w) return null;
        const lines = Math.abs(Math.sin(y * 5)) < 0.2 ? -0.05 : 0, cut = x < -18.4; return { c: [0, 0, 0], rp: GRASS, t: (cut ? 0.75 : 0.5 + t * 0.1 * 0) + lines + (t < 0.2 ? 0.1 : -0.05 * t), h: 2.4 * cyl(y / w), sp: 0.15, sx: 14 }; };
      lay(g, -20, -4, 20, 4, [st]);
    } else if (kind === 'ramb') {
      // one rambutan: a round red fruit covered in soft curly spines, the spines tipped greenish
      const rb = (x, y) => { const d = Math.hypot(x, y); if (d > 5.4) return null; const a = Math.atan2(y, x);
        if (d > 3.8) { const sp = Math.abs(Math.sin(a * 11 + d * 1.2 + off)) < 0.32; if (!sp) return null; return { c: [0, 0, 0], rp: d > 4.8 ? SEPAL : RAMB, t: 0.5, h: 2.6, sp: 0.1, sx: 10 }; }
        const sx = x * 1.4 + off, sy = y * 1.4, hair = hs(Math.floor(sx), Math.floor(sy)) > 0.5;
        return { c: [0, 0, 0], rp: RAMB, t: 0.48 + (hair ? 0.08 : -0.04), h: 3.2 * cyl(d / 3.8) + (hair ? 0.3 : 0), sp: 0.15, sx: 12 }; };
      lay(g, -6, -6, 6, 6, [rb]);
    } else if (kind === 'knife') {
      // a small fruit-carving knife: a slim pointed steel blade with a bright edge, a short round wooden handle with a
      // brass ferrule
      const blade = (x, y) => { if (x < 0 || x > 16) return null; const t = x / 16, w = 1.5 * (1 - t ** 1.3) + 0.1; if (y < -w || y > w * 0.6) return null; const edge = y > w * 0.6 - 0.5;
        return { c: edge ? [232, 236, 240] : [150, 154, 160], h: 1.2, m: 'gold' }; };
      const fer = (x, y) => (x > -2 && x <= 0 && Math.abs(y) < 1.8) ? { c: [196, 156, 84], h: 1.8, m: 'gold' } : null;
      const hd = (x, y) => (x > -16 && x <= -2 && Math.abs(y) < 1.7 - (x < -14 ? (-14 - x) * 0.3 : 0)) ? { c: [120, 70, 36].map(c => c * (0.9 + 0.2 * vn(x * 0.4 + off, y * 2))), h: 1.7 * cyl(y / 1.7), m: 'matte', sp: 0.3, sx: 20 } : null;
      lay(g, -17, -3, 17, 3, [blade, fer, hd]);
    }
  }

  global.TFThaiDecor = { items: ITEMS, strew, repeat: 'ramb', repeatN: [3, 5], rare: ['knife'], prefer: {}, areaPer: 80000, block: '.display,.hero,.keys,.console' };
})(window);
