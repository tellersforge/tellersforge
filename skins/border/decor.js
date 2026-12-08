/* Border Town page decor (a sun-baked southwest border town, 1870s: the saloon, the jail, the trail).
 * Things left lying on the handbills, each drawn from the view that reads at a glance: a worn iron horseshoe with its
 * nail holes, a six-pointed lawman's star of nickel silver with ball tips (no lettering), a harmonica, an ace of
 * spades from a saloon deck (the pip only, no letters) (each once, random page); loaded revolver cartridges several
 * times; a single-action revolver only about a quarter of the time, its outline traced from Danny's 19th-century
 * reference photo (blued barrel and cylinder, case-hardened frame, walnut grip).
 * Painted per pixel by skins/lib/decor.js (TFDecor.layers): every curved part has its own height field, lit from
 * the top left, with tight contact shadows.
 */
(function (global) {
  'use strict';
  const ITEMS = { shoe: { L: 30, T: 30 }, star: { L: 26, T: 26 }, harp: { L: 32, T: 12 }, card: { L: 18, T: 24 }, round: { L: 18, T: 6 }, revolver: { L: 56, T: 30 } };
  const SIZE = { shoe: 1.4, star: 1.35, harp: 1.4, card: 1.45, round: 1.3, revolver: 1.45 };
  for (const k in ITEMS) { ITEMS[k].L *= SIZE[k] || 1; ITEMS[k].T *= SIZE[k] || 1; }
  const lay = (...a) => global.TFDecor.layers(...a);
  const hs = (i, j) => { let q = Math.imul(i * 374761393 + j * 668265263 + 977, 1274126177); q ^= q >>> 13; q = Math.imul(q, 1103515245); return ((q ^ (q >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy); return (hs(i, j) * (1 - ux) + hs(i + 1, j) * ux) * (1 - uy) + (hs(i, j + 1) * (1 - ux) + hs(i + 1, j + 1) * ux) * uy; };
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const inPoly = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
  const cyl = (v) => Math.sqrt(Math.max(0, 1 - v * v));
  const IRON = [[22, 20, 20], [44, 40, 38], [70, 64, 60], [104, 98, 92], [156, 150, 144]];
  const RUST = [118, 62, 30];
  const WALNUT = [[40, 22, 12], [72, 42, 22], [106, 66, 36], [140, 96, 58], [180, 140, 100]];
  const WOOD = [[70, 44, 22], [110, 72, 40], [150, 106, 64], [186, 142, 96], [222, 190, 146]];
  const NICKEL = [206, 208, 210], BRASS = [214, 170, 92], LEAD = [[52, 54, 58], [84, 86, 92], [118, 120, 126], [150, 152, 158], [200, 202, 206]];

  function strew(g, kind, r) { const s = SIZE[kind] || 1; g.save(); g.scale(s, s); paint(g, kind, r); g.restore(); }

  function paint(g, kind, r) {
    const off = r() * 300;
    if (kind === 'shoe') {
      // a worn iron horseshoe, toe up: a broad band with a fuller groove along it, three nail holes in the groove on
      // each branch, heels running down; the ground face worn smooth, a little rust bloom
      const shoe = (x, y) => { const d = Math.hypot(x, y), a = Math.atan2(x, -y);     // a = 0 at the toe
        let inBand, u, along;
        if (y < 3) { inBand = d > 7.2 && d < 12.6 + (Math.abs(a) < 0.6 ? 0.4 : 0); u = (d - 9.9) / 2.7; along = a; }
        else { const ax = Math.abs(x); inBand = ax > 7.2 - (y - 3) * 0.05 && ax < 12.6 - (y - 3) * 0.18 && y < 13; u = (ax - 9.9 + (y - 3) * 0.1) / 2.6; along = Math.sign(x) * (Math.PI / 2 + (y - 3) / 10); }
        if (!inBand) return null;
        const groove = Math.abs(u) < 0.2 && Math.abs(along) > 0.35;
        let hole = false; for (const t of [0.75, 1.2, 1.65]) for (const sg of [-1, 1]) { const hx = sg * 9.9 * Math.sin(t), hy = -9.9 * Math.cos(t); if (Math.hypot(x - hx, y - hy) < 0.75) hole = true; }
        if (hole) return { c: [0, 0, 0], rp: IRON, t: 0.05, h: 0.3, sp: 0, sx: 4 };
        const rn = vn(x * 0.45 + off, y * 0.45) * 0.7 + vn(x * 1.6 + off, y * 1.6) * 0.3, rust = rn > 0.7;
        const q = { c: [0, 0, 0], rp: IRON, t: 0.46 + 0.1 * (vn(x * 1.4 + off, y * 1.4) - 0.5) - (groove ? 0.2 : 0), h: 1.8 * cyl(u * 0.9) - (groove ? 0.5 : 0), sp: 0.3, sx: 18 };
        if (rust) { q.rp = null; q.c = mix([70, 64, 60], mix(RUST, [86, 46, 24], vn(x * 3, y * 3)), Math.min(1, (rn - 0.7) * 8) * 0.8); q.m = 'matte'; delete q.sp; }
        return q; };
      lay(g, -14, -14, 14, 15, [shoe]);
    } else if (kind === 'star') {
      // a lawman's six-pointed star cut from nickel silver, a ball at each point, a raised rim stamped round the edge and
      // a plain domed centre (no lettering); polished on the high points
      const R = 10, rr = R / Math.sqrt(3), SP = [];
      for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6 - Math.PI / 2, q = k % 2 ? rr : R; SP.push([q * Math.cos(a), q * Math.sin(a)]); }
      const star = (x, y) => { const d = Math.hypot(x, y);
        for (let k = 0; k < 6; k++) { const pa = k * Math.PI / 3 - Math.PI / 2, px = (R + 0.4) * Math.cos(pa), py = (R + 0.4) * Math.sin(pa), bd = Math.hypot(x - px, y - py);
          if (bd < 1.7) return { c: NICKEL, h: 2.3 + 1.2 * cyl(bd / 1.7), m: 'gold' }; }
        if (!inPoly(SP, x, y)) return null;
        let edge = 9; for (let i = 0; i < 12; i++) { const [ax, ay] = SP[i], [bx, by] = SP[(i + 1) % 12], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))); edge = Math.min(edge, Math.hypot(x - ax - dx * t, y - ay - dy * t)); }
        const dome = d < 3.4, bead = edge > 0.7 && edge < 1.1;
        return { c: NICKEL.map(c => c * 0.92), h: dome ? 2.6 + 1.3 * cyl(d / 3.4) : 2 + Math.min(0.5, edge * 0.6) - (bead ? 0.3 : 0) - (Math.abs(d - 3.9) < 0.35 ? 0.4 : 0), m: 'gold' }; };
      lay(g, -13, -13, 13, 13, [star]);
    } else if (kind === 'harp') {
      // a harmonica lying flat: a nickel cover plate with rolled ends and a broad soft sheen, and along its front edge the
      // pearwood comb showing its row of ten square holes
      const cover = (x, y) => { const ex = Math.max(0, Math.abs(x) - 12.5), d = Math.hypot(ex, Math.max(0, Math.abs(y + 1.2) - 2.6)); if (d > 1.6) return null;
        return { c: NICKEL.map(c => c * (0.86 + 0.08 * Math.exp(-((x + 5) ** 2) / 60))), h: 2.4 + 1.2 * cyl(d / 1.6) - (Math.abs(y + 1.2) < 0.25 && Math.abs(x) < 11 ? 0.2 : 0), m: 'gold' }; };
      const comb = (x, y) => { if (Math.abs(x) > 13.2 || y < 2.6 || y > 5.2) return null; const k = (x + 12.5) / 2.5, hole = x > -12.5 && x < 12.5 && Math.abs(k - Math.floor(k) - 0.5) < 0.28 && y > 3.1 && y < 4.7;
        if (hole) return { c: [24, 16, 10], h: 0.6, m: 'matte' };
        return { c: [0, 0, 0], rp: WOOD, t: 0.5 + 0.08 * (vn(x * 0.6 + off, y * 4) - 0.5), h: 1.6, sp: 0.1, sx: 10 }; };
      lay(g, -16, -7, 16, 7, [comb, cover]);
    } else if (kind === 'card') {
      // the ace of spades from a well-used saloon deck: cream pasteboard with rounded corners, soft grime toward the
      // edges, one large black spade in the middle (no letters)
      const card = (x, y) => { const ex = Math.max(0, Math.abs(x) - 5.6), ey = Math.max(0, Math.abs(y) - 8.6), d = Math.hypot(ex, ey); if (d > 1.4) return null;
        const u = x / 3.1, v = -(y + 0.4) / 3.1;                                      // spade = an upside-down heart, plus a flared stem
        const heart = Math.pow(u * u + v * v - 1, 3) - u * u * Math.pow(-v, 3) < 0, stem = y > 1.2 && y < 4.6 && Math.abs(x) < 0.35 + ((y - 1.2) / 3.4) ** 2 * 1.5;
        if (heart || stem) return { c: [26, 24, 22], h: 1.25, m: 'matte' };
        const grime = Math.max(0, 1 - Math.min(7 - Math.abs(x), 10 - Math.abs(y)) / 3) * 0.12 + 0.05 * vn(x * 0.8 + off, y * 0.8);
        return { c: mix([236, 226, 200], [150, 128, 96], grime), h: 1.2, m: 'matte' }; };
      lay(g, -8, -11, 8, 11, [card]);
    } else if (kind === 'round') {
      // one loaded revolver cartridge lying on its side: a brass case with a rim at the head, and a round-nosed lead
      // bullet seated in the mouth
      g.rotate(r() * Math.PI * 2);
      const body = (x, y) => { if (x < -6.2 || x > 3.6) return null; const rim = x < -5.4, R = rim ? 2.75 : 2.35; if (Math.abs(y) > R) return null;
        return { c: BRASS.map(c => c * (rim ? 0.9 : 1) * (x > 3.1 ? 0.85 : 1)), h: 2.4 * cyl(y / R), m: 'gold' }; };
      const bullet = (x, y) => { if (x < 3.6 || x > 8.4) return null; const R = 2.2 * Math.sqrt(Math.max(0, 1 - ((x - 4.2) / 4.2) ** 2 * (x > 4.2 ? 1 : 0))); if (Math.abs(y) > R) return null;
        return { c: [0, 0, 0], rp: LEAD, t: 0.5 + 0.06 * (vn(x * 2 + off, y * 2) - 0.5), h: 2.2 * cyl(y / Math.max(0.3, R)), sp: 0.2, sx: 12 }; };
      lay(g, -7, -3.5, 9, 3.5, [body, bullet]);
    } else if (kind === 'revolver') {
      // a single-action revolver from the side, its outline traced from Danny's 19th-century reference photo (facing
      // right; coordinates below are photo pixels on a 1034-wide copy). Blued barrel, ejector housing and cylinder
      // painted per Danny's blued-steel method (narrow cool specular strip in the upper third, dark core right below,
      // faint bounce at the bottom, lathe-polish noise, holster wear at the muzzle and the cylinder's front edge);
      // the frame and hammer case-hardened (mottled blue, purple, straw and grey); a smooth walnut grip.
      const K = 0.056, I = (fn) => (x, y) => fn(510 + x / K, 370 + y / K);
      const BASE = [28, 34, 43], EDGE = [142, 155, 174], WEAR = [184, 192, 204], GAP = [7, 8, 10];
      const RAMP = [[-1, [70, 80, 98]], [-0.8, [40, 48, 60]], [-0.58, [44, 52, 66]], [-0.5, [220, 230, 242]], [-0.4, [64, 74, 92]], [-0.22, [28, 34, 43]], [0.1, [11, 14, 18]], [0.55, [22, 27, 35]], [0.84, [50, 58, 72]], [1, [22, 26, 32]]];
      const ramp = (v) => { for (let k = 1; k < RAMP.length; k++) if (v <= RAMP[k][0]) { const [a0, c0] = RAMP[k - 1], [a1, c1] = RAMP[k]; return mix(c0, c1, Math.min(1, Math.max(0, (v - a0) / (a1 - a0)))); } return RAMP[RAMP.length - 1][1]; };
      const polish = (x, y) => (vn(x * 0.02 + off, y * 0.5) - 0.5) * 12 + (hs(Math.round(x * 0.4), Math.round(y * 0.8)) - 0.5) * 5;
      const out = (c, x, y, h) => { const p = polish(x, y); return { c: [c[0] + p, c[1] + p, c[2] + p * 1.1], h: h || 1, m: 'raw' }; };
      const round = (x, y, v) => out(ramp(v), x, y, 2);
      const CH = [[46, 62, 112], [88, 62, 100], [150, 122, 74], [118, 122, 132], [70, 84, 120], [104, 76, 52]];
      const caseHard = (x, y) => { const n = vn(x * 0.012 + off, y * 0.016) * 0.8 + vn(x * 0.04 + off + 50, y * 0.04) * 0.2, t = Math.min(0.999, Math.max(0, n * 1.3 - 0.15)) * (CH.length - 1), k = Math.floor(t);
        return mix(mix(CH[k], CH[Math.min(CH.length - 1, k + 1)], t - k), [60, 66, 80], 0.35).map(c => c * 0.66); };
      const flat = (x, y, P) => { let c = caseHard(x, y); c = mix(c, [150, 156, 170], 0.25 * Math.max(0, Math.cos(((x - 300) * 0.006 + y * 0.008) * 2.4)) ** 2);
        if (!inPoly(P, x, y - 3)) c = mix(c, EDGE, 0.7); else if (!inPoly(P, x, y + 3)) c = mix(c, GAP, 0.6); return out(c, x, y, 1.4); };
      const barrel = I((x, y) => { if (!(x > 598 && x < 985 && y > 152 && y < 199)) return null; const q = round(x, y, (y - 175.5) / 23.5); if (x > 974) q.c = mix(q.c, WEAR, 0.6); return q; });
      const house = I((x, y) => { if (!(x > 598 && x < 952 && y >= 198 && y < 242)) return null; const q = round(x, y, (y - 220) / 22); if (y < 200) q.c = mix(q.c, GAP, 0.7); return q; });
      const rod = I((x, y) => { if (!(x >= 952 && x < 984 && y > 212 && y < 240)) return null; return round(x, y, (y - 226) / 14); });
      const SG = [[893, 153], [897, 128], [930, 124], [945, 135], [945, 153]];
      const sight = I((x, y) => inPoly(SG, x, y) ? out(y < 130 ? WEAR : mix(BASE, [52, 60, 76], 0.4), x, y, 1.3) : null);
      const cylinder = I((x, y) => { if (x < 400 || x > 553) return null; const dy = y - 231; if (Math.abs(dy) > 73) return null; const e = Math.min(x - 400, 553 - x);
        if (e < 3) return out(GAP, x, y, 0.5);
        const q = round(x, y, dy / 73);
        for (const o of [-46, 6, 58]) { const fx = Math.max(0, 425 - x, x - 528), fd = Math.hypot(fx * 1.4, dy - o);
          if (fd < 15) { const t = (dy - o) / 15; q.c = fx > 0 && fd > 11 ? mix(q.c, GAP, 0.5) : t < -0.55 ? GAP : mix([12, 15, 20], [96, 110, 132], Math.max(0, (t + 0.55) / 1.3) ** 1.5); } }
        if (x > 545) q.c = mix(q.c, WEAR, 0.5);
        return q; });
      const FR = [[375, 140], [612, 142], [614, 250], [600, 302], [560, 302], [556, 345], [470, 356], [330, 402], [318, 330], [318, 262], [330, 220], [346, 184], [372, 150]];
      const frame = I((x, y) => inPoly(FR, x, y) ? flat(x, y, FR) : null);
      const HM = [[255, 145], [262, 139], [284, 149], [307, 164], [332, 180], [342, 202], [337, 240], [322, 240], [318, 206], [300, 181], [278, 161], [259, 151]];
      const hammer = I((x, y) => { if (!inPoly(HM, x, y)) return null; const q = flat(x, y, HM); if (x < 290 && Math.sin((x + y) * 0.9) > 0.5) q.c = mix(q.c, GAP, 0.5); return q; });   // checkered spur
      const guard = I((x, y) => { const d = Math.hypot((x - 405) / 66, (y - 398) / 62), w = 10 / 62; if (!(y > 372 && d > 1 - w && d < 1)) return null; return round(x, y, -((d - (1 - w / 2)) / (w / 2))); });
      const TG = [[378, 370], [393, 370], [399, 395], [409, 420], [416, 441], [406, 439], [392, 416], [382, 392]];
      const trig = I((x, y) => inPoly(TG, x, y) ? flat(x, y, TG) : null);
      const GP = [[318, 305], [260, 306], [200, 320], [160, 350], [125, 400], [95, 460], [65, 520], [42, 572], [36, 590], [130, 595], [236, 598], [240, 560], [248, 500], [262, 450], [290, 420], [326, 403], [320, 360]];
      const grip = I((x, y) => { if (!inPoly(GP, x, y)) return null; const cx = 200 - (y - 320) * 0.5;
        if (y > 588) return out(mix(BASE, EDGE, 0.2), x, y, 1.6);                                                     // butt strap edge
        return { c: [0, 0, 0], rp: WALNUT, t: 0.5 + 0.12 * (vn(x * 0.03 + off, y * 0.012) - 0.5) + 0.12 * (Math.sin((x + y * 0.5) * 0.09 + 6 * vn(x * 0.01, y * 0.01)) * 0.5), h: 1.6 + 2.2 * cyl((x - cx) / 120), sp: 0.35, sx: 22 }; });
      lay(g, -28, -15, 28, 13.5, [guard, trig, grip, frame, hammer, house, rod, barrel, sight, cylinder]);
    }
  }

  global.TFBorderDecor = { items: ITEMS, strew, repeat: 'round', repeatN: [3, 5], rare: ['revolver'], prefer: { revolver: { page: 1, x0: 0.74, x1: 0.88, y0: 0.29, y1: 0.36, ang: 0.15 } }, areaPer: 80000, block: '.display,.hero,.keys,.console' };
})(window);
