/* Philosopher's Stoa page decor (TFGreekDecor): small things left lying on the notice boards of a stoa on the
 * Athenian agora: an olive twig with two olives, half a pomegranate, a ripe fig, a piece of honeycomb, a small round
 * black-glaze oil flask with clay bands, silver owl coins (the repeated item, 3-5) and, rarely, a bronze leaf-bladed
 * dagger. Painted per pixel through TFDecor.layers (light top left, contact and layer shadows). No lettering.
 */
(function (global) {
  'use strict';
  const ITEMS = { sprig: { L: 40, T: 18 }, pom: { L: 22, T: 22 }, fig: { L: 18, T: 14 }, honey: { L: 22, T: 18 }, flask: { L: 24, T: 16 }, coin: { L: 12, T: 12 }, dagger: { L: 46, T: 12 } };
  const SIZE = { sprig: 1.5, pom: 1.5, fig: 1.5, honey: 1.5, flask: 1.5, coin: 2.1, dagger: 1.45 };
  for (const k in ITEMS) { ITEMS[k].L *= SIZE[k] || 1; ITEMS[k].T *= SIZE[k] || 1; }
  const lay = (...a) => global.TFDecor.layers(...a);
  const hs = (i, j) => { let q = Math.imul(i * 374761393 + j * 668265263 + 977, 1274126177); q ^= q >>> 13; q = Math.imul(q, 1103515245); return ((q ^ (q >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy); return (hs(i, j) * (1 - ux) + hs(i + 1, j) * ux) * (1 - uy) + (hs(i, j + 1) * (1 - ux) + hs(i + 1, j + 1) * ux) * uy; };
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const cyl = (v) => Math.sqrt(Math.max(0, 1 - v * v));
  const segD = (x, y, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, t = clamp01(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)); return [Math.hypot(x - ax - dx * t, y - ay - dy * t), t]; };
  const LEAF = [[30, 40, 24], [52, 66, 38], [82, 96, 58], [118, 130, 88], [176, 184, 150]];
  const UNDER = [[70, 78, 64], [104, 112, 96], [140, 148, 130], [176, 182, 166], [220, 224, 210]];
  const RIND = [[60, 14, 12], [110, 26, 20], [158, 44, 30], [196, 82, 52], [236, 168, 130]];
  const ARIL = [[70, 4, 14], [128, 10, 28], [178, 24, 44], [222, 70, 84], [255, 196, 200]];
  const FIG = [[34, 16, 30], [62, 30, 52], [96, 52, 76], [130, 86, 100], [190, 160, 168]];
  const HONEY = [[80, 38, 6], [132, 70, 12], [176, 108, 24], [212, 150, 54], [246, 214, 150]];
  const GLAZE = [[6, 6, 6], [18, 16, 16], [34, 32, 32], [64, 64, 70], [190, 196, 210]];
  const CLAY = [[96, 46, 24], [150, 76, 40], [190, 104, 60], [214, 140, 92], [240, 196, 156]];
  const SILVER = [176, 178, 180], BRONZE = [176, 130, 70];

  function strew(g, kind, r) { const s = SIZE[kind] || 1; g.save(); g.scale(s, s); paint(g, kind, r); g.restore(); }

  function paint(g, kind, r) {
    const off = r() * 300;
    if (kind === 'sprig') {
      // an olive twig: a thin grey-brown stem bending gently, narrow leaves in pairs, dark green on top, a few showing
      // their silvery underside, and two olives, one black-purple and one still green
      const stemY = x => 1.6 * Math.sin(x / 12);
      const stem = (x, y) => { if (x < -18 || x > 17) return null; const yy = y - stemY(x); if (Math.abs(yy) > 0.75) return null; return { c: [112, 98, 80], h: 0.8 * cyl(yy / 0.75), m: 'matte' }; };
      const leaves = []; for (let k = 0; k < 8; k++) { const bx = -14 + k * 4.2, side = k % 2 ? 1 : -1, ang = side * (0.6 + hs(k, 3) * 0.35) - 0.15, len = 8 + hs(k, 7) * 3; leaves.push({ bx, by: stemY(bx), ang, len, under: hs(k, 11) < 0.3 }); }
      leaves.push({ bx: 17, by: stemY(17), ang: 0.1, len: 8.5, under: false });
      const leaf = (x, y) => { for (const L of leaves) { const ca = Math.cos(L.ang), sa = Math.sin(L.ang), lx = (x - L.bx) * ca + (y - L.by) * sa, ly = -(x - L.bx) * sa + (y - L.by) * ca;
          if (lx < 0 || lx > L.len) continue; const t = lx / L.len, w = 1.25 * Math.sin(Math.PI * Math.pow(t, 0.8)) + 0.05; if (Math.abs(ly) > w) continue;
          const rib = Math.abs(ly) < 0.18; return { c: [0, 0, 0], rp: L.under ? UNDER : LEAF, t: 0.45 + 0.08 * (vn(x * 0.9 + off, y * 0.9) - 0.5) - (rib ? 0.06 : 0) + (L.under ? 0.05 : 0), h: 0.9 * cyl(ly / w) + 0.3, sp: L.under ? 0.05 : 0.25, sx: 20 }; } return null; };
      const olives = (x, y) => { for (const [ox, oy, ripe] of [[-5, 4.6, 1], [6, -5, 0]]) { const d = Math.hypot((x - ox) / 2.6, (y - oy) / 1.9); if (d < 1)
          return { c: ripe ? [52, 26, 42] : [118, 128, 56], h: 2.2 * cyl(d) + 0.5, m: 'matte', sp: 0.5, sx: 40 }; } return null; };
      lay(g, -20, -12, 27, 10, [stem, leaf, olives]);
    } else if (kind === 'pom') {
      // half a pomegranate, cut face up: a leathery red rind, a pale pith wall split by thin membranes into chambers,
      // packed with glossy ruby seeds, each catching its own small light
      const R = 9.5;
      const pom = (x, y) => { const d = Math.hypot(x, y) / (R * (1 + 0.04 * Math.sin(Math.atan2(y, x) * 5 + off))); if (d > 1) return null;
        if (d > 0.86) return { c: [0, 0, 0], rp: RIND, t: 0.45 + 0.1 * (vn(x + off, y) - 0.5), h: 2.6, sp: 0.15, sx: 14 };
        if (d > 0.76) return { c: [232, 214, 176], h: 2.4, m: 'matte' };
        const a = Math.atan2(y, x), mem = Math.abs(Math.sin(a * 3 + 0.4)) < 0.08 + (1 - d) * 0.04 || d < 0.14; if (mem) return { c: [236, 220, 184], h: 2.3, m: 'matte' };
        const gx = x / 1.5 + Math.floor(y / 1.3) * 0.5, gy = y / 1.3, fx = gx - Math.floor(gx) - 0.5, fy = gy - Math.floor(gy) - 0.5, ad = Math.hypot(fx, fy) / 0.5;
        return { c: [0, 0, 0], rp: ARIL, t: 0.5 - ad * 0.12 + 0.06 * (hs(Math.floor(gx), Math.floor(gy)) - 0.5), h: 2.2 + 0.5 * cyl(Math.min(1, ad)), sp: 0.7, sx: 60 }; };
      lay(g, -11, -11, 11, 11, [pom]);
    } else if (kind === 'fig') {
      // a ripe fig on its side: a purple-brown teardrop with faint pale flecks and lengthwise ribs, a short green stem
      g.rotate(r() * Math.PI * 2);
      const fig = (x, y) => { const w = x < 0 ? 5.2 * Math.sqrt(Math.max(0, 1 - (x / 5.8) ** 2)) : 5.2 * Math.max(0, 1 - (x / 7.4) ** 1.6); if (x < -5.8 || x > 7.4 || Math.abs(y) > w) return null;
        const rib = Math.sin((y / w) * 7) * 0.04, fleck = hs(Math.floor(x * 2 + off), Math.floor(y * 2)) > 0.95;
        return { c: fleck ? [170, 150, 140] : [0, 0, 0], rp: fleck ? null : FIG, t: 0.48 + rib + (x > 4 ? 0.06 : 0), h: 3.2 * cyl(y / w) + rib, m: fleck ? 'matte' : undefined, sp: 0.2, sx: 16 }; };
      const stem = (x, y) => (x > 7 && x < 9.4 && Math.abs(y) < 0.9) ? { c: [96, 104, 56], h: 1.2, m: 'matte' } : null;
      lay(g, -7, -6, 10.5, 6, [fig, stem]);
    } else if (kind === 'honey') {
      // a broken piece of honeycomb: pale wax walls in a hex grid, each cell full of glossy amber honey, the broken
      // edge ragged, a little honey run out onto the board at one side
      const piece = (x, y) => { const a = Math.atan2(y, x), rr = 8.5 + 1.6 * Math.sin(a * 3 + off) + 0.8 * Math.sin(a * 7 + off * 2); return Math.hypot(x / 1.15, y) < rr; };
      const run = (x, y) => Math.hypot((x - 9) / 4, (y - 5) / 2.2) < 1 ? { c: [0, 0, 0], rp: HONEY, t: 0.4, h: 0.5, sp: 0.8, sx: 50, a: 0.8 } : null;
      const comb = (x, y) => { if (!piece(x, y)) return null;
        const s = 2.1, q = (2 / 3 * x) / s, rr = (-1 / 3 * x + Math.sqrt(3) / 3 * y) / s; let cx = Math.round(q), cz = Math.round(rr), cy2 = Math.round(-q - rr);
        const dx = Math.abs(cx - q), dz = Math.abs(cz - rr), dy = Math.abs(cy2 + q + rr); if (dx > dy && dx > dz) cx = -cy2 - cz; else if (dz > dy) cz = -cx - cy2;
        const hx = s * 1.5 * cx, hy = s * Math.sqrt(3) * (cz + cx / 2), d = Math.hypot(x - hx, y - hy) / s;
        if (d > 0.82) return { c: [222, 196, 132], h: 2.4, m: 'matte' };
        return { c: [0, 0, 0], rp: HONEY, t: 0.4 + d * 0.12, h: 2 - d * 0.6, sp: 0.45, sx: 50 }; };
      lay(g, -12, -11, 14, 9, [run, comb]);
    } else if (kind === 'flask') {
      // a small round oil flask lying on its side: a black-glaze ball with two bands left in clay, a short neck and a
      // flat disc mouth in clay, the black catching one soft broad light
      const ball = (x, y) => { const d = Math.hypot(x / 7, y / 7); if (d > 1) return null; const band = Math.abs(x + 1) < 0.6 || Math.abs(x - 2.2) < 0.4;
        return { c: [0, 0, 0], rp: band ? CLAY : GLAZE, t: 0.5, h: 4 * cyl(d), sp: band ? 0.1 : 0.6, sx: band ? 10 : 18 }; };
      const neck = (x, y) => (x > 6 && x < 9 && Math.abs(y) < 2) ? { c: [0, 0, 0], rp: GLAZE, t: 0.5, h: 2.4 * cyl(y / 2), sp: 0.5, sx: 18 } : null;
      const mouth = (x, y) => (x > 8.8 && x < 10.4 && Math.abs(y) < 3.6) ? { c: [0, 0, 0], rp: CLAY, t: 0.5 + (x - 9.6) * 0.1, h: 3 * cyl(y / 3.6), sp: 0.1, sx: 10 } : null;
      lay(g, -8, -8, 11.5, 8, [ball, neck, mouth]);
    } else if (kind === 'coin') {
      // a silver owl coin lying flat: a thick, not quite round flan, the owl in low relief standing on the face,
      // worn soft; flat, so no hot spot in the middle, each coin turned its own way
      g.rotate(r() * Math.PI * 2);
      const R = 5, k1 = r() * 6;
      const coin = (x, y) => { const a = Math.atan2(y, x), rr = R * (1 + 0.05 * Math.sin(a * 2 + k1) + 0.03 * Math.sin(a * 5 + k1)), d = Math.hypot(x, y); if (d > rr) return null;
        let h = 1.2 - Math.max(0, d - rr + 0.6) * 0.8;
        const body = Math.hypot(x / 2.1, (y - 0.9) / 2.8), head = Math.hypot(x / 2, (y + 2.1) / 1.5);
        if (body < 1) h += 0.7 * cyl(body); else if (head < 1) h += 0.6 * cyl(head);
        for (const ex of [-0.8, 0.8]) { const e = Math.hypot(x - ex, y + 2.2); if (e < 0.55) h += 0.25 - e * 0.3; }
        return { c: SILVER.map(c => c * (0.9 + 0.12 * vn(x * 0.8 + off, y * 0.8))), h, m: 'gold' }; };
      lay(g, -6, -6, 6, 6, [coin]);
    } else if (kind === 'dagger') {
      // a bronze dagger with a leaf-shaped blade: a raised midrib down the blade, the edges honed brighter, a short
      // guard, a grip of dark wood and a rounded pommel
      const blade = (x, y) => { if (x < 0 || x > 27) return null; const t = x / 27, w = 3.4 * Math.sin(Math.PI * Math.pow(t, 0.75)) * (1 - t * 0.2) + 0.6 * (1 - t); if (Math.abs(y) > w) return null;
        const edge = Math.abs(y) > w - 0.6; return { c: edge ? [232, 196, 140] : BRONZE.map(c => c * 0.85), h: 1.4 * (1 - Math.abs(y) / w) + 0.3, m: 'gold' }; };
      const guard = (x, y) => (x > -1.6 && x < 0.3 && Math.abs(y) < 3.6) ? { c: BRONZE.map(c => c * 0.8), h: 2, m: 'gold' } : null;
      const grip = (x, y) => { if (x < -12.5 || x > -1.6 || Math.abs(y) > 1.7) return null; return { c: [70, 44, 28].map(c => c * (0.9 + 0.2 * vn(x * 2 + off, y * 0.5))), h: 1.6 * cyl(y / 1.7), m: 'matte', sp: 0.2, sx: 14 }; };
      const pommel = (x, y) => Math.hypot((x + 13.6) / 1.8, y / 2.6) < 1 ? { c: BRONZE.map(c => c * 0.8), h: 2.2, m: 'gold' } : null;
      lay(g, -16, -5, 28, 5, [blade, guard, grip, pommel]);
    }
  }

  global.TFGreekDecor = { items: ITEMS, strew, repeat: 'coin', repeatN: [3, 5], rare: ['dagger'], prefer: {}, areaPer: 80000, block: '.display,.hero,.keys,.console' };
})(window);
