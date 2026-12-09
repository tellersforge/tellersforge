/* Teller's Forge skin decor: "Stone Enclosure". Things lying on the clay: a sherd of traded celadon, a copper cross ingot, the tip of an ivory tusk, gold beads (repeat) and, rarely, an iron spearhead. Painted per pixel through TFDecor.layers. No lettering. */
(function (global) {
  'use strict';
  const ITEMS = { goldbead: { L: 6, T: 6 }, celadon: { L: 14, T: 14 }, ingot: { L: 12, T: 12 }, tusk: { L: 20, T: 8 }, spear: { L: 20, T: 6 } };
  const SIZE = { goldbead: 2, celadon: 1.6, ingot: 1.6, tusk: 1.6, spear: 1.5 };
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
    const GOLD = [[120, 80, 10], [180, 130, 30], [226, 182, 70], [246, 222, 130], [255, 250, 210]];
    const CELA = [[70, 100, 80], [110, 140, 116], [150, 176, 150], [190, 210, 186], [236, 246, 232]];
    const CLAY = [[120, 90, 70], [160, 124, 96], [190, 156, 126], [214, 186, 160], [240, 226, 210]];
    const COPPER = [[90, 40, 20], [140, 70, 36], [186, 106, 60], [220, 150, 100], [250, 220, 190]];
    const IVORY = [[170, 150, 110], [206, 190, 156], [230, 220, 194], [244, 238, 220], [255, 254, 248]];
    const IRON = [[30, 30, 32], [56, 56, 60], [86, 86, 90], [120, 120, 124], [180, 180, 184]];
    if (kind === 'goldbead') {
      // a small gold bead: a short ring with a dark hole
      const gb = (x, y) => { const rr = Math.hypot(x, y); if (rr > 2) return null; if (rr < 0.7) return { c: [0, 0, 0], rp: GOLD, t: 0.12, h: 0.1, sp: 0.1, sx: 10 }; return { c: [0, 0, 0], rp: GOLD, t: 0.55, h: 1 * cyl((rr - 1.35) / 0.65), sp: 0.8, sx: 30 }; };
      lay(g, -2.2, -2.2, 2.2, 2.2, [gb]);
    } else if (kind === 'celadon') {
      // a broken sherd of Chinese celadon: sea-green glaze, a carved lotus-petal ridge, the pale clay showing at the break
      g.rotate(r() * Math.PI * 2);
      const sh = (x, y) => { const a = Math.atan2(y, x), rr = Math.hypot(x, y), R = 5 + Math.sin(a * 3 + 1) * 0.9 + Math.sin(a * 7) * 0.4; if (rr > R) return null; const edge = R - rr < 0.6; const rib = Math.abs(Math.sin(x * 1.1 + y * 0.3)) > 0.93; return { c: [0, 0, 0], rp: edge ? CLAY : CELA, t: edge ? 0.5 : 0.5 + (rib ? 0.12 : 0), h: 0.6 + (rib ? 0.15 : 0), sp: edge ? 0.1 : 0.7, sx: 30 }; };
      lay(g, -6.5, -6.5, 6.5, 6.5, [sh]);
    } else if (kind === 'ingot') {
      // a copper cross ingot: a cast X of copper with ridged arms, as traded from the copper lands to the north
      const ig = (x, y) => { const a = (Math.abs(x) + Math.abs(y)) , d1 = Math.abs(x - y) / Math.SQRT2, d2 = Math.abs(x + y) / Math.SQRT2, len = Math.hypot(x, y), w = 1.1 + len * 0.18; if (len > 7) return null; const d = Math.min(d1, d2); if (d > w) return null; return { c: [0, 0, 0], rp: COPPER, t: 0.5 + (Math.abs(d - w * 0.5) < 0.2 ? 0.1 : 0), h: 0.9 * cyl(d / w), sp: 0.5, sx: 20 }; };
      lay(g, -5.6, -5.6, 5.6, 5.6, [ig]);
    } else if (kind === 'tusk') {
      // the curved tip of an ivory tusk, cream and smooth with faint growth lines
      const tk = (x, y) => { const t = (x + 9) / 18; if (t < 0 || t > 1) return null; const cy = 2.6 * Math.pow(t, 2) - 1.2, w = 1.8 * (1 - t) + 0.15; const yy = y - cy; if (Math.abs(yy) > w) return null; return { c: [0, 0, 0], rp: IVORY, t: 0.55 + (Math.sin(x * 2.2) > 0.9 ? -0.05 : 0), h: 1.2 * cyl(yy / w), sp: 0.5, sx: 22 }; };
      lay(g, -9.5, -3.2, 9.5, 2.2, [tk]);
    } else if (kind === 'spear') {
      // a forged iron spearhead with a leaf blade, a midrib and a short socket
      const sp = (x, y) => { if (x > -2 && x < 10) { const w = 1.8 * Math.sin(Math.PI * Math.pow((x + 2) / 12, 0.75)); if (Math.abs(y) < w) return { c: [0, 0, 0], rp: IRON, t: Math.abs(y) < 0.25 ? 0.65 : (y < 0 ? 0.55 : 0.4), h: 0.9 * (1 - Math.abs(y) / w), sp: 0.5, sx: 20 }; } if (x > -8 && x <= -2 && Math.abs(y) < 0.8 + (x + 8) * 0.03) return { c: [0, 0, 0], rp: IRON, t: 0.45, h: 0.9 * cyl(y / 0.9), sp: 0.4, sx: 16 }; return null; };
      lay(g, -8.5, -2.2, 10.5, 2.2, [sp]);
    }

  }

  global.TFZimbabweDecor = { items: ITEMS, strew, repeat: 'goldbead', repeatN: [3, 5], rare: ['spear'], prefer: {}, areaPer: 80000, block: '.display,.hero,.keys,.console' };
})(window);
