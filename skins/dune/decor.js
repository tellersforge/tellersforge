/* Desert Refuge page decor (a rock-cut refuge on a sand-sea world: water counted drop by drop, salvage, dates).
 * Things left lying on the tent cloth, each drawn from the view that reads at a glance: a small unglazed clay
 * water cup with a little water in it, a worn salvaged power cell, a data chip with gold contacts, a dead desert
 * beetle lying on its belly, glossy black wing cases up (each once, random page); dried dates
 * several times; a curved steel dagger with a cord-wrapped grip only about a quarter of the time.
 * Mood reference only: nothing taken from any named work. No lettering.
 * Painted per pixel by skins/lib/decor.js (TFDecor.layers): every curved part has its own height field, lit from
 * the top left, with tight contact shadows.
 */
(function (global) {
  'use strict';
  const ITEMS = { cup: { L: 22, T: 22 }, cell: { L: 30, T: 10 }, chip: { L: 18, T: 12 }, beetle: { L: 20, T: 14 }, date: { L: 10, T: 6 }, dagger: { L: 46, T: 12 } };
  const SIZE = { cup: 1.5, cell: 1.45, chip: 1.45, beetle: 1.5, date: 1.5, dagger: 1.45 };
  for (const k in ITEMS) { ITEMS[k].L *= SIZE[k] || 1; ITEMS[k].T *= SIZE[k] || 1; }
  const lay = (...a) => global.TFDecor.layers(...a);
  const hs = (i, j) => { let q = Math.imul(i * 374761393 + j * 668265263 + 977, 1274126177); q ^= q >>> 13; q = Math.imul(q, 1103515245); return ((q ^ (q >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy); return (hs(i, j) * (1 - ux) + hs(i + 1, j) * ux) * (1 - uy) + (hs(i, j + 1) * (1 - ux) + hs(i + 1, j + 1) * ux) * uy; };
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const cyl = (v) => Math.sqrt(Math.max(0, 1 - v * v));
  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const CLAY = [[96, 52, 30], [142, 84, 52], [182, 118, 80], [208, 152, 112], [232, 196, 160]];
  const DATE = [[30, 12, 6], [60, 26, 12], [96, 46, 22], [132, 72, 36], [196, 140, 96]];
  const SHELL = [[4, 4, 6], [12, 12, 14], [26, 24, 28], [52, 50, 56], [150, 150, 160]];
  const GREY = [[40, 40, 42], [70, 70, 72], [104, 102, 100], [140, 136, 130], [196, 190, 182]];
  const CORD = [[60, 40, 22], [96, 66, 38], [132, 96, 60], [166, 130, 90], [210, 180, 140]];
  const GOLD = [214, 176, 96], STEEL = [190, 194, 200];

  function strew(g, kind, r) { const s = SIZE[kind] || 1; g.save(); g.scale(s, s); paint(g, kind, r); g.restore(); }

  function paint(g, kind, r) {
    const off = r() * 300;
    if (kind === 'cup') {
      // a small handleless cup of unglazed clay seen from above: a thick rounded rim, the inside wall falling away in
      // shade on the lit side, and a little water in the bottom holding a bright reflection
      const R = 9, rim = 1.6;
      const cup = (x, y) => { const d = Math.hypot(x, y); if (d > R) return null;
        if (d > R - rim) return { c: [0, 0, 0], rp: CLAY, t: 0.55 + 0.06 * (vn(x * 1.2 + off, y * 1.2) - 0.5), h: 3.4 + 0.6 * cyl((d - (R - rim / 2)) / (rim / 2)), sp: 0.08, sx: 8 };
        const inner = d / (R - rim), wall = (x * 0.6 + y * 0.8) / Math.max(0.01, d);   // inside wall: the near (top-left) side is in shade
        if (inner > 0.66) return { c: [0, 0, 0], rp: CLAY, t: 0.42 + wall * 0.25 * (inner - 0.66) / 0.34, h: 3.4 - 2.6 * (1 - inner) / 0.34, sp: 0.05, sx: 8 };
        const hl = Math.exp(-(((x + 1.6) ** 2) + ((y + 2) ** 2)) / 0.5), sky = clamp01(0.5 - (x + y) * 0.06);
        // clay bottom seen through clear water, darkened wet, a pale sky sheen, a thin bright meniscus at the edge
        const base = mix([128, 86, 62], [150, 146, 138], sky * 0.35), men = Math.max(0, inner - 0.88) / 0.12;
        return { c: mix(mix(base, [196, 170, 146], men * 0.6), [244, 240, 232], hl * 0.85), h: 0.9, m: 'raw' }; };
      lay(g, -10.5, -10.5, 10.5, 10.5, [cup]);
    } else if (kind === 'cell') {
      // a worn salvaged power cell: a grey composite cylinder scuffed pale where hands hold it, a dark band, a stepped
      // metal contact cap at one end and a flat contact at the other
      const body = (x, y) => { if (x < -12 || x > 10 || Math.abs(y) > 3.6) return null; const band = x > 3 && x < 5.4;
        return { c: [0, 0, 0], rp: band ? [[20, 14, 10], [44, 30, 18], [80, 52, 24], [130, 84, 34], [200, 150, 90]] : GREY, t: 0.52 + 0.1 * (vn(x * 0.7 + off, y * 2) - 0.5) + (Math.abs(x + 3) < 4 ? 0.06 : 0), h: 3 * cyl(y / 3.6), sp: 0.15, sx: 12 }; };
      const cap = (x, y) => { if (x < 10 || x > 13.5) return null; const R = x > 12 ? 1.6 : 2.8; if (Math.abs(y) > R) return null; return { c: STEEL.map(c => c * 0.9), h: 3 * cyl(y / R), m: 'gold' }; };
      const base = (x, y) => (x >= -12.8 && x < -12 && Math.abs(y) < 3.2) ? { c: STEEL.map(c => c * 0.75), h: 2.6 * cyl(y / 3.2), m: 'gold' } : null;
      lay(g, -14, -5, 15, 5, [body, cap, base]);
    } else if (kind === 'chip') {
      // a data chip: a thin dark board with rounded corners, a row of gold contacts along one edge, a small square
      // die in the middle, and a corner notch so it only goes in one way
      const chip = (x, y) => { if (Math.abs(x) > 8 || Math.abs(y) > 5.2) return null; if (x > 6 && y < -3.2 && (x - 6) + (-3.2 - y) > 1.2) return null;
        if (x < -5.6 && Math.abs(y) < 4.4) { const k = (y + 4.4) / 1.1; if (Math.abs(k - Math.floor(k) - 0.5) < 0.32) return { c: GOLD, h: 1.4, m: 'gold' }; }
        if (Math.abs(x - 1) < 2.4 && Math.abs(y) < 2.4) return { c: [0, 0, 0], rp: SHELL, t: 0.5, h: 1.8, sp: 0.5, sx: 30 };
        return { c: [36, 52, 40].map(c => c * (0.9 + 0.2 * vn(x * 0.8 + off, y * 0.8))), h: 1.1, m: 'matte' }; };
      lay(g, -9, -6, 9, 6, [chip]);
    } else if (kind === 'beetle') {
      // a dead desert beetle lying on its belly: two glossy black wing cases with fine grooves, a rounded thorax and a
      // small head, and six thin bent legs
      const bodyS = (x, y) => { const el = Math.hypot((x - 2) / 6.4, y / 4.4); if (el < 1) { const groove = Math.abs(Math.sin(y * 2.4)) < 0.2 && Math.abs(y) > 0.4, seam = Math.abs(y) < 0.18;
          return { c: [0, 0, 0], rp: SHELL, t: 0.5 - (groove ? 0.08 : 0) - (seam ? 0.25 : 0), h: 3 * cyl(el), sp: 0.9, sx: 50 }; }
        const th = Math.hypot((x + 5.4) / 2.4, y / 3.2); if (th < 1) return { c: [0, 0, 0], rp: SHELL, t: 0.45, h: 2.6 * cyl(th), sp: 0.8, sx: 40 };
        const hd = Math.hypot((x + 8.6) / 1.4, y / 1.8); if (hd < 1) return { c: [0, 0, 0], rp: SHELL, t: 0.4, h: 2 * cyl(hd), sp: 0.5, sx: 30 };
        return null; };
      const legs = (x, y) => { for (const [ax, ay, bx, by] of [[-5, 2.4, -7, 5.6], [-4, 2.8, -3, 6.2], [0, 3.6, 2, 6.8], [-5, -2.4, -7, -5.6], [-4, -2.8, -3, -6.2], [0, -3.6, 2, -6.8], [-7, 5.6, -9, 6.4], [-7, -5.6, -9, -6.4], [2, 6.8, 5, 7.2], [2, -6.8, 5, -7.2]]) {
          const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))); if (Math.hypot(x - ax - dx * t, y - ay - dy * t) < 0.4) return { c: [20, 18, 20], h: 1, m: 'matte' }; } return null; };
      lay(g, -11, -8, 9.5, 8, [legs, bodyS]);
    } else if (kind === 'date') {
      // one dried date: a glossy brown oval wrinkled lengthwise, with a pale scar where the cap came off
      g.rotate(r() * Math.PI * 2);
      const date = (x, y) => { const d = Math.hypot(x / 4.2, y / 2.2); if (d > 1) return null; const wr = Math.sin(y * 4 + vn(x * 0.8 + off, y) * 4) * 0.12;
        if (Math.hypot(x + 3.8, y) < 0.6) return { c: [170, 130, 80], h: 1.5, m: 'matte' };
        return { c: [0, 0, 0], rp: DATE, t: 0.45 + wr, h: 2.2 * cyl(d) + wr, sp: 0.6, sx: 30 }; };
      lay(g, -5, -3, 5, 3, [date]);
    } else if (kind === 'dagger') {
      // a curved dagger: a steel blade sweeping up to its point with a bright honed edge, a small steel guard and a
      // grip wrapped in cord, a rounded pommel
      const blade = (x, y) => { if (x < 0 || x > 26) return null; const t = x / 26, cy = -4.5 * t * t, w = 2.4 * (1 - t ** 1.6) + 0.15, yy = y - cy; if (Math.abs(yy) > w) return null;
        const edge = yy > w - 0.7, spine = yy < -w + 0.5; return { c: edge ? [232, 236, 240] : STEEL.map(c => c * (spine ? 0.85 : 0.68)), h: 1.6 - (edge ? 0.6 : 0), m: 'gold' }; };
      const guard = (x, y) => (x > -1.4 && x < 0.2 && Math.abs(y) < 3.8) ? { c: STEEL.map(c => c * 0.8), h: 2.2, m: 'gold' } : null;
      const grip = (x, y) => { if (x < -14 || x > -1.4 || Math.abs(y) > 2) return null; const wrap = Math.sin((x + y * 0.5) * 2.6);
        return { c: [0, 0, 0], rp: CORD, t: 0.5 + wrap * 0.12, h: 1.8 * cyl(y / 2) + wrap * 0.15, sp: 0.05, sx: 8 }; };
      const pommel = (x, y) => Math.hypot((x + 15) / 1.6, y / 2.4) < 1 ? { c: STEEL.map(c => c * 0.8), h: 2.2, m: 'gold' } : null;
      lay(g, -17, -8, 27, 4, [blade, guard, grip, pommel]);
    }
  }

  global.TFDuneDecor = { items: ITEMS, strew, repeat: 'date', repeatN: [4, 6], rare: ['dagger'], prefer: {}, areaPer: 80000, block: '.display,.hero,.keys,.console' };
})(window);
