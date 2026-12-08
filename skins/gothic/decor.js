/* Gothic Haven page decor (modern gothic horror: a vampire's haven, candle-lit, black marble and old silver).
 * Things left lying on the marble plates, each drawn from the view that reads at a glance: a black raven feather
 * with a blue-violet sheen, a silver locket on a fine chain, a silver ring set with a faceted garnet, a small glass
 * vial of blood with a cork, a tarot card lying face down (maroon back, silver border, crescent moon and stars, no
 * lettering) (each once, random page); dried dark-red rose petals several times; a sharpened wooden stake only
 * about a quarter of the time.
 * Painted per pixel by skins/lib/decor.js (TFDecor.layers): every curved part has its own height field, lit from
 * the top left, with tight contact shadows; the vial's glass lets the page show through.
 */
(function (global) {
  'use strict';
  const ITEMS = { feather: { L: 64, T: 18 }, locket: { L: 62, T: 60 }, ring: { L: 18, T: 18 }, vial: { L: 36, T: 12 }, card: { L: 30, T: 42 }, petal: { L: 12, T: 11 }, stake: { L: 60, T: 10 } };
  const SIZE = { feather: 1.9, locket: 1.6, ring: 2.2, vial: 1.8, card: 1.4, petal: 1.8, stake: 1.4 };
  for (const k in ITEMS) { ITEMS[k].L *= SIZE[k] || 1; ITEMS[k].T *= SIZE[k] || 1; }
  const lay = (...a) => global.TFDecor.layers(...a);
  const hs = (i, j) => { let q = Math.imul(i * 374761393 + j * 668265263 + 977, 1274126177); q ^= q >>> 13; q = Math.imul(q, 1103515245); return ((q ^ (q >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy); return (hs(i, j) * (1 - ux) + hs(i + 1, j) * ux) * (1 - uy) + (hs(i, j + 1) * (1 - ux) + hs(i + 1, j + 1) * ux) * uy; };
  const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const inPoly = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
  const SILVER = [206, 210, 218];
  const FEATHER = [[5, 5, 9], [14, 14, 22], [28, 28, 42], [52, 56, 84], [112, 122, 164]];
  const GARNET = [[28, 2, 8], [66, 6, 16], [118, 14, 28], [178, 40, 56], [242, 156, 166]];
  const BLOOD = [[34, 0, 4], [74, 3, 9], [124, 10, 18], [176, 30, 36], [228, 120, 120]];
  const PETAL = [[22, 2, 6], [48, 6, 12], [84, 12, 22], [128, 30, 40], [176, 82, 92]];
  const CORK = [[70, 46, 24], [118, 84, 50], [160, 122, 80], [196, 160, 114], [224, 200, 160]];
  const ASH = [[88, 68, 46], [138, 114, 82], [178, 154, 118], [210, 190, 156], [236, 222, 196]];

  function strew(g, kind, r) { const s = SIZE[kind] || 1; g.save(); g.scale(s, s); paint(g, kind, r); g.restore(); }

  function paint(g, kind, r) {
    const off = r() * 300;
    if (kind === 'feather') {
      // a raven's flight feather: a pale-tipped quill curving gently, the vanes made of fine barbs angled toward the tip,
      // a few barbs split apart, soft fluffy down at the base; near-black with a blue-violet sheen along the barbs
      const cy = (x) => 0.004 * (x + 4) * (x + 4) - 2.5;                                  // the shaft's gentle curve
      const vane = (x, y) => {
        if (x < -22 || x > 31) return null;
        const t = (x + 22) / 53, d = y - cy(x), side = d < 0 ? 0 : 1;
        const wmax = side ? 7.2 : 4.6, w = wmax * Math.sqrt(Math.max(0, Math.sin(Math.PI * Math.min(1, t * 0.98 + 0.02)))) * (1 - 0.5 * sst(0.75, 1, t)) * (0.94 + 0.12 * vn(x * 0.25 + side * 9 + off, 1));
        const ad = Math.abs(d); if (ad > w + (t < 0.18 ? 1.5 * vn(x * 1.3, y * 1.3) : 0)) return null;
        const along = x + ad * 0.85, barb = 0.5 + 0.5 * Math.sin(along * 7.5 + 2 * vn(along * 0.8 + off, side * 5));
        const split = Math.abs(Math.sin((along + side * 3 + off) * 0.17)) < 0.03 && ad > w * 0.35;   // a few barbs parted
        if (split) return null;
        const down = t < 0.18 ? 0.5 + 0.5 * vn(x * 1.6, y * 1.6) : 0;
        return { c: [0, 0, 0], rp: FEATHER, t: 0.24 + 0.1 * barb * (1 - ad / (w + 0.01)) + 0.16 * Math.exp(-((((ad / (w + 0.01)) - 0.35) / 0.25) ** 2)) * (side ? 1 : 0.6) + 0.12 * vn(along * 0.5 + off, side) + down * 0.15, h: 0.6 * (1 - ad / (w + 0.01)) + 0.05 * barb, sp: 0.35, sx: 18 };
      };
      const shaft = (x, y) => { if (x < -27 || x > 30) return null; const t = (x + 27) / 57, w = 0.9 * (1 - t * 0.8) + 0.15, d = y - cy(x); if (Math.abs(d) > w) return null;
        return { c: [0, 0, 0], rp: FEATHER, t: x < -21 ? 0.7 : 0.35 + 0.2 * (1 - Math.abs(d) / w), h: 1.2 * Math.sqrt(1 - (d / w) ** 2), sp: 0.5, sx: 24 }; };
      lay(g, -29, -13, 33, 12, [vane, shaft]);
    } else if (kind === 'locket') {
      // a closed oval silver locket, domed, with a fine engraved border, its bail and a thin chain lying in a loose loop
      const LX = -8, LY = 2, RX = 7, RY = 9;
      const body = (x, y) => { const e = Math.hypot((x - LX) / RX, (y - LY) / RY); if (e > 1) return null;
        const groove = Math.abs(e - 0.84) < 0.035 ? -0.5 : 0; return { c: SILVER, h: 3.2 * Math.sqrt(1 - e * e) + groove, m: 'gold' }; };
      const clasp = (x, y) => { const d = Math.hypot(x - CL[0], y - CL[1]); return d < 1.7 && d > 0.8 ? { c: SILVER, h: 1.4, m: 'gold' } : null; };
      // the bail: a ring standing up from the top of the locket; the chain runs THROUGH it, so the ring's left side
      // lies over the chain and its right side under it, and the links show inside the ring's hole
      const bailRing = (x, y) => { const d = Math.hypot((x - LX) / 2.6, (y - (LY - RY - 2.6)) / 2.8); return d < 1 && d > 0.58 ? Math.sqrt(Math.max(0, 1 - ((d - 0.79) / 0.21) ** 2)) : 0; };
      const bailBack = (x, y) => { const p = bailRing(x, y); return p && x >= LX ? { c: SILVER, h: 0.3 + 1.2 * p, m: 'gold' } : null; };
      const bailFront = (x, y) => { const p = bailRing(x, y); return p && x < LX ? { c: SILVER, h: 1 + 1.4 * p, m: 'gold' } : null; };
      // chain: oval links along a loose loop from the bail, each one through the next (they overlap end to end), every
      // other link turned edge-on so it shows as a short bar
      // the chain is one closed necklace loop, a full-length necklace: it leaves the bail, runs out round the
      // locket in a slack, wandering loop as it fell on the marble (the locket lies on top of it), and comes back into
      // the same bail; a small spring-ring clasp sits about halfway round
      const BY = LY - RY - 2.6, P = []; for (let k = 0; k <= 240; k++) { const a = k / 240 * Math.PI * 2, h = Math.sin(a / 2);
        const R = (LY - BY) + 13 * (1 - Math.cos(a)) / 2 + h * (3 * Math.sin(3 * a + 0.5) + 1.6 * Math.sin(8 * a + 1.3));
        P.push([LX + 1.2 * R * Math.sin(a), LY - R * Math.cos(a)]); }
      const CL = P[120];
      const links = []; let acc = 0; for (let k = 1; k < P.length; k++) { acc += Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]); if (acc > 1.3) { acc = 0; links.push({ x: P[k][0], y: P[k][1], a: Math.atan2(P[k][1] - P[k - 1][1], P[k][0] - P[k - 1][0]), alt: links.length % 2 }); } }
      const chain = (x, y) => { for (const L of links) { const dx = x - L.x, dy = y - L.y; if (dx * dx + dy * dy > 4) continue; const c = Math.cos(L.a), s = Math.sin(L.a), u = dx * c + dy * s, v = -dx * s + dy * c, rr = Math.hypot(u / 1.3, v / (L.alt ? 0.3 : 0.78)), ri = Math.hypot(u / 0.75, v / 0.34); if (rr < 1 && (L.alt || ri > 1)) return { c: SILVER, h: L.alt ? 1.1 : 0.8, m: 'gold' }; } return null; };
      lay(g, -40, -24, 24, 38, [bailBack, chain, clasp, bailFront, body]);
    } else if (kind === 'ring') {
      // a silver ring lying flat, seen from above: the band an ellipse, and on its near side a claw setting with an oval
      // faceted garnet (each facet takes its own share of light, a hot glint on the table facet)
      const band = (x, y) => { const e = Math.hypot(x / 7.4, y / 6.6); if (e > 1 || e < 0.8) return null; const u = (e - 0.9) / 0.1; return { c: SILVER, h: 1.6 * Math.sqrt(Math.max(0, 1 - u * u)), m: 'gold' }; };
      const SX = 0, SY = 5.6;
      const claw = (x, y) => { for (const [cx, cy] of [[-3.2, -2.6], [3.2, -2.6], [-3.2, 2.6], [3.2, 2.6]]) if (Math.hypot(x - SX - cx, y - SY - cy) < 0.9) return { c: SILVER, h: 2.6, m: 'gold' }; return Math.hypot((x - SX) / 4.1, (y - SY) / 3.4) < 1 ? { c: SILVER, h: 1.4, m: 'gold' } : null; };
      const stone = (x, y) => { const u = (x - SX) / 3.5, v = (y - SY) / 2.8, e = Math.hypot(u, v); if (e > 1) return null;
        const table = e < 0.45, sec = Math.floor(((Math.atan2(v, u) + Math.PI) / (2 * Math.PI)) * 8), lit = table ? 0.62 : [0.75, 0.55, 0.3, 0.2, 0.28, 0.4, 0.6, 0.82][sec];
        return { c: [0, 0, 0], rp: GARNET, t: lit - (e > 0.92 ? 0.25 : 0), h: 2.6 + (table ? 0.6 : 0.6 * (1 - e)), sp: 0.9, sx: 40 }; };
      lay(g, -9, -8, 9, 10.5, [band, claw, stone]);
    } else if (kind === 'vial') {
      // a small glass vial on its side, rounded at the bottom, two-thirds full of dark blood that settles to the low
      // side, stoppered with a cork; the glass is nearly clear (the marble shows through) with a bright window line
      const X0 = -10, X1 = 15, R = 4.2;
      const inside = (x, y) => { if (x < X0 || x > X1 + R) return -1; const dx = Math.max(0, x - X1); const rr = Math.sqrt(Math.max(0, R * R - dx * dx)); return Math.abs(y) < rr ? rr : -1; };
      const inBlood = (x, y) => inside(x, y) >= 0 && y > -0.6 && x > X0 + 1.5 && Math.hypot(Math.max(0, x - X1), y) < R - 0.5;
      const blood = (x, y) => { if (!inBlood(x, y)) return null; const v = y / R;
        return { c: [0, 0, 0], rp: BLOOD, t: 0.32 + 0.22 * (1 - Math.abs(v)) - (y > 2.8 ? 0.12 : 0) + (Math.abs(y + 0.1) < 0.45 ? 0.35 : 0), h: 3 * Math.sqrt(Math.max(0, 1 - v * v)), sp: 0.9, sx: 40 }; };
      const glass = (x, y) => { const rr = inside(x, y); if (rr < 0 || inBlood(x, y)) return null; const v = y / rr, edge = sst(0.7, 1, Math.abs(v)), win = Math.exp(-(((v + 0.5) / 0.12) ** 2)) * (x > X0 + 2 && x < X1 ? 1 : 0.4);
        return { c: mix([255, 255, 255], [70, 74, 82], edge * 0.6), h: 3.6 * Math.sqrt(Math.max(0, 1 - v * v)), m: 'raw', a: 0.05 + 0.55 * win + 0.3 * edge }; };
      const lip = (x, y) => (x > X0 - 1.4 && x < X0 + 0.6 && Math.abs(y) < R + 0.8) ? { c: mix([255, 255, 255], [90, 94, 100], 0.4), h: 3.8, m: 'raw', a: 0.6 } : null;
      const cork = (x, y) => { if (x < X0 - 7 || x > X0 + 2.5 || Math.abs(y) > R - 0.4 + (x < X0 - 1.4 ? 0.5 : 0)) return null; const w = R - 0.4 + (x < X0 - 1.4 ? 0.5 : 0), v = y / w;
        return { c: [0, 0, 0], rp: CORK, t: 0.45 + 0.15 * (1 - Math.abs(v)) + 0.18 * (hs(Math.round(x * 2.2 + off), Math.round(y * 2.2)) - 0.5) - (x < X0 - 6.5 ? 0.1 : 0), h: 2.6 * Math.sqrt(Math.max(0, 1 - v * v)), sp: 0.05, sx: 8 }; };
      lay(g, -18, -6, 20, 6, [cork, blood, glass, lip]);
    } else if (kind === 'card') {
      // one tarot card lying face down: a deep maroon back with a silver border line, a crescent moon in the middle
      // and four small four-pointed stars; thin card, square-ish corners slightly rounded, a faint curl
      const W = 13, H = 20;
      const card = (x, y) => {
        const ex = Math.max(0, Math.abs(x) - (W - 1.6)), ey = Math.max(0, Math.abs(y) - (H - 1.6)); if (Math.hypot(ex, ey) > 1.6) return null;
        const inset = Math.min(W - Math.abs(x), H - Math.abs(y));
        let c = [72, 16, 28];
        if (inset > 1.6 && inset < 2.3) c = [190, 194, 202];
        const m1 = Math.hypot(x, y + 1), m2 = Math.hypot(x - 2.6, y - 0.4 + 1); if (m1 < 5.2 && m2 > 4.6) c = [200, 204, 212];          // crescent moon
        for (const [sx, sy] of [[-7.5, -13], [7.5, -13], [-7.5, 13], [7.5, 13]]) { const dx = Math.abs(x - sx), dy = Math.abs(y - sy); if (dx * dy < 0.5 && dx + dy < 2.6) c = [200, 204, 212]; }
        const silver = c[0] > 150;
        return { c, h: 0.6 + 0.004 * x * x + (silver ? 0.15 : 0), m: silver ? 'gold' : 'matte', sp: 0.15, sx: 14 };
      };
      lay(g, -15, -22, 15, 22, [card]);
    } else if (kind === 'petal') {
      // one dried dark-red rose petal: cupped, its rim curled and darker, crinkled as it dried
      const a0 = r() * 6.28, sq = 0.85 + r() * 0.2;
      const pet = (x, y) => {
        const u = x / 6.2, v = y / (5 * sq); if (u < -1 || u > 1) return null;
        const hw = Math.sqrt(Math.max(0, 1 - u * u)) * (1 - 0.72 * sst(-0.2, 1, u)) + 0.06 * (1 - u * u);
        if (u < -0.9 + 0.07 * Math.exp(-((v / 0.25) ** 2))) return null;
        const av = Math.abs(v) / Math.max(0.01, hw); if (av > 1 + (vn(x * 0.9 + a0, y * 0.9) - 0.5) * 0.05) return null;
        const rim = Math.max(sst(0.7, 1, av), sst(-0.6, -0.95, u)), crinkle = vn(x * 1.4 + a0, y * 1.4);
        return { c: [0, 0, 0], rp: PETAL, t: 0.5 + 0.3 * rim + 0.12 * sst(0.5, 1, u) + 0.06 * (crinkle - 0.5), h: 1.1 * rim + 0.6 * av * av + 0.12 * crinkle, sp: 0.1, sx: 10 };
      };
      g.rotate(a0); lay(g, -7, -7, 7, 7, [pet]);
    } else if (kind === 'stake') {
      // a sharpened wooden stake: a length of pale ash split from the log, hewn into rough flats along its length and
      // whittled to a point in knife cuts, the grain running down it
      const X0 = -28, XP = 14, X1 = 28, R = 3.4;
      const rad = (x) => x < XP ? R * (0.95 + 0.08 * vn(x * 0.2 + off, 0)) : R * Math.max(0, 1 - (x - XP) / (X1 - XP)) ** 0.9;
      const stake = (x, y) => { if (x < X0 || x > X1) return null; const w = rad(x); if (w <= 0 || Math.abs(y) > w) return null;
        const v = y / w, facet = Math.round(v * 2.5) / 2.5, cut = x > XP ? Math.floor((x - XP) * 0.6 + (y > 0 ? 0.5 : 0)) : 0;
        const grain = vn(x * 0.12 + off, y * 2.2) - 0.5;
        return { c: [0, 0, 0], rp: ASH, t: 0.52 - facet * 0.22 + grain * 0.3 + (cut % 2 ? 0.08 : -0.04) + (x < X0 + 0.8 ? -0.2 : 0), h: 2.6 * Math.sqrt(Math.max(0, 1 - facet * facet * 0.8)), sp: 0.05, sx: 8 }; };
      lay(g, -30, -5, 30, 5, [stake]);
    }
  }

  global.TFGothicDecor = { items: ITEMS, strew, repeat: 'petal', repeatN: [4, 6], rare: ['stake'], prefer: {
    locket: { page: 0, x0: 0.7, x1: 0.82, y0: 0.24, y1: 0.38, ang: 0.5 }, feather: { page: 1, x0: 0.45, x1: 0.6, y0: 0.02, y1: 0.12, ang: 0.1 },
    ring: { page: 1, x0: 0.84, x1: 0.95, y0: 0.01, y1: 0.1, ang: 0.3 }, vial: { page: 0, x0: 0.76, x1: 0.92, y0: 0.54, y1: 0.64, ang: 0.3 },
    card: { page: 2, x0: 0.7, x1: 0.95, y0: 0.03, y1: 0.25, ang: 0.3 }, stake: { page: 1, x0: 0.6, x1: 0.97, y0: 0.45, y1: 0.58, ang: 0.15 } }, areaPer: 80000, block: '.display,.hero,.keys,.console' };
})(window);
