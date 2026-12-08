/* Investigator's Office page decor (a private investigator's office, 1920s, with a cosmic-horror mood).
 * Things left lying on the case notes, each drawn from the view that reads at a glance: a reading magnifier with a
 * black handle, a nickel ashtray with a cigarette resting in a notch, an old sepia photograph of a house on a sea
 * cliff with one lit window, an uncapped black fountain pen, a hotel room key on a brass fob (each once, random
 * page); steel paper clips several times; a revolver only about a quarter of the time. No lettering anywhere.
 * Painted per pixel by skins/lib/decor.js (TFDecor.layers): every curved part has its own height field, lit from
 * the top left, with tight contact shadows; the magnifier's glass lets the page show through.
 */
(function (global) {
  'use strict';
  const ITEMS = { lens: { L: 62, T: 28 }, ashtray: { L: 34, T: 34 }, photo: { L: 34, T: 28 }, pen: { L: 52, T: 8 }, key: { L: 46, T: 16 }, clip: { L: 12, T: 6 }, revolver: { L: 48, T: 30 } };
  const SIZE = { lens: 1.5, ashtray: 1.85, photo: 1.6, pen: 1.4, key: 1.35, clip: 1.6, revolver: 1.4 };
  for (const k in ITEMS) { ITEMS[k].L *= SIZE[k] || 1; ITEMS[k].T *= SIZE[k] || 1; }
  const lay = (...a) => global.TFDecor.layers(...a);
  const hs = (i, j) => { let q = Math.imul(i * 374761393 + j * 668265263 + 977, 1274126177); q ^= q >>> 13; q = Math.imul(q, 1103515245); return ((q ^ (q >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy); return (hs(i, j) * (1 - ux) + hs(i + 1, j) * ux) * (1 - uy) + (hs(i, j + 1) * (1 - ux) + hs(i + 1, j + 1) * ux) * uy; };
  const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const seg = (pts, x, y) => { let best = 1e9, bt = 0; const n = pts.length - 1; for (let k = 0; k < n; k++) { const [ax, ay] = pts[k], bx = pts[k + 1][0] - ax, by = pts[k + 1][1] - ay, l2 = bx * bx + by * by || 1e-6; let t = ((x - ax) * bx + (y - ay) * by) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t; const d = (x - ax - bx * t) ** 2 + (y - ay - by * t) ** 2; if (d < best) { best = d; bt = (k + t) / n; } } return [Math.sqrt(best), bt]; };
  const inPoly = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
  const NICKEL = [208, 214, 220], BRASS = [255, 212, 128], BLUED = [84, 94, 116];
  const PAPER = [[110, 96, 76], [168, 154, 128], [214, 204, 180], [236, 230, 212], [250, 248, 238]];
  const CELL = [[8, 8, 10], [22, 22, 26], [40, 40, 46], [80, 80, 90], [170, 170, 180]];
  const WALNUT = [[40, 22, 12], [72, 42, 22], [106, 66, 36], [140, 96, 58], [180, 140, 100]];

  function strew(g, kind, r) { const s = SIZE[kind] || 1; g.save(); g.scale(s, s); paint(g, kind, r); g.restore(); }

  function paint(g, kind, r) {
    const off = r() * 300;
    if (kind === 'lens') {
      // a reading magnifier: a round lens in a nickel rim, the page showing through the glass with a soft window
      // reflection and a bright edge, on a turned black handle with a nickel ferrule
      const R = 12, CX = -16;
      const rim = (x, y) => { const d = Math.hypot(x - CX, y); if (d > R + 1.8 || d < R - 0.4) return null; const u = (d - (R + 0.7)) / 1.1; return { c: NICKEL, h: 2 + 1.4 * Math.sqrt(Math.max(0, 1 - u * u)), m: 'gold' }; };
      const glass = (x, y) => { const d = Math.hypot(x - CX, y); if (d > R) return null; const rr = d / R, refl = Math.exp(-((((x - CX) * 0.7 + y * 0.7 + 5) / 2.2) ** 2)) * sst(0.95, 0.6, rr), edge = sst(0.8, 1, rr);
        return { c: mix([255, 255, 255], [60, 64, 70], edge * 0.6), h: 1.4 * (1 - rr * rr), m: 'raw', a: 0.06 + 0.5 * refl + 0.35 * edge }; };
      const ferrule = (x, y) => { const x0 = CX + R + 1, x1 = x0 + 5; if (x < x0 || x > x1) return null; const w = 2.4 - (x - x0) * 0.08; if (Math.abs(y) > w) return null; return { c: NICKEL, h: 2.2 * Math.sqrt(1 - (y / w) ** 2), m: 'gold' }; };
      const handle = (x, y) => { const x0 = CX + R + 5.5, x1 = x0 + 24; if (x < x0 || x > x1 + 2.2) return null; const t = (x - x0) / (x1 - x0), w = x > x1 ? Math.sqrt(Math.max(0, 2.2 * 2.2 - (x - x1) ** 2)) : 2 + 0.5 * Math.sin(t * Math.PI) - 0.3 * Math.exp(-(((t - 0.12) / 0.05) ** 2)); if (Math.abs(y) > w) return null;
        return { c: [0, 0, 0], rp: CELL, t: 0.45, h: 2.2 * Math.sqrt(1 - (y / w) ** 2), sp: 0.5, sx: 30 }; };
      lay(g, -30, -15, 32, 15, [handle, ferrule, glass, rim]);
    } else if (kind === 'ashtray') {
      // a round nickel ashtray: a raised rolled rim with three notches for resting a cigarette, a shallow bowl with
      // grey ash and one stubbed-out end, and a cigarette resting across a notch, its tip burnt to grey ash
      const R = 14.5, notches = [0.3, 2.4, 4.5].map(a => a + r() * 0.3), NA = notches[0];
      const tray = (x, y) => { const d = Math.hypot(x, y), a = Math.atan2(y, x); if (d > R) return null;
        let notch = 0; for (const na of notches) { const da = Math.abs(((a - na + 9.42) % 6.28) - 3.14); if (da < 0.16) notch = 1 - da / 0.16; }
        if (d > R - 3.2) { const u = (d - (R - 1.6)) / 1.6; return { c: NICKEL, h: 3 * Math.sqrt(Math.max(0, 1 - u * u)) * (1 - 0.7 * notch) + 0.5, m: 'gold' }; }
        const ash = sst(0.55, 0.8, vn(x * 0.6 + off, y * 0.6)) * sst(R - 4, R - 9, d);
        let c = mix([150, 156, 162], [110, 108, 104], ash);
        c = mix(c, [74, 70, 66], 0.5 * sst(0.7, 0.85, vn(x * 2 + off, y * 2)) * ash);
        return { c, h: 0.4 * (d / R) ** 2 + 0.5 * ash, sp: 0.4 * (1 - ash), sx: 30 }; };
      const stub = (x, y) => { const [d, t] = seg([[-3, 4], [3, 6.5]], x, y); if (d > 1.3) return null; return { c: [0, 0, 0], rp: PAPER, t: t < 0.3 ? 0.15 : 0.6, h: 1.8 * Math.sqrt(1 - (d / 1.3) ** 2), sp: 0.1 }; };
      const ca = Math.cos(NA), sa = Math.sin(NA), cig0 = [ca * (R - 1.5), sa * (R - 1.5)], cig1 = [ca * (R + 13), sa * (R + 13)];
      const cig = (x, y) => { const [d, t] = seg([[ca * (R - 6), sa * (R - 6)], cig1], x, y); if (d > 1.35) return null; const u = d / 1.35, ashT = t < 0.2;
        const c = ashT ? mix([120, 118, 114], [190, 186, 180], vn(x * 2 + off, y * 2)) : [0, 0, 0];
        return ashT ? { c, h: 4 + 1.2 * Math.sqrt(1 - u * u), sp: 0.05 } : { c: [0, 0, 0], rp: PAPER, t: 0.62 + 0.05 * Math.sin(t * 90) * 0.2, h: 4 + 1.3 * Math.sqrt(1 - u * u), sp: 0.1 }; };
      void cig0;
      lay(g, -17, -17, 30, 30, [tray, stub, cig]);
    } else if (kind === 'photo') {
      // an old photograph: a white deckled border round a faded sepia print of a lonely house on a sea cliff under a
      // heavy sky, one window lit; the print bowed a little and creased across one corner
      const W = 15.5, H = 12, BW = 1.8;
      const photo = (x, y) => {
        const dk = 0.35 * (vn(x * 1.3 + off, y * 1.3) - 0.5) + 0.12 * Math.sin(x * 2.3 + y * 1.9 + off);
        if (Math.abs(x) > W + dk || Math.abs(y) > H + dk) return null;
        const crease = (x - W) * 0.7 + (y + H) * 0.7 + 4, cr = Math.exp(-((crease / 0.3) ** 2)) * sst(-W, W - 6, x);
        let c;
        if (Math.abs(x) > W - BW || Math.abs(y) > H - BW) c = [236, 230, 214];
        else {
          const u = (x + W - BW) / (2 * (W - BW)), v = (y + H - BW) / (2 * (H - BW));
          let tone = 0.75 - 0.25 * v;                                  // heavy sky, lighter toward the horizon
          tone -= 0.12 * sst(0.4, 0.75, vn(u * 6 + off, v * 4));         // cloud banks
          if (v > 0.6) tone = 0.6 + 0.05 * Math.sin(u * 40 + v * 9) - 0.1 * (v - 0.6);     // the sea, dull with faint swell lines
          const land = 0.52 + 0.08 * u + 0.02 * Math.sin(u * 17 + off);  // the clifftop, falling sheer to the sea
          if (u < 0.66 && v > land) tone = 0.17 + 0.07 * vn(u * 18, v * 18);
          if (u >= 0.66 && u < 0.72 && v > land + (u - 0.66) * 6) tone = 0.22;
          // the house: walls, a steep gable and a chimney, standing on the clifftop
          const hx = (u - 0.3) / 0.12, hy = (v - (land - 0.13)) / 0.13;
          if (Math.abs(hx) < 1 && hy > 0 && hy < 1.1) tone = 0.14;
          if (hy <= 0 && hy > -1.1 + Math.abs(hx) * 1.1 && Math.abs(hx) < 1.1) tone = 0.1;
          if (hx > 0.45 && hx < 0.7 && hy > -1.4 && hy < -0.4) tone = 0.1;
          if (hx > -0.5 && hx < -0.2 && hy > 0.3 && hy < 0.62) tone = 0.85;   // one lit window
          tone = tone * 0.85 + 0.08 + 0.04 * (hs(Math.floor(x * 3), Math.floor(y * 3)) - 0.5);
          c = mix([46, 30, 18], [226, 204, 166], tone);
          c = mix(c, [214, 200, 170], 0.2 * sst(0.6, 1, Math.hypot(u - 0.5, v - 0.5) * 1.6));   // faded edges
        }
        c = mix(c, [0, 0, 0], 0.0 * cr);
        return { c, h: 0.8 * (1 - (x / W) ** 2) + 0 * cr, sp: 0.15, sx: 12 };
      };
      lay(g, -17, -14, 17, 14, [photo], { lift: 0.6 });
    } else if (kind === 'pen') {
      // an uncapped fountain pen: black celluloid barrel and section with a gold band, a gold nib with its slit and
      // breather hole, lying on its side
      const barrel = (x, y) => { if (x < -24 || x > 12) return null; const end = x < -21 ? Math.sqrt(Math.max(0, 1 - ((x + 21) / 3) ** 2)) : 1, w = (x > 4 ? 2.6 - (x - 4) * 0.12 : 2.9) * end; if (Math.abs(y) > w) return null;
        const band = x > 2.6 && x < 4 ? 1 : 0; if (band) return { c: BRASS, h: 3 * Math.sqrt(1 - (y / w) ** 2) + 0.2, m: 'gold' };
        return { c: [0, 0, 0], rp: CELL, t: 0.45, h: 3 * Math.sqrt(1 - (y / w) ** 2), sp: 0.6, sx: 40 }; };
      const nib = (x, y) => { if (x < 10 || x > 24) return null; const t = (x - 10) / 14, w = 2.2 * (1 - t) ** 0.8; if (Math.abs(y) > w) return null; const slit = t > 0.45 && Math.abs(y) < 0.12, hole = Math.hypot(x - 16, y) < 0.5;
        if (slit || hole) return { c: [30, 22, 10], h: 1, m: 'raw' }; return { c: BRASS, h: 1.6 * Math.sqrt(1 - (y / w) ** 2), m: 'gold' }; };
      lay(g, -26, -5, 26, 5, [nib, barrel]);
    } else if (kind === 'key') {
      // a hotel room key: a steel key with a round bow and a plain bit, on a ring through a brass diamond fob
      const key = (x, y) => {
        const bow = Math.hypot(x + 5, y); if (bow < 4.5 && bow > 2.4) { const u = (bow - 3.45) / 1.05; return { c: NICKEL, h: 2 + Math.sqrt(Math.max(0, 1 - u * u)), m: 'gold' }; }
        if (x > -1 && x < 18 && Math.abs(y) < 1.1) return { c: NICKEL, h: 2 + Math.sqrt(1 - (y / 1.1) ** 2), m: 'gold' };
        if (x > 13 && x < 17.5 && y > 0 && y < 4 && !(x > 14.6 && x < 15.6 && y > 1.8)) return { c: NICKEL, h: 2.3, m: 'gold' };
        return null; };
      const ring = (x, y) => { const d = Math.hypot(x + 11, y); if (d > 3.2 || d < 2.2) return null; const u = (d - 2.7) / 0.5; return { c: NICKEL, h: 3 + Math.sqrt(Math.max(0, 1 - u * u)) * 0.8, m: 'gold' }; };
      const fob = (x, y) => { const dx = x + 21, dd = Math.abs(dx) / 8.5 + Math.abs(y) / 5.5; if (dd > 1) return null; const hole = Math.hypot(dx - 6, y) < 1.2; if (hole) return null;
        return { c: BRASS, h: 1 + 1.2 * (1 - dd) + 0.5 * sst(0.85, 0.95, dd), m: 'gold' }; };
      lay(g, -31, -7, 20, 7, [fob, key, ring]);
    } else if (kind === 'clip') {
      // a steel paper clip: one bent wire in two nested loops
      const pts = [], arc = (cx, cy, R, a0, a1) => { for (let k = 0; k <= 8; k++) { const a = a0 + (a1 - a0) * k / 8; pts.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R]); } };
      pts.push([2.6, 0.5]); arc(-3.4, -0.35, 0.85, Math.PI / 2, Math.PI * 1.5); arc(5, 0, 1.55, -Math.PI / 2, Math.PI / 2); arc(-5, 0.15, 1.4, Math.PI / 2, Math.PI * 1.5); pts.push([3.4, -1.25]);
      const clip = (x, y) => { const [d] = seg(pts, x, y); if (d > 0.42) return null; const u = d / 0.42; return { c: NICKEL, h: 1 + Math.sqrt(1 - u * u) * 0.6, m: 'gold' }; };
      lay(g, -7, -3.5, 7, 3.5, [clip]);
    } else if (kind === 'revolver') {
      // a revolver from the side, its outline traced from Danny's reference photo of a medium-frame revolver
      // with a full-length underlug (photo faces left, so it is mirrored; all coordinates below are photo pixels,
      // about 30 to the inch). Grip shape traced as photographed, done in checkered walnut for the period.
      // Blued steel painted per Danny's method: navy-charcoal base (never black), round parts get a narrow
      // cool-white specular strip in their upper third with a dark core shadow right below and a faint bounce
      // at the bottom; flat parts a broad soft sheen; lathe-polish noise along the length; 1 px light lines on
      // upper machined edges; holster wear on the muzzle, cylinder front edge and sight top; near-black gaps.
      const smooth = (P) => { const o = [], n = P.length; for (let i = 0; i < n; i++) { const a = P[(i - 1 + n) % n], b = P[i], c = P[(i + 1) % n], d = P[(i + 2) % n]; for (let k = 0; k < 6; k++) { const t = k / 6, t2 = t * t, t3 = t2 * t; o.push([0, 1].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3))); } } return o; };
      const K = 0.16, I = (fn) => (x, y) => fn(162 - x / K, 105 + y / K);
      const BASE = [28, 34, 43], EDGE = [142, 155, 174], WEAR = [184, 192, 204], GAP = [7, 8, 10];
      const RAMP = [[-1, [70, 80, 98]], [-0.8, [40, 48, 60]], [-0.58, [44, 52, 66]], [-0.5, [220, 230, 242]], [-0.4, [64, 74, 92]], [-0.22, [28, 34, 43]], [0.1, [11, 14, 18]], [0.55, [22, 27, 35]], [0.84, [50, 58, 72]], [1, [22, 26, 32]]];
      const ramp = (v) => { for (let k = 1; k < RAMP.length; k++) if (v <= RAMP[k][0]) { const [a0, c0] = RAMP[k - 1], [a1, c1] = RAMP[k]; return mix(c0, c1, Math.min(1, Math.max(0, (v - a0) / (a1 - a0)))); } return RAMP[RAMP.length - 1][1]; };
      const polish = (x, y) => (vn(x * 0.05 + off, y * 1.3) - 0.5) * 12 + (hs(Math.round(x), Math.round(y * 2)) - 0.5) * 5;
      const out = (c, x, y, h) => { const p = polish(x, y); return { c: [c[0] + p, c[1] + p, c[2] + p * 1.1], h: h || 1, m: 'raw' }; };
      const round = (x, y, v) => out(ramp(v), x, y, 2);                       // v: -1 top edge .. +1 bottom edge of a round part
      const flat = (x, y, P) => {                                                 // a flat side plate: broad soft sheen, lit top edge, dark bottom edge
        let c = mix(BASE, [60, 70, 88], 0.55 * Math.max(0, Math.cos(((300 - x) * 0.018 + y * 0.03 - 3) * 1.6)) ** 2);
        if (!inPoly(P, x, y - 1.1)) c = EDGE; else if (!inPoly(P, x, y + 1.1)) c = mix(c, GAP, 0.6);
        return out(c, x, y, 1.4); };
      const barrel = I((x, y) => { if (!(x > 16 && x < 136 && y > 27 && y < 50)) return null; const q = round(x, y, (y - 38.5) / 11.5); if (x < 18) q.c = mix(q.c, WEAR, 0.65); return q; });
      const lug = I((x, y) => { if (!(x > 16 && x < 136 && y >= 49 && y < 63)) return null; const q = round(x, y, (y - 56) / 7); if (x < 18) q.c = mix(q.c, WEAR, 0.5); if (y < 50.2) q.c = mix(q.c, GAP, 0.7); return q; });
      const SG = [[19, 27], [22, 16], [37, 16], [38, 27]];
      const sight = I((x, y) => { if (!inPoly(SG, x, y)) return null; return out(y < 17.2 ? WEAR : mix(BASE, [52, 60, 76], 0.4), x, y, 1.3); });
      const YK = [[130, 24], [151, 24], [151, 94], [140, 94], [135, 86], [135, 64], [130, 63]];
      const yoke = I((x, y) => inPoly(YK, x, y) ? flat(x, y, YK) : null);
      const cyl = I((x, y) => { if (x < 150 || x > 205) return null; const e = Math.min(x - 150, 205 - x), dy = y - 56.5; if (Math.abs(dy) > 26.5) return null;
        if (e < 1) return out(GAP, x, y, 0.5);                                               // gap between cylinder and frame
        const q = round(x, y, dy / 26.5);
        for (const o of [-16, 0, 16]) {                                                      // flutes: rounded ends, dark under the top lip, cool lit lower curve
          const fx = Math.max(0, 160 - x, x - 192), fd = Math.hypot(fx * 1.4, dy - o);
          if (fd < 3.2) { const t = (dy - o) / 3.2; q.c = fx > 0 && fd > 2.3 ? mix(q.c, GAP, 0.5) : t < -0.55 ? GAP : mix([12, 15, 20], [96, 110, 132], Math.max(0, (t + 0.55) / 1.3) ** 1.5); }
        }
        if (x < 152.5) q.c = mix(q.c, WEAR, 0.55);                                           // front edge rubbed bright
        return q; });
      const FR = [[130, 24], [206, 24], [208, 19], [219, 19], [222, 30], [226, 42], [233, 51], [244, 58], [256, 64], [266, 70], [268, 76], [260, 80], [248, 84], [232, 92], [222, 99], [216, 104], [163, 98], [150, 94], [136, 93], [130, 64]];
      const frame = I((x, y) => inPoly(FR, x, y) ? flat(x, y, FR) : null);
      const GP = smooth([[219, 103], [221, 115], [230, 121], [242, 127], [248, 137], [252, 152], [257, 170], [261, 185], [268, 192], [290, 194], [305, 190], [309, 180], [304, 160], [296, 139], [286, 112], [278, 94], [272, 84], [266, 77], [258, 81], [246, 85], [232, 92], [223, 99]]);
      const GC = smooth([[230, 104], [240, 118], [252, 132], [258, 152], [264, 176], [296, 176], [292, 150], [282, 118], [272, 94], [258, 88], [242, 94]]);
      const grip = I((x, y) => { if (!inPoly(GP, x, y)) return null;
        const u = (x * 0.97 - y * 0.26) * 0.75, v = (x * 0.26 + y * 0.97) * 0.75, chk = inPoly(GC, x, y) && Math.abs(Math.sin(u + v) * Math.sin(u - v)) < 0.22;
        const sd = Math.hypot(x - 272, y - 128); if (sd < 3.3) return out(sd > 2.4 ? GAP : mix(BASE, EDGE, 0.5 - (y - 128) * 0.1), x, y, 1.9);   // grip screw, dark ring round it
        const cx = 245 + (y - 100) * 0.42;                                             // grip centre line, for its rounded section
        return { c: [0, 0, 0], rp: WALNUT, t: 0.5 + 0.1 * vn(x * 0.13 + off, y * 0.04) - (chk ? 0.16 : 0) - (sd < 4.8 ? 0.2 : 0), h: 1.6 + 2.2 * Math.sqrt(Math.max(0, 1 - ((x - cx) / 32) ** 2)), sp: 0.3, sx: 20 }; });
      const HM = [[224, 41], [232, 38], [242, 37], [250, 36], [252, 40], [241, 43], [234, 48], [228, 50]];
      const hammer = I((x, y) => { if (!inPoly(HM, x, y)) return null; const q = flat(x, y, HM); if (x > 238 && Math.sin(x * 2.2) > 0.4) q.c = mix(q.c, GAP, 0.6); return q; });   // checkered spur
      const guard = I((x, y) => { const d = Math.hypot((x - 189.5) / 26.5, (y - 108) / 25), w = 4.2 / 25; if (!(y > 96 && d > 1 - w && d < 1)) return null; return round(x, y, ((d - (1 - w / 2)) / (w / 2)) * -1); });
      const TG = [[186, 96], [195, 99], [193, 112], [187, 122], [180, 127], [182, 120], [186, 111]];
      const trig = I((x, y) => inPoly(TG, x, y) ? flat(x, y, TG) : null);
      lay(g, -24.5, -15, 24.5, 15.5, [guard, trig, frame, grip, hammer, yoke, lug, barrel, sight, cyl]);
    }
  }

  global.TFOfficeDecor = { items: ITEMS, strew, repeat: 'clip', repeatN: [3, 5], rare: ['revolver'], prefer: { ashtray: { page: 0, x0: 0.7, x1: 0.82, y0: 0.24, y1: 0.38, ang: 0.6 }, lens: { page: 1, x0: 0.45, x1: 0.55, y0: 0.02, y1: 0.12, ang: 0.08 }, photo: { page: 1, x0: 0.84, x1: 0.95, y0: 0.01, y1: 0.1, ang: 0.2 }, key: { page: 0, x0: 0.76, x1: 0.92, y0: 0.54, y1: 0.64, ang: 0.3 }, revolver: { page: 2, x0: 0.55, x1: 0.95, y0: 0.03, y1: 0.25, ang: 0.3 }, pen: { page: 1, x0: 0.6, x1: 0.97, y0: 0.45, y1: 0.58, ang: 0.3 } }, areaPer: 80000, block: '.display,.hero,.keys,.console' };
})(window);
