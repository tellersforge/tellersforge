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
  const ITEMS = { lens: { L: 62, T: 28 }, ashtray: { L: 34, T: 34 }, photo: { L: 34, T: 28 }, pen: { L: 52, T: 8 }, key: { L: 46, T: 16 }, clip: { L: 12, T: 6 }, revolver: { L: 46, T: 31 } };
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
      // a revolver from the side, built to the real proportions of a 1920s police .38 with a 4 inch barrel:
      // measured in inches (muzzle to the right, bore axis at y 0), then scaled. Cylinder 1.6 long and 1.45
      // across, its axis below the bore; 4 inch barrel with the thin ejector rod under it; grip about 3 inches
      // long raked back about 105 degrees; trigger in an oval guard.
      // Blued steel painted per Danny's method: navy-charcoal base (never black), round parts get a narrow
      // cool-white specular strip in their upper third with a dark core shadow right below and a faint bounce
      // at the bottom; flat parts a broad soft sheen; lathe-polish noise blurred along the length; 1 px light
      // lines on upper machined edges; holster wear on the muzzle, cylinder front edge and sight top;
      // near-black gaps where cylinder meets frame (the layer shadows add the rest of the crevice dark).
      const smooth = (P) => { const o = [], n = P.length; for (let i = 0; i < n; i++) { const a = P[(i - 1 + n) % n], b = P[i], c = P[(i + 1) % n], d = P[(i + 2) % n]; for (let k = 0; k < 6; k++) { const t = k / 6, t2 = t * t, t3 = t2 * t; o.push([0, 1].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3))); } } return o; };
      const S = 5.4, dome = (d, r) => S * 0.12 * Math.sqrt(Math.max(0, 1 - (d / r) ** 2)), I = (fn) => (x, y) => fn(x / S + 3.9, y / S + 1.6);
      const BASE = [28, 34, 43], EDGE = [142, 155, 174], WEAR = [184, 192, 204], GAP = [7, 8, 10];
      const RAMP = [[-1, [70, 80, 98]], [-0.8, [40, 48, 60]], [-0.58, [44, 52, 66]], [-0.5, [220, 230, 242]], [-0.4, [64, 74, 92]], [-0.22, [28, 34, 43]], [0.1, [11, 14, 18]], [0.55, [22, 27, 35]], [0.84, [50, 58, 72]], [1, [22, 26, 32]]];
      const ramp = (v) => { for (let k = 1; k < RAMP.length; k++) if (v <= RAMP[k][0]) { const [a0, c0] = RAMP[k - 1], [a1, c1] = RAMP[k]; return mix(c0, c1, Math.min(1, Math.max(0, (v - a0) / (a1 - a0)))); } return RAMP[RAMP.length - 1][1]; };
      const polish = (x, y) => (vn(x * 1.5 + off, y * 40) - 0.5) * 12 + (hs(Math.round(x * 30), Math.round(y * 60)) - 0.5) * 5;
      const out = (c, x, y, h) => { const p = polish(x, y); return { c: [c[0] + p, c[1] + p, c[2] + p * 1.1], h: h || 1, m: 'raw' }; };
      const round = (x, y, v) => out(ramp(v), x, y, 2);                       // v: -1 top edge .. +1 bottom edge of a round part
      const flat = (x, y, P) => {                                                 // a flat side plate: broad soft sheen, lit top edge, dark bottom edge
        let c = mix(BASE, [60, 70, 88], 0.55 * Math.max(0, Math.cos((x * 0.55 + y * 0.9 - 1.4) * 1.6)) ** 2);
        if (!inPoly(P, x, y - 0.035)) c = EDGE; else if (!inPoly(P, x, y + 0.035)) c = mix(c, GAP, 0.6);
        return out(c, x, y, 1.4); };
      const barrel = I((x, y) => { if (!(x > 3.88 && x < 7.9 && Math.abs(y) < 0.28)) return null; const q = round(x, y, y / 0.28);
        if (x > 7.84) q.c = mix(q.c, WEAR, 0.65); return q; });
      const rod = I((x, y) => { if (!(x > 3.88 && x < 6.3 && y > 0.29 && y < 0.49)) return null; const q = round(x, y, (y - 0.39) / 0.1);
        if (x > 6.05 && Math.sin(x * 60) > 0.3) q.c = mix(q.c, GAP, 0.5); return q; });     // knurled tip
      const sight = I((x, y) => { if (!(y < -0.26 && ((x - 7.62) / 0.2) ** 2 + ((y + 0.27) / 0.22) ** 2 < 1)) return null;
        const top = ((x - 7.62) / 0.2) ** 2 + ((y - 0.03 + 0.27) / 0.22) ** 2 >= 1; return out(top ? WEAR : mix(BASE, [52, 60, 76], 0.4), x, y, 1.3); });
      const cyl = I((x, y) => { if (x < 2.3 || x > 3.9) return null; const e = Math.min(x - 2.3, 3.9 - x), dy = y - 0.47; if (Math.abs(dy) > 0.72) return null;
        if (e < 0.035) return out(GAP, x, y, 0.5);                                           // gap between cylinder and frame
        const q = round(x, y, dy / 0.72);
        for (const o of [-0.44, 0, 0.44]) {                                                  // flutes: rounded ends, dark under the top lip, cool lit lower curve
          const fx = Math.max(0, 2.62 - x, x - 3.5), fd = Math.hypot(fx * 1.4, dy - o);
          if (fd < 0.085) { const t = (dy - o) / 0.085; q.c = fx > 0 && fd > 0.06 ? mix(q.c, GAP, 0.5) : t < -0.55 ? GAP : mix([12, 15, 20], [96, 110, 132], Math.max(0, (t + 0.55) / 1.3) ** 1.5); }
        }
        if (x > 3.83) q.c = mix(q.c, WEAR, 0.55);                                            // front edge rubbed bright
        return q; });
      const FR = [[1.05, 0.4], [1.1, -0.1], [1.3, -0.38], [1.65, -0.46], [4.05, -0.46], [4.05, 0.3], [3.95, 0.55], [3.95, 1.42], [2.4, 1.5], [2.3, 1.62], [1.4, 1.0]];
      const frame = I((x, y) => inPoly(FR, x, y) ? flat(x, y, FR) : null);
      const GS = smooth([[1.2, -0.25], [1.0, 0.2], [0.85, 0.75], [0.72, 1.3], [0.58, 1.82], [0.38, 2.32], [0.16, 2.82], [-0.02, 3.22], [-0.06, 3.46], [0.08, 3.64], [0.4, 3.76], [0.78, 3.78], [1.02, 3.66], [1.12, 3.32], [1.24, 2.82], [1.4, 2.32], [1.64, 1.98], [1.98, 1.76], [2.4, 1.5]]);
      const gstrap = I((x, y) => inPoly(GS, x, y) ? flat(x, y, GS) : null);
      const GP = smooth([[1.12, 0.8], [0.94, 1.3], [0.8, 1.84], [0.6, 2.36], [0.38, 2.86], [0.22, 3.22], [0.2, 3.44], [0.36, 3.58], [0.75, 3.66], [0.94, 3.56], [1.02, 3.3], [1.14, 2.8], [1.3, 2.3], [1.55, 1.92], [1.9, 1.72], [1.5, 1.25]]);
      const GC = smooth([[1.12, 1.25], [1.55, 1.85], [1.28, 2.35], [1.08, 2.9], [0.92, 3.3], [0.45, 3.32], [0.56, 2.84], [0.75, 2.32], [0.9, 1.78]]);
      const grip = I((x, y) => { if (!inPoly(GP, x, y)) return null;
        const u = (x * 0.966 + y * 0.259) * 22, v = (-x * 0.259 + y * 0.966) * 22, chk = inPoly(GC, x, y) && Math.abs(Math.sin(u + v) * Math.sin(u - v)) < 0.22;
        const sd = Math.hypot(x - 0.95, y - 2.45); if (sd < 0.11) return out(sd > 0.08 ? GAP : mix(BASE, EDGE, 0.5 - (y - 2.45) * 3), x, y, 1.9);   // grip screw, dark ring round it
        return { c: [0, 0, 0], rp: WALNUT, t: 0.5 + 0.1 * vn(x * 4 + off, y * 1.2) - (chk ? 0.16 : 0) - (sd < 0.16 ? 0.2 : 0), h: 1.6 + dome(x - (1.2 - 0.37 * (y - 1.5)), 0.6), sp: 0.3, sx: 20 }; });
      const HM = [[1.34, -0.3], [1.22, -0.52], [1.02, -0.68], [0.8, -0.72], [0.72, -0.62], [0.88, -0.5], [1.0, -0.3], [1.08, -0.05]];
      const hammer = I((x, y) => { if (!inPoly(HM, x, y)) return null; const q = flat(x, y, HM); if (y < -0.5 && Math.sin(x * 70) > 0.4) q.c = mix(q.c, GAP, 0.6); return q; });   // checkered spur
      const guard = I((x, y) => { const d = Math.hypot((x - 3.05) / 0.72, (y - 1.45) / 0.6), w = 0.17 / 0.62; if (!(y > 1.45 && d > 1 - w && d < 1)) return null; return round(x, y, ((d - (1 - w / 2)) / (w / 2)) * -1); });
      const TG = [[2.95, 1.45], [3.17, 1.45], [3.04, 1.8], [2.8, 2.02], [2.68, 1.95], [2.86, 1.74]];
      const trig = I((x, y) => inPoly(TG, x, y) ? flat(x, y, TG) : null);
      lay(g, -23, -14, 23, 17, [guard, trig, gstrap, frame, grip, hammer, rod, barrel, sight, cyl]);
    }
  }

  global.TFOfficeDecor = { items: ITEMS, strew, repeat: 'clip', repeatN: [3, 5], rare: [], prefer: { ashtray: { page: 0, x0: 0.7, x1: 0.82, y0: 0.24, y1: 0.38, ang: 0.6 }, lens: { page: 1, x0: 0.45, x1: 0.55, y0: 0.02, y1: 0.12, ang: 0.08 }, photo: { page: 1, x0: 0.84, x1: 0.95, y0: 0.01, y1: 0.1, ang: 0.2 }, key: { page: 0, x0: 0.76, x1: 0.92, y0: 0.54, y1: 0.64, ang: 0.3 }, revolver: { page: 2, x0: 0.55, x1: 0.95, y0: 0.03, y1: 0.25, ang: 0.3 }, pen: { page: 1, x0: 0.6, x1: 0.97, y0: 0.45, y1: 0.58, ang: 0.3 } }, areaPer: 80000, block: '.display,.hero,.keys,.console' };
})(window);
