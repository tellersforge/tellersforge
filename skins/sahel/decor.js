/* Teller's Forge skin decor: "Salt Road House". Things lying on the trade paper: a kola nut, gold nuggets, a head of pearl millet, a copper bracelet, cowrie shells (repeat) and, rarely, a small trade knife. Painted per pixel through TFDecor.layers. No lettering. */
(function (global) {
  'use strict';
  const ITEMS = { kola: { L: 10, T: 8 }, gold: { L: 10, T: 6 }, millet: { L: 26, T: 6 }, bracelet: { L: 12, T: 12 }, cowrie: { L: 8, T: 6 }, knife: { L: 24, T: 6 } };
  const SIZE = { kola: 1.8, gold: 1.8, millet: 1.5, bracelet: 1.6, cowrie: 2, knife: 1.5 };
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
    const KOLA = [[90, 30, 30], [140, 50, 44], [180, 80, 64], [210, 130, 110], [240, 200, 190]];
    const GOLD = [[120, 80, 10], [180, 130, 30], [226, 182, 70], [246, 222, 130], [255, 250, 210]];
    const SHELL = [[150, 130, 100], [200, 184, 150], [232, 220, 196], [244, 238, 222], [255, 254, 250]];
    const MILLET = [[110, 80, 40], [150, 116, 66], [186, 154, 100], [214, 190, 140], [244, 230, 200]];
    const COPPER = [[90, 40, 20], [140, 70, 36], [186, 106, 60], [220, 150, 100], [250, 220, 190]];
    const STEEL = [[50, 54, 60], [90, 96, 104], [140, 146, 154], [190, 196, 202], [245, 248, 252]];
    if (kind === 'kola') {
      // a kola nut: two plump halves pressed together, reddish pink, a groove between
      g.rotate(r() * Math.PI * 2);
      const kn = (x, y) => { const dd = Math.hypot(x / 4.4, y / 3.4); if (dd > 1) return null; const gr = Math.abs(x + Math.sin(y) * 0.4) < 0.35; return { c: [0, 0, 0], rp: KOLA, t: gr ? 0.25 : 0.5, h: 1.8 * cyl(dd) - (gr ? 0.3 : 0), sp: 0.3, sx: 14 }; };
      lay(g, -4.8, -3.8, 4.8, 3.8, [kn]);
    } else if (kind === 'gold') {
      // two small water-worn gold nuggets
      const ng = (x, y) => { for (const [cx, cy, a, b] of [[-1.6, 0.4, 2.2, 1.6], [1.8, -0.4, 1.4, 1.1]]) { const dd = Math.hypot((x - cx) / a, (y - cy) / b) + Math.sin(Math.atan2(y - cy, x - cx) * 5) * 0.08; if (dd < 1) return { c: [0, 0, 0], rp: GOLD, t: 0.55, h: 1.2 * cyl(Math.min(1, dd)), sp: 0.8, sx: 30 }; } return null; };
      lay(g, -4.2, -2.4, 3.6, 2.4, [ng]);
    } else if (kind === 'millet') {
      // a head of pearl millet: a long cylindrical spike packed with small round grains, on a short stalk
      const st = (x, y) => (x > -13 && x < -6 && Math.abs(y) < 0.4) ? { c: [0, 0, 0], rp: MILLET, t: 0.45, h: 0.5, sp: 0.1, sx: 10 } : null;
      const hd = (x, y) => { if (x < -6.5 || x > 9 || Math.abs(y) > 1.8 - Math.max(0, x - 7) * 0.5) return null; const gx = ((x * 1.4) % 1 + 1) % 1 - 0.5, gy = ((y * 1.4 + Math.floor(x * 1.4) * 0.5) % 1 + 1) % 1 - 0.5, gd = Math.hypot(gx, gy); return { c: [0, 0, 0], rp: MILLET, t: 0.5 - gd * 0.3, h: 1.2 * cyl(y / 1.8) + (0.5 - gd) * 0.4, sp: 0.2, sx: 12 }; };
      lay(g, -13.5, -2.2, 9.5, 2.2, [st, hd]);
    } else if (kind === 'bracelet') {
      // a hammered copper bracelet: an open ring with flattened ends
      const br = (x, y) => { const rr = Math.hypot(x, y), a = Math.atan2(y, x); if (Math.abs(a - Math.PI / 2) < 0.35) return null; if (Math.abs(rr - 4.2) < 0.8) return { c: [0, 0, 0], rp: COPPER, t: 0.5 + Math.sin(a * 14) * 0.05, h: 0.9 * cyl((rr - 4.2) / 0.8), sp: 0.6, sx: 24 }; return null; };
      lay(g, -5.2, -5.2, 5.2, 5.2, [br]);
    } else if (kind === 'cowrie') {
      // a cowrie shell: a glossy cream oval dome with a toothed slit along its underside, shown slit up
      g.rotate(r() * Math.PI * 2);
      const cw = (x, y) => { const dd = Math.hypot(x / 3, y / 2.1); if (dd > 1) return null; const sl = Math.abs(y + Math.sin(x * 0.6) * 0.15) < 0.3 && Math.abs(x) < 2.4, tooth = Math.abs(y) < 0.8 && Math.abs(x) < 2.4 && Math.sin(x * 6) > 0.3; return { c: [0, 0, 0], rp: SHELL, t: sl ? 0.05 : tooth ? 0.65 : 0.55, h: 1.4 * cyl(dd) - (sl ? 0.4 : 0), sp: 0.8, sx: 34 }; };
      lay(g, -3.4, -2.5, 3.4, 2.5, [cw]);
    } else if (kind === 'knife') {
      // a small trade knife: a leaf-shaped steel blade and a leather-wrapped grip with a copper ferrule
      const kf = (x, y) => { if (x > 0 && x < 11) { const w = 1.3 * Math.sin(Math.PI * Math.pow(x / 11, 0.7)); if (Math.abs(y) < w) return { c: [0, 0, 0], rp: STEEL, t: y < 0 ? 0.62 : 0.42, h: 0.8, sp: 0.8, sx: 30 }; } if (x > -1 && x <= 0 && Math.abs(y) < 1) return { c: [0, 0, 0], rp: COPPER, t: 0.55, h: 0.9, sp: 0.6, sx: 24 }; if (x > -9 && x <= -1 && Math.abs(y) < 0.9) return { c: [0, 0, 0], rp: [[30, 20, 14], [56, 38, 26], [86, 60, 40], [120, 90, 64], [180, 150, 120]], t: 0.45 + (Math.sin(x * 4 + y * 2) > 0.6 ? 0.1 : 0), h: 1 * cyl(y / 0.9), sp: 0.2, sx: 12 }; return null; };
      lay(g, -9.5, -2, 11.5, 2, [kf]);
    }

  }

  global.TFSahelDecor = { items: ITEMS, strew, repeat: 'cowrie', repeatN: [3, 5], rare: ['knife'], prefer: {}, areaPer: 80000, block: '.display,.hero,.keys,.console' };
})(window);
