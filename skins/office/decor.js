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
  const ITEMS = { lens: { L: 62, T: 28 }, ashtray: { L: 34, T: 34 }, photo: { L: 34, T: 28 }, pen: { L: 52, T: 8 }, key: { L: 46, T: 16 }, clip: { L: 12, T: 6 }, revolver: { L: 56, T: 30 } };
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
      // a revolver from the side: blued steel barrel with a front sight, a fluted cylinder, the frame, hammer and
      // trigger in their guard, and a walnut grip with fine checkering
      const steel = (h) => ({ c: BLUED, h, m: 'gold' });
      const barrel = (x, y) => (x > 2 && x < 28 && y > -2.6 && y < 1.4) ? steel(2.4 * Math.sqrt(Math.max(0, 1 - ((y + 0.6) / 2) ** 2)) + 1) : (x > 25.5 && x < 27.2 && y > -3.6 && y <= -2.6 ? steel(1.4) : null);
      const cyl = (x, y) => { if (x < -7 || x > 3 || y < -4.6 || y > 3.6) return null; const flute = Math.abs(((y + 4.6) % 2.4) - 1.2) < 0.45 && x > -5.5 && x < 1.5; return steel(3.2 * Math.sqrt(Math.max(0, 1 - ((y + 0.5) / 4.3) ** 2)) + 1 - (flute ? 0.9 : 0)); };
      const FR = [[-12, -4.2], [-7, -4.2], [-7, 3.6], [-1, 3.6], [-1, 4.8], [-9, 5.6], [-12, 5]];
      const frame = (x, y) => inPoly(FR, x, y) ? steel(2.2) : null;
      const hammer = (x, y) => inPoly([[-12, -4], [-14.5, -6.8], [-13.4, -7.2], [-10.5, -4.2]], x, y) ? steel(2) : null;
      const guard = (x, y) => { const d = Math.hypot(x + 5.5, (y - 5) * 1.1); return d > 3 && d < 3.9 && y > 4.4 ? steel(1.8) : null; };
      const trig = (x, y) => inPoly([[-5.4, 4.6], [-4.4, 4.6], [-5.6, 8], [-6.2, 7.6]], x, y) ? steel(1.6) : null;
      const GP = [[-12, 4.6], [-8.6, 5.4], [-12.6, 14.2], [-17.6, 14.6], [-17.4, 12.4], [-14.6, 6]];
      const grip = (x, y) => { if (!inPoly(GP, x, y)) return null; const chk = Math.abs(Math.sin((x + y) * 3.1) * Math.sin((x - y) * 3.1)) < 0.25 && inPoly([[-12.4, 6.4], [-10.4, 6.8], [-13.4, 12.8], [-16, 13], [-15.8, 11.4]], x, y);
        return { c: [0, 0, 0], rp: WALNUT, t: 0.5 + 0.08 * vn(x * 0.8 + off, y * 0.3) - (chk ? 0.15 : 0), h: 2 + 0.6 * Math.sin((x + 15) * 0.6), sp: 0.3, sx: 20 }; };
      lay(g, -20, -9, 30, 16, [guard, trig, grip, frame, hammer, barrel, cyl]);
    }
  }

  global.TFOfficeDecor = { items: ITEMS, strew, repeat: 'clip', repeatN: [3, 5], rare: [], prefer: { ashtray: { page: 0, x0: 0.7, x1: 0.82, y0: 0.24, y1: 0.38, ang: 0.6 }, lens: { page: 1, x0: 0.45, x1: 0.55, y0: 0.02, y1: 0.12, ang: 0.08 }, photo: { page: 1, x0: 0.84, x1: 0.95, y0: 0.01, y1: 0.1, ang: 0.2 }, key: { page: 0, x0: 0.76, x1: 0.92, y0: 0.54, y1: 0.64, ang: 0.3 }, revolver: { page: 2, x0: 0.55, x1: 0.95, y0: 0.03, y1: 0.25, ang: 0.3 }, pen: { page: 1, x0: 0.6, x1: 0.97, y0: 0.45, y1: 0.58, ang: 0.3 } }, areaPer: 80000, block: '.display,.hero,.keys,.console' };
})(window);
