/* Teller's Forge skin decor: "Research Lab". Things lying on the polymer sheets: a microchip, a petri dish with a few colonies, a capped sample vial, a USB memory stick, yellow pipette tips (repeat) and, rarely, steel lab tweezers. Painted per pixel through TFDecor.layers. No lettering. */
(function (global) {
  'use strict';
  const ITEMS = { tip: { L: 7, T: 5 }, chip: { L: 9, T: 9 }, dish: { L: 11, T: 11 }, vial: { L: 12, T: 5 }, stick: { L: 11, T: 5 }, tweezers: { L: 14, T: 6 } };
  const SIZE = { tip: 1.8, chip: 1.6, dish: 1.6, vial: 1.6, stick: 1.6, tweezers: 1.5 };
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
    const STEEL = [[80, 84, 90], [130, 134, 140], [176, 180, 186], [214, 218, 222], [250, 252, 255]];
    const TIP = [[170, 130, 10], [220, 180, 30], [245, 210, 70], [252, 232, 140], [255, 250, 220]];
    const CHIP = [[10, 10, 12], [24, 24, 28], [40, 40, 46], [80, 80, 90], [190, 190, 200]];
    const GOLD = [[120, 90, 30], [170, 130, 50], [214, 176, 90], [240, 214, 150], [255, 248, 220]];
    const GLASS = [[150, 170, 180], [190, 206, 214], [214, 226, 232], [236, 244, 248], [255, 255, 255]];
    const AGAR = [[180, 150, 80], [210, 180, 110], [228, 204, 140], [240, 224, 180], [255, 248, 230]];
    const CAP = [[10, 50, 120], [20, 80, 170], [50, 120, 210], [120, 170, 240], [220, 235, 255]];
    const BLUE = [[20, 40, 90], [40, 70, 140], [70, 110, 190], [140, 170, 230], [230, 240, 255]];
    if (kind === 'tip') {
      // a yellow pipette tip: a slim tapering cone
      g.rotate(r() * Math.PI * 2);
      const tp = (x, y) => { if (x < -3 || x > 3) return null; const w = 0.25 + (x + 3) / 6 * 0.75; if (Math.abs(y) > w) return null; return { c: [0, 0, 0], rp: TIP, t: 0.5, h: 0.8 * cyl(y / w), sp: 0.7, sx: 30 }; };
      lay(g, -3.2, -1.2, 3.4, 1.2, [tp]);
    } else if (kind === 'chip') {
      // a black microchip with gold legs on both long sides
      const cp = (x, y) => { if (Math.abs(x) < 3.2 && Math.abs(y) < 2) { const dot = Math.hypot(x + 2.4, y + 1.2) < 0.35; return { c: [0, 0, 0], rp: CHIP, t: dot ? 0.2 : 0.45, h: 0.6, sp: 0.4, sx: 20 }; } if (Math.abs(y) >= 2 && Math.abs(y) < 2.9 && Math.abs(x) < 3 && ((x + 3) % 1.2) < 0.6) return { c: [0, 0, 0], rp: GOLD, t: 0.6, h: 0.3, sp: 0.9, sx: 40 }; return null; };
      lay(g, -3.4, -3.1, 3.4, 3.1, [cp]);
    } else if (kind === 'dish') {
      // a clear petri dish with pale agar and a few round colonies
      const ds = (x, y) => { const d = Math.hypot(x, y); if (d > 4) return null; if (d > 3.6) return { c: [0, 0, 0], rp: GLASS, t: 0.75, h: 0.8, sp: 0.9, sx: 40 }; const col = [[1, -1, 0.5], [-1.2, 0.8, 0.4], [0.4, 1.6, 0.3], [-1.6, -1.4, 0.35]].some(([a, b, s]) => Math.hypot(x - a, y - b) < s); return { c: [0, 0, 0], rp: AGAR, t: col ? 0.85 : 0.5, h: col ? 0.5 : 0.25, sp: 0.6, sx: 30 }; };
      lay(g, -4.2, -4.2, 4.2, 4.2, [ds]);
    } else if (kind === 'vial') {
      // a small clear sample vial with a blue screw cap and liquid inside
      const vl = (x, y) => { if (x >= 3 && x < 5 && Math.abs(y) < 1.4) return { c: [0, 0, 0], rp: CAP, t: 0.5 + (Math.floor(x * 3) % 2 ? 0.08 : 0), h: 0.9 * cyl(y / 1.4), sp: 0.7, sx: 30 }; if (x > -4 && x < 3 && Math.abs(y) < 1.2) return { c: [0, 0, 0], rp: x < 0.5 ? BLUE : GLASS, t: x < 0.5 ? 0.6 : 0.65, h: 0.9 * cyl(y / 1.2), sp: 0.95, sx: 50 }; return null; };
      lay(g, -4.2, -1.6, 5.2, 1.6, [vl]);
    } else if (kind === 'stick') {
      // a small grey USB memory stick with a steel plug
      const us = (x, y) => { if (x > -4 && x < 2 && Math.abs(y) < 1.4) return { c: [0, 0, 0], rp: CHIP, t: 0.6, h: 0.7 * cyl(y / 1.4), sp: 0.6, sx: 24 }; if (x >= 2 && x < 4.2 && Math.abs(y) < 1) return { c: [0, 0, 0], rp: STEEL, t: (x > 2.8 && x < 3.6 && Math.abs(Math.abs(y) - 0.4) < 0.18) ? 0.2 : 0.65, h: 0.4, sp: 0.9, sx: 40 }; return null; };
      lay(g, -4.2, -1.6, 4.4, 1.6, [us]);
    } else if (kind === 'tweezers') {
      // fine steel lab tweezers, two arms meeting at the back
      const tw = (x, y) => { if (x < -5 || x > 6) return null; const gap = 0.2 + (x + 5) / 11 * 1.1 - (x > 4.5 ? (x - 4.5) * 0.8 : 0); const w = 0.45 - (x + 5) / 11 * 0.28; if (Math.abs(Math.abs(y) - gap) < w || (x < -4 && Math.abs(y) < 0.6)) return { c: [0, 0, 0], rp: STEEL, t: 0.6, h: 0.5, sp: 0.95, sx: 50 }; return null; };
      lay(g, -5.2, -2, 6.2, 2, [tw]);
    }

  }

  global.TFTechDecor = { items: ITEMS, strew, repeat: 'tip', repeatN: [3, 5], rare: ['tweezers'], prefer: {}, areaPer: 80000, block: '.display,.hero,.keys,.console' };
})(window);
