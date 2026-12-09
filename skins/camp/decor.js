/* Teller's Forge skin decor: "Lakeside Camp Cabin". Things lying on the camp sheets: a pine cone, a cassette tape with a blank label, a friendship bracelet, a flashlight, toasted marshmallows (repeat) and, rarely, a machete. Painted per pixel through TFDecor.layers. No lettering. */
(function (global) {
  'use strict';
  const ITEMS = { mallow: { L: 6, T: 5 }, cone: { L: 8, T: 12 }, cassette: { L: 12, T: 8 }, bracelet: { L: 14, T: 9 }, flashlight: { L: 16, T: 6 }, machete: { L: 24, T: 5 } };
  const SIZE = { mallow: 2, cone: 1.6, cassette: 1.7, bracelet: 1.6, flashlight: 1.6, machete: 1.4 };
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
    const MALLOW = [[200, 196, 190], [226, 222, 216], [242, 240, 236], [250, 248, 246], [255, 255, 255]];
    const CONE = [[50, 30, 16], [86, 54, 30], [120, 80, 46], [160, 114, 74], [210, 170, 130]];
    const TAPE = [[14, 14, 16], [30, 30, 34], [50, 50, 56], [90, 90, 96], [180, 180, 190]];
    const LABEL = [[180, 170, 150], [214, 206, 186], [236, 230, 214], [246, 242, 230], [255, 254, 250]];
    const THREADS = [[[150, 30, 40], [200, 50, 60], [236, 110, 110]], [[30, 90, 160], [60, 130, 200], [130, 180, 230]], [[230, 180, 30], [246, 210, 80], [255, 236, 160]], [[40, 140, 70], [70, 180, 100], [140, 220, 160]]];
    const TORCH = [[20, 30, 70], [36, 50, 110], [60, 80, 150], [120, 140, 200], [220, 230, 255]];
    const CHROME = [[60, 66, 76], [110, 116, 126], [170, 176, 186], [220, 224, 232], [255, 255, 255]];
    const STEEL = [[50, 54, 60], [90, 96, 104], [140, 146, 154], [190, 196, 202], [245, 248, 252]];
    const GRIP = [[16, 14, 12], [30, 26, 22], [50, 44, 38], [80, 72, 64], [150, 140, 130]];
    if (kind === 'mallow') {
      // a toasted marshmallow: a soft white cylinder, browned on one side
      g.rotate(r() * Math.PI * 2);
      const ml = (x, y) => { const dd = Math.hypot(x / 2.4, y / 2.2); if (dd > 1) return null; const rnd = 1 - dd * dd; const toast = x + y * 0.3 > 1.1; return { c: [0, 0, 0], rp: toast ? [[120, 70, 30], [170, 110, 50], [210, 160, 100], [236, 206, 160], [252, 240, 220]] : MALLOW, t: 0.55, h: 1.2 * Math.sqrt(rnd), sp: 0.15, sx: 10 }; };
      lay(g, -2.6, -2.1, 2.6, 2.1, [ml]);
    } else if (kind === 'cone') {
      // a pine cone: an egg shape covered in overlapping woody scales
      const pc = (x, y) => { const dd = Math.hypot(x / 2.8, y / 4.4); if (dd > 1) return null; const a = (y * 1.4 + Math.abs(x) * 0.9), sc = (a % 1.4 + 1.4) % 1.4; return { c: [0, 0, 0], rp: CONE, t: 0.3 + sc / 1.4 * 0.45, h: 1.6 * cyl(dd) + sc * 0.2, sp: 0.15, sx: 10 }; };
      lay(g, -3, -4.6, 3, 4.6, [pc]);
    } else if (kind === 'cassette') {
      // an audio cassette: a black shell with a blank cream label, two reel holes and a window
      const cs = (x, y) => { if (Math.abs(x) > 5 || Math.abs(y) > 3.2) return null; if (Math.abs(x) < 4.2 && y > -2.6 && y < 0.8) { for (const cx of [-2, 2]) { const d = Math.hypot(x - cx, y + 0.6); if (d < 0.9) return d < 0.5 ? null : { c: [0, 0, 0], rp: CHROME, t: 0.7, h: 0.4, sp: 0.4, sx: 20 }; } if (Math.abs(x) < 1.2 && Math.abs(y + 0.6) < 0.6) return { c: [0, 0, 0], rp: TAPE, t: 0.2, h: 0.2, sp: 0.6, sx: 30 }; return { c: [0, 0, 0], rp: LABEL, t: 0.55, h: 0.5, sp: 0.1, sx: 10 }; } return { c: [0, 0, 0], rp: TAPE, t: 0.45, h: 0.6, sp: 0.5, sx: 24 }; };
      lay(g, -5.2, -3.4, 5.2, 3.4, [cs]);
    } else if (kind === 'bracelet') {
      // a woven friendship bracelet: a short loop of chevron-knotted coloured threads with tie ends
      const fb = (x, y) => { const rr = Math.hypot(x / 4.6, y / 3.2); if (Math.abs(rr - 1) < 0.18) { const a = Math.atan2(y / 3.2, x / 4.6), band = Math.floor((rr - 0.82) / 0.36 * 4), ch = Math.floor(a * 6 + Math.abs(rr - 1) * 10) % 4, c = THREADS[(band + ch + 8) % 4]; return { c: [0, 0, 0], rp: [c[0].map(q => q * 0.6), c[0], c[1], c[2], [255, 250, 240]], t: 0.5, h: 0.7, sp: 0.1, sx: 10 }; } const [d1] = segD(x, y, 4.4, 1, 6.6, 3.2), [d2] = segD(x, y, 4.4, 1, 7, 2); if (d1 < 0.25 || d2 < 0.25) return { c: [0, 0, 0], rp: LABEL, t: 0.4, h: 0.4, sp: 0.1, sx: 10 }; return null; };
      lay(g, -5.6, -4, 7.4, 4, [fb]);
    } else if (kind === 'flashlight') {
      // a blue metal flashlight with a chrome head and a glass lens
      const fl = (x, y) => { if (x > -7 && x < 3 && Math.abs(y) < 1.3) return { c: [0, 0, 0], rp: TORCH, t: 0.5 + (Math.abs(x + 2) < 0.6 ? 0.2 : 0), h: 1.1 * cyl(y / 1.3), sp: 0.7, sx: 30 }; if (x >= 3 && x < 6 && Math.abs(y) < 1.3 + (x - 3) * 0.4) return { c: [0, 0, 0], rp: CHROME, t: x > 5.4 ? 0.85 : 0.6, h: 1.2 * cyl(y / (1.3 + (x - 3) * 0.4)), sp: 0.9, sx: 40 }; return null; };
      lay(g, -7.3, -2.8, 6.3, 2.8, [fl]);
    } else if (kind === 'machete') {
      // a machete: a long broad steel blade with a dark grip and two rivets
      const mc = (x, y) => { if (x > -1 && x < 13) { const top = -1.2, bot = 1.2 + (x > 8 ? -(x - 8) * 0.5 : 0) + Math.sin((x + 1) / 14 * Math.PI) * 0.3; if (y > top + (x > 10 ? (x - 10) * 0.4 : 0) && y < bot) return { c: [0, 0, 0], rp: STEEL, t: y > bot - 0.5 ? 0.75 : 0.48, h: 0.6, sp: 0.7, sx: 30 }; } if (x > -7 && x <= -1 && Math.abs(y) < 1.1) { if (Math.hypot(x + 2.4, y) < 0.35 || Math.hypot(x + 5, y) < 0.35) return { c: [0, 0, 0], rp: CHROME, t: 0.7, h: 1, sp: 0.8, sx: 30 }; return { c: [0, 0, 0], rp: GRIP, t: 0.5, h: 1 * cyl(y / 1.1), sp: 0.3, sx: 14 }; } return null; };
      lay(g, -7.5, -1.8, 13.5, 1.8, [mc]);
    }

  }

  global.TFCampDecor = { items: ITEMS, strew, repeat: 'mallow', repeatN: [3, 5], rare: ['machete'], prefer: {}, areaPer: 80000, block: '.display,.hero,.keys,.console' };
})(window);
