/* Teller's Forge skin decor: "Galvanic Laboratory". Things lying on the notebook: a test tube of green liquid, a coil of copper wire, an amber reagent bottle, a reading lens, brass terminal nuts (repeat) and, rarely, a scalpel. Painted per pixel through TFDecor.layers. No lettering. */
(function (global) {
  'use strict';
  const ITEMS = { testtube: { L: 20, T: 6 }, coil: { L: 14, T: 10 }, bottle: { L: 8, T: 12 }, lens: { L: 16, T: 10 }, nut: { L: 6, T: 6 }, scalpel: { L: 20, T: 4 } };
  const SIZE = { testtube: 1.5, coil: 1.6, bottle: 1.6, lens: 1.6, nut: 2, scalpel: 1.5 };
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
    const GLASS = [[150, 160, 160], [190, 200, 200], [220, 228, 228], [238, 244, 244], [255, 255, 255]];
    const GREEN = [[20, 80, 20], [40, 130, 30], [80, 180, 50], [150, 220, 110], [220, 255, 200]];
    const COPPER = [[90, 40, 20], [140, 70, 36], [186, 106, 60], [220, 150, 100], [250, 220, 190]];
    const AMBER = [[70, 30, 6], [120, 56, 12], [170, 90, 24], [210, 140, 60], [250, 220, 160]];
    const BRASS = [[110, 80, 30], [160, 120, 50], [206, 168, 90], [236, 210, 140], [255, 246, 210]];
    const STEEL = [[50, 54, 60], [90, 96, 104], [140, 146, 154], [190, 196, 202], [245, 248, 252]];
    const CORK = [[100, 70, 40], [140, 104, 66], [176, 140, 96], [206, 176, 130], [236, 220, 190]];
    if (kind === 'testtube') {
      // a glass test tube half full of a bright green liquid, lying on its side, a cork in the mouth
      const tt = (x, y) => { if (x < -9 || x > 9) return null; const w = 1.4, rr = x > 7.6 ? Math.hypot(x - 7.6, y) : Math.abs(y); if (rr > w) return null; if (x < -7.6) return { c: [0, 0, 0], rp: CORK, t: 0.5, h: 0.8 * cyl(y / w), sp: 0.1, sx: 10 }; const liq = x > 1 && rr < w - 0.25; if (liq) return { c: [0, 0, 0], rp: GREEN, t: 0.5, h: 0.8 * cyl(y / w), sp: 0.9, sx: 40 }; if (rr > w - 0.3 || Math.abs(y + 0.75) < 0.18) return { c: [0, 0, 0], rp: GLASS, t: 0.75, h: 0.6, sp: 0.9, sx: 40 }; return null; };
      lay(g, -9.5, -1.8, 9.5, 1.8, [tt]);
    } else if (kind === 'coil') {
      // a small coil of bare copper wire, a few loose turns and an end sticking out
      const cl = (x, y) => { for (let k = 0; k < 5; k++) { const rr = Math.hypot(x - k * 0.5, y), d = Math.abs(rr - 3.4); if (d < 0.35) return { c: [0, 0, 0], rp: COPPER, t: 0.5 + (k % 2) * 0.06, h: 0.6 * cyl(d / 0.35), sp: 0.8, sx: 30 }; } const [de] = segD(x, y, 4.8, 1, 8.5, 3.2); if (de < 0.35) return { c: [0, 0, 0], rp: COPPER, t: 0.55, h: 0.5, sp: 0.8, sx: 30 }; return null; };
      lay(g, -4, -4, 9, 4, [cl]);
    } else if (kind === 'bottle') {
      // a small amber glass reagent bottle with a ground glass stopper, no label
      const bt = (x, y) => { if (Math.abs(x) < 3 && y > -2 && y < 5) return { c: [0, 0, 0], rp: AMBER, t: 0.45 + (Math.abs(x + 1.6) < 0.4 ? 0.4 : 0), h: 1.4 * cyl(x / 3), sp: 0.9, sx: 40 }; if (Math.abs(x) < 1.2 && y > -3.6 && y <= -2) return { c: [0, 0, 0], rp: AMBER, t: 0.5, h: 0.9, sp: 0.9, sx: 40 }; if (Math.hypot(x / 1.8, (y + 4.6) / 1.2) < 1) return { c: [0, 0, 0], rp: GLASS, t: 0.55, h: 1, sp: 0.8, sx: 30 }; return null; };
      lay(g, -3.2, -6, 3.2, 5.2, [bt]);
    } else if (kind === 'lens') {
      // a round brass-rimmed reading lens on a short turned handle
      const ln = (x, y) => { const rr = Math.hypot(x + 2.5, y); if (rr < 4.2 && rr > 3.4) return { c: [0, 0, 0], rp: BRASS, t: 0.55, h: 0.8, sp: 0.8, sx: 30 }; if (rr <= 3.4) { if (Math.abs(x + 2.5 + y + 1.2) < 0.5 && rr > 1) return { c: [0, 0, 0], rp: GLASS, t: 0.9, h: 0.1, sp: 0.5, sx: 30 }; return null; } if (x > 1.6 && x < 8 && Math.abs(y) < 0.8) return { c: [0, 0, 0], rp: [[30, 20, 14], [56, 38, 26], [86, 60, 40], [120, 90, 64], [180, 150, 120]], t: 0.5, h: 0.8 * cyl(y / 0.8), sp: 0.5, sx: 20 }; return null; };
      lay(g, -7, -4.5, 8.5, 4.5, [ln]);
    } else if (kind === 'nut') {
      // a brass hex terminal nut with a threaded hole
      g.rotate(r() * Math.PI);
      const nt = (x, y) => { const rr = Math.hypot(x, y), a = Math.atan2(y, x), hex = 2.4 * Math.cos(Math.PI / 6) / Math.cos(((a % (Math.PI / 3)) + Math.PI / 3) % (Math.PI / 3) - Math.PI / 6); if (rr > hex) return null; if (rr < 1) return { c: [0, 0, 0], rp: BRASS, t: 0.1 + (Math.sin(rr * 12) > 0 ? 0.08 : 0), h: 0.1, sp: 0.2, sx: 10 }; return { c: [0, 0, 0], rp: BRASS, t: 0.55, h: 0.8, sp: 0.8, sx: 30 }; };
      lay(g, -2.6, -2.6, 2.6, 2.6, [nt]);
    } else if (kind === 'scalpel') {
      // a scalpel: a slim steel blade with a curved edge on a flat steel handle
      const sc = (x, y) => { if (x > 2 && x < 9) { const t = (x - 2) / 7, top = -0.4, bot = 1 * Math.sin(Math.PI * Math.min(1, t * 1.1)) * (1 - t * 0.3); if (y > top - t * 0.3 && y < bot) return { c: [0, 0, 0], rp: STEEL, t: 0.65, h: 0.6, sp: 0.9, sx: 40 }; } if (x > -9 && x <= 2 && Math.abs(y) < 0.7) return { c: [0, 0, 0], rp: STEEL, t: 0.5 + (Math.abs(x + 3) < 2 && Math.abs(y) < 0.3 ? -0.1 : 0), h: 0.7, sp: 0.7, sx: 30 }; return null; };
      lay(g, -9.5, -1.4, 9.5, 1.6, [sc]);
    }

  }

  global.TFLabDecor = { items: ITEMS, strew, repeat: 'nut', repeatN: [3, 5], rare: ['scalpel'], prefer: {}, areaPer: 80000, block: '.display,.hero,.keys,.console' };
})(window);
