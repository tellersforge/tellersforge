/* Teller's Forge skin decor: "Mountain Hall". Things lying on the cotton: a small knotted cord record, a silver shawl pin, a dried gourd, small Andean potatoes (repeat) and, rarely, a bronze star mace head. Painted per pixel through TFDecor.layers. No lettering. */
(function (global) {
  'use strict';
  const ITEMS = { potato: { L: 8, T: 6 }, quipu: { L: 20, T: 14 }, tupu: { L: 20, T: 8 }, gourd: { L: 12, T: 8 }, mace: { L: 10, T: 10 } };
  const SIZE = { potato: 1.8, quipu: 1.5, tupu: 1.5, gourd: 1.6, mace: 1.6 };
  for (const k in ITEMS) { ITEMS[k].L *= SIZE[k] || 1; ITEMS[k].T *= SIZE[k] || 1; }
  const lay = (...a) => global.TFDecor.layers(...a);
  const hs = (i, j) => { let q = Math.imul(i * 374761393 + j * 668265263 + 977, 1274126177); q ^= q >>> 13; q = Math.imul(q, 1103515245); return ((q ^ (q >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy); return (hs(i, j) * (1 - ux) + hs(i + 1, j) * ux) * (1 - uy) + (hs(i, j + 1) * (1 - ux) + hs(i + 1, j + 1) * ux) * uy; };
  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const cyl = (v) => Math.sqrt(Math.max(0, 1 - v * v));
  const segD = (x, y, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, t = clamp01(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)); return [Math.hypot(x - ax - dx * t, y - ay - dy * t), t]; };

  function strew(g, kind, r) { const s = SIZE[kind] || 1; g.save(); g.scale(s, s); paint(g, kind, r); g.restore(); }

  function paint(g, kind, r) {
    const off = r() * 300;
    const POT = [[70, 40, 50], [110, 64, 74], [150, 96, 100], [186, 140, 136], [230, 200, 190]];
    const POTY = [[120, 90, 40], [166, 130, 70], [200, 166, 104], [224, 196, 140], [248, 234, 200]];
    const WOOL = [[120, 100, 70], [166, 146, 110], [206, 190, 156], [228, 218, 192], [250, 246, 232]];
    const RED = [[90, 20, 20], [130, 34, 30], [170, 56, 46], [206, 110, 90], [240, 190, 180]];
    const SILVER = [[80, 84, 90], [130, 134, 140], [176, 180, 186], [214, 218, 222], [250, 252, 255]];
    const GOURD = [[120, 80, 30], [170, 120, 54], [206, 160, 90], [226, 194, 130], [250, 236, 200]];
    const BRONZE = [[70, 46, 24], [110, 76, 40], [150, 110, 60], [190, 150, 96], [236, 210, 170]];
    if (kind === 'potato') {
      // a small Andean potato, knobbly and round, purple-red or yellow, with a few eyes
      g.rotate(r() * Math.PI * 2); const rp = r() < 0.5 ? POT : POTY;
      const pt = (x, y) => { const a = Math.atan2(y, x), dd = Math.hypot(x / 3.2, y / 2.4) + Math.sin(a * 3 + off) * 0.06; if (dd > 1) return null; const eye = hs(Math.floor(x * 1.3 + off), Math.floor(y * 1.3)) > 0.9 && dd > 0.4; return { c: [0, 0, 0], rp, t: eye ? 0.25 : 0.5, h: 1.6 * cyl(Math.min(1, dd)) - (eye ? 0.2 : 0), sp: 0.2, sx: 12 }; };
      lay(g, -3.6, -3, 3.6, 3, [pt]);
    } else if (kind === 'quipu') {
      // a small knotted cord record: a main cord with pendant cords hanging from it, knots tied along them
      const qp = (x, y) => { const [d0] = segD(x, y, -9, -5, 9, -5); if (d0 < 0.6) return { c: [0, 0, 0], rp: WOOL, t: 0.45, h: 0.8, sp: 0.1, sx: 10 }; for (let k = 0; k < 7; k++) { const cx = -7.5 + k * 2.5, len = 6 + hs(k, 3) * 4, bend = (hs(k, 7) - 0.5) * 1.5; const [d, t] = segD(x, y, cx, -5, cx + bend, -5 + len); const rp = k % 3 === 1 ? RED : WOOL; if (d < 0.38) return { c: [0, 0, 0], rp, t: 0.5, h: 0.6, sp: 0.1, sx: 10 }; for (const kt of [0.35, 0.6, 0.85]) { if (hs(k, kt * 10) > 0.4 && Math.hypot(x - (cx + bend * kt), y - (-5 + len * kt)) < 0.75) return { c: [0, 0, 0], rp, t: 0.55, h: 1, sp: 0.1, sx: 10 }; } } return null; };
      lay(g, -9.5, -6, 9.5, 6, [qp]);
    } else if (kind === 'tupu') {
      // a silver shawl pin: a long pin with a broad flat round head
      const tp = (x, y) => { const hr = Math.hypot(x + 6, y); if (hr < 3.2) return { c: [0, 0, 0], rp: SILVER, t: 0.55 + (Math.abs(hr - 2.4) < 0.2 ? -0.12 : 0), h: 0.6, sp: 0.8, sx: 30 }; if (x > -3.2 && x < 9 && Math.abs(y) < 0.45 * (1 - Math.max(0, x - 6) / 3.2)) return { c: [0, 0, 0], rp: SILVER, t: 0.55, h: 0.6 * cyl(y / 0.45), sp: 0.8, sx: 30 }; return null; };
      lay(g, -9.5, -3.5, 9.5, 3.5, [tp]);
    } else if (kind === 'gourd') {
      // a small dried bottle gourd with a stub of stem
      const gd = (x, y) => { const b1 = Math.hypot((x + 1.6) / 3.2, y / 3), b2 = Math.hypot((x - 2.6) / 2, y / 1.8), dd = Math.min(b1, b2); if (x > 4.2 && x < 5.6 && Math.abs(y) < 0.35) return { c: [0, 0, 0], rp: BRONZE, t: 0.3, h: 0.5, sp: 0.1, sx: 10 }; if (dd > 1) return null; return { c: [0, 0, 0], rp: GOURD, t: 0.5, h: 1.6 * cyl(dd), sp: 0.4, sx: 18 }; };
      lay(g, -5, -3.2, 6, 3.2, [gd]);
    } else if (kind === 'mace') {
      // a bronze star-shaped mace head: six blunt points round a hole for the haft
      g.rotate(r() * Math.PI);
      const mc = (x, y) => { const a = Math.atan2(y, x), rr = Math.hypot(x, y), R = 3 + 1.8 * Math.pow(Math.abs(Math.cos(a * 3)), 3); if (rr > R) return null; if (rr < 1) return { c: [0, 0, 0], rp: BRONZE, t: 0.1, h: 0.1, sp: 0.1, sx: 10 }; return { c: [0, 0, 0], rp: BRONZE, t: 0.5, h: 1.4 * cyl(rr / R), sp: 0.5, sx: 20 }; };
      lay(g, -5, -5, 5, 5, [mc]);
    }

  }

  global.TFIncaDecor = { items: ITEMS, strew, repeat: 'potato', repeatN: [3, 5], rare: ['mace'], prefer: {}, areaPer: 80000, block: '.display,.hero,.keys,.console' };
})(window);
