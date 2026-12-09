/* Teller's Forge skin decor: "Florentine Studio". Things lying on the rag paper: a lemon, a rosemary sprig, a goose quill, red chalk in a porte-crayon, a stick of sealing wax, gold florins (repeat) and, rarely, a stiletto. Painted per pixel through TFDecor.layers. No lettering. */
(function (global) {
  'use strict';
  const ITEMS = { lemon: { L: 20, T: 16 }, rosemary: { L: 28, T: 10 }, quill: { L: 32, T: 8 }, chalk: { L: 22, T: 4 }, wax: { L: 18, T: 5 }, florin: { L: 8, T: 8 }, stiletto: { L: 28, T: 8 } };
  const SIZE = { lemon: 1.5, rosemary: 1.5, quill: 1.5, chalk: 1.6, wax: 1.6, florin: 2, stiletto: 1.5 };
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
    const LEMON = [[140, 110, 10], [200, 170, 30], [236, 210, 60], [248, 232, 120], [255, 250, 200]];
    const LEAF = [[30, 50, 30], [50, 76, 46], [76, 104, 70], [120, 144, 110], [190, 206, 180]];
    const QUILL = [[150, 140, 120], [196, 188, 170], [226, 220, 204], [240, 236, 226], [252, 250, 246]];
    const RED = [[90, 30, 20], [140, 50, 30], [176, 76, 50], [206, 120, 90], [236, 190, 170]];
    const WAX = [[70, 6, 6], [120, 14, 12], [168, 30, 24], [206, 80, 70], [240, 180, 170]];
    const GOLD = [[120, 80, 10], [180, 130, 30], [226, 182, 70], [246, 222, 130], [255, 250, 210]];
    const STEEL = [[50, 54, 60], [90, 96, 104], [140, 146, 154], [190, 196, 202], [245, 248, 252]];
    const BRASS = [[110, 80, 30], [160, 120, 50], [206, 168, 90], [236, 210, 140], [255, 246, 210]];
    if (kind === 'lemon') {
      // a lemon: a plump yellow oval with a nipple at each end and dimpled peel, a single leaf at the stalk
      const lm = (x, y) => { const dd = Math.hypot(x / 6.5, y / 4.6) - (Math.abs(x) > 5.6 && Math.abs(y) < 1.1 ? 0.12 : 0); if (dd > 1) return null; const pit = hs(Math.floor(x * 2 + off), Math.floor(y * 2)) > 0.75 ? -0.05 : 0; return { c: [0, 0, 0], rp: LEMON, t: 0.52 + pit, h: 3 * cyl(Math.min(1, dd)) + pit, sp: 0.35, sx: 18 }; };
      const lf = (x, y) => { const xx = x + 9, yy = y + 3 + xx * 0.3, w = 1.8 * Math.sin(Math.PI * clamp01(-xx / 6 + 1)); return (xx > 0 && xx < 6 && Math.abs(yy - 0) < w) ? { c: [0, 0, 0], rp: LEAF, t: 0.45 + (Math.abs(yy) < 0.15 ? 0.1 : 0), h: 0.6, sp: 0.4, sx: 20 } : null; };
      lay(g, -7, -6, 7, 5, [lf, lm]);
    } else if (kind === 'rosemary') {
      // a sprig of rosemary: a woody stem with many narrow dark needles, paler beneath
      const st = (x, y) => { const [dd] = segD(x, y, -13, 1, 13, -1); return dd < 0.4 ? { c: [0, 0, 0], rp: [[60, 44, 30], [90, 70, 50], [120, 96, 72], [150, 126, 100], [200, 180, 160]], t: 0.45, h: 0.6, sp: 0.1, sx: 10 } : null; };
      const nd = (x, y) => { for (let k = 0; k < 22; k++) { const t = k / 21, bx = -12 + 24 * t, by = 1 - 2 * t, s = k & 1 ? 1 : -1, ex = bx + 1.6, ey = by + s * 3.2; const [dd, tt] = segD(x, y, bx, by, ex, ey); if (dd < 0.45 * (1 - tt * 0.5)) return { c: [0, 0, 0], rp: LEAF, t: 0.35 + (k % 3) * 0.04, h: 0.6, sp: 0.2, sx: 12 }; } return null; };
      lay(g, -14, -4.5, 14, 4.5, [st, nd]);
    } else if (kind === 'quill') {
      // a goose quill pen: a long white feather with a stripped, cut barrel and a dark inked nib
      const sh = (x, y) => (x > -15 && x < 15 && Math.abs(y - x * 0.04) < 0.32) ? { c: [0, 0, 0], rp: QUILL, t: x > 12 ? 0.2 : 0.6, h: 0.9, sp: 0.4, sx: 20 } : null;
      const vane = (x, y) => { const t = (x + 15) / 23; if (t < 0 || t > 1) return null; const yy = y - x * 0.04, w = (yy < 0 ? 3 : 1.8) * Math.sin(Math.PI * Math.pow(t, 0.7)); if (Math.abs(yy) > w) return null; const barb = Math.sin((x - Math.abs(yy) * 1.8) * 4.5) * 0.04; return { c: [0, 0, 0], rp: QUILL, t: 0.55 + barb, h: 0.6 * cyl(yy / w), sp: 0.05, sx: 8 }; };
      lay(g, -15.5, -3.5, 15.5, 2.5, [vane, sh]);
    } else if (kind === 'chalk') {
      // a stick of red chalk held in a brass porte-crayon, the chalk worn to a point
      const ph = (x, y) => (x > -10 && x < 4 && Math.abs(y) < 1.1) ? { c: [0, 0, 0], rp: BRASS, t: 0.5 + (Math.abs(x + 2) < 0.6 ? 0.15 : 0), h: 1.2 * cyl(y / 1.1), sp: 0.7, sx: 30 } : null;
      const ck = (x, y) => { const w = 0.9 * Math.min(1, (10 - x) / 4); return (x >= 4 && x < 10 && Math.abs(y) < w) ? { c: [0, 0, 0], rp: RED, t: 0.5, h: 0.9 * cyl(y / Math.max(0.1, w)), sp: 0.05, sx: 8 } : null; };
      lay(g, -10.5, -1.5, 10.5, 1.5, [ph, ck]);
    } else if (kind === 'wax') {
      // a stick of red sealing wax, one end melted and blackened
      const wx = (x, y) => (Math.abs(x) < 8 && Math.abs(y) < 1.4) ? { c: [0, 0, 0], rp: WAX, t: x > 6.5 ? 0.2 : 0.5, h: 1.4 * cyl(y / 1.4), sp: 0.5, sx: 24 } : null;
      lay(g, -8.5, -2, 8.5, 2, [wx]);
    } else if (kind === 'florin') {
      // a small gold coin, plain but for a raised lily in the field and a beaded rim
      g.rotate(r() * Math.PI * 2);
      const cn = (x, y) => { const rr = Math.hypot(x, y); if (rr > 3.6) return null; const rim = rr > 3 ? (Math.sin(Math.atan2(y, x) * 24) > 0 ? 0.15 : 0) : 0; const lily = (Math.abs(x) < 0.4 && y > -2 && y < 2) || Math.hypot((x - 1.1) / 0.8, (y + 0.6) / 1.4) < 1 || Math.hypot((x + 1.1) / 0.8, (y + 0.6) / 1.4) < 1;
        return { c: [0, 0, 0], rp: GOLD, t: 0.55 + rim + (lily ? 0.12 : 0), h: 0.6 + rim + (lily ? 0.3 : 0), sp: 0.8, sx: 30 }; };
      lay(g, -3.8, -3.8, 3.8, 3.8, [cn]);
    } else if (kind === 'stiletto') {
      // a stiletto: a slim three-sided steel blade, a short cross guard and a turned grip
      const bl = (x, y) => { if (x > -2 && x < 14) { const w = 0.9 * (14 - x) / 16 + 0.1; if (Math.abs(y) < w) return { c: [0, 0, 0], rp: STEEL, t: y < 0 ? 0.65 : 0.4, h: 0.8, sp: 0.8, sx: 30 }; } if (x > -3 && x <= -2 && Math.abs(y) < 3) return { c: [0, 0, 0], rp: STEEL, t: 0.45, h: 1, sp: 0.6, sx: 24 }; if (x > -12 && x <= -3) { const w = 1 + Math.sin((x + 12) * 1.2) * 0.2; if (Math.abs(y) < w) return { c: [0, 0, 0], rp: [[30, 20, 14], [56, 38, 26], [86, 60, 40], [120, 90, 64], [180, 150, 120]], t: 0.45, h: 1.2 * cyl(y / w), sp: 0.3, sx: 16 }; } return null; };
      lay(g, -12.5, -3.5, 14.5, 3.5, [bl]);
    }

  }

  global.TFFlorenceDecor = { items: ITEMS, strew, repeat: 'florin', repeatN: [3, 5], rare: ['stiletto'], prefer: {}, areaPer: 80000, block: '.display,.hero,.keys,.console' };
})(window);
