/* Haveli Court page decor (TFIndiaDecor): things from a merchant's house left on the pages: a peacock feather, a ripe
 * mango, a marigold flower, a bundle of cinnamon quills, a knob of turmeric root, green cardamom pods (the repeated
 * item, 3-5) and, rarely, a katar (push dagger). Painted per pixel through TFDecor.layers (light top left, contact and
 * layer shadows). No lettering, no religious objects.
 */
(function (global) {
  'use strict';
  const ITEMS = { feather: { L: 46, T: 14 }, mango: { L: 22, T: 16 }, marigold: { L: 16, T: 16 }, cinnamon: { L: 28, T: 10 }, turmeric: { L: 18, T: 10 }, cardamom: { L: 8, T: 6 }, katar: { L: 32, T: 16 } };
  const SIZE = { feather: 1.4, mango: 1.5, marigold: 1.5, cinnamon: 1.5, turmeric: 1.5, cardamom: 1.9, katar: 1.45 };
  for (const k in ITEMS) { ITEMS[k].L *= SIZE[k] || 1; ITEMS[k].T *= SIZE[k] || 1; }
  const lay = (...a) => global.TFDecor.layers(...a);
  const hs = (i, j) => { let q = Math.imul(i * 374761393 + j * 668265263 + 977, 1274126177); q ^= q >>> 13; q = Math.imul(q, 1103515245); return ((q ^ (q >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy); return (hs(i, j) * (1 - ux) + hs(i + 1, j) * ux) * (1 - uy) + (hs(i, j + 1) * (1 - ux) + hs(i + 1, j + 1) * ux) * uy; };
  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const cyl = (v) => Math.sqrt(Math.max(0, 1 - v * v));
  const segD = (x, y, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, t = clamp01(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)); return [Math.hypot(x - ax - dx * t, y - ay - dy * t), t]; };
  const MANGO = [[120, 60, 10], [190, 110, 20], [232, 160, 40], [246, 200, 80], [255, 236, 170]];
  const MARI = [[150, 60, 0], [210, 100, 0], [240, 140, 10], [252, 180, 50], [255, 226, 140]];
  const CINN = [[70, 34, 16], [110, 56, 28], [148, 82, 44], [180, 112, 66], [220, 170, 120]];
  const TURM = [[110, 70, 20], [160, 104, 34], [200, 140, 50], [226, 176, 90], [246, 220, 160]];
  const CARD = [[50, 70, 30], [80, 104, 46], [116, 140, 70], [150, 170, 100], [204, 214, 160]];
  const STEEL = [190, 194, 200], GOLD = [212, 170, 84];

  function strew(g, kind, r) { const s = SIZE[kind] || 1; g.save(); g.scale(s, s); paint(g, kind, r); g.restore(); }

  function paint(g, kind, r) {
    const off = r() * 300;
    if (kind === 'feather') {
      // a peacock feather: a long pale quill, loose bronze-green barbs either side, and at the tip the eye: a dark
      // blue heart in a turquoise ring, in a bronze ring, in a green-gold fringe
      const quill = (x, y) => { const [d, t] = segD(x, y, -22, 1, 14, 0); return d < 0.5 - t * 0.2 ? { c: [210, 200, 170], h: 1.2, m: 'matte' } : null; };
      const barbs = (x, y) => { if (x < -20 || x > 12) return null; const t = (x + 20) / 32, w = 2 + t * 3.2, yy = y - (1 - (x + 22) / 36); if (Math.abs(yy) > w) return null; if (Math.abs(Math.sin((x - Math.abs(yy) * 0.8) * 2.4)) < 0.45) return null;
        return { c: [90 + t * 40, 110 + t * 20, 50], h: 0.7, m: 'matte', sp: 0.3, sx: 20 }; };
      const eye = (x, y) => { const d = Math.hypot((x - 16) / 1.25, y); if (d > 6.4) return null;
        const c = d < 1.6 ? [20, 30, 90] : d < 2.8 ? [30, 150, 160] : d < 3.6 ? [140, 100, 40] : d < 4.6 ? [70, 130, 60] : [170, 160, 70];
        return { c, h: 0.9, m: 'matte', sp: 0.6, sx: 40 }; };
      lay(g, -23, -7, 24, 7, [barbs, quill, eye]);
    } else if (kind === 'mango') {
      // a ripe mango on its side: a plump kidney shape, golden yellow blushed red-orange on one cheek, a short stalk
      g.rotate((r() - 0.5) * 1.2);
      const mg = (x, y) => { const yy = y + 0.012 * x * x - 0.4 + (x > 0 ? 0.08 * x : 0), d = Math.hypot(x / 10, yy / (6.4 - (x > 3 ? (x - 3) * 0.25 : 0))); if (d > 1) return null; const blush = clamp01((-x - y) / 10);
        return { c: [0, 0, 0], rp: MANGO, t: 0.55 - blush * 0.25 + 0.05 * (vn(x * 0.5 + off, y * 0.5) - 0.5), h: 4.5 * cyl(d), sp: 0.5, sx: 30 }; };
      const st = (x, y) => (Math.hypot(x + 9.4, y + 1.6) < 1) ? { c: [90, 70, 30], h: 4, m: 'matte' } : null;
      lay(g, -11.5, -8, 11.5, 8, [mg, st]);
    } else if (kind === 'marigold') {
      // a marigold head: dense ruffled orange petals in rings, deeper orange toward the middle
      const mf = (x, y) => { const d = Math.hypot(x, y), a = Math.atan2(y, x); const R = 7 + 0.6 * Math.sin(a * 16 + off); if (d > R) return null;
        const ring = Math.sin(d * 2.4 + Math.sin(a * 9) * 1.4); return { c: [0, 0, 0], rp: MARI, t: 0.4 + d * 0.03 + ring * 0.1, h: 3 * cyl(d / R) + ring * 0.3, sp: 0.1, sx: 10 }; };
      lay(g, -8, -8, 8, 8, [mf]);
    } else if (kind === 'cinnamon') {
      // three cinnamon quills: rolled bark, each showing its curled end, rough lengthwise grain
      const one = (dy, len) => (x, y) => { if (x < -len || x > len || Math.abs(y - dy) > 1.6) return null; const yy = (y - dy) / 1.6, grain = Math.sin(x * 2 + dy * 5) * 0.06;
        const endC = x > len - 1 ? (Math.abs(yy) < 0.5 ? 0.15 : 0.6) : null; return { c: [0, 0, 0], rp: CINN, t: endC == null ? 0.5 + grain : endC, h: 1.6 * cyl(yy) + 1 + grain, sp: 0.05, sx: 8 }; };
      lay(g, -14, -6, 14, 6, [one(-3.2, 12), one(3.2, 11), one(0, 13)]);
    } else if (kind === 'turmeric') {
      // a knob of turmeric root: a fat knobbly rhizome with a few short fingers, ringed skin, the cut end bright orange
      g.rotate(r() * Math.PI * 2);
      const parts = [[-4, 0, 4.4, 2.6], [2, -0.5, 4, 2.2], [6, 2, 2.8, 1.6], [0, 3, 2.6, 1.4]];
      const tu = (x, y) => { let best = null; for (const [cx, cy, a, b] of parts) { const d = Math.hypot((x - cx) / a, (y - cy) / b); if (d < 1) { const ringed = Math.abs(Math.sin(x * 2.2)) < 0.12; const h = 2 * cyl(d); if (!best || h > best.h) best = { c: [0, 0, 0], rp: TURM, t: 0.45 - (ringed ? 0.08 : 0), h, sp: 0.05, sx: 8 }; } }
        if (best && Math.hypot((x + 8.2) / 0.8, y / 2.2) < 1) best = { c: [236, 120, 20], h: best.h, m: 'matte' }; return best; };
      lay(g, -9, -5, 9.5, 5, [tu]);
    } else if (kind === 'cardamom') {
      // a green cardamom pod: a small three-sided oval, pale green with fine lengthwise ridges and a tiny tip
      g.rotate(r() * Math.PI * 2);
      const cd = (x, y) => { const d = Math.hypot(x / 3.6, y / 2.2); if (d > 1 && !(x > 3.4 && x < 4.4 && Math.abs(y) < 0.4)) return null; const ridge = Math.abs(Math.sin(y * 3)) < 0.25 ? -0.06 : 0;
        return { c: [0, 0, 0], rp: CARD, t: 0.5 + ridge, h: 1.8 * cyl(Math.min(1, d)) + ridge, sp: 0.1, sx: 10 }; };
      lay(g, -4, -3, 5, 3, [cd]);
    } else if (kind === 'katar') {
      // a katar: a straight double-edged steel blade with a raised midrib, set in an H-shaped hilt of two side bars
      // joined by two cross grips, the hilt gilded
      const blade = (x, y) => { if (x < 0 || x > 20) return null; const t = x / 20, w = 3 * (1 - t ** 1.5) + 0.2; if (Math.abs(y) > w) return null; const rib = Math.abs(y) < 0.4;
        return { c: STEEL.map(c => c * (rib ? 0.95 : 0.72 + Math.abs(y) / w * 0.25)), h: 1.4 - Math.abs(y) / w * 0.5, m: 'gold' }; };
      const hilt = (x, y) => { if (x > -10 && x < 0 && Math.abs(Math.abs(y) - 5) < 0.9) return { c: GOLD, h: 2, m: 'gold' };
        for (const gx of [-7, -4]) if (Math.abs(x - gx) < 0.8 && Math.abs(y) < 5) return { c: GOLD.map(c => c * 0.9), h: 1.8, m: 'gold' };
        if (x > -1.2 && x < 0.6 && Math.abs(y) < 5.6) return { c: GOLD, h: 2.1, m: 'gold' }; return null; };
      lay(g, -11, -7, 21, 7, [blade, hilt]);
    }
  }

  global.TFIndiaDecor = { items: ITEMS, strew, repeat: 'cardamom', repeatN: [3, 5], rare: ['katar'], prefer: {}, areaPer: 80000, block: '.display,.hero,.keys,.console' };
})(window);
