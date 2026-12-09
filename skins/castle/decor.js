/* Teller's Forge skin decor: "Mountain Castle". Things lying on the old paper: a bulb of garlic, a withered rose, a big iron key, a sealed letter, garlic cloves (repeat) and, rarely, a sharpened wooden stake. Painted per pixel through TFDecor.layers. No lettering. */
(function (global) {
  'use strict';
  const ITEMS = { clove: { L: 6, T: 6 }, garlic: { L: 10, T: 12 }, rose: { L: 18, T: 8 }, key: { L: 22, T: 8 }, letter: { L: 14, T: 10 }, stake: { L: 24, T: 4 } };
  const SIZE = { clove: 2, garlic: 1.6, rose: 1.6, key: 1.5, letter: 1.6, stake: 1.5 };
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
    const GARLIC = [[170, 150, 130], [206, 190, 172], [232, 222, 208], [244, 238, 228], [255, 254, 250]];
    const ROSE = [[40, 6, 10], [70, 14, 20], [100, 24, 30], [140, 50, 56], [200, 130, 130]];
    const STEM = [[30, 30, 20], [50, 50, 34], [74, 70, 50], [110, 104, 80], [170, 160, 130]];
    const IRON = [[20, 20, 22], [44, 44, 46], [70, 68, 66], [104, 100, 96], [170, 166, 160]];
    const PAPER = [[180, 160, 120], [214, 196, 160], [232, 220, 190], [242, 234, 212], [252, 248, 236]];
    const WAX = [[50, 4, 6], [90, 10, 12], [130, 20, 20], [170, 60, 56], [220, 150, 140]];
    const WOOD = [[70, 50, 30], [110, 80, 50], [150, 114, 76], [186, 152, 110], [230, 206, 170]];
    if (kind === 'clove') {
      // a single garlic clove: a plump curved wedge in papery skin, tip darker
      g.rotate(r() * Math.PI * 2);
      const cl = (x, y) => { const t = (x + 2.6) / 5.2; if (t < 0 || t > 1) return null; const w = 1.5 * Math.sin(Math.PI * Math.pow(t, 0.8)), yy = y - Math.pow(t, 2) * 0.8; if (Math.abs(yy) > w) return null; return { c: [0, 0, 0], rp: GARLIC, t: t > 0.85 ? 0.3 : 0.55, h: 1.2 * cyl(yy / Math.max(0.1, w)), sp: 0.3, sx: 16 }; };
      lay(g, -3, -1.8, 3, 2.6, [cl]);
    } else if (kind === 'garlic') {
      // a whole bulb of garlic: round, papery white with faint purple streaks running to a pointed top, root tuft below
      const gb = (x, y) => { const a = Math.atan2(y, x), dd = Math.hypot(x / 4, (y - 0.5) / 3.6) + (y < -2 ? 0 : 0); if (dd < 1) { const seg = Math.abs(Math.sin(Math.atan2(y - 0.5, x) * 4 + x * 0.3)) < 0.12; const pur = Math.abs(Math.sin(x * 1.8)) > 0.92; return { c: [0, 0, 0], rp: pur ? [[110, 70, 100], [150, 110, 140], [190, 160, 180], [220, 200, 214], [250, 244, 248]] : GARLIC, t: seg ? 0.4 : 0.6, h: 1.8 * cyl(dd), sp: 0.4, sx: 18 }; } if (Math.abs(x) < 0.5 * (1 + (y + 3) * 0.3) && y < -3 && y > -5.6) return { c: [0, 0, 0], rp: GARLIC, t: 0.5, h: 0.9, sp: 0.2, sx: 12 }; if (y > 3.6 && y < 4.8 && Math.abs(x) < 1.6 && Math.sin(x * 8) > 0) return { c: [0, 0, 0], rp: PAPER, t: 0.4, h: 0.3, sp: 0, sx: 10 }; return null; };
      lay(g, -4.4, -5.8, 4.4, 5, [gb]);
    } else if (kind === 'rose') {
      // a withered dark red rose on a thorned stem, petals curled and dry
      const st = (x, y) => { const [d] = segD(x, y, -11, 1.4, -2.5, 0.2); if (d < 0.4) return { c: [0, 0, 0], rp: STEM, t: 0.45, h: 0.6, sp: 0.1, sx: 10 }; for (const tx of [-8, -5]) { const [dt] = segD(x, y, tx, 1, tx + 0.6, 2.2); if (dt < 0.25) return { c: [0, 0, 0], rp: STEM, t: 0.4, h: 0.5, sp: 0.1, sx: 10 }; } return null; };
      const bl = (x, y) => { const xx = x - 0.5, a = Math.atan2(y, xx), rr = Math.hypot(xx, y), R = 3 + Math.sin(a * 5) * 0.5; if (rr > R) return null; const curl = Math.sin(rr * 3 - a * 2) * 0.1; return { c: [0, 0, 0], rp: ROSE, t: 0.45 + curl, h: 1.6 * cyl(rr / R) + curl, sp: 0.15, sx: 10 }; };
      lay(g, -11.5, -3.6, 4, 3.6, [st, bl]);
    } else if (kind === 'key') {
      // a big old iron key with an ornate bow and a heavy toothed bit
      const ky = (x, y) => { const rr = Math.hypot(x + 7, y); if (rr < 3 && rr > 1.6 || (Math.abs(x + 7) < 0.4 && rr < 3) ) return { c: [0, 0, 0], rp: IRON, t: 0.5, h: 0.8, sp: 0.3, sx: 14 }; if (x > -4.2 && x < 8 && Math.abs(y) < 0.6) return { c: [0, 0, 0], rp: IRON, t: 0.5, h: 0.8 * cyl(y / 0.6), sp: 0.3, sx: 14 }; if (x > 4.6 && x < 8 && y > 0 && y < 3.4 && !(Math.floor(x) % 2 === 0 && y > 2.2)) return { c: [0, 0, 0], rp: IRON, t: 0.45, h: 0.7, sp: 0.2, sx: 14 }; return null; };
      lay(g, -10.5, -3.4, 8.5, 3.8, [ky]);
    } else if (kind === 'letter') {
      // a folded letter closed with a dark red wax seal
      const lt = (x, y) => { if (Math.abs(x) > 6 || Math.abs(y) > 4) return null; const sd = Math.hypot(x, y - 0.5); if (sd < 1.5) return { c: [0, 0, 0], rp: WAX, t: 0.5 + (sd < 1 ? -0.08 : 0.05), h: 1.2 * cyl(sd / 1.5) + 0.4, sp: 0.6, sx: 26 }; const fold = Math.abs(y - (1.4 - Math.abs(x) * 0.55)) < 0.12; return { c: [0, 0, 0], rp: PAPER, t: fold ? 0.35 : 0.55 + (y > 1.4 - Math.abs(x) * 0.55 ? -0.04 : 0), h: 0.3, sp: 0.1, sx: 10 }; };
      lay(g, -6.5, -4.5, 6.5, 4.5, [lt]);
    } else if (kind === 'stake') {
      // a sharpened wooden stake: a rough split stick whittled to a point, the knife facets pale
      const sk = (x, y) => { if (x < -10 || x > 10) return null; const w = x > 4 ? 1.1 * (10 - x) / 6 : 1.1; if (Math.abs(y) > w) return null; const fac = x > 4 ? Math.floor((y + w) / (w * 0.7 + 0.01)) % 2 : 0; return { c: [0, 0, 0], rp: WOOD, t: x > 4 ? 0.65 + fac * 0.08 : 0.45 + Math.sin(x * 2 + y * 6) * 0.04, h: 0.9 * cyl(y / Math.max(0.1, w)), sp: 0.1, sx: 10 }; };
      lay(g, -10.5, -1.6, 10.5, 1.6, [sk]);
    }

  }

  global.TFCastleDecor = { items: ITEMS, strew, repeat: 'clove', repeatN: [3, 5], rare: ['stake'], prefer: {}, areaPer: 80000, block: '.display,.hero,.keys,.console' };
})(window);
