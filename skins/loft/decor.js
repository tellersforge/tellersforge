/* Teller's Forge skin decor: "City Loft". Things lying on the kraft paper: house keys on a ring, a plain transit card, a blank sticky note, a ballpoint pen, coffee beans (repeat) and, rarely, a box cutter. Painted per pixel through TFDecor.layers. No lettering. */
(function (global) {
  'use strict';
  const ITEMS = { bean: { L: 6, T: 5 }, keys: { L: 16, T: 10 }, card: { L: 12, T: 8 }, note: { L: 9, T: 9 }, pen: { L: 18, T: 4 }, cutter: { L: 14, T: 4 } };
  const SIZE = { bean: 2, keys: 1.6, card: 1.6, note: 1.6, pen: 1.5, cutter: 1.5 };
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
    const BEAN = [[30, 16, 8], [56, 30, 16], [86, 50, 28], [120, 80, 50], [190, 150, 120]];
    const STEEL = [[80, 84, 90], [130, 134, 140], [176, 180, 186], [214, 218, 222], [250, 252, 255]];
    const BRASS = [[110, 80, 30], [160, 120, 50], [206, 168, 90], [236, 210, 140], [255, 246, 210]];
    const CARD = [[20, 80, 130], [30, 110, 170], [60, 140, 200], [130, 190, 230], [230, 245, 255]];
    const NOTE = [[200, 170, 30], [236, 206, 60], [250, 232, 110], [254, 244, 170], [255, 252, 220]];
    const PEN = [[10, 10, 14], [24, 24, 30], [44, 44, 52], [90, 90, 100], [200, 200, 210]];
    const ORANGE = [[160, 60, 10], [210, 90, 20], [240, 130, 40], [250, 180, 100], [255, 230, 200]];
    if (kind === 'bean') {
      // a roasted coffee bean: a dark brown oval with a curving centre crease
      g.rotate(r() * Math.PI * 2);
      const bn = (x, y) => { const dd = Math.hypot(x / 2.4, y / 1.7); if (dd > 1) return null; const cr = Math.abs(y - Math.sin(x * 1.2) * 0.35) < 0.2; return { c: [0, 0, 0], rp: BEAN, t: cr ? 0.08 : 0.45, h: 1.1 * cyl(dd) - (cr ? 0.3 : 0), sp: 0.6, sx: 24 }; };
      lay(g, -2.6, -1.9, 2.6, 1.9, [bn]);
    } else if (kind === 'keys') {
      // two house keys on a steel split ring
      const ky = (x, y) => { const rr = Math.hypot(x + 4, y); if (Math.abs(rr - 2.2) < 0.35) return { c: [0, 0, 0], rp: STEEL, t: 0.6, h: 0.6, sp: 0.8, sx: 30 }; for (const [a, rp] of [[0.25, BRASS], [-0.35, STEEL]]) { const xx = (x + 2) * Math.cos(a) + y * Math.sin(a), yy = -(x + 2) * Math.sin(a) + y * Math.cos(a); const hd = Math.hypot((xx - 1.6) / 1.7, yy / 1.6); if (hd < 1 && Math.hypot(xx - 1, yy) > 0.4) return { c: [0, 0, 0], rp, t: 0.55, h: 0.7, sp: 0.8, sx: 30 }; if (xx > 3 && xx < 9 && yy > -0.6 && yy < 0.7 - (Math.floor(xx * 1.4) % 2 ? 0.35 : 0)) return { c: [0, 0, 0], rp, t: 0.55, h: 0.6, sp: 0.8, sx: 30 }; } return null; };
      lay(g, -6.6, -4, 8.2, 4.4, [ky]);
    } else if (kind === 'card') {
      // a plastic transit card, plain blue with a gold chip and no lettering
      const cd = (x, y) => { if (Math.abs(x) > 4.8 || Math.abs(y) > 3) return null; const rr = Math.min(1, Math.hypot(Math.max(0, Math.abs(x) - 4.2), Math.max(0, Math.abs(y) - 2.4)) / 0.6); if (rr >= 1) return null; if (x > -3.8 && x < -2 && y > -1 && y < 0.6) return { c: [0, 0, 0], rp: BRASS, t: 0.6, h: 0.5, sp: 0.8, sx: 30 }; return { c: [0, 0, 0], rp: CARD, t: 0.45 + (x + y) * 0.02, h: 0.4, sp: 0.6, sx: 30 }; };
      lay(g, -5, -3.2, 5, 3.2, [cd]);
    } else if (kind === 'note') {
      // a yellow sticky note, blank, one corner curling up
      const nt = (x, y) => { if (Math.abs(x) > 3.6 || Math.abs(y) > 3.6) return null; const curl = x + y > 4.6; if (x + y > 5.8) return null; return { c: [0, 0, 0], rp: NOTE, t: curl ? 0.75 : 0.5 + (y < -3 ? -0.06 : 0), h: curl ? 0.6 + (x + y - 4.6) * 0.5 : 0.2, sp: 0.2, sx: 12 }; };
      lay(g, -3.8, -3.8, 3.8, 3.8, [nt]);
    } else if (kind === 'pen') {
      // a black ballpoint pen with a steel clip and tip
      const pn = (x, y) => { if (x > -8 && x < 6 && Math.abs(y) < 0.7) return { c: [0, 0, 0], rp: PEN, t: 0.5, h: 0.8 * cyl(y / 0.7), sp: 0.8, sx: 30 }; if (x >= 6 && x < 8 && Math.abs(y) < 0.7 * (8 - x) / 2) return { c: [0, 0, 0], rp: STEEL, t: 0.6, h: 0.6, sp: 0.9, sx: 40 }; if (x > -7.4 && x < -2.6 && y > -1.3 && y < -0.6) return { c: [0, 0, 0], rp: STEEL, t: 0.65, h: 1, sp: 0.9, sx: 40 }; return null; };
      lay(g, -8.4, -1.6, 8.4, 1.2, [pn]);
    } else if (kind === 'cutter') {
      // an orange box cutter with the blade slid out
      const bc = (x, y) => { if (x > -6 && x < 3 && Math.abs(y) < 1.3) return { c: [0, 0, 0], rp: ORANGE, t: 0.5 + (Math.abs(y) < 0.3 && x > -4 && x < 0 ? -0.15 : 0), h: 1 * cyl(y / 1.3), sp: 0.5, sx: 24 }; if (x >= 3 && x < 6.5 && y > -0.9 && y < 0.6 - (x - 3) * 0.3) return { c: [0, 0, 0], rp: STEEL, t: 0.65, h: 0.5, sp: 0.9, sx: 40 }; return null; };
      lay(g, -6.3, -1.5, 6.8, 1.5, [bc]);
    }

  }

  global.TFLoftDecor = { items: ITEMS, strew, repeat: 'bean', repeatN: [3, 5], rare: ['cutter'], prefer: {}, areaPer: 80000, block: '.display,.hero,.keys,.console' };
})(window);
