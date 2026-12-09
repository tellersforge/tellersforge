/* Teller's Forge skin decor: "Woodland Longhouse". Things lying on the birch bark: an ear of flint corn, a small squash, a deer antler tine, a wild strawberry, hickory nuts (repeat) and, rarely, a flint arrowhead. Painted per pixel through TFDecor.layers. No lettering. */
(function (global) {
  'use strict';
  const ITEMS = { corn: { L: 20, T: 10 }, squash: { L: 10, T: 10 }, hickory: { L: 6, T: 6 }, antler: { L: 20, T: 6 }, strawberry: { L: 6, T: 8 }, arrowhead: { L: 12, T: 6 } };
  const SIZE = { corn: 1.5, squash: 1.6, hickory: 2, antler: 1.5, strawberry: 1.8, arrowhead: 1.6 };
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
    const KERN = [[[140, 30, 30], [190, 60, 50], [220, 110, 90]], [[200, 160, 40], [236, 200, 90], [250, 230, 160]], [[60, 50, 90], [100, 80, 130], [150, 130, 180]], [[220, 214, 196], [240, 236, 222], [252, 250, 244]]];
    const SQ = [[20, 50, 30], [40, 80, 46], [70, 110, 66], [130, 160, 110], [210, 220, 190]];
    const HICK = [[100, 80, 50], [150, 126, 88], [190, 166, 124], [216, 198, 160], [244, 236, 214]];
    const ANT = [[110, 90, 66], [160, 140, 110], [200, 184, 156], [226, 216, 196], [250, 246, 236]];
    const STRAW = [[110, 10, 16], [170, 24, 30], [214, 50, 50], [236, 110, 100], [252, 200, 190]];
    const LEAF = [[30, 50, 30], [50, 76, 46], [76, 104, 70], [120, 144, 110], [190, 206, 180]];
    const FLINT = [[40, 40, 44], [80, 80, 86], [120, 118, 122], [170, 168, 170], [230, 228, 228]];
    const HUSK = [[140, 126, 90], [176, 162, 120], [206, 194, 150], [226, 218, 182], [248, 244, 226]];
    if (kind === 'corn') {
      // a small ear of flint corn with kernels of mixed colours: red, yellow, blue-purple and white
      const ear = (x, y) => { if (x < -6 || x > 6) return null; const w = 2.3 * Math.sqrt(Math.max(0, 1 - Math.pow(x / 6.4, 6))) * (1 - Math.max(0, x - 2.5) * 0.1); if (Math.abs(y) > w) return null; const ix = Math.floor(x * 1.2), iy = Math.floor(y * 1.2 + 0.5), kx = x * 1.2 - ix - 0.5, ky = y * 1.2 + 0.5 - iy - 0.5, kd = Math.hypot(kx, ky), c = KERN[Math.floor(hs(ix + off, iy) * 4)]; const rp = [c[0].map(q => q * 0.6), c[0], c[1], c[2], [255, 255, 250]]; return { c: [0, 0, 0], rp, t: 0.6 - kd * 0.4, h: 1.3 * cyl(y / w) + (0.5 - kd) * 0.3, sp: 0.6, sx: 24 }; };
      const hk = (x, y) => { for (const s of [-1, 1]) { const xx = x + 6, yy = y - s * (1.2 + xx * -0.35); if (xx < 0 && xx > -5 && Math.abs(yy) < 1.2 * (1 + xx / 5)) return { c: [0, 0, 0], rp: HUSK, t: 0.5 + Math.sin(yy * 5) * 0.06, h: 0.5, sp: 0.1, sx: 10 }; } return null; };
      lay(g, -11.5, -4, 6.5, 4, [hk, ear]);
    } else if (kind === 'squash') {
      // a small dark green ribbed squash with an orange patch and a short stem
      const sq = (x, y) => { const a = Math.atan2(y, x), rr = Math.hypot(x / 4.2, y / 3.8), rib = Math.abs(Math.sin(a * 5)); if (rr > 1 - (1 - rib) * 0.05) return null; const or = Math.hypot(x - 1.5, y - 2) < 1.6; return { c: [0, 0, 0], rp: or ? [[150, 80, 20], [200, 110, 30], [230, 150, 60], [244, 190, 110], [255, 230, 190]] : SQ, t: 0.5 + rib * 0.12, h: 1.8 * cyl(Math.min(1, rr)) + rib * 0.2, sp: 0.5, sx: 22 }; };
      const st = (x, y) => (Math.abs(x) < 0.7 && y > -5.4 && y < -3.2) ? { c: [0, 0, 0], rp: HICK, t: 0.4, h: 1.6, sp: 0.1, sx: 10 } : null;
      lay(g, -4.6, -5.6, 4.6, 4.2, [sq, st]);
    } else if (kind === 'hickory') {
      // a hickory nut: a pale tan round nut with four soft ridges
      g.rotate(r() * Math.PI * 2);
      const hn = (x, y) => { const dd = Math.hypot(x / 2.4, y / 2.1); if (dd > 1) return null; const rg = Math.abs(Math.sin(Math.atan2(y, x) * 2)) < 0.15; return { c: [0, 0, 0], rp: HICK, t: 0.5 + (rg ? 0.1 : 0), h: 1.2 * cyl(dd) + (rg ? 0.1 : 0), sp: 0.3, sx: 14 }; };
      lay(g, -2.6, -2.4, 2.6, 2.4, [hn]);
    } else if (kind === 'antler') {
      // a deer antler tine, curved and tapering, pale with a rougher base
      const at = (x, y) => { const t = (x + 8) / 16; if (t < 0 || t > 1) return null; const cy = -Math.pow(t, 1.6) * 3 + 1, w = 1.4 * (1 - t) + 0.2, yy = y - cy; if (Math.abs(yy) > w) return null; return { c: [0, 0, 0], rp: ANT, t: 0.5 + (t < 0.3 ? (hs(Math.floor(x * 3), Math.floor(y * 3)) - 0.5) * 0.2 : 0.08), h: 1 * cyl(yy / w), sp: 0.4, sx: 20 }; };
      lay(g, -8.5, -3, 8.5, 2.8, [at]);
    } else if (kind === 'strawberry') {
      // a wild strawberry: a small red cone dotted with seeds, a green leafy cap
      const sb = (x, y) => { const t = (y + 1.6) / 4.6; if (t < 0 || t > 1) return null; const w = 2.3 * Math.pow(1 - t, 0.55) * Math.min(1, (t + 0.15) / 0.35); if (Math.abs(x) > w) return null; const seed = Math.hypot(((x * 1.6) % 1 + 1) % 1 - 0.5, ((y * 1.6 + 0.3) % 1 + 1) % 1 - 0.5) < 0.15; return { c: [0, 0, 0], rp: STRAW, t: seed ? 0.8 : 0.45, h: 1.2 * cyl(x / w), sp: 0.6, sx: 26 }; };
      const cp = (x, y) => { const a = Math.atan2(y + 1.6, x), rr = Math.hypot(x, y + 1.6); return (rr < 1.6 + Math.abs(Math.sin(a * 2.5)) * 0.8 && y < -1) ? { c: [0, 0, 0], rp: LEAF, t: 0.45, h: 0.8, sp: 0.3, sx: 14 } : null; };
      lay(g, -2.6, -4, 2.6, 3.2, [sb, cp]);
    } else if (kind === 'arrowhead') {
      // a knapped flint arrowhead: a grey triangular point with notched base and flake scars
      const ah = (x, y) => { const t = (x + 5) / 10; if (t < 0 || t > 1) return null; const w = 2.6 * (1 - t); if (Math.abs(y) > w) return null; if (x < -3.5 && Math.abs(y) > 0.9 && Math.abs(y) < 1.8) return null; const fl = (hs(Math.floor(x * 1.2 + 3), Math.floor(Math.abs(y) * 1.4)) - 0.5) * 0.08; return { c: [0, 0, 0], rp: FLINT, t: 0.45 + fl + (y < 0 ? 0.08 : -0.04), h: 0.8 * (1 - Math.abs(y) / Math.max(0.1, w)) + fl, sp: 0.6, sx: 24 }; };
      lay(g, -5.5, -3, 5.5, 3, [ah]);
    }

  }

  global.TFLonghouseDecor = { items: ITEMS, strew, repeat: 'hickory', repeatN: [3, 5], rare: ['arrowhead'], prefer: {}, areaPer: 80000, block: '.display,.hero,.keys,.console' };
})(window);
