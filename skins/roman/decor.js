/* Roman Villa page decor (the dining room of an early-Empire town house: lamps, bread, grapes, dice after dinner).
 * Things left lying on the papyrus, each drawn from the view that reads at a glance: a red terracotta oil lamp with
 * a sooty nozzle, a round loaf of bread scored into eight wedges as found at Pompeii, a small bunch of dark grapes,
 * a bone die showing five (each once, random page); olives several times; a bronze writing stylus only about a
 * quarter of the time. No lettering anywhere.
 * Painted per pixel by skins/lib/decor.js (TFDecor.layers): every curved part has its own height field, lit from
 * the top left, with tight contact shadows.
 */
(function (global) {
  'use strict';
  const ITEMS = { lamp: { L: 34, T: 22 }, bread: { L: 26, T: 26 }, grapes: { L: 22, T: 28 }, die: { L: 10, T: 10 }, olive: { L: 6, T: 4 }, stylus: { L: 36, T: 4 } };
  const SIZE = { lamp: 1.45, bread: 1.4, grapes: 1.4, die: 1.5, olive: 1.5, stylus: 1.45 };
  for (const k in ITEMS) { ITEMS[k].L *= SIZE[k] || 1; ITEMS[k].T *= SIZE[k] || 1; }
  const lay = (...a) => global.TFDecor.layers(...a);
  const hs = (i, j) => { let q = Math.imul(i * 374761393 + j * 668265263 + 977, 1274126177); q ^= q >>> 13; q = Math.imul(q, 1103515245); return ((q ^ (q >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy); return (hs(i, j) * (1 - ux) + hs(i + 1, j) * ux) * (1 - uy) + (hs(i, j + 1) * (1 - ux) + hs(i + 1, j + 1) * ux) * uy; };
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const cyl = (v) => Math.sqrt(Math.max(0, 1 - v * v));
  const CLAY = [[96, 36, 18], [140, 58, 30], [178, 84, 46], [204, 116, 74], [232, 168, 130]];
  const CRUST = [[92, 50, 20], [140, 84, 36], [184, 122, 60], [212, 160, 96], [236, 204, 150]];
  const GRAPE = [[22, 8, 22], [44, 16, 40], [70, 32, 64], [100, 62, 96], [170, 150, 176]];
  const BONE = [[150, 132, 100], [194, 178, 144], [222, 210, 180], [238, 230, 208], [250, 246, 232]];
  const OLIVE = [[[30, 36, 10], [60, 70, 22], [96, 104, 40], [130, 138, 66], [196, 200, 150]], [[14, 10, 14], [30, 22, 30], [50, 40, 50], [80, 70, 82], [170, 160, 170]]];
  const BRONZE = [182, 140, 80];

  function strew(g, kind, r) { const s = SIZE[kind] || 1; g.save(); g.scale(s, s); paint(g, kind, r); g.restore(); }

  function paint(g, kind, r) {
    const off = r() * 300;
    if (kind === 'lamp') {
      // a mould-made terracotta oil lamp from above: a round body with a raised rim round a sunken discus and its
      // small filling hole, a rounded nozzle with the wick hole blackened by soot, a little ring handle at the back
      const body = (x, y) => { const d = Math.hypot(x, y); let nz = false, nd = 0;
        if (x > 0 && Math.abs(y) < 4.2 + Math.max(0, 6 - x) * 0.5 && x < 14.5) { nz = true; nd = Math.hypot(Math.max(0, x - 11), y) ; if (x > 11 && nd > 4.2) nz = false; }
        if (d > 9 && !nz) return null;
        const wick = Math.hypot(x - 11.4, y) < 1.4, soot = Math.hypot(x - 11.4, y) < 4.4 ? (1 - Math.hypot(x - 11.4, y) / 4.4) * (0.75 + 0.25 * vn(x * 2 + off, y * 2)) : 0;
        if (wick) return { c: [20, 12, 8], h: 0.8, m: 'matte' };
        const rim = Math.abs(d - 7.6) < 1, disc = d < 6.8, fill = Math.hypot(x + 1.5, y - 1) < 1.1;
        if (fill) return { c: [36, 18, 10], h: 0.6, m: 'matte' };
        let h = d < 9 ? 3 + (rim ? 0.8 * cyl((d - 7.6) / 1) : 0) - (disc ? 0.9 * cyl(d / 6.8) : 0) : 3 * cyl(Math.abs(y) / 4.5);
        const q = { c: [0, 0, 0], rp: CLAY, t: 0.5 + 0.08 * (vn(x * 0.8 + off, y * 0.8) - 0.5) - (disc && Math.abs(d - 3.6) < 0.25 ? 0.12 : 0), h, sp: 0.12, sx: 10 };
        if (soot > 0) { q.rp = null; q.c = mix([178, 84, 46], [30, 22, 18], soot ** 0.7); q.m = 'matte'; }
        return q; };
      const handle = (x, y) => { const d = Math.hypot(x + 10.4, y); return d < 2.3 && d > 1 ? { c: [0, 0, 0], rp: CLAY, t: 0.5, h: 2.8, sp: 0.12, sx: 10 } : null; };
      lay(g, -13.5, -10, 15.5, 10, [handle, body]);
    } else if (kind === 'bread') {
      // a round loaf scored into eight wedges before baking, as the carbonised loaves from Pompeii: a domed golden
      // crust, the cuts deep and paler at the bottom, a string groove round the side
      const R = 10.5;
      const loaf = (x, y) => { const d = Math.hypot(x, y) / R; if (d > 1 + 0.03 * Math.sin(Math.atan2(y, x) * 8 + off)) return null;
        const a = Math.atan2(y, x), seg = Math.abs(((a / (Math.PI / 4)) % 1 + 1) % 1 - 0.5), cut = seg > 0.41 && d > 0.16 && d < 0.92, groove = Math.abs(d - 0.93) < 0.03;
        const h = 4 * cyl(d * 0.95) * (0.85 + 0.15 * Math.cos(seg * Math.PI)) - (cut ? 1.2 : 0) - (groove ? 0.5 : 0);
        return { c: [0, 0, 0], rp: CRUST, t: 0.5 + 0.12 * (vn(x * 0.6 + off, y * 0.6) - 0.5) - (cut ? -0.15 : 0) - d * 0.12, h, sp: 0.1, sx: 10 }; };
      lay(g, -12, -12, 12, 12, [loaf]);
    } else if (kind === 'grapes') {
      // a small bunch of dark grapes on its woody stalk: round berries with a dusty bloom, the top ones over the lower
      const B = []; let k = 0; for (let row = 0; row < 6; row++) { const n = Math.max(1, 5 - row); for (let i = 0; i < n; i++) { B.push([(i - (n - 1) / 2) * 3.6 + (hs(k, 3) - 0.5) * 1.2, -6 + row * 3.1 + (hs(k, 5) - 0.5) * 0.8, 2 + hs(k, 7) * 0.35]); k++; } }
      const berry = (x, y) => { for (let i = 0; i < B.length; i++) { const [bx, by, br] = B[i], d = Math.hypot(x - bx, y - by) / br; if (d < 1) {
          const bloom = 0.08 * vn(x * 3 + i * 7, y * 3); return { c: [0, 0, 0], rp: GRAPE, t: 0.45 + bloom + (hs(i, 9) - 0.5) * 0.1, h: 2 + 0.4 * (B.length - i) / B.length * 0 + 2 * cyl(d) - i * 0.01, sp: 0.25, sx: 16 }; } } return null; };
      const stalk = (x, y) => (y > -12 && y < -6 && Math.abs(x - 0.4 * (y + 6) * 0.5) < 0.6) || (Math.abs(y + 10) < 0.5 && x > 0 && x < 3.5) ? { c: [96, 74, 40], h: 1.2, m: 'matte' } : null;
      lay(g, -11, -13, 11, 13, [stalk, berry]);
    } else if (kind === 'die') {
      // a bone die from above showing five: a cube with softly rounded edges and corners, its pips drilled and filled
      // dark, a little warm wear on the edges
      const S = 4.2, pips = [[-2, -2], [2, -2], [0, 0], [-2, 2], [2, 2]];
      const die = (x, y) => { const ex = Math.max(0, Math.abs(x) - S + 1), ey = Math.max(0, Math.abs(y) - S + 1), e = Math.hypot(ex, ey); if (e > 1) return null;
        for (const [px, py] of pips) { const d = Math.hypot(x - px, y - py); if (d < 0.75) return { c: [40, 28, 18], h: 3 - 0.5 * cyl(d / 0.75), m: 'matte' }; }
        return { c: [0, 0, 0], rp: BONE, t: 0.55 + 0.06 * (vn(x * 1.2 + off, y * 1.2) - 0.5), h: 3 * cyl(e), sp: 0.25, sx: 18 }; };
      lay(g, -5, -5, 5, 5, [die]);
    } else if (kind === 'olive') {
      // one olive, green or ripe black, a glossy oval with a soft window glint
      const ripe = r() < 0.5 ? 1 : 0; g.rotate(r() * Math.PI * 2);
      const olive = (x, y) => { const d = Math.hypot(x / 2.6, y / 1.8); return d < 1 ? { c: [0, 0, 0], rp: OLIVE[ripe], t: 0.45 + 0.06 * (vn(x * 2 + off, y * 2) - 0.5), h: 2 * cyl(d), sp: 0.7, sx: 40 } : null; };
      lay(g, -3, -2.2, 3, 2.2, [olive]);
    } else if (kind === 'stylus') {
      // a bronze stylus for writing on wax: a slender rod with a sharp point at one end, a flat spatula end at the
      // other for smoothing the wax, and turned mouldings in between
      const rod = (x, y) => { if (x < -17 || x > 17) return null; let R = 0.75;
        if (x > 12) R = 0.75 * (17 - x) / 5; if (x < -13) R = Math.min(1.7, 0.6 + (-13 - x) * 1.1); if (x < -16.2) R = Math.min(R, 1.7 * cyl((-16.2 - x) / 0.8)); if (Math.abs(x + 11) < 0.6 || Math.abs(x - 8) < 0.5) R = 1.05;
        if (Math.abs(y) > R) return null; const flat = x < -13.5;
        return { c: BRONZE.map(c => c * (0.85 + 0.1 * vn(x * 0.5 + off, 0))), h: flat ? 1.2 : 1.6 * cyl(y / R) + 0.4, m: 'gold' }; };
      lay(g, -18, -2.5, 18, 2.5, [rod]);
    }
  }

  global.TFRomanDecor = { items: ITEMS, strew, repeat: 'olive', repeatN: [4, 6], rare: [], prefer: {}, areaPer: 30000, block: '.display,.hero,.keys,.console' };
})(window);
