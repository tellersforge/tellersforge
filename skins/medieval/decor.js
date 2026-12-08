/* Medieval Hall page decor (a lord's hall, high Middle Ages).
 * Things left lying on the vellum, each drawn from the view that reads at a glance: a rolled parchment scroll
 * tied with a red cord and a wax seal, a red apple with its leaf, a round loaf with a scored top, a hand-dipped
 * beeswax candle lying on its side, a leather drawstring purse (each once, random page); bone dice several times
 * (an RPG table); a rondel dagger only about a quarter of the time.
 * Painted per pixel by skins/lib/decor.js (TFDecor.layers, TFDecor.tube): every curved part has its own height
 * field, lit from the top left, with tight contact shadows on the page and on what lies under it.
 */
(function (global) {
  'use strict';
  const ITEMS = { scroll: { L: 56, T: 24 }, apple: { L: 32, T: 35 }, bread: { L: 36, T: 32 }, candle: { L: 44, T: 18 }, purse: { L: 40, T: 30 }, die: { L: 11, T: 11 }, dagger: { L: 66, T: 16 } };
  const SIZE = { scroll: 1.4, apple: 1.4, bread: 1.4, candle: 1.4, purse: 1.4, die: 2.0, dagger: 1.35 };
  for (const k in ITEMS) { ITEMS[k].L *= SIZE[k] || 1; ITEMS[k].T *= SIZE[k] || 1; }
  const lay = (...a) => global.TFDecor.layers(...a);
  const hs = (i, j) => { let q = Math.imul(i * 374761393 + j * 668265263 + 977, 1274126177); q ^= q >>> 13; q = Math.imul(q, 1103515245); return ((q ^ (q >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy); return (hs(i, j) * (1 - ux) + hs(i + 1, j) * ux) * (1 - uy) + (hs(i, j + 1) * (1 - ux) + hs(i + 1, j + 1) * ux) * uy; };
  const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  // colour ramps, deep shadow .. highlight: shade moves along the ramp so it warms instead of going grey
  const VELLUM = [[120, 92, 54], [170, 140, 96], [214, 192, 150], [236, 222, 188], [250, 244, 224]];
  const WAX = [[128, 104, 70], [182, 158, 118], [226, 208, 172], [242, 232, 206], [254, 250, 236]];
  const CRUST = [[64, 32, 12], [112, 60, 24], [162, 100, 44], [204, 146, 78], [234, 200, 142]];
  const BONE = [[120, 104, 78], [170, 154, 122], [214, 202, 172], [236, 228, 206], [252, 248, 236]];
  const LEATHER = [[48, 28, 14], [82, 50, 26], [116, 76, 42], [148, 104, 64], [184, 146, 104]];
  const RED = [[70, 8, 10], [120, 18, 18], [170, 34, 28], [210, 80, 56], [246, 188, 150]];
  const GREEN = [[40, 54, 24], [62, 84, 38], [92, 116, 56], [128, 150, 84], [176, 192, 132]];
  const SEALR = [[70, 6, 8], [116, 14, 16], [158, 26, 26], [196, 60, 50], [236, 150, 130]];
  const seg = (pts, x, y) => { let best = 1e9, bt = 0; const n = pts.length - 1; for (let k = 0; k < n; k++) { const [ax, ay] = pts[k], bx = pts[k + 1][0] - ax, by = pts[k + 1][1] - ay, l2 = bx * bx + by * by || 1e-6; let t = ((x - ax) * bx + (y - ay) * by) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t; const d = (x - ax - bx * t) ** 2 + (y - ay - by * t) ** 2; if (d < best) { best = d; bt = (k + t) / n; } } return [Math.sqrt(best), bt]; };

  function strew(g, kind, r) { const s = SIZE[kind] || 1; g.save(); g.scale(s, s); paint(g, kind, r); g.restore(); }

  function paint(g, kind, r) {
    const off = r() * 300;
    if (kind === 'scroll') {
      // a rolled parchment scroll: a cylinder of vellum with the spiral of its turns showing at each end, a red
      // cord tied round the middle and a red wax seal on a tag hanging from it
      const HL = 24, R = 5.2;
      const roll = (x, y) => {
        if (Math.abs(y) > R) return null; const u = y / R, ex = Math.abs(x) - HL;
        if (ex > 0) { const e = Math.hypot(ex / 1.6, u); if (e > 1) return null; }
        // ends: the spiral of the rolled sheet
        if (Math.abs(x) > HL - 1.4) { const rr = Math.abs(u), q = rr * 4.2 - (Math.atan2(u, Math.max(0.01, ex + 1.4)) / 6.28), f = q - Math.floor(q);
          return { c: [0, 0, 0], rp: VELLUM, t: 0.45 + 0.25 * f - 0.3 * sst(0.2, 0, f) - 0.2 * (1 - rr), h: 2.5 * Math.sqrt(1 - u * u), sp: 0.06 }; }
        const edge = Math.abs(y - (R - 1.6 - 0.4 * Math.sin(x * 0.15 + off)));
        let t = 0.6 + 0.04 * vn(x * 0.4 + off, y) - 0.25 * sst(0.5, 0, edge) * (y < R - 1.6 ? 0 : 1);
        t -= 0.15 * sst(HL - 6, HL, Math.abs(x)) * vn(x * 0.6, y * 0.6 + off);   // the ends handled most, a little grubby
        return { c: [0, 0, 0], rp: VELLUM, t, h: 2.6 * Math.sqrt(1 - u * u), sp: 0.06 };
      };
      const cord = (x, y) => { if (Math.abs(y) > R + 0.6) return null; for (const cx of [-1.4, 1.4]) { const d = Math.abs(x - cx - y * 0.12); if (d < 0.9) { const u = y / (R + 0.6); return { c: [0, 0, 0], rp: RED, t: 0.55 + 0.25 * Math.sin(y * 3) * 0.3, h: 3 + 0.6 * Math.sqrt(1 - (d / 0.9) ** 2) + 2.4 * Math.sqrt(Math.max(0, 1 - u * u)), sp: 0.15 }; } } return null; };
      const tagPts = [[0, R], [1.5, R + 4], [3.5, R + 7]];
      const tag = (x, y) => { const [d] = seg(tagPts, x, y); if (d > 0.7) return null; return { c: [0, 0, 0], rp: RED, t: 0.5, h: 0.6, sp: 0.1 }; };
      const SX = 4.5, SY = R + 9.5, SR = 4.6;
      const seal = (x, y) => { const a = Math.atan2(y - SY, x - SX), rr = Math.hypot(x - SX, y - SY) / (SR * (1 + 0.06 * Math.sin(a * 5 + off) + 0.03 * Math.sin(a * 11))); if (rr > 1) return null;
        const ring = Math.exp(-(((rr - 0.72) / 0.07) ** 2)), boss = sst(0.6, 0.3, rr) * (0.5 + 0.5 * Math.sin((x - SX) * 1.3) * Math.cos((y - SY) * 1.1));
        return { c: [0, 0, 0], rp: SEALR, t: 0.5 + 0.05 * vn(x + off, y), h: 1.4 * Math.sqrt(1 - rr * rr) + 0.5 * sst(0.85, 1, rr) - 0.4 * ring + 0.3 * boss, sp: 0.3, sx: 24 }; };
      lay(g, -28, -8, 28, 21, [tag, roll, cord, seal]);
    } else if (kind === 'apple') {
      // a red apple, seen from the side and a little above: round with a flatter top, the stalk sunk in its hollow,
      // yellow-green streaks running out from the stalk, small pale freckles, a glossy waxy highlight, one leaf
      const R = 11.5, SX = -1.5, SY = -5.5;
      const apple = (x, y) => {
        const a = Math.atan2(y, x), rr = Math.hypot(x, y) / (R * (1 + 0.04 * Math.sin(a * 3 + off) - 0.05 * sst(-0.2, -1, Math.sin(a)))); if (rr > 1) return null;
        const dc = Math.hypot(x - SX, (y - SY) * 1.4), hollow = Math.exp(-((dc / 2.6) ** 2)), sa = Math.atan2(y - SY, x - SX);
        const streak = vn(sa * 9 + off, dc * 0.25), fr = sst(0.82, 0.9, vn(x * 1.6 + 99, y * 1.6));
        let c = mix([176, 26, 28], [214, 168, 60], 0.55 * sst(0.6, 0.85, streak) * sst(14, 4, dc));
        c = mix(c, [120, 14, 18], 0.3 * sst(0.5, 0.2, streak));
        c = mix(c, [232, 196, 140], 0.35 * fr);
        return { c, h: 9 * Math.sqrt(1 - rr * rr) - 2.2 * hollow, sp: 0.5, sx: 40 };
      };
      const stalk = (x, y) => { const [d, t] = seg([[SX, SY], [SX + 1.6, SY - 4.4]], x, y); return d < 0.85 - t * 0.3 ? { c: [0, 0, 0], rp: CRUST, t: 0.35 + 0.2 * t, h: 9.5 + 0.6, sp: 0.1 } : null; };
      const leaf = (x, y) => { const bx = SX + 1.3, by = SY - 3.8, an = -0.5, c0 = Math.cos(an), s0 = Math.sin(an), dx = x - bx, dy = y - by, a = (dx * c0 + dy * s0) / 11, b = -dx * s0 + dy * c0;
        if (a < 0 || a > 1) return null; const w = 3.8 * Math.pow(Math.sin(Math.PI * Math.pow(a, 0.8)), 0.8); if (Math.abs(b) > w) return null; const u = b / w, vein = Math.exp(-((b / 0.3) ** 2));
        return { c: [0, 0, 0], rp: GREEN, t: 0.45 + 0.25 * vein + 0.06 * vn(x + off, y), h: 10 + 0.8 * (1 - u * u) + 0.3 * vein, sp: 0.15 }; };
      lay(g, -14, -21, 18, 14, [apple, stalk, leaf]);
    } else if (kind === 'bread') {
      // a round loaf: a domed crust, darker where it baked on top, paler and floury round the sides, two scored
      // cuts burst open showing pale crumb, small blisters, a dusting of flour
      const RX = 16, RY = 14;
      const loaf = (x, y) => {
        const a = Math.atan2(y, x), rr = Math.hypot(x / RX, y / RY) / (1 + 0.04 * Math.sin(a * 4 + off)); if (rr > 1) return null;
        const c1 = Math.abs(y * 0.94 - x * 0.34 + 2.5), c2 = Math.abs(y * 0.94 - x * 0.34 - 5.5);
        const along = x * 0.34 + y * 0.94, inCut = sst(0.75, 0.55, rr);
        let t = 0.42 + 0.3 * sst(0.4, 1, rr) + 0.06 * vn(x * 0.5 + off, y * 0.5) - 0.06 * sst(0.7, 0.85, vn(x * 2.2 + 50, y * 2.2));
        let h = 7 * Math.pow(Math.max(0, 1 - rr * rr), 0.6);
        for (const cd of [c1, c2]) { const w = 1.8 * inCut * (0.6 + 0.4 * Math.sin(along * 0.5 + off)); if (cd < w) { const k = cd / Math.max(0.01, w); t = 0.82 - 0.2 * k + 0.05 * vn(x * 2, y * 2); h -= 1.2 * (1 - k * k); }
          else if (cd < w + 1.2) { t += 0.18 * (1 - (cd - w) / 1.2); h += 0.5 * (1 - (cd - w) / 1.2); } }
        const flour = 0.18 * sst(0.74, 0.86, vn(x * 1.8 + off, y * 1.8)) * sst(0.3, 0.9, rr);
        return { c: [0, 0, 0], rp: CRUST, t: t + flour, h, sp: 0.12, sx: 14 };
      };
      lay(g, -19, -17, 19, 17, [loaf]);
    } else if (kind === 'candle') {
      // a hand-dipped beeswax candle lying on its side: a slightly uneven cylinder, the melted tip hollowed round a
      // black wick, a few drips set hard down one side, the base end cut flat
      const HL = 17, R0 = 5;
      const cand = (x, y) => {
        if (x < -HL - 0.6 || x > HL + 1.5) return null; const R = R0 * (1 + 0.03 * Math.sin(x * 0.4 + off)) * (x > HL - 2 ? 1 - 0.25 * sst(HL - 2, HL + 1.5, x) : 1);
        let drip = 0, de = 1; for (const [dx, dl, dw] of [[HL - 3, 2.2, 2.2], [HL - 8, 1.4, 1.6], [HL - 13, 0.9, 1.4]]) { const e = ((x - dx) / dw) ** 2 + ((y - R + 0.6) / dl) ** 2; if (y > 0 && e < 1) { drip = 1; de = Math.min(de, e); } }
        if (Math.abs(y) > R && !drip) return null; const u = Math.max(-1, Math.min(1, y / R));
        let t = 0.55 + 0.04 * vn(x * 0.5 + off, y);
        if (x > HL - 2) { const cr = Math.hypot((x - HL) / 1.6, y / (R * 0.75)); if (cr < 1) t -= 0.35 * (1 - cr); }
        const hc = 3.2 * Math.sqrt(Math.max(0, 1 - u * u)); return { c: [0, 0, 0], rp: WAX, t, h: drip ? Math.max(hc, 1.6 * Math.sqrt(1 - de)) : hc, sp: 0.3, sx: 16 };
      };
      const wick = (x, y) => { const [d, t] = seg([[HL - 1, 0], [HL + 2.6, -0.3], [HL + 4.2, -2]], x, y); return d < 0.65 ? { c: t > 0.75 ? [10, 8, 8] : [44, 36, 30], h: 5.2, sp: 0.2 } : null; };
      lay(g, -20, -8, 24, 10, [wick, cand]);
    } else if (kind === 'purse') {
      // a leather drawstring purse lying on its side: a soft round body (soft leather, Danny's rule), the neck
      // gathered into tight folds where the cord pulls it shut, the mouth frilled out, the cord ends trailing
      const BX = 5, BR = 12, CZ = BX - 13.5, MZ = CZ - 6;
      // the gathers: folds that all run back to the cinch where the cord pulls the leather together, strongest
      // there and dying away gradually across the body (never stopping at a line)
      const gather = (x, y) => { const df = Math.hypot(x - CZ, y), ca = Math.atan2(y, x - CZ); return Math.sin(ca * 13 + 1.6 * vn(df * 0.15 + off, ca * 2)) * Math.pow(sst(24, 2, df), 1.4) * sst(0, 3, x - CZ); };
      const body = (x, y) => {
        const dx = x - BX, a = Math.atan2(y, dx), rr = Math.hypot(dx * 0.95, y) / (BR * (1 + 0.05 * Math.sin(a * 3 + off))); if (rr > 1) return null;
        const fold = gather(x, y);
        const t = 0.5 + 0.13 * fold + 0.05 * vn(x * 0.5 + off, y * 0.5) - 0.05 * sst(0.75, 0.9, vn(x * 2.5, y * 2.5 + off));
        return { c: [0, 0, 0], rp: LEATHER, t, h: 6 * Math.sqrt(Math.max(0, 1 - rr * rr)) + 1.1 * fold, sp: 0.06, sx: 6 };
      };
      // the neck: leather gathered into pleats that run to the cinch, then frilling out again at the mouth
      const neck = (x, y) => {
        const lim = MZ + 1.3 * Math.sin(y * 1.2 + off) + 0.45 * Math.sin(y * 2.6 + off * 2);   // the frilled mouth: a soft, uneven edge
        if (x > BX - 6 || x < lim) return null;
        const w = x > CZ ? 3 + (x - CZ) / (BX - 6 - CZ) * 5.5 : 3 + (CZ - x) / (CZ - MZ) * 3.8 + 0.5 * Math.sin(y * 2 + off) * (CZ - x) / (CZ - MZ);
        if (Math.abs(y) > w) return null; const v = y / w, pl = x > CZ ? gather(x, y) / Math.max(0.3, Math.pow(sst(24, 2, Math.hypot(x - CZ, y)), 1.4)) * 0.9 : Math.sin(v * Math.PI * 3.5 + (x - CZ) * 0.15);
        const pinch = Math.exp(-(((x - CZ) / 3) ** 2));
        const rim = sst(1.2, 0, x - lim);
        return { c: [0, 0, 0], rp: LEATHER, t: 0.48 + 0.12 * rim + 0.16 * pl * (0.4 + 0.6 * pinch) - 0.12 * (x < CZ ? sst(CZ - 2, MZ, x) * (1 - Math.abs(v)) : 0), h: 3.4 * Math.sqrt(1 - v * v) + 0.7 * pl + 0.4 * rim, sp: 0.06, sx: 6 };
      };
      const cordP = [[CZ, -3.6], [CZ + 0.4, 0], [CZ, 3.6]], tail1 = [[CZ, 3.2], [CZ - 2, 7], [CZ - 6.5, 9], [CZ - 10, 8]], tail2 = [[CZ, 3.2], [CZ + 2.5, 7.5], [CZ + 1.5, 11.5]];
      const cord = (x, y) => { for (const P of [cordP, tail1, tail2]) { const [d, t] = seg(P, x, y); if (d < 0.8) return { c: [0, 0, 0], rp: CRUST, t: 0.5 + 0.12 * Math.sin(t * 50 + d * 3), h: 5 + 0.6 * Math.sqrt(1 - (d / 0.8) ** 2), sp: 0.1 }; } return null; };
      lay(g, -20, -15, 19, 15, [neck, body, cord]);
    } else if (kind === 'die') {
      // a bone die, from above: a small block with rounded edges and corners, the pips drilled and darkened
      const n = 1 + Math.floor(r() * 6), P = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }[n];
      const H = 4.4, RC = 1.5;
      const die = (x, y) => {
        const ex = Math.max(0, Math.abs(x) - (H - RC)), ey = Math.max(0, Math.abs(y) - (H - RC)), e = Math.hypot(ex, ey); if (e > RC) return null;
        let h = 3 * Math.sqrt(Math.max(0, 1 - (e / RC) ** 2)) + 1.5, t = 0.55 + 0.05 * vn(x + off, y);
        for (const [px, py] of P) { const d = Math.hypot(x - px * 2.2, y - py * 2.2); if (d < 0.85) { h -= 0.7 * (1 - (d / 0.85) ** 2); t = 0.08 + 0.25 * d; } }
        return { c: [0, 0, 0], rp: BONE, t, h, sp: 0.2, sx: 14 };
      };
      lay(g, -6, -6, 6, 6, [die]);
    } else if (kind === 'dagger') {
      // a rondel dagger: a narrow steel blade with a central ridge (flat polished steel reads as a mirror: a hard
      // bright window band on one bevel, dark on the other), disc guard and disc pommel, a wooden grip
      const BL0 = -6, BL1 = 33, W0 = 2.6;
      const blade = (x, y) => {
        if (x < BL0 || x > BL1) return null; const t = (x - BL0) / (BL1 - BL0), w = W0 * (1 - Math.pow(t, 3)) * (t > 0.85 ? (1 - t) / 0.15 * 0.6 + 0.4 * (1 - t) / 0.15 : 1); if (Math.abs(y) > w) return null;
        const up = y < 0, wv = Math.exp(-(((x + (up ? 0 : 7) - 14) / 4.5) ** 2)) + 0.6 * Math.exp(-(((x + (up ? 0 : 7) + 2) / 2.5) ** 2));
        let c = mix(up ? [150, 158, 166] : [70, 74, 80], up ? [240, 244, 248] : [180, 186, 194], Math.min(1, wv));
        if (Math.abs(y) < 0.25) c = mix(c, [255, 255, 255], 0.5);
        return { c: mix(c, [120, 100, 80], 0.1 * vn(x * 0.4 + off, y)), h: 1.5, m: 'raw' };
      };
      const disc = (cx, R) => (x, y) => { const dx = (x - cx) / 1.1, d = Math.hypot(dx, y / R); if (d > 1) return null; return { c: [196, 204, 214], h: 2 + 1.2 * Math.sqrt(1 - d * d) + 0.5 * sst(0.7, 0.95, d), m: 'gold' }; };
      lay(g, -34, -8, 34, 8, [blade, disc(-7.5, 5), disc(-28, 4.6)]);
      global.TFDecor.tube(g, [[-26.5, 0], [-9, 0]], s => 2 - 0.3 * Math.sin(s * Math.PI), 'walnut', r);
    }
  }

  global.TFMedievalDecor = { items: ITEMS, strew, repeat: 'die', repeatN: [3, 4], rare: ['dagger'], prefer: { bread: { page: 0, x0: 0.72, x1: 0.82, y0: 0.24, y1: 0.38, ang: 0.4 }, apple: { page: 0, x0: 0.78, x1: 0.9, y0: 0.52, y1: 0.62, ang: 0.4 }, candle: { page: 1, x0: 0.45, x1: 0.95, y0: 0.02, y1: 0.12, ang: 0.08 }, purse: { page: 2, x0: 0.55, x1: 0.95, y0: 0.03, y1: 0.25, ang: 0.4 }, scroll: { page: 0, x0: 0.5, x1: 0.95, y0: 0.66, y1: 0.8, ang: 0.15 }, dagger: { page: 1, x0: 0.55, x1: 0.97, y0: 0.46, y1: 0.58, ang: 0.3 } }, areaPer: 80000, block: '.display,.hero,.keys,.console' };
})(window);
