/* Garden Pavilion page decor (TFPersiaDecor): things from a Persian garden and a scholar's table left lying on the
 * pages: a whole pomegranate with its crown, a saffron crocus with its red threads, a dried apricot, half a walnut, a
 * pink rosebud, pistachios in their split shells (the repeated item, 3-5) and, rarely, a small brass astrolabe.
 * Painted per pixel through TFDecor.layers (light top left, contact and layer shadows). No lettering.
 */
(function (global) {
  'use strict';
  const ITEMS = { pom: { L: 22, T: 22 }, crocus: { L: 30, T: 14 }, apricot: { L: 14, T: 12 }, walnut: { L: 16, T: 14 }, rose: { L: 26, T: 12 }, pista: { L: 9, T: 7 }, astro: { L: 24, T: 26 } };
  const SIZE = { pom: 1.5, crocus: 1.5, apricot: 1.6, walnut: 1.5, rose: 1.5, pista: 1.8, astro: 1.4 };
  for (const k in ITEMS) { ITEMS[k].L *= SIZE[k] || 1; ITEMS[k].T *= SIZE[k] || 1; }
  const lay = (...a) => global.TFDecor.layers(...a);
  const hs = (i, j) => { let q = Math.imul(i * 374761393 + j * 668265263 + 977, 1274126177); q ^= q >>> 13; q = Math.imul(q, 1103515245); return ((q ^ (q >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy); return (hs(i, j) * (1 - ux) + hs(i + 1, j) * ux) * (1 - uy) + (hs(i, j + 1) * (1 - ux) + hs(i + 1, j + 1) * ux) * uy; };
  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const cyl = (v) => Math.sqrt(Math.max(0, 1 - v * v));
  const segD = (x, y, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, t = clamp01(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)); return [Math.hypot(x - ax - dx * t, y - ay - dy * t), t]; };
  const RIND = [[70, 14, 12], [120, 26, 20], [168, 46, 34], [204, 92, 64], [240, 176, 140]];
  const PETAL = [[60, 30, 90], [96, 56, 140], [136, 94, 180], [176, 140, 210], [222, 204, 240]];
  const APRI = [[110, 40, 6], [160, 70, 14], [204, 110, 34], [232, 154, 70], [250, 210, 150]];
  const NUT = [[70, 46, 24], [110, 76, 42], [150, 110, 66], [188, 150, 104], [226, 200, 160]];
  const ROSE = [[110, 30, 54], [166, 56, 86], [208, 100, 126], [234, 158, 174], [252, 222, 228]];
  const LEAF = [[24, 40, 22], [44, 66, 36], [70, 96, 52], [110, 134, 80], [170, 188, 140]];
  const SHELLP = [[140, 120, 90], [184, 164, 130], [214, 198, 168], [232, 222, 200], [250, 246, 234]];
  const KERN = [[50, 70, 20], [84, 110, 34], [120, 146, 52], [158, 176, 84], [206, 216, 150]];
  const BRASS = [196, 156, 84];

  function strew(g, kind, r) { const s = SIZE[kind] || 1; g.save(); g.scale(s, s); paint(g, kind, r); g.restore(); }

  function paint(g, kind, r) {
    const off = r() * 300;
    if (kind === 'pom') {
      // a whole pomegranate: a leathery red sphere, slightly faceted, mottled, and a little crown of stiff points
      const R = 9;
      const body = (x, y) => { const a = Math.atan2(y, x), rr = R * (1 + 0.03 * Math.sin(a * 6 + off)), d = Math.hypot(x, y) / rr; if (d > 1) return null;
        return { c: [0, 0, 0], rp: RIND, t: 0.5 + 0.12 * (vn(x * 0.6 + off, y * 0.6) - 0.5), h: 5 * cyl(d), sp: 0.3, sx: 18 }; };
      const crown = (x, y) => { const dx = x - 6.4, dy = y + 6.4, d = Math.hypot(dx, dy); if (d > 3.4) return null; const a = Math.atan2(dy, dx), pt = 1.8 + 1.6 * Math.max(0, Math.cos(a * 6));
        if (d > pt) return null; return { c: [0, 0, 0], rp: RIND, t: d < 1 ? 0.15 : 0.4, h: 5 + (d < 1 ? -0.6 : 0.4), sp: 0.1, sx: 10 }; };
      lay(g, -10.5, -10.5, 10.5, 10.5, [body, crown]);
    } else if (kind === 'crocus') {
      // a saffron crocus lying on its side: a cup of six violet petals with darker veins, three bright red threads
      // spilling from the mouth, a slim pale stem with two grassy leaves
      const stem = (x, y) => { const [d] = segD(x, y, -14, 2, -3, 0.5); return d < 0.7 ? { c: [210, 214, 180], h: 0.7, m: 'matte' } : null; };
      const leaves = (x, y) => { for (const [ax, ay, bx, by] of [[-14, 2.5, -4, 4.5], [-13, 1.5, -2, -2.2]]) { const [d, t] = segD(x, y, ax, ay, bx, by), w = 0.55 * (1 - t * 0.6); if (d < w) return { c: [0, 0, 0], rp: LEAF, t: 0.45, h: 0.6, sp: 0.1, sx: 10 }; } return null; };
      const flower = (x, y) => { let best = null; for (const [k, ang] of [[0, -0.42], [1, 0.42], [2, 0]]) { const ca = Math.cos(ang), sa = Math.sin(ang), lx = (x + 3) * ca + y * sa, ly = -(x + 3) * sa + y * ca;
          const d = Math.hypot((lx - 6) / 6, ly / 2.4); if (d < 1) { const vein = Math.abs(ly) < 0.18; best = { c: [0, 0, 0], rp: PETAL, t: 0.5 + (k === 2 ? 0.06 : -0.04) - (vein ? 0.08 : 0) + lx * 0.01, h: 2 * cyl(d) + k * 0.6, sp: 0.15, sx: 16 }; } } return best; };
      const threads = (x, y) => { for (const [bx, by] of [[13, -2.6], [13.4, 0.4], [12.6, 3]]) { const [d, t] = segD(x, y, 4, 0, bx, by); if (d < 0.45 + t * 0.2) return { c: [200, 40, 20], h: 3.2, m: 'matte', sp: 0.3, sx: 20 }; } return null; };
      lay(g, -15, -7, 15, 7, [stem, leaves, flower, threads]);
    } else if (kind === 'apricot') {
      // a dried apricot half: a flattened orange disc, wrinkled in soft folds, glossy with its own sugar
      g.rotate(r() * Math.PI * 2);
      const ap = (x, y) => { const a = Math.atan2(y, x), rr = 6 * (1 + 0.08 * Math.sin(a * 3 + off) + 0.05 * Math.sin(a * 7)), d = Math.hypot(x, y) / rr; if (d > 1) return null;
        const wr = Math.sin(a * 9 + d * 6 + vn(x + off, y) * 4) * 0.2; return { c: [0, 0, 0], rp: APRI, t: 0.5 + wr * 0.3, h: 2 * cyl(d) + wr, sp: 0.6, sx: 30 }; };
      lay(g, -7.5, -7.5, 7.5, 7.5, [ap]);
    } else if (kind === 'walnut') {
      // half a walnut in its shell, kernel up: a woody rim, the brain-like kernel folded into two lobes
      g.rotate(r() * Math.PI * 2);
      const shell = (x, y) => { const d = Math.hypot(x / 7, y / 6); if (d > 1) return null; if (d > 0.84) return { c: [0, 0, 0], rp: NUT, t: 0.35 + 0.1 * (vn(x * 2 + off, y * 2) - 0.5), h: 2.4, sp: 0.05, sx: 8 };
        const lobe = Math.abs(x) < 0.5 ? -0.6 : 0, fold = Math.sin(Math.hypot(x * 1.4, y) * 2.6 + vn(x + off, y) * 3) * 0.3;
        return { c: [0, 0, 0], rp: NUT, t: 0.62 + fold * 0.3, h: 1.6 + fold + lobe, sp: 0.05, sx: 8 }; };
      lay(g, -8, -7, 8, 7, [shell]);
    } else if (kind === 'rose') {
      // a pink rosebud with a short stem: tight furled petals in a pointed bud, green sepals curling back from its base,
      // one leaf on the stem
      const stem = (x, y) => { const [d] = segD(x, y, -15, 1.2, -4, 0); return d < 0.6 ? { c: [0, 0, 0], rp: LEAF, t: 0.4, h: 0.7, sp: 0.1, sx: 10 } : null; };
      const leaf = (x, y) => { const lx = x + 10, ly = y - 3.2, t = (lx + 0) / 6; if (lx < 0 || lx > 6) return null; const w = 1.9 * Math.sin(Math.PI * t); if (Math.abs(ly) > w) return null; return { c: [0, 0, 0], rp: LEAF, t: 0.42 + (Math.abs(ly) < 0.15 ? -0.05 : 0), h: 0.8 * cyl(ly / w), sp: 0.2, sx: 16 }; };
      const bud = (x, y) => { const bx = x + 2, t = bx / 12; if (bx < 0 || bx > 12) return null; const w = 4 * Math.sin(Math.PI * Math.pow(t, 0.7)) * (1 - t * 0.3); if (Math.abs(y) > w) return null;
        const furl = Math.sin((y / w) * 4 + t * 6) * 0.12; return { c: [0, 0, 0], rp: ROSE, t: 0.48 + furl + t * 0.08, h: 2.6 * cyl(y / w) + furl, sp: 0.2, sx: 18 }; };
      const sepal = (x, y) => { for (const s of [-1, 1]) { const [d, t] = segD(x, y, -2.4, 0, 2.2, s * 2.6); if (d < 0.55 * (1 - t * 0.6)) return { c: [0, 0, 0], rp: LEAF, t: 0.48, h: 3, sp: 0.1, sx: 10 }; } return null; };
      lay(g, -16, -6, 11, 6.5, [stem, leaf, bud, sepal]);
    } else if (kind === 'pista') {
      // one pistachio: a pale ivory shell split open along its seam, the green kernel with a purple skin showing in the gap
      g.rotate(r() * Math.PI * 2);
      const p = (x, y) => { const d = Math.hypot(x / 3.8, y / 2.6); if (d > 1) return null; const gap = Math.abs(y + x * 0.1) < 0.7 * (1 - Math.abs(x) / 4);
        if (gap) return { c: [0, 0, 0], rp: x > 0.5 ? KERN : [[50, 24, 40], [90, 40, 70], [130, 70, 100], [170, 120, 140], [220, 190, 200]], t: 0.45, h: 1.4, sp: 0.1, sx: 10 };
        return { c: [0, 0, 0], rp: SHELLP, t: 0.5, h: 2 * cyl(d), sp: 0.15, sx: 14 }; };
      lay(g, -4.5, -3.3, 4.5, 3.3, [p]);
    } else if (kind === 'astro') {
      // a small brass astrolabe: a round plate with a hanging ring at the top, a raised rim, a pierced star map (the
      // rete) of thin curved bars over the plate, and a pointer across the face
      const plate = (x, y) => { const d = Math.hypot(x, y + 1.5); if (d > 10) return null; return { c: BRASS.map(c => c * (d > 8.8 ? 0.95 : 0.72)), h: d > 8.8 ? 1.6 : 0.8, m: 'gold' }; };
      const ring = (x, y) => { const d = Math.hypot(x, y + 13.2); return (d > 1.8 && d < 3) ? { c: BRASS, h: 1.2, m: 'gold' } : (Math.abs(x) < 1.6 && y > -11.6 && y < -10.6) ? { c: BRASS, h: 1.4, m: 'gold' } : null; };
      const rete = (x, y) => { const dx = x, dy = y + 1.5, d = Math.hypot(dx, dy); if (d > 8.8) return null; const ec = Math.abs(Math.hypot(dx - 2.4, dy + 1) - 5.4) < 0.45, cir = Math.abs(d - 3.2) < 0.4, bars = (Math.abs(dx) < 0.35 || Math.abs(dy) < 0.35) && d < 8.8;
        const star = [[4, -5], [-5, -3], [-3, 5], [5, 4]].some(([sx, sy]) => Math.hypot(dx - sx, dy - sy) < 0.8);
        return (ec || cir || bars || star) ? { c: BRASS.map(c => c * 1.05), h: 1.7, m: 'gold' } : null; };
      const pointer = (x, y) => { const [d] = segD(x, y + 1.5, -8, 3, 8, -3); return d < 0.55 ? { c: BRASS.map(c => c * 0.95), h: 2.2, m: 'gold' } : null; };
      lay(g, -11, -17, 11, 10, [plate, ring, rete, pointer]);
    }
  }

  global.TFPersiaDecor = { items: ITEMS, strew, repeat: 'pista', repeatN: [3, 5], rare: ['astro'], prefer: {}, areaPer: 80000, block: '.display,.hero,.keys,.console' };
})(window);
