/* Teller's Forge skin decor: "Underworld Forge". Things lying on the scorched parchment: a lump of sulfur, a blood-red gem, three iron chain links, an obsidian flake, glowing coals (repeat) and, rarely, a pair of smith's tongs. Painted per pixel through TFDecor.layers. No lettering. */
(function (global) {
  'use strict';
  const ITEMS = { coal: { L: 6, T: 6 }, sulfur: { L: 8, T: 8 }, ruby: { L: 6, T: 6 }, chain: { L: 16, T: 6 }, shard: { L: 9, T: 6 }, tongs: { L: 20, T: 5 } };
  const SIZE = { coal: 2, sulfur: 1.8, ruby: 1.8, chain: 1.6, shard: 1.8, tongs: 1.5 };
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
    const COAL = [[20, 10, 8], [40, 18, 10], [80, 26, 10], [200, 80, 20], [255, 210, 120]];
    const SULF = [[150, 130, 20], [200, 180, 40], [230, 214, 80], [244, 236, 150], [255, 252, 220]];
    const RUBY = [[60, 0, 10], [110, 0, 20], [170, 10, 34], [220, 70, 80], [255, 200, 200]];
    const IRON = [[20, 20, 22], [44, 44, 46], [70, 68, 66], [104, 100, 96], [170, 166, 160]];
    const OBS = [[6, 6, 8], [16, 16, 20], [30, 30, 36], [70, 70, 80], [200, 200, 210]];
    if (kind === 'coal') {
      // a lump of glowing coal: black and craggy, cracks lit orange from inside
      g.rotate(r() * Math.PI * 2);
      const cl = (x, y) => { const a = Math.atan2(y, x), dd = Math.hypot(x / 2.4, y / 2) + Math.sin(a * 5 + off) * 0.08; if (dd > 1) return null; const crack = Math.abs(Math.sin(x * 2.2 + y * 1.4 + off)) < 0.3 && dd < 0.85; return { c: [0, 0, 0], rp: COAL, t: crack ? 0.85 : 0.18 + (hs(Math.floor(x * 2), Math.floor(y * 2)) - 0.5) * 0.1, h: 1.2 * cyl(Math.min(1, dd)), sp: 0.2, sx: 14 }; };
      lay(g, -2.8, -2.4, 2.8, 2.4, [cl]);
    } else if (kind === 'sulfur') {
      // a lump of yellow sulfur crystals, faceted and crumbly
      const sf = (x, y) => { const a = Math.atan2(y, x), dd = Math.hypot(x / 3.4, y / 2.8) + Math.abs(Math.sin(a * 4)) * 0.12; if (dd > 1) return null; const fac = Math.floor((a + 3.2) * 1.6) % 2; return { c: [0, 0, 0], rp: SULF, t: 0.45 + fac * 0.15, h: 1.3 * cyl(Math.min(1, dd)), sp: 0.4, sx: 18 }; };
      lay(g, -3.8, -3.2, 3.8, 3.2, [sf]);
    } else if (kind === 'ruby') {
      // a cut blood-red gem, an oval cabochon with a bright highlight
      const rb = (x, y) => { const dd = Math.hypot(x / 2.6, y / 2); if (dd > 1) return null; return { c: [0, 0, 0], rp: RUBY, t: 0.45 + (Math.hypot(x + 0.9, y + 0.6) < 0.5 ? 0.5 : 0) + (dd > 0.8 ? -0.15 : 0), h: 1.6 * cyl(dd), sp: 1, sx: 50 }; };
      lay(g, -2.8, -2.2, 2.8, 2.2, [rb]);
    } else if (kind === 'chain') {
      // three heavy iron chain links
      const cn = (x, y) => { for (let k = 0; k < 3; k++) { const cx = -4.4 + k * 4.4, vert = k % 2 === 1; if (vert) { if (Math.abs(x - cx) < 0.7 && Math.abs(y) < 2.4) return { c: [0, 0, 0], rp: IRON, t: 0.5, h: 0.9, sp: 0.4, sx: 16 }; } else { const dd = Math.hypot((x - cx) / 2.8, y / 1.8); if (dd < 1 && dd > 0.55) return { c: [0, 0, 0], rp: IRON, t: 0.5, h: 0.9 * cyl((dd - 0.78) / 0.22), sp: 0.4, sx: 16 }; } } return null; };
      lay(g, -7.4, -2.6, 7.4, 2.6, [cn]);
    } else if (kind === 'shard') {
      // a sharp flake of obsidian, black glass with a curved bright edge
      g.rotate(r() * Math.PI * 2);
      const sh = (x, y) => { const t = (x + 4) / 8; if (t < 0 || t > 1) return null; const w = 2.2 * Math.sin(Math.PI * Math.pow(t, 0.7)); if (y < -w * 0.6 || y > w) return null; return { c: [0, 0, 0], rp: OBS, t: Math.abs(y - w) < 0.25 ? 0.85 : 0.3 + Math.sin(Math.hypot(x + 4, y) * 3) * 0.08, h: 0.7, sp: 1, sx: 50 }; };
      lay(g, -4.4, -2, 4.4, 2.6, [sh]);
    } else if (kind === 'tongs') {
      // a pair of blacksmith's tongs: two long iron reins crossed at a rivet, short curved jaws
      const tg = (x, y) => { const [d1] = segD(x, y, -10, -1.6, 3, 0.6), [d2] = segD(x, y, -10, 1.6, 3, -0.6), [d3] = segD(x, y, 3, 0.6, 7, -1.2), [d4] = segD(x, y, 3, -0.6, 7, 1.2); if (Math.hypot(x - 1.8, y) < 0.9) return { c: [0, 0, 0], rp: IRON, t: 0.7, h: 1.2, sp: 0.5, sx: 20 }; const d = Math.min(d1, d2, d3 - 0.2, d4 - 0.2); if (d < 0.5) return { c: [0, 0, 0], rp: IRON, t: 0.5, h: 0.9, sp: 0.4, sx: 16 }; return null; };
      lay(g, -10.5, -2.2, 7.8, 2.2, [tg]);
    }

  }

  global.TFForgeDecor = { items: ITEMS, strew, repeat: 'coal', repeatN: [3, 5], rare: ['tongs'], prefer: {}, areaPer: 80000, block: '.display,.hero,.keys,.console' };
})(window);
