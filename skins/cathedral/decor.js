/* Cathedral Ship page decor (a gothic cathedral-warship: blackened iron, worn brass, parchment, wax and candle smoke).
 * Things left lying on the parchment, each drawn from the view that reads at a glance: a loop of dark wooden prayer
 * beads with a plain iron medallion, a heavy blackened iron key, a small prayer book bound in red leather with brass
 * corners and clasp (each once, random page); spent brass cartridge cases several times (the shared casing method);
 * a combat knife only about a quarter of the time. No skulls, eagles or cogs (mood reference only).
 * Painted per pixel by skins/lib/decor.js (TFDecor.layers): every curved part has its own height field, lit from
 * the top left, with tight contact shadows.
 */
(function (global) {
  'use strict';
  const ITEMS = { beads: { L: 44, T: 40 }, key: { L: 50, T: 18 }, book: { L: 30, T: 38 }, casing: { L: 34, T: 10 }, knife: { L: 56, T: 12 } };
  const SIZE = { beads: 1.6, key: 1.6, book: 1.5, casing: 1.3, knife: 1.5 };
  for (const k in ITEMS) { ITEMS[k].L *= SIZE[k] || 1; ITEMS[k].T *= SIZE[k] || 1; }
  const lay = (...a) => global.TFDecor.layers(...a);
  const hs = (i, j) => { let q = Math.imul(i * 374761393 + j * 668265263 + 977, 1274126177); q ^= q >>> 13; q = Math.imul(q, 1103515245); return ((q ^ (q >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy); return (hs(i, j) * (1 - ux) + hs(i + 1, j) * ux) * (1 - uy) + (hs(i, j + 1) * (1 - ux) + hs(i + 1, j + 1) * ux) * uy; };
  const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const IRON = [[14, 14, 16], [30, 30, 34], [50, 50, 56], [82, 84, 92], [140, 144, 152]];
  const WOOD = [[24, 12, 6], [48, 26, 12], [78, 44, 22], [118, 74, 40], [176, 128, 84]];
  const LEATHER = [[34, 6, 6], [64, 14, 12], [98, 26, 20], [134, 48, 36], [184, 100, 80]];
  const BRASS = [236, 196, 120];
  const STEEL = [190, 196, 204];

  function strew(g, kind, r) { const s = SIZE[kind] || 1; g.save(); g.scale(s, s); paint(g, kind, r); g.restore(); }

  function paint(g, kind, r) {
    const off = r() * 300;
    if (kind === 'beads') {
      // a loop of dark wooden prayer beads, each a little sphere with its own grain, lying in a slack loop, and at its
      // lowest point a short drop to a plain round iron medallion with a raised rim
      const P = []; for (let k = 0; k < 30; k++) { const a = k / 30 * Math.PI * 2; const R = 14 + 2.5 * Math.sin(3 * a + off) + 1.5 * Math.sin(5 * a); P.push([1.15 * R * Math.sin(a), -4 - R * Math.cos(a)]); }
      const low = P[15], drop = [[low[0], low[1] + 2.7], [low[0], low[1] + 5.2], [low[0], low[1] + 7.7]], MY = low[1] + 11.6;
      const all = P.concat(drop);
      const bead = (x, y) => { for (let k = 0; k < all.length; k++) { const [bx, by] = all[k], d = Math.hypot(x - bx, y - by), rb = k >= P.length ? 1.1 : 1.45; if (d < rb) return { c: [0, 0, 0], rp: WOOD, t: 0.45 + 0.15 * (hs(k, 7) - 0.5) + 0.08 * (vn((x - bx) * 2 + k * 3, (y - by) * 0.6) - 0.5), h: 1.6 * Math.sqrt(1 - (d / rb) ** 2), sp: 0.5, sx: 30 }; } return null; };
      const segs = []; for (let k = 0; k < P.length; k++) segs.push([P[k], P[(k + 1) % P.length]]); segs.push([low, [low[0], MY - 3.4]]);
      const cord = (x, y) => { for (const [[ax, ay], [bx, by]] of segs) { const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))); if (Math.hypot(x - ax - dx * t, y - ay - dy * t) < 0.35) return { c: [60, 40, 26], h: 0.4 }; } return null; };
      const medal = (x, y) => { const d = Math.hypot(x - low[0], y - MY); if (d > 3.6) return null; const rim = d > 2.8; return { c: [0, 0, 0], rp: IRON, t: rim ? 0.6 : 0.42 + 0.08 * (vn(x * 1.5 + off, y * 1.5) - 0.5), h: rim ? 1.3 : 0.9, sp: 0.3, sx: 20 }; };
      lay(g, -20, -26, 20, 24, [cord, medal, bead]);
    } else if (kind === 'key') {
      // a heavy key of blackened iron: a pierced ring bow with a collar, a round shaft, a toothed bit; beaten, its edges
      // never quite straight, a little grey wear on the high points
      const bow = (x, y) => { const d = Math.hypot((x + 17) / 7, y / 6.2); if (d > 1 || d < 0.55) return null; const u = (d - 0.775) / 0.225; return { c: [0, 0, 0], rp: IRON, t: 0.4 + 0.3 * Math.max(0, 1 - Math.abs(u)) * (y < 0 ? 1 : 0.5), h: 1.8 * Math.sqrt(Math.max(0, 1 - u * u)), sp: 0.4, sx: 24 }; };
      const shaft = (x, y) => { if (x < -10.5 || x > 20) return null; const collar = x < -7.5 || (x > -4 && x < -2.5); const w = (collar ? 2.2 : 1.4) + 0.12 * (vn(x * 0.6 + off, 0) - 0.5); if (Math.abs(y) > w) return null;
        return { c: [0, 0, 0], rp: IRON, t: 0.38 + 0.32 * Math.max(0, -y / w) * 0.8, h: 1.8 * Math.sqrt(1 - (y / w) ** 2), sp: 0.4, sx: 24 }; };
      const bit = (x, y) => { if (x < 12 || x > 20 || y < 0 || y > 7.5) return null; const notch = (x > 14 && x < 15.6 && y > 3) || (x > 17.4 && x < 18.6 && y > 5); if (notch) return null; return { c: [0, 0, 0], rp: IRON, t: 0.42 - y * 0.02, h: 1.1, sp: 0.3, sx: 20 }; };
      lay(g, -25, -8, 22, 9, [bit, shaft, bow]);
    } else if (kind === 'book') {
      // a small prayer book, closed, seen from above: red leather over boards with soft worn edges, a blind-tooled
      // border, brass corner pieces and a brass clasp across the fore edge
      const W = 12, H = 17;
      const page = (x, y) => (x > -W + 1 && x < W + 0.9 && Math.abs(y) < H - 0.6) ? { c: [228, 214, 180], h: 1.3, m: 'matte' } : null;   // page block showing at the fore edge
      const cover = (x, y) => { const ex = Math.max(0, Math.abs(x) - (W - 1.2)), ey = Math.max(0, Math.abs(y) - (H - 1.2)), d = 1.2 - Math.hypot(ex, ey); if (d < 0 || x > W - 0.2) return null;
        const inset = Math.min(W - Math.abs(x), H - Math.abs(y)), tooled = Math.abs(inset - 2.4) < 0.3 || Math.abs(inset - 3.2) < 0.2;
        return { c: [0, 0, 0], rp: LEATHER, t: 0.5 + 0.08 * (vn(x * 0.9 + off, y * 0.9) - 0.5) - (tooled ? 0.14 : 0) - (x < -W + 2.5 ? 0.06 : 0) + 0.12 * sst(1.2, 0, d), h: 2 + 0.6 * Math.min(1, d / 1) - (tooled ? 0.25 : 0), sp: 0.15, sx: 12 }; };
      const corner = (x, y) => { for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const u = sx * x - (W - 4.2), v = sy * y - (H - 4.2); if (u > 0 && v > 0 && u + v > 2.4 && u < 4.2 && v < 4.2) return { c: BRASS, h: 2.8, m: 'gold' }; } return null; };
      const clasp = (x, y) => (x > W - 4.5 && x < W + 2 && Math.abs(y) < 1.6) ? { c: BRASS, h: 3, m: 'gold' } : null;
      lay(g, -14, -19, 16, 19, [page, cover, corner, clasp]);
    } else if (kind === 'casing') {
      // one spent brass cartridge case lying on its side, the shared casing method (Patriot UI casing, re-implemented)
      g.rotate(r() * Math.PI * 2); global.TFDecor.casing(g, 24 + r() * 4, r, g.__sc || 1);
    } else if (kind === 'knife') {
      // a combat knife: a dark steel clip-point blade with a bright honed edge and a fuller, a blackened crossguard and
      // a ribbed dark grip with an iron pommel
      const blade = (x, y) => { if (x < 0 || x > 28) return null; const t = x / 28, top = -2.6 + (t > 0.7 ? (t - 0.7) / 0.3 * 2.4 : 0), bot = 2.6 - (t > 0.6 ? ((t - 0.6) / 0.4) ** 1.6 * 2.6 : 0);
        if (y < top || y > bot) return null; const edge = y > bot - 0.8, fuller = Math.abs(y + 0.6) < 0.45 && x > 2 && x < 18;
        return { c: edge ? [222, 226, 232] : fuller ? [70, 74, 82] : STEEL.map(c => c * 0.62), h: 1.6 - (fuller ? 0.5 : 0) - (edge ? 0.6 : 0), m: 'gold' }; };
      const guard = (x, y) => (x > -1.6 && x < 0.2 && Math.abs(y) < 4.6) ? { c: [0, 0, 0], rp: IRON, t: 0.45, h: 2.2, sp: 0.3, sx: 20 } : null;
      const grip = (x, y) => { if (x < -15 || x > -1.6 || Math.abs(y) > 2.1) return null; const rib = Math.sin(x * 2.4) > 0.3; return { c: [0, 0, 0], rp: IRON, t: 0.28 - (rib ? 0.08 : 0), h: 1.6 * Math.sqrt(1 - (y / 2.1) ** 2) - (rib ? 0.2 : 0), sp: 0.2, sx: 12 }; };
      const pommel = (x, y) => Math.hypot((x + 16) / 1.8, y / 2.5) < 1 ? { c: [0, 0, 0], rp: IRON, t: 0.55, h: 2, sp: 0.4, sx: 20 } : null;
      lay(g, -19, -6, 29, 6, [blade, guard, grip, pommel]);
    }
  }

  global.TFCathDecor = { items: ITEMS, strew, repeat: 'casing', repeatN: [3, 5], rare: ['knife'], prefer: { key: { page: 1, x0: 0.76, x1: 0.95, y0: 0.27, y1: 0.36, ang: 0.4 }, knife: { page: 1, x0: 0.5, x1: 0.62, y0: 0.01, y1: 0.06, ang: 0.15 } }, areaPer: 80000, block: '.display,.hero,.keys,.console' };
})(window);
