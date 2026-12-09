/* Teller's Forge skin decor: "House of Learning". Things lying on the paper: a damask rosebud, a reed pen, a blue glass perfume flask, a brass inkwell, dates (repeat) and, rarely, a brass astrolabe. Painted per pixel through TFDecor.layers. No lettering. */
(function (global) {
  'use strict';
  const ITEMS = { date: { L: 8, T: 6 }, rose: { L: 18, T: 10 }, qalam: { L: 28, T: 5 }, flask: { L: 16, T: 10 }, inkwell: { L: 14, T: 10 }, astrolabe: { L: 14, T: 18 } };
  const SIZE = { date: 2, rose: 1.6, qalam: 1.5, flask: 1.6, inkwell: 1.6, astrolabe: 1.6 };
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
    const DATE = [[50, 20, 10], [90, 40, 18], [130, 66, 30], [170, 100, 50], [230, 180, 130]];
    const ROSE = [[110, 20, 40], [160, 40, 64], [200, 70, 96], [228, 120, 140], [250, 200, 210]];
    const LEAF = [[30, 50, 30], [50, 76, 46], [76, 104, 70], [120, 144, 110], [190, 206, 180]];
    const REED = [[110, 90, 50], [160, 136, 80], [196, 172, 110], [222, 204, 150], [250, 240, 210]];
    const GLASS = [[20, 50, 90], [40, 90, 150], [70, 130, 190], [130, 180, 220], [230, 245, 255]];
    const BRASS = [[110, 80, 30], [160, 120, 50], [206, 168, 90], [236, 210, 140], [255, 246, 210]];
    if (kind === 'date') {
      // a ripe date: a glossy wrinkled brown oval
      g.rotate(r() * Math.PI * 2);
      const dt = (x, y) => { const dd = Math.hypot(x / 3.6, y / 1.8); if (dd > 1) return null; const wr = Math.sin(x * 4 + Math.sin(y * 3) * 2) * 0.06; return { c: [0, 0, 0], rp: DATE, t: 0.45 + wr, h: 1.6 * cyl(Math.min(1, dd)) + wr, sp: 0.6, sx: 24 }; };
      lay(g, -4, -2.2, 4, 2.2, [dt]);
    } else if (kind === 'rose') {
      // a damask rosebud on a short stem with one leaf
      const st = (x, y) => { const [dd] = segD(x, y, -10, 2, -2, 0.4); return dd < 0.4 ? { c: [0, 0, 0], rp: LEAF, t: 0.4, h: 0.6, sp: 0.2, sx: 10 } : null; };
      const lf = (x, y) => { const xx = x + 7, yy = y - 2.6 - xx * 0.2, w = 1.4 * Math.sin(Math.PI * clamp01(xx / 4)); return (xx > 0 && xx < 4 && Math.abs(yy) < w) ? { c: [0, 0, 0], rp: LEAF, t: 0.45, h: 0.5, sp: 0.4, sx: 16 } : null; };
      const bd = (x, y) => { const xx = x - 1.5, dd = Math.hypot(xx / 3.4, y / 2.6); if (dd > 1) return null; const pet = Math.sin(Math.atan2(y, xx) * 3 + dd * 4) * 0.08; return { c: [0, 0, 0], rp: ROSE, t: 0.5 + pet, h: 1.8 * cyl(dd) + pet, sp: 0.2, sx: 12 }; };
      const sp = (x, y) => { const xx = x + 1.6; return (xx > -1.5 && xx < 0.8 && Math.abs(y) < 1.6 - Math.abs(xx) * 0.2 && Math.abs(y) > 0.6) ? { c: [0, 0, 0], rp: LEAF, t: 0.4, h: 0.9, sp: 0.2, sx: 10 } : null; };
      lay(g, -10.5, -3, 5.2, 4.5, [st, lf, bd, sp]);
    } else if (kind === 'qalam') {
      // a reed pen: a cut length of reed with a node, the end cut to a slanted, slit, inked nib
      const rd = (x, y) => { if (x < -12 || x > 12 || Math.abs(y) > 0.8) return null; const node = Math.abs(x + 3) < 0.4 ? -0.15 : 0, nib = x > 9 ? (x - 9) / 3 : 0; if (Math.abs(y) > 0.8 * (1 - nib * 0.8) && x > 9) return null; return { c: [0, 0, 0], rp: REED, t: (x > 10.5 ? 0.12 : 0.55) + node, h: 0.8 * cyl(y / 0.8), sp: 0.4, sx: 20 }; };
      lay(g, -12.5, -1.2, 12.5, 1.2, [rd]);
    } else if (kind === 'flask') {
      // a small blue glass perfume flask: a round body, a long neck and a flared lip
      const fl = (x, y) => { const bd = Math.hypot((x + 1) / 4.4, y / (3.2 + (x + 1) * 0.25)); if (bd < 1 && x < 3) return { c: [0, 0, 0], rp: GLASS, t: 0.42 + (Math.hypot(x + 2.6, y + 1.2) < 0.9 ? 0.45 : 0), h: 1.6 * cyl(Math.min(1, bd)), sp: 0.9, sx: 40 }; if (x >= 2.5 && x < 5.2 && Math.abs(y) < 1.1) return { c: [0, 0, 0], rp: GLASS, t: 0.5, h: 0.8 * cyl(y / 1.1), sp: 0.8, sx: 40 }; if (x >= 5.2 && x < 6.2 && Math.abs(y) < 1.9) return { c: [0, 0, 0], rp: GLASS, t: 0.55, h: 0.9, sp: 0.8, sx: 40 }; return null; };
      lay(g, -5.6, -4.5, 6.6, 4.5, [fl]);
    } else if (kind === 'inkwell') {
      // a small brass inkwell seen from above: a round body, a domed hinged lid tipped open, ink inside
      const ik = (x, y) => { const rr = Math.hypot(x, y); if (rr < 1.6) return { c: [0, 0, 0], rp: [[6, 6, 10], [14, 14, 20], [24, 24, 32], [60, 60, 70], [150, 150, 160]], t: 0.3, h: 0.2, sp: 0.8, sx: 40 }; if (rr < 3.6) return { c: [0, 0, 0], rp: BRASS, t: 0.5 + (Math.abs(rr - 2.6) < 0.25 ? -0.15 : 0), h: 1.4 * cyl((rr - 1.6) / 2), sp: 0.7, sx: 28 }; const lr = Math.hypot(x - 5.6, y + 1.2); if (lr < 2.4) return { c: [0, 0, 0], rp: BRASS, t: 0.55, h: 1.2 * cyl(lr / 2.4), sp: 0.7, sx: 28 }; return null; };
      lay(g, -3.8, -3.8, 8.2, 3.8, [ik]);
    } else if (kind === 'astrolabe') {
      // a small brass astrolabe: a round plate with a raised rim, a pierced star map over it, a throne and ring on top
      const as = (x, y) => { const rr = Math.hypot(x, y); if (rr < 5.4) { if (rr > 4.6) return { c: [0, 0, 0], rp: BRASS, t: 0.55, h: 1.2, sp: 0.7, sx: 28 }; const ret = Math.abs(Math.hypot(x, y - 1.2) - 2.8) < 0.3 || Math.abs(x) < 0.25 || Math.abs(y) < 0.25 || Math.abs(Math.hypot(x - 1.8, y + 1.8) - 1.4) < 0.25; return { c: [0, 0, 0], rp: BRASS, t: ret ? 0.6 : 0.38, h: ret ? 0.9 : 0.4, sp: 0.6, sx: 24 }; }
        if (Math.abs(x) < 1.6 && y < -5 && y > -6.6) return { c: [0, 0, 0], rp: BRASS, t: 0.5, h: 0.9, sp: 0.6, sx: 24 }; const ri = Math.hypot(x, y + 7.6); if (ri < 1.3 && ri > 0.7) return { c: [0, 0, 0], rp: BRASS, t: 0.5, h: 0.7, sp: 0.6, sx: 24 }; return null; };
      lay(g, -5.8, -9.2, 5.8, 5.8, [as]);
    }

  }

  global.TFBaghdadDecor = { items: ITEMS, strew, repeat: 'date', repeatN: [3, 5], rare: ['astrolabe'], prefer: {}, areaPer: 80000, block: '.display,.hero,.keys,.console' };
})(window);
