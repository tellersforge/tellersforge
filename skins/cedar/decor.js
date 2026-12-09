/* Teller's Forge skin decor: "Cedar Plank House". Things lying on the wool: dentalium shells, a mussel shell, a strip of dried salmon, a hank of shredded cedar bark, huckleberries (repeat) and, rarely, a bone fish hook. Painted per pixel through TFDecor.layers. No lettering. */
(function (global) {
  'use strict';
  const ITEMS = { berry: { L: 8, T: 8 }, dentalium: { L: 14, T: 8 }, mussel: { L: 10, T: 6 }, salmon: { L: 18, T: 6 }, bark: { L: 16, T: 5 }, hook: { L: 8, T: 10 } };
  const SIZE = { berry: 1.8, dentalium: 1.6, mussel: 1.7, salmon: 1.5, bark: 1.5, hook: 1.6 };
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
    const BERRY = [[20, 16, 40], [40, 34, 80], [70, 64, 120], [120, 116, 170], [210, 210, 240]];
    const SHELL = [[170, 160, 130], [206, 198, 172], [232, 226, 206], [244, 240, 228], [255, 254, 250]];
    const MUSSEL = [[10, 12, 20], [24, 28, 44], [44, 52, 76], [90, 100, 130], [200, 210, 230]];
    const SALMON = [[110, 30, 20], [160, 52, 32], [200, 84, 54], [226, 130, 100], [250, 200, 180]];
    const BARK = [[90, 56, 36], [126, 84, 56], [160, 114, 80], [190, 150, 110], [230, 206, 176]];
    const BONE = [[150, 136, 110], [190, 178, 150], [220, 210, 186], [238, 232, 214], [252, 250, 244]];
    if (kind === 'berry') {
      // a few huckleberries: small round blue-purple berries with a dull bloom and a crown at the tip
      const bs = [[0, 0], [2.6, 0.8], [1, -2.4]].slice(0, 1 + Math.floor(r() * 3));
      const hb = (x, y) => { for (const [cx, cy] of bs) { const dd = Math.hypot(x - cx, y - cy) / 1.4; if (dd < 1) return { c: [0, 0, 0], rp: BERRY, t: Math.hypot(x - cx, y - cy) < 0.35 ? 0.15 : 0.45, h: 1.2 * cyl(dd), sp: 0.25, sx: 14 }; } return null; };
      lay(g, -1.6, -4, 4.2, 2.4, [hb]);
    } else if (kind === 'dentalium') {
      // three dentalium shells: slim white curved tusks, wider at one end
      const dn = (x, y) => { for (let k = 0; k < 3; k++) { const oy = (k - 1) * 2.2, t = (x + 6) / 12; if (t < 0 || t > 1) continue; const cy = oy + Math.pow(t, 2) * 1.2, w = 0.4 + 0.65 * t, yy = y - cy; if (Math.abs(yy) < w) return { c: [0, 0, 0], rp: SHELL, t: 0.55 + (Math.sin(x * 4) > 0.95 ? -0.1 : 0), h: 0.8 * cyl(yy / w), sp: 0.6, sx: 26 }; } return null; };
      lay(g, -6.5, -3.2, 6.5, 4, [dn]);
    } else if (kind === 'mussel') {
      // a blue-black mussel shell, its growth lines in fine arcs and a pale violet edge
      g.rotate(r() * Math.PI * 2);
      const ms = (x, y) => { const t = (x + 4.5) / 9; if (t < 0 || t > 1) return null; const w = 2.4 * Math.sin(Math.PI * Math.pow(t, 0.55)), yy = y - (t - 0.5) * 0.8; if (Math.abs(yy) > w) return null; const gl = Math.sin(Math.hypot(x + 4.5, yy) * 5) * 0.05; return { c: [0, 0, 0], rp: MUSSEL, t: 0.45 + gl + (Math.abs(yy) > w - 0.3 ? 0.25 : 0), h: 1.2 * cyl(yy / w) + gl, sp: 0.8, sx: 30 }; };
      lay(g, -5, -3, 5, 3, [ms]);
    } else if (kind === 'salmon') {
      // a strip of dried salmon, deep orange-red with pale fat lines across it
      const sl = (x, y) => { if (Math.abs(x) > 8) return null; const w = 1.6 + Math.sin(x * 0.5) * 0.2; const yy = y - Math.sin(x * 0.3) * 0.6; if (Math.abs(yy) > w) return null; const fat = Math.abs(((x + yy * 0.6) % 2.2 + 2.2) % 2.2 - 1.1) < 0.15; return { c: [0, 0, 0], rp: SALMON, t: fat ? 0.75 : 0.45, h: 0.6, sp: 0.4, sx: 18 }; };
      lay(g, -8.5, -2.6, 8.5, 2.6, [sl]);
    } else if (kind === 'bark') {
      // a small hank of shredded cedar bark, twisted and doubled over
      const bk = (x, y) => { for (const s of [-1, 1]) { const yy = y - s * 0.9 * Math.cos(x * 0.5), w = 0.9; if (Math.abs(x) < 7 && Math.abs(yy) < w) return { c: [0, 0, 0], rp: BARK, t: 0.5 + Math.sin(x * 3 + yy * 5 + s) * 0.08, h: 0.7 * cyl(yy / w), sp: 0.1, sx: 10 }; } return null; };
      lay(g, -7.5, -2.2, 7.5, 2.2, [bk]);
    } else if (kind === 'hook') {
      // a bone fish hook: a curved shank ending in a barbed point
      const hk = (x, y) => { const [d1] = segD(x, y, -5, -4, -5, 2); if (d1 < 0.55) return { c: [0, 0, 0], rp: BONE, t: 0.55, h: 0.8, sp: 0.4, sx: 20 }; const rr = Math.hypot(x + 2.5, y - 2), a = Math.atan2(y - 2, x + 2.5); if (Math.abs(rr - 2.5) < 0.55 && a > 0) return { c: [0, 0, 0], rp: BONE, t: 0.55, h: 0.8, sp: 0.4, sx: 20 }; const [d2] = segD(x, y, 0, 2, 0, -2), [d3] = segD(x, y, 0, -1, 1, 0); if (d2 < 0.5 * (1 - Math.max(0, 2 - y) / 5) + 0.1 || d3 < 0.3) return { c: [0, 0, 0], rp: BONE, t: 0.55, h: 0.7, sp: 0.4, sx: 20 }; return null; };
      lay(g, -6, -4.8, 1.6, 5, [hk]);
    }

  }

  global.TFCedarDecor = { items: ITEMS, strew, repeat: 'berry', repeatN: [3, 5], rare: ['hook'], prefer: {}, areaPer: 80000, block: '.display,.hero,.keys,.console' };
})(window);
