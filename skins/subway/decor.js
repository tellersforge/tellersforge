/* Teller's Forge skin decor: "Subway Station". Things lying on the poster paper: white earbuds, a red bottle cap, a grey pigeon feather, a plain yellow fare card, brass transit tokens (repeat) and, rarely, a spray paint can. Painted per pixel through TFDecor.layers. No lettering. */
(function (global) {
  'use strict';
  const ITEMS = { token: { L: 6, T: 6 }, buds: { L: 8, T: 8 }, bcap: { L: 6, T: 6 }, feather: { L: 11, T: 5 }, ticket: { L: 10, T: 6 }, can: { L: 13, T: 5 } };
  const SIZE = { token: 1.8, buds: 1.6, bcap: 1.7, feather: 1.5, ticket: 1.5, can: 1.5 };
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
    const BRASS = [[110, 80, 30], [160, 120, 50], [206, 168, 90], [236, 210, 140], [255, 246, 210]];
    const WHITE = [[150, 150, 156], [196, 196, 202], [226, 226, 230], [244, 244, 246], [255, 255, 255]];
    const DARK = [[20, 20, 24], [40, 40, 46], [64, 64, 72], [110, 110, 120], [200, 200, 210]];
    const CAP = [[110, 10, 10], [160, 24, 20], [200, 50, 40], [230, 120, 100], [255, 220, 210]];
    const STEEL = [[80, 84, 90], [130, 134, 140], [176, 180, 186], [214, 218, 222], [250, 252, 255]];
    const PIGEON = [[60, 64, 74], [90, 94, 106], [120, 124, 136], [160, 164, 176], [220, 224, 232]];
    const YELLOW = [[170, 130, 10], [214, 170, 20], [240, 200, 50], [250, 224, 120], [255, 248, 210]];
    const CAN = [[10, 60, 120], [20, 90, 170], [40, 120, 210], [110, 170, 240], [220, 236, 255]];
    if (kind === 'token') {
      // a brass transit token with a small cut-out in the middle
      const tk = (x, y) => { const d = Math.hypot(x, y); if (d > 2.2 || (Math.abs(x) < 0.5 && Math.abs(y) < 0.18) || (Math.abs(y) < 0.5 && Math.abs(x) < 0.18)) return null; return { c: [0, 0, 0], rp: BRASS, t: 0.55 + (Math.abs(d - 1.9) < 0.12 ? 0.1 : 0) + (Math.abs(d - 1.3) < 0.08 ? -0.08 : 0), h: 0.4, sp: 0.9, sx: 30 }; };
      lay(g, -2.4, -2.4, 2.4, 2.4, [tk]);
    } else if (kind === 'buds') {
      // a pair of white earbuds with short stems
      const bd = (x, y) => { for (const [a, b, s] of [[-1.6, 0, 1], [1.8, 0.4, -1]]) { const xx = x - a, yy = y - b; if (Math.hypot(xx, yy) < 1.1) return { c: [0, 0, 0], rp: WHITE, t: 0.6, h: 1.1 * cyl(Math.hypot(xx, yy) / 1.1), sp: 0.9, sx: 40 }; if (yy > 0.4 && yy < 3.4 && Math.abs(xx - s * 0.35) < 0.38) return { c: [0, 0, 0], rp: WHITE, t: 0.6, h: 0.6, sp: 0.9, sx: 40 }; } return null; };
      lay(g, -2.9, -1.3, 3.1, 3.9, [bd]);
    } else if (kind === 'bcap') {
      // a red crown bottle cap, crimped edge, lying face up
      const bc = (x, y) => { const a = Math.atan2(y, x), rr = 2 + 0.14 * Math.cos(a * 21), d = Math.hypot(x, y); if (d > rr) return null; return { c: [0, 0, 0], rp: d > 1.7 ? STEEL : CAP, t: 0.5 + (d > 1.7 ? 0.05 * Math.cos(a * 21) : 0), h: d > 1.6 ? 0.6 : 0.4, sp: 0.85, sx: 30 }; };
      lay(g, -2.3, -2.3, 2.3, 2.3, [bc]);
    } else if (kind === 'feather') {
      // a small grey pigeon feather
      const ft = (x, y) => { if (x < -4.5 || x > 4.5) return null; const c = Math.sin((x + 4.5) / 9 * Math.PI) * 0.3, yy = y - c; if (Math.abs(yy) < 0.1) return { c: [0, 0, 0], rp: WHITE, t: 0.4, h: 0.5, sp: 0.4, sx: 20 }; if (x < -3) return null; const w = 1.4 * Math.sin((x + 3) / 7.5 * Math.PI * 0.95 + 0.1); if (Math.abs(yy) > w) return null; const barb = Math.sin((x - Math.abs(yy) * 1.2) * 9) * 0.5 + 0.5; return { c: [0, 0, 0], rp: PIGEON, t: 0.45 + barb * 0.12 + (x > 2.5 ? -0.12 : 0), h: 0.2, sp: 0.2, sx: 10 }; };
      lay(g, -4.7, -1.8, 4.7, 1.8, [ft]);
    } else if (kind === 'ticket') {
      // a plain yellow fare card with a black magnetic stripe, no printing
      const tc = (x, y) => { if (Math.abs(x) > 4.4 || Math.abs(y) > 2.2) return null; if (y > 0.6 && y < 1.4) return { c: [0, 0, 0], rp: DARK, t: 0.45, h: 0.3, sp: 0.6, sx: 30 }; return { c: [0, 0, 0], rp: YELLOW, t: 0.5, h: 0.25, sp: 0.4, sx: 20 }; };
      lay(g, -4.6, -2.4, 4.6, 2.4, [tc]);
    } else if (kind === 'can') {
      // a spray paint can with a white nozzle cap, lying on its side
      const sc = (x, y) => { if (x > 4 && x < 6 && Math.abs(y) < 1.3) return { c: [0, 0, 0], rp: WHITE, t: 0.55, h: 0.9 * cyl(y / 1.3), sp: 0.6, sx: 24 }; if (x > -5 && x <= 4 && Math.abs(y) < 1.6) return { c: [0, 0, 0], rp: x > 3.2 || x < -4.4 ? STEEL : CAN, t: 0.5, h: 1.1 * cyl(y / 1.6), sp: 0.85, sx: 30 }; return null; };
      lay(g, -5.2, -1.8, 6.2, 1.8, [sc]);
    }

  }

  global.TFSubwayDecor = { items: ITEMS, strew, repeat: 'token', repeatN: [3, 5], rare: ['can'], prefer: {}, areaPer: 80000, block: '.display,.hero,.keys,.console' };
})(window);
