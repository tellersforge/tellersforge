/* Star Liner page decor (a galactic empire's warship bridge: grey steel, matte black consoles, incandescent lamps).
 * Things left lying on the consoles by the crew, each drawn from the view that reads at a glance: a handheld data
 * tablet with a lit amber screen (lines only, no lettering), a steel mug of hot drink seen from above, a data chip
 * with gold contacts, a handheld communicator with a stub antenna, a silver stylus (each once, random page); loose
 * hex nuts several times; a sidearm only about a quarter of the time. All shapes invented (mood reference only).
 * Painted per pixel by skins/lib/decor.js (TFDecor.layers): every curved part has its own height field, lit from
 * the top left, with tight contact shadows.
 */
(function (global) {
  'use strict';
  const ITEMS = { pad: { L: 40, T: 28 }, mug: { L: 30, T: 22 }, chip: { L: 16, T: 11 }, comm: { L: 34, T: 12 }, stylus: { L: 36, T: 4 }, nut: { L: 6, T: 6 }, pistol: { L: 44, T: 24 } };
  const SIZE = { pad: 1.5, mug: 1.8, chip: 2.3, comm: 1.8, stylus: 1.8, nut: 2.6, pistol: 1.7 };
  for (const k in ITEMS) { ITEMS[k].L *= SIZE[k] || 1; ITEMS[k].T *= SIZE[k] || 1; }
  const lay = (...a) => global.TFDecor.layers(...a);
  const hs = (i, j) => { let q = Math.imul(i * 374761393 + j * 668265263 + 977, 1274126177); q ^= q >>> 13; q = Math.imul(q, 1103515245); return ((q ^ (q >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy); return (hs(i, j) * (1 - ux) + hs(i + 1, j) * ux) * (1 - uy) + (hs(i, j + 1) * (1 - ux) + hs(i + 1, j + 1) * ux) * uy; };
  const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const rbox = (x, y, w, h, r) => { const ex = Math.max(0, Math.abs(x) - (w - r)), ey = Math.max(0, Math.abs(y) - (h - r)); return r - Math.hypot(ex, ey); };   // > 0 inside, distance to the edge
  const STEEL = [196, 202, 210], GUN = [118, 124, 134];
  const PLAST = [[60, 62, 66], [110, 114, 120], [160, 164, 170], [196, 200, 206], [232, 236, 240]];
  const DARK = [[22, 24, 28], [44, 47, 53], [70, 74, 82], [104, 110, 120], [160, 166, 176]];
  const AMBER = [[40, 16, 0], [120, 52, 4], [214, 120, 20], [255, 186, 70], [255, 236, 180]];
  const DRINK = [[16, 8, 4], [36, 18, 8], [58, 32, 16], [96, 60, 32], [170, 130, 90]];

  function strew(g, kind, r) { const s = SIZE[kind] || 1; g.save(); g.scale(s, s); paint(g, kind, r); g.restore(); }
  const bevel = (d, w) => Math.min(1, d / w);                         // 0 at the edge rising to 1 a little way in

  function paint(g, kind, r) {
    const off = r() * 300;
    if (kind === 'pad') {
      // a handheld data tablet: pale grey moulded casing with rounded corners and a soft bevel, a recessed amber
      // screen glowing with rows of data bars (lines only), three small keys below it
      const casing = (x, y) => { const d = rbox(x, y, 19, 13, 3); if (d < 0) return null; return { c: [0, 0, 0], rp: PLAST, t: 0.62 + 0.06 * (vn(x * 0.5 + off, y * 0.5) - 0.5), h: 2 * bevel(d, 1.6), sp: 0.25, sx: 16 }; };
      const screen = (x, y) => { const d = rbox(x + 2, y + 1.5, 13.5, 9, 0.8); if (d < 0) return null;
        const row = Math.floor((y + 9) / 2.2), len = 6 + 18 * hs(row, Math.floor(off)), bar = ((y + 9) % 2.2) < 1.1 && x + 13.5 < len && row > 0 && row < 8;
        const glow = 0.35 + 0.1 * (1 - Math.abs(y) / 9) + (bar ? 0.35 : 0) + (row === 0 && x + 13.5 < 27 && (y + 9) % 2.2 < 1.4 ? 0.25 : 0);
        return { c: [0, 0, 0], rp: AMBER, t: Math.min(1, glow) * (d < 0.5 ? 0.5 : 1), h: 1.2, sp: 0.6, sx: 40 }; };
      const keys = (x, y) => { for (const kx of [-8, 0, 8]) { const d = rbox(x - kx - 2, y - 10.4, 2.6, 1.2, 1.1); if (d > 0) return { c: [0, 0, 0], rp: DARK, t: 0.5, h: 2.2 + 0.6 * bevel(d, 0.6), sp: 0.3, sx: 20 }; } return null; };
      lay(g, -21, -15, 21, 15, [casing, screen, keys]);
    } else if (kind === 'mug') {
      // a brushed steel mug seen from straight above: the rolled rim catching the light, dark hot drink inside with a
      // soft highlight, and the handle off to one side
      const R = 9;
      const handle = (x, y) => { const d = Math.hypot((x - 11) / 4.6, y / 3.2); return d < 1 && d > 0.55 && x > 8 ? { c: STEEL, h: 1.6, m: 'gold' } : null; };
      const cup = (x, y) => { const d = Math.hypot(x, y); if (d > R) return null; if (d > R - 1.6) return { c: STEEL, h: 2 + 1.2 * Math.sqrt(Math.max(0, 1 - ((d - (R - 0.8)) / 0.8) ** 2)), m: 'gold' };
        const hl = Math.exp(-(((x + 2.6) ** 2 + (y + 2.6) ** 2) / 6));
        return { c: [0, 0, 0], rp: DRINK, t: 0.3 + 0.12 * (vn(x * 0.4 + off, y * 0.4) - 0.5) + 0.45 * hl - (d > R - 2.6 ? 0.15 : 0), h: 1, sp: 0.8, sx: 60 }; };
      lay(g, -11, -11, 17, 11, [handle, cup]);
    } else if (kind === 'chip') {
      // a data chip: a thin white card with a row of gold contacts at one end and a small dark window
      const card = (x, y) => { const d = rbox(x, y, 7.5, 5, 1); if (d < 0) return null; let c = [226, 230, 234], m = 'matte';
        if (x > 3.4 && x < 6.6 && Math.abs(y) < 3.6 && ((y + 3.6) % 1.2) < 0.75) { c = [255, 206, 120]; m = 'gold'; }
        else if (rbox(x + 2, y, 3, 2.4, 0.5) > 0) c = [40, 44, 52];
        return { c, h: 0.7 + 0.3 * bevel(d, 0.5), m, sp: 0.2, sx: 16 }; };
      lay(g, -8.5, -6, 8.5, 6, [card]);
    } else if (kind === 'comm') {
      // a handheld communicator: a slim dark casing with a ribbed grip, a silver speaker grille and a small red lamp,
      // and a short stub antenna at one end
      const body = (x, y) => { const d = rbox(x, y, 13, 4.4, 2.2); if (d < 0) return null; const rib = x < -2 && x > -11 && Math.sin(x * 2.4) > 0.3;
        return { c: [0, 0, 0], rp: DARK, t: 0.45 - (rib ? 0.15 : 0) + (y < -2.8 ? 0.15 : 0), h: 2.2 * bevel(d, 1.8) - (rib ? 0.3 : 0), sp: 0.35, sx: 20 }; };
      const grille = (x, y) => { const d = rbox(x - 6.5, y, 3.6, 2.8, 1); if (d < 0) return null; const hole = Math.hypot(((x - 6.5) % 1.2 + 1.2) % 1.2 - 0.6, ((y + 2.8) % 1.2) - 0.6) < 0.32;
        return { c: hole ? [20, 22, 26] : STEEL, h: 2.4 - (hole ? 0.4 : 0), m: hole ? 'matte' : 'gold' }; };
      const lamp = (x, y) => Math.hypot(x - 1.2, y + 2) < 0.8 ? { c: [255, 60, 40], h: 2.8, m: 'raw' } : null;
      const ant = (x, y) => (x > 12 && x < 17 && Math.abs(y + 1.6) < 0.9 - (x - 12) * 0.06) ? { c: STEEL, h: 1.2 * Math.sqrt(Math.max(0, 1 - ((y + 1.6) / 0.9) ** 2)), m: 'gold' } : null;
      lay(g, -14, -6, 18, 6, [ant, body, grille, lamp]);
    } else if (kind === 'stylus') {
      // a silver stylus: a slim polished rod with a dark rubber tip and a clip
      const rod = (x, y) => { if (x < -17 || x > 17) return null; const w = x > 13 ? 1.1 * (17 - x) / 4 + 0.15 : 1.1; if (Math.abs(y) > w) return null; const tip = x > 14.5;
        return { c: tip ? [30, 32, 36] : STEEL, h: 1.2 * Math.sqrt(Math.max(0, 1 - (y / w) ** 2)) + 0.3, m: tip ? 'matte' : 'gold' }; };
      const clip = (x, y) => (x > -14 && x < -5 && y > -2 && y < -0.9) ? { c: STEEL, h: 1.9, m: 'gold' } : null;
      lay(g, -18, -3, 18, 2.5, [rod, clip]);
    } else if (kind === 'nut') {
      // a loose steel hex nut seen from above: six flats, chamfered, the threaded hole dark in the middle
      const a0 = r() * 6.28;
      const nut = (x, y) => { const a = Math.atan2(y, x) + a0, rr = Math.hypot(x, y), hexR = 2.6 / Math.cos(((a % (Math.PI / 3)) + Math.PI / 3) % (Math.PI / 3) - Math.PI / 6); if (rr > hexR) return null;
        if (rr < 1.15) return rr > 0.9 ? { c: [60, 64, 70], h: 0.6, m: 'matte' } : null;
        const ch = Math.min(1, (Math.min(hexR, 2.7) - rr) / 0.6); return { c: STEEL, h: 1 + 0.6 * ch, m: 'gold' }; };
      lay(g, -3.2, -3.2, 3.2, 3.2, [nut]);
    } else if (kind === 'pistol') {
      // a sidearm from the side: a boxy gunmetal body with cooling vents along the top, a stubby emitter at the muzzle,
      // a dark ribbed grip raked back, a trigger in its guard (an invented design, not any film prop)
      const BD = [[-14, -7], [16, -7], [16, -1], [6, -1], [4, 2], [-12, 2], [-15, -2]];
      const inP = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
      const body = (x, y) => { if (!inP(BD, x, y)) return null; const vent = y > -6.2 && y < -4.4 && x > -8 && x < 10 && ((x + 8) % 2.2) < 1;
        return { c: vent ? [24, 26, 30] : mix(GUN, [120, 126, 134], y < -6.2 ? 0.6 : 0), h: vent ? 1 : 2, m: vent ? 'matte' : 'gold' }; };
      const muzzle = (x, y) => (x >= 16 && x < 21 && Math.abs(y + 4) < 2 - (x > 20 ? 0.6 : 0)) ? { c: mix(GUN, STEEL, 0.4), h: 1.6 * Math.sqrt(Math.max(0, 1 - ((y + 4) / 2) ** 2)) + 0.4, m: 'gold' } : null;
      const GP = [[-12, 1], [-4, 1], [-7, 13], [-14, 13], [-15, 11]];
      const grip = (x, y) => { if (!inP(GP, x, y)) return null; const rib = Math.sin((y * 0.97 + x * 0.24) * 2.6) > 0.5; return { c: [0, 0, 0], rp: DARK, t: 0.35 - (rib ? 0.12 : 0), h: 1.8 - (rib ? 0.3 : 0), sp: 0.2, sx: 12 }; };
      const guard = (x, y) => { const d = Math.hypot((x - 0.5) / 4, (y - 2) / 4); return y > 2 && d < 1 && d > 0.72 ? { c: GUN, h: 1.2, m: 'gold' } : null; };
      const trig = (x, y) => (x > -1.2 && x < 0.4 && y > 1.8 && y < 4.6 - (x + 1.2) * 0.5) ? { c: GUN, h: 1.1, m: 'gold' } : null;
      lay(g, -17, -9, 23, 15, [guard, trig, grip, body, muzzle]);
    }
  }

  global.TFStarDecor = { items: ITEMS, strew, repeat: 'nut', repeatN: [3, 5], rare: [], prefer: { mug: { page: 0, x0: 0.7, x1: 0.8, y0: 0.22, y1: 0.28, ang: 0.3 }, pad: { page: 1, x0: 0.55, x1: 0.8, y0: 0.028, y1: 0.036, ang: 0.05 }, pistol: { page: 1, x0: 0.76, x1: 0.84, y0: 0.5, y1: 0.52, ang: 0.2 }, comm: { page: 2, x0: 0.74, x1: 0.82, y0: 0.585, y1: 0.6, ang: 0.15 }, chip: { page: 2, x0: 0.78, x1: 0.88, y0: 0.18, y1: 0.23, ang: 0.4 }, stylus: { page: 0, x0: 0.78, x1: 0.82, y0: 0.088, y1: 0.098, ang: 0.08 } }, areaPer: 30000, block: '.display,.hero,.keys,.console,.deco' };
})(window);
