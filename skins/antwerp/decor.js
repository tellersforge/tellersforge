/* Teller's Forge skin decor: "Counting House". Things lying on the ledger pages: a Seville orange, a drawstring purse, rivet spectacles, a gold signet ring, silver coins (repeat) and, rarely, an iron key. Painted per pixel through TFDecor.layers. No lettering. */
(function (global) {
  'use strict';
  const ITEMS = { orange: { L: 16, T: 14 }, purse: { L: 16, T: 16 }, spectacles: { L: 18, T: 10 }, ring: { L: 10, T: 12 }, key: { L: 22, T: 8 }, coin: { L: 8, T: 8 } };
  const SIZE = { orange: 1.5, purse: 1.6, spectacles: 1.6, ring: 1.6, key: 1.6, coin: 2 };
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
    const ORANGE = [[140, 60, 10], [200, 100, 20], [236, 140, 40], [248, 180, 90], [255, 236, 200]];
    const LEAF = [[30, 50, 30], [50, 76, 46], [76, 104, 70], [120, 144, 110], [190, 206, 180]];
    const LEATH = [[50, 30, 18], [86, 54, 32], [120, 80, 48], [150, 110, 74], [200, 170, 130]];
    const GOLD = [[120, 80, 10], [180, 130, 30], [226, 182, 70], [246, 222, 130], [255, 250, 210]];
    const SILVER = [[80, 84, 90], [130, 134, 140], [176, 180, 186], [214, 218, 222], [250, 252, 255]];
    const IRON = [[30, 30, 32], [56, 56, 60], [86, 86, 90], [120, 120, 124], [180, 180, 184]];
    const HORN = [[40, 28, 16], [70, 50, 30], [100, 74, 46], [140, 110, 76], [200, 180, 150]];
    if (kind === 'orange') {
      // a Seville orange: round, dimpled peel, a dark stalk scar and one glossy leaf
      const om = (x, y) => { const dd = Math.hypot(x / 5.2, y / 5); if (dd > 1) return null; const pit = hs(Math.floor(x * 2 + off), Math.floor(y * 2)) > 0.72 ? -0.05 : 0; const sc = Math.hypot(x + 1.2, y + 1.4) < 0.6; return { c: [0, 0, 0], rp: sc ? LEAF : ORANGE, t: (sc ? 0.2 : 0.5) + pit, h: 3 * cyl(Math.min(1, dd)) + pit, sp: 0.35, sx: 18 }; };
      const lf = (x, y) => { const xx = x + 1.2, yy = y + 1.4, a = -0.7, rx = xx * Math.cos(a) - yy * Math.sin(a), ry = xx * Math.sin(a) + yy * Math.cos(a), w = 1.9 * Math.sin(Math.PI * clamp01(-rx / 7)); return (rx < 0 && rx > -7 && Math.abs(ry) < w) ? { c: [0, 0, 0], rp: LEAF, t: 0.45 + (Math.abs(ry) < 0.15 ? 0.1 : 0), h: 0.6, sp: 0.5, sx: 20 } : null; };
      lay(g, -7.5, -7.5, 5.5, 5.5, [lf, om]);
    } else if (kind === 'purse') {
      // a soft leather drawstring purse, its neck gathered into folds, a cord with knotted ends
      const bd = (x, y) => { const dd = Math.hypot(x / 5, (y - 1) / 4.6); if (dd > 1 || y < -2.4) return null; const fold = y < 0.5 ? Math.sin(x * 2.2) * 0.12 : 0; return { c: [0, 0, 0], rp: LEATH, t: 0.5 + fold, h: 1.8 * cyl(Math.min(1, dd)) + fold, sp: 0.15, sx: 10 }; };
      const nk = (x, y) => (y > -4.6 && y <= -2.2 && Math.abs(x) < 1.6 + (y + 4.6) * 0.3) ? { c: [0, 0, 0], rp: LEATH, t: 0.45 + Math.sin(x * 3) * 0.12, h: 0.8, sp: 0.1, sx: 10 } : null;
      const cd = (x, y) => { const [d1] = segD(x, y, -1.8, -2.4, 1.8, -2.4), [d2] = segD(x, y, 1.8, -2.4, 4.6, -5.4); return (d1 < 0.35 || d2 < 0.35 || Math.hypot(x - 4.8, y + 5.6) < 0.6) ? { c: [0, 0, 0], rp: [[90, 20, 16], [130, 30, 24], [170, 50, 40], [200, 90, 80], [240, 180, 170]], t: 0.5, h: 1.2, sp: 0.2, sx: 12 } : null; };
      lay(g, -5.5, -6.5, 5.8, 5.8, [bd, nk, cd]);
    } else if (kind === 'spectacles') {
      // rivet spectacles: two round horn rims joined over the nose, clear glass lenses
      const sp = (x, y) => { for (const cx of [-3.4, 3.4]) { const rr = Math.hypot(x - cx, y); if (rr < 3.3 && rr > 2.5) return { c: [0, 0, 0], rp: HORN, t: 0.5, h: 0.8 * cyl((rr - 2.9) / 0.4), sp: 0.5, sx: 20 }; if (rr <= 2.5 && Math.abs(x - cx + y + 1.6) < 0.35 && rr > 1) return { c: [0, 0, 0], rp: [[220, 222, 222], [236, 238, 238], [246, 248, 248], [252, 252, 252], [255, 255, 255]], t: 0.6, h: 0.05, sp: 0.2, sx: 20 };; } if (Math.abs(x) < 0.8 && Math.abs(y + 2.2) < 0.5) return { c: [0, 0, 0], rp: HORN, t: 0.5, h: 0.7, sp: 0.4, sx: 20 }; return null; };
      lay(g, -7, -3.6, 7, 3.6, [sp]);
    } else if (kind === 'ring') {
      // a gold signet ring: a round band with a broad flat bezel
      const rg = (x, y) => { const rr = Math.hypot(x, y + 0.4); if (rr < 3.4 && rr > 2.4) return { c: [0, 0, 0], rp: GOLD, t: 0.55, h: 0.9 * cyl((rr - 2.9) / 0.5), sp: 0.8, sx: 30 }; if (Math.hypot((x) / 2.2, (y - 3.6) / 1.6) < 1) return { c: [0, 0, 0], rp: GOLD, t: 0.6 + (Math.hypot(x / 1.4, (y - 3.6) / 1) < 1 ? -0.12 : 0), h: 1, sp: 0.8, sx: 30 }; return null; };
      lay(g, -3.8, -4.2, 3.8, 5.4, [rg]);
    } else if (kind === 'key') {
      // an iron key: a round bow, a long shank and a cut bit
      const ky = (x, y) => { const rr = Math.hypot(x + 7, y); if (rr < 2.6 && rr > 1.4) return { c: [0, 0, 0], rp: IRON, t: 0.5, h: 0.8, sp: 0.4, sx: 16 }; if (x > -4.6 && x < 8 && Math.abs(y) < 0.55) return { c: [0, 0, 0], rp: IRON, t: 0.5, h: 0.8 * cyl(y / 0.55), sp: 0.4, sx: 16 }; if (x > 5 && x < 8 && y > 0 && y < 3 && !(x > 6.2 && x < 6.9 && y > 1.2)) return { c: [0, 0, 0], rp: IRON, t: 0.45, h: 0.7, sp: 0.3, sx: 16 }; return null; };
      lay(g, -10, -3, 8.5, 3.5, [ky]);
    } else if (kind === 'coin') {
      // a small silver coin with a beaded rim and a raised cross
      g.rotate(r() * Math.PI * 2);
      const cn = (x, y) => { const rr = Math.hypot(x, y); if (rr > 3.4) return null; const rim = rr > 2.8 ? (Math.sin(Math.atan2(y, x) * 24) > 0 ? 0.15 : 0) : 0; const cr = Math.abs(rr - 2.3) < 0.18 || ((Math.abs(x) < 0.2 || Math.abs(y) < 0.2) && rr < 2.3) || Math.hypot(Math.abs(x) - 1.1, Math.abs(y) - 1.1) < 0.4;
        return { c: [0, 0, 0], rp: SILVER, t: 0.5 + rim + (cr ? 0.1 : 0), h: 0.6 + rim + (cr ? 0.18 : 0), sp: 0.8, sx: 30 }; };
      lay(g, -3.6, -3.6, 3.6, 3.6, [cn]);
    }

  }

  global.TFAntwerpDecor = { items: ITEMS, strew, repeat: 'coin', repeatN: [3, 5], rare: ['key'], prefer: {}, areaPer: 80000, block: '.display,.hero,.keys,.console' };
})(window);
