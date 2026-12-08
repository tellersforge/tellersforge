/* Captain's Cabin page decor (a pirate captain's cabin, tropical seas).
 * Things left lying on the sea charts, each drawn from the view that reads
 * at a glance (Danny: only things a player recognises): a brass spyglass on
 * its side, a brass pocket compass from above, a dark green rum bottle lying
 * on its side, a scallop shell, a loose string of pearls, an iron chest key
 * (each once, random page); gold doubloons and silver pieces of eight
 * several times (flat coins, each its own turn); a flintlock pistol only
 * about a quarter of the time. Drawn by skins/lib/decor.js (TFDecor.dress).
 */
(function (global) {
  'use strict';
  const ITEMS = { spyglass: { L: 112, T: 18 }, compass: { L: 34, T: 34 }, rum: { L: 74, T: 42 }, shell: { L: 30, T: 30 }, pearls: { L: 50, T: 30 }, key: { L: 50, T: 18 }, coin: { L: 18, T: 18 }, pistol: { L: 96, T: 30 } };
  const SIZE = { spyglass: 1.6, compass: 1.6, rum: 1.6, shell: 1.6, pearls: 1.5, key: 1.5, coin: 1.5, pistol: 1.5 };
  for (const k in ITEMS) { ITEMS[k].L *= SIZE[k] || 1; ITEMS[k].T *= SIZE[k] || 1; }
  // ---------------------------------------------------------------------
  // POLISHED BRASS CYLINDER: the Patriot UI casing method (as for the
  // Wildlands cartridge cases; Danny 2026-12-08: use it for the spyglass).
  // A turned profile [x0, x1, r0, r1, kind]; polished brass drawn as
  // reflection bands along the length from a fitted environment map, lit by
  // a light at infinity (upper left) for the item's own angle on the page;
  // drawn tarnished, then polished again through rubbed-clean patches; short
  // scratches as a light line with a dark twin; a dark outline. 'leather'
  // sections take the same lighting but matte and dark.
  // ---------------------------------------------------------------------
  const SPY = [[-57, -55, 3.8, 3.8, 'ring'], [-55, -40, 3.2, 3.2, 'tube'], [-40, -37, 4.8, 4.8, 'ring'], [-37, -14, 4.2, 4.2, 'tube'], [-14, -11, 5.8, 5.8, 'ring'],
    [-11, 18, 5.2, 5.2, 'tube'], [18, 22, 7.6, 7.6, 'ring'], [22, 48, 7, 7, 'leather'], [48, 50, 7.6, 7.6, 'ring'], [50, 53, 7.6, 8.2, 'ring'], [53, 57, 8.2, 8.2, 'ring']];
  const TINT = { tube: [279, 244, 180], ring: [262, 224, 168], leather: [120, 80, 52] }, GAIN = { tube: 1, ring: 0.88, leather: 0.62 };
  const TARNISH_K = 0.5, MATTE_PHOTO = 0.4, ENV_BASE = 0.611, NSAMP = 25;
  const ENV = [[-0.66, 0.21, 0.25], [0.716, 0.426, -0.802], [0.361, 0.618, 0.761], [-1.95, 0.501, 0.311]].map(([o, w, s]) => [o, w / (1 + 1.8 * MATTE_PHOTO), s]);
  const SUN = (() => { const v = [-0.5, -0.62, 0.9], m = Math.hypot(...v); return v.map(c => c / m); })();
  function brassCyl(g, SEC, r, sc) {
    const RM = Math.max(...SEC.map(q => Math.max(q[2], q[3]))) + 0.5, X0 = SEC[0][0], X1 = SEC[SEC.length - 1][1];
    const T = g.getTransform(), a = -Math.atan2(T.b, T.a), m0 = 0.2 + 0.2 * r();
    const L = [SUN[0] * Math.cos(a) - SUN[1] * Math.sin(a), SUN[0] * Math.sin(a) + SUN[1] * Math.cos(a), SUN[2]];
    const phiL = Math.atan2(L[1], L[2]), along = 1 - 0.45 * L[0] * L[0], gs = (x, w) => Math.exp(-(x * x) / (2 * w * w));
    const grad = (sec, rr, mBase) => {
      const [x0, x1, r0, r1, kind] = sec, slope = (r1 - r0) / (x1 - x0), tint = TINT[kind], lea = kind === 'leather';
      const matte = lea ? 1 : Math.min(1, TARNISH_K * mBase), wk = 1 + 1.8 * matte * (lea ? 2 : 1), gk = GAIN[kind] * (1 - 0.15 * (matte - TARNISH_K * MATTE_PHOTO));
      const tilt = Math.atan(-slope), turn = 1 + 0.9 * Math.sin(tilt) * Math.sign(L[0]) * Math.min(1, Math.abs(L[0]) * 2.2);
      const q = g.createLinearGradient(0, -RM, 0, RM);
      for (let j = 0; j < NSAMP; j++) {
        const yv = (2 * RM * j / (NSAMP - 1) - RM) / rr, th = Math.asin(Math.max(-0.999, Math.min(0.999, yv)));
        const Ny = Math.sin(th) * Math.cos(tilt), Nz = Math.cos(th) * Math.cos(tilt), phi = Math.atan2(2 * Ny * Nz, 2 * Nz * Nz - 1);
        let E = ENV_BASE + 0.02 * matte; for (const [off, w, s] of ENV) E += (lea ? 0.35 : 1) * s * gs(phi - phiL - off, w * wk);
        const edge = 1 - 0.55 * Math.pow(1 - Math.abs(Math.cos(th)), 2), v = Math.max(0.05, Math.min(1.25, E * gk * along * Math.max(0.25, turn) * edge));
        const c = tint.map(t => Math.round(Math.min(255, t * v))), hz = (!lea && mBase) ? matte * 0.18 : 0;
        q.addColorStop(j / (NSAMP - 1), `rgb(${Math.round(c[0] * (1 - hz))},${Math.round(c[1] * (1 - hz * 1.1))},${Math.round(c[2] * (1 - hz * 1.5))})`);
      }
      return q;
    };
    const prof = () => { g.beginPath(); g.moveTo(X0, -SEC[0][2]); for (const [x0, x1, r0, r1] of SEC) { g.lineTo(x0, -r0); g.lineTo(x1, -r1); } for (let k = SEC.length - 1; k >= 0; k--) { const [x0, x1, r0, r1] = SEC[k]; g.lineTo(x1, r1); g.lineTo(x0, r0); } g.closePath(); };
    const secShape = q => { g.beginPath(); g.moveTo(q[0], -q[2]); g.lineTo(q[1], -q[3]); g.lineTo(q[1], q[3]); g.lineTo(q[0], q[2]); g.closePath(); };
    const bands = mBase => { for (const q of SEC) { if (mBase === 0 && q[4] === 'leather') continue; g.save(); secShape(q); g.clip(); g.fillStyle = grad(q, (q[2] + q[3]) / 2, mBase); g.fillRect(q[0] - 0.3, -RM, q[1] - q[0] + 0.6, 2 * RM); g.restore(); } };
    g.save(); g.shadowColor = 'rgba(30,18,4,0.5)'; g.shadowBlur = 2.4 * sc; g.shadowOffsetX = 1.6 * sc; g.shadowOffsetY = 2 * sc; prof(); g.fillStyle = '#3a2a10'; g.fill(); g.restore();
    g.save(); prof(); g.clip();
    bands(m0);
    g.save(); g.beginPath();
    for (let k = 0; k < 14; k++) g.ellipse(X0 + r() * (X1 - X0), (r() - 0.5) * 2 * RM, 2 + r() * 6, 1 + r() * 3, (r() - 0.5) * 0.4, 0, Math.PI * 2);
    g.clip(); bands(0); g.restore();
    const lw = 0.2;
    for (let k = 0; k < 8; k++) {
      const x = X0 + 4 + r() * (X1 - X0 - 8), y = (r() - 0.5) * 1.6 * RM, ln = 2 + r() * 9, an = (r() < 0.65 ? (r() - 0.5) * 12 : 40 + r() * 100) * Math.PI / 180, o = 0.3 + r() * 0.4;
      if (x > 22 && x < 48) continue;                                          // no scratches in the leather
      const x2 = x + Math.cos(an) * ln, y2 = y + Math.sin(an) * ln;
      g.lineWidth = lw; g.strokeStyle = `rgba(251,240,208,${o})`; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
      g.strokeStyle = `rgba(42,29,10,${o * 0.6})`; g.beginPath(); g.moveTo(x + 0.12, y + 0.3); g.lineTo(x2 + 0.12, y2 + 0.3); g.stroke();
    }
    // the joints: a fine dark line where each section meets the next (a turned step)
    g.strokeStyle = 'rgba(40,28,8,0.55)'; g.lineWidth = 0.25; for (let k = 1; k < SEC.length; k++) { const q = SEC[k]; if (Math.abs(q[2] - SEC[k - 1][3]) > 0.1) { g.beginPath(); g.moveTo(q[0], -Math.max(q[2], SEC[k - 1][3])); g.lineTo(q[0], Math.max(q[2], SEC[k - 1][3])); g.stroke(); } }
    g.restore();
    prof(); g.lineWidth = 0.25; g.strokeStyle = 'rgba(29,20,8,0.5)'; g.stroke();
  }
  function strew(g, kind, r) { const s = SIZE[kind] || 1; g.save(); g.scale(s, s); paint(g, kind, r); g.restore(); }
  function paint(g, kind, r) {
    const sc = g.__sc || 1;
    const sh = () => { g.shadowColor = 'rgba(40,26,10,0.45)'; g.shadowOffsetX = 1.3 * sc; g.shadowOffsetY = 1.7 * sc; g.shadowBlur = 2.2 * sc; };
    const nosh = () => { g.shadowColor = 'rgba(0,0,0,0)'; };
    const lin = (y0, y1, ...cs) => { const q = g.createLinearGradient(0, y0, 0, y1); cs.forEach((c, i) => q.addColorStop(i / (cs.length - 1), c)); return q; };
    g.lineCap = 'round'; g.lineJoin = 'round';
    // a flat coin (no centre hot spot, which reads as a ball): even field with one broad diagonal sheen, a raised
    // rim lit upper-left and shaded lower-right, a worn cross or shield struck in low relief, each turned its own way.
    // Cobs (pieces of eight, doubloons) were cut by hand, so the outline is a little uneven.
    const coin = (x, y, R, m) => {
      const spin = r() * 6.283, wob = [0, 1, 2, 3, 4, 5, 6, 7].map(() => 1 + (r() - 0.5) * 0.12);
      const edge = () => { g.beginPath(); for (let k = 0; k <= 48; k++) { const a = k / 48 * 6.283, f = k / 6, i = Math.floor(f) % 8, j = (i + 1) % 8, t = f - Math.floor(f), w = wob[i] * (1 - t) + wob[j] * t; g.lineTo(x + Math.cos(a) * R * w, y + Math.sin(a) * R * w); } g.closePath(); };
      sh(); g.fillStyle = m[1]; edge(); g.fill(); nosh();
      const q = g.createLinearGradient(x - R, y - R, x + R, y + R); q.addColorStop(0, m[0]); q.addColorStop(0.42, m[1]); q.addColorStop(0.55, m[2]); q.addColorStop(0.68, m[1]); q.addColorStop(1, m[3]);
      g.save(); edge(); g.clip(); g.fillStyle = q; g.fillRect(x - R * 1.2, y - R * 1.2, R * 2.4, R * 2.4);
      g.lineWidth = 1; g.strokeStyle = 'rgba(255,250,225,0.75)'; g.beginPath(); g.arc(x, y, R - 0.9, 2.8, 5.9); g.stroke();
      g.strokeStyle = `rgba(${m[4]},0.65)`; g.beginPath(); g.arc(x, y, R - 0.9, -0.4, 2.8); g.stroke();
      // a cross with arms ending in small balls (the cob's cross side), raised: lit edge up-left, dark edge down-right
      // a worn shield with a small crown over it, struck in low relief (a cross read as a screw head)
      const cross = () => { g.save(); g.translate(x, y); g.rotate(spin); g.beginPath(); g.moveTo(-R * 0.36, -R * 0.22); g.lineTo(R * 0.36, -R * 0.22); g.lineTo(R * 0.36, R * 0.18); g.quadraticCurveTo(R * 0.34, R * 0.5, 0, R * 0.6); g.quadraticCurveTo(-R * 0.34, R * 0.5, -R * 0.36, R * 0.18); g.closePath(); g.moveTo(-R * 0.3, -R * 0.34); g.lineTo(-R * 0.3, -R * 0.56); g.lineTo(-R * 0.1, -R * 0.42); g.lineTo(0, -R * 0.62); g.lineTo(R * 0.1, -R * 0.42); g.lineTo(R * 0.3, -R * 0.56); g.lineTo(R * 0.3, -R * 0.34); g.closePath(); g.restore(); };
      g.fillStyle = 'rgba(255,250,225,0.35)'; g.save(); g.translate(-0.3, -0.3); cross(); g.fill(); g.restore();
      g.fillStyle = `rgba(${m[4]},0.4)`; g.save(); g.translate(0.3, 0.3); cross(); g.fill(); g.restore();
      g.fillStyle = m[1]; cross(); g.fill();
      g.restore();
    };
    const GOLD = ['#e2b85a', '#d4a646', '#e8c878', '#b4862c', '110,70,15'], SILVER = ['#dcdcd6', '#bcbcb4', '#ecece6', '#8e8e86', '70,70,66'];
    if (kind === 'coin') {
      const g1 = r() < 0.45; coin(0, 0, g1 ? 6.6 : 7.2, g1 ? GOLD : SILVER);
    } else if (kind === 'spyglass') {
      // a brass spyglass lying on its side, drawn out: eyepiece, two draw tubes, the leather-wrapped barrel, the
      // objective cell; brass painted by the Patriot casing method (see brassCyl below), the leather matte
      brassCyl(g, SPY, r, sc);
      g.save(); g.beginPath(); g.rect(22, -7, 26, 14); g.clip();
      g.strokeStyle = 'rgba(20,12,6,0.4)'; g.lineWidth = 0.35; for (let x = 24; x < 48; x += 2.6) { g.beginPath(); g.moveTo(x, -7); g.lineTo(x + 1.2, 7); g.stroke(); }   // the leather's stitched wrap
      g.restore();
      g.fillStyle = 'rgba(110,160,180,0.5)'; g.beginPath(); g.ellipse(56.6, 0, 0.9, 6.4, 0, 0, 7); g.fill();       // the objective lens glints
    } else if (kind === 'compass') {
      // a brass pocket compass from above: a round case (Tavern brass colour), a cream card with N S E W points,
      // a blued needle with a red north end, a glass glint, a little hinge ring
      const R = 15;
      sh(); g.fillStyle = lin(-R, R, '#f2dc98', '#cf9f42', '#8a6420'); g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill(); nosh();
      g.fillStyle = lin(-3, 3, '#f2dc98', '#a07428'); g.beginPath(); g.arc(0, -R - 2, 2.6, 0, 7); g.fill(); g.fillStyle = 'rgba(60,40,10,0.6)'; g.beginPath(); g.arc(0, -R - 2, 1.3, 0, 7); g.fill();
      g.fillStyle = '#f0e6cc'; g.beginPath(); g.arc(0, 0, R - 3, 0, 7); g.fill();
      g.strokeStyle = 'rgba(60,40,20,0.7)'; g.lineWidth = 0.4; for (let k = 0; k < 32; k++) { const a = k / 32 * 6.283, l = k % 8 === 0 ? 3 : k % 4 === 0 ? 2 : 1; g.beginPath(); g.moveTo(Math.cos(a) * (R - 3.4), Math.sin(a) * (R - 3.4)); g.lineTo(Math.cos(a) * (R - 3.4 - l), Math.sin(a) * (R - 3.4 - l)); g.stroke(); }
      g.fillStyle = '#3a2614'; g.font = 'bold 3.4px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('N', 0, -R + 8.4); g.fillText('S', 0, R - 8.4); g.fillText('E', R - 8.4, 0); g.fillText('W', -R + 8.4, 0);
      const na = -0.3 + (r() - 0.5) * 0.3; g.save(); g.rotate(na);
      g.fillStyle = '#b02a20'; g.beginPath(); g.moveTo(0, -9); g.lineTo(1.3, 0); g.lineTo(-1.3, 0); g.closePath(); g.fill();
      g.fillStyle = '#2a3440'; g.beginPath(); g.moveTo(0, 9); g.lineTo(1.3, 0); g.lineTo(-1.3, 0); g.closePath(); g.fill(); g.restore();
      g.fillStyle = '#c9a050'; g.beginPath(); g.arc(0, 0, 1.1, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.3)'; g.beginPath(); g.ellipse(-4, -5, 6, 2.4, -0.7, 0, 7); g.fill();
    } else if (kind === 'rum') {
      // a pirate's rum bottle lying on its side, built back to front (Danny's method, 2026-12-08):
      // 1. glass and rum: a bulbous onion body with a short thick neck, deep olive glass, a honey-amber glow in the
      //    middle where light passes through the rum, dark edges, crisp cool highlights along the neck and shoulder;
      // 2. the wicker sleeve over most of the body: reeds wrapping round it along curved contours, crossed by ribs
      //    running along it, over and under; gaps between strands where the glass peeks through; the side away from
      //    the light and the core under the curve shaded; tiny contact shadows where a reed tucks under; bright tops;
      // 3. on top: twisted hemp rope round the neck, looped out into a side handle; a torn parchment label tucked into
      //    the wicker; soft shadows cast by the sleeve edge and the rope onto the glass.
      const CX = -6, A = 21, B = 14, SL = 0.5;                                   // the sleeve covers the body up to u = SL
      g.fillStyle = 'rgba(150,80,20,0.28)'; g.beginPath(); g.ellipse(38, 6, 6, 3, 0.2, 0, 7); g.fill();
      const T = g.getTransform(), px = Math.hypot(T.a, T.b) || 1;
      const W = Math.ceil(2 * A * px), H = Math.ceil(2 * B * px), oc = document.createElement('canvas'); oc.width = W; oc.height = H;
      const og = oc.getContext('2d'), im = og.createImageData(W, H), dd = im.data, Lv = [-0.45, -0.6, 0.66], Lm = Math.hypot(...Lv), L = Lv.map(q => q / Lm);
      const hsh = n => { n = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); n ^= n >>> 13; n = Math.imul(n, 0xc2b2ae35); n ^= n >>> 16; return (n >>> 0) / 4294967296; };
      const sd0 = Math.floor(r() * 1e6), NA = 22, NR = 26;
      for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
        const u = ((X + 0.5) / px - A) / A, v = ((Y + 0.5) / px - B) / B, q = 1 - u * u - v * v; if (q <= 0) continue;
        const z = Math.sqrt(q), o = (Y * W + X) * 4, edge = Math.min(1, q * 60);
        // 1. glass + rum
        const dif = Math.max(0, u * L[0] + v * L[1] + z * L[2]), glow = Math.exp(-((u - 0.05) ** 2 + (v - 0.1) ** 2) / 0.22) * (0.4 + 0.6 * z);
        let cr = 26 + 30 * dif + 150 * glow, cg = 40 + 34 * dif + 96 * glow, cb = 20 + 14 * dif + 26 * glow;
        const hl = Math.pow(Math.max(0, 1 - Math.abs(v + 0.55) / 0.08), 2) * (u > 0.2 ? 1 : 0.4) * z; cr += 170 * hl; cg += 190 * hl; cb += 190 * hl;
        // 2. wicker, where the sleeve covers
        const sleeve = u < SL - 0.04 * Math.cos(v * 9);
        if (sleeve) {
          const th = Math.atan2(v, z), al = Math.asin(Math.max(-1, Math.min(1, u))), rr = Math.sqrt(1 - u * u) || 1e-3;
          const fa = (al / Math.PI + 0.5) * NA, fr = (th / Math.PI + 0.5) * NR / 2;
          const ia = Math.floor(fa), ir = Math.floor(fr), ta = fa - ia, tr = fr - ir, over = (ia + ir) % 2 === 0;
          const t = over ? tr : ta, tc = over ? ta : tr;                         // across this strand; along it (toward the crossing)
          const cane = Math.sin(Math.PI * t), dn = Math.cos(Math.PI * t) * 0.6;
          const gapHere = cane < 0.22 && Math.sin(Math.PI * tc) < 0.35;          // a small hole where four strands meet
          if (!gapHere) {
            let nx = u, ny = v, nz = z; if (over) ny += dn * rr * 0.6; else nx += dn * 0.6;
            const nm = Math.hypot(nx, ny, nz); nx /= nm; ny /= nm; nz /= nm;
            const d2 = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]), hz = L[2] + 1, hm = Math.hypot(L[0], L[1], hz);
            const spec = Math.pow(Math.max(0, (nx * L[0] + ny * L[1] + nz * hz) / hm), 14) * 0.35 * cane;
            const tuck = 1 - 0.55 * Math.pow(1 - Math.sin(Math.PI * tc), 6);        // contact shadow where it dives under the crossing strand
            const tone = 0.85 + 0.25 * hsh((over ? ir * 977 : ia * 131 + 5000) + sd0);
            const core = 1 - 0.35 * Math.max(0, v) - 0.25 * Math.max(0, -dif + 0.3);    // shade away from the light, core under the curve
            const k = tone * (0.35 + 0.65 * Math.pow(cane, 0.45)) * tuck * (0.25 + 0.85 * d2) * core * (0.7 + 0.3 * z);
            cr = 214 * k + 255 * spec; cg = 170 * k + 238 * spec; cb = 98 * k + 190 * spec;
          } else { cr *= 0.55; cg *= 0.55; cb *= 0.55; }                          // glass seen through a gap, in the sleeve's shade
        } else {
          const dist = u - SL; if (dist < 0.12) { const sh2 = 1 - 0.5 * (1 - dist / 0.12); cr *= sh2; cg *= sh2; cb *= sh2; }   // the sleeve's shadow on the glass
        }
        dd[o] = Math.min(255, cr); dd[o + 1] = Math.min(255, cg); dd[o + 2] = Math.min(255, cb); dd[o + 3] = 255 * edge;
      }
      og.putImageData(im, 0, 0);
      sh(); g.drawImage(oc, CX - A, -B, 2 * A, 2 * B); nosh();
      // the neck: short and thick, olive glass with a crisp highlight, a lip ring, a rough cork
      g.fillStyle = lin(-5, 5, '#3e5a2c', '#203c1a', '#0e200c'); g.beginPath(); g.moveTo(CX + A - 2, -6.4); g.quadraticCurveTo(CX + A + 4, -4.6, CX + A + 7, -4.2); g.lineTo(CX + A + 14, -4.2); g.lineTo(CX + A + 14, 4.2); g.lineTo(CX + A + 7, 4.2); g.quadraticCurveTo(CX + A + 4, 4.6, CX + A - 2, 6.4); g.closePath(); g.fill();
      g.fillStyle = 'rgba(160,110,40,0.45)'; g.fillRect(CX + A + 1, -1, 10, 3.4);
      g.fillStyle = lin(-5, 5, '#3a5628', '#16301a'); g.fillRect(CX + A + 12, -5, 3, 10);
      g.fillStyle = 'rgba(215,235,235,0.75)'; g.fillRect(CX + A + 2, -3.4, 10, 0.7); g.fillRect(CX + A + 12.5, -4.2, 2, 0.6);
      g.fillStyle = lin(-3.4, 3.4, '#c49a68', '#9a7244', '#664828'); g.beginPath(); g.moveTo(CX + A + 15, -3.4); g.lineTo(CX + A + 21, -3); g.lineTo(CX + A + 21.6, 2.8); g.lineTo(CX + A + 15, 3.4); g.closePath(); g.fill();
      g.fillStyle = 'rgba(60,40,20,0.35)'; for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(CX + A + 16 + r() * 5, (r() - 0.5) * 5, 0.35, 0, 7); g.fill(); }
      // 3. hemp rope: twisted, wound round the neck and looped out into a handle over the body's top side
      const rope = (path, w) => {
        g.save(); g.lineCap = 'round';
        g.strokeStyle = 'rgba(30,20,8,0.4)'; g.lineWidth = w + 0.8; g.translate(0.5, 0.8); path(); g.stroke(); g.translate(-0.5, -0.8);   // its shadow on the glass/wicker
        g.strokeStyle = '#a8874e'; g.lineWidth = w; path(); g.stroke();
        g.setLineDash([0.9, 0.9]); g.strokeStyle = 'rgba(70,48,20,0.75)'; g.lineWidth = w * 0.9; path(); g.stroke();       // the twist: dark lays
        g.setLineDash([0.45, 1.35]); g.lineDashOffset = -0.2; g.strokeStyle = 'rgba(236,210,150,0.8)'; g.lineWidth = w * 0.5; path(); g.stroke();
        g.restore();
      };
      const nx0 = CX + A + 5;
      rope(() => { g.beginPath(); g.moveTo(nx0, -4.8); g.lineTo(nx0 + 1.2, 4.8); g.moveTo(nx0 + 2.4, -4.8); g.lineTo(nx0 + 3.6, 4.8); }, 1.5);
      rope(() => { g.beginPath(); g.moveTo(nx0 + 1, -4.6); g.bezierCurveTo(nx0 - 4, -15, CX + 2, -19, CX - 4, -12.6); }, 1.4);
      // a torn parchment label tucked into the wicker: faded ink, a water stain
      g.save(); g.translate(CX - 4, 3); g.rotate(-0.12 + (r() - 0.5) * 0.1);
      g.fillStyle = 'rgba(30,20,8,0.35)'; g.beginPath(); g.rect(-6.6, -3.6, 13.6, 8); g.fill();
      g.fillStyle = '#e6d6b0'; g.beginPath(); g.moveTo(-7, -4); for (let x = -7; x <= 6.5; x += 1.5) g.lineTo(x, -4 + (r() - 0.5) * 0.7); g.lineTo(6.6, 3.6); for (let x = 6.5; x >= -7; x -= 1.3) g.lineTo(x, 3.6 + (r() - 0.5) * 0.8); g.closePath(); g.fill();
      g.fillStyle = 'rgba(150,110,60,0.25)'; g.beginPath(); g.ellipse(3, 1.4, 3, 2, 0.3, 0, 7); g.fill();
      g.strokeStyle = 'rgba(60,40,26,0.55)'; g.lineWidth = 0.45; g.beginPath(); g.moveTo(-5, -1.4); g.bezierCurveTo(-3, -2.2, -1, -0.6, 1.4, -1.6); g.bezierCurveTo(2.6, -2, 3.6, -1, 4.8, -1.6); g.moveTo(-4.4, 1.2); g.lineTo(2.4, 1.2); g.stroke();
      g.restore();
    } else if (kind === 'shell') {
      // a scallop shell from above, beach-worn (Danny: dull it, give it defects): a chalky, muted cream-to-rust
      // colour, ribs fanning from the hinge, faint growth rings, worn pale patches, small chips out of the rim
      const chips = [0, 1, 2].map(() => [-2.4 + r() * 1.6, 0.8 + r() * 1.4]);
      const outline = () => { g.beginPath(); for (let k = 0; k <= 60; k++) { const a = -2.62 + k / 60 * 2.09, rr = 23.6 - chips.reduce((m, [ca, cw]) => m + Math.max(0, cw * (1 - Math.abs(a - ca) / 0.06)), 0) + (k % 5 === 0 ? -0.3 : 0); g.lineTo(Math.cos(a) * rr, 10 + Math.sin(a) * rr); } g.lineTo(0, 10); g.closePath(); };
      sh(); g.fillStyle = lin(-13, 10, '#e6d2bc', '#c8a088', '#a27a62'); outline(); g.fill(); nosh();
      g.save(); outline(); g.clip();
      for (let k = 0; k < 16; k++) { g.fillStyle = r() < 0.6 ? `rgba(240,232,220,${0.15 + r() * 0.2})` : `rgba(120,80,60,${0.1 + r() * 0.12})`; g.beginPath(); g.ellipse((r() - 0.5) * 24, -12 + r() * 20, 1 + r() * 4, 0.6 + r() * 2.4, r() * 3, 0, 7); g.fill(); }
      for (let k = 0; k < 13; k++) { const a = -2.6 + k * 0.167, x = Math.cos(a) * 24, y = 10 + Math.sin(a) * 24; g.strokeStyle = 'rgba(110,70,50,0.35)'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(0, 10); g.lineTo(x, y); g.stroke(); g.strokeStyle = 'rgba(245,235,222,0.4)'; g.lineWidth = 0.45; g.beginPath(); g.moveTo(-0.4, 9.4); g.lineTo(x - 0.9, y + 0.3); g.stroke(); }
      for (const rr of [7, 12, 16.5, 20.5]) { g.strokeStyle = 'rgba(120,80,56,0.22)'; g.lineWidth = 0.45; g.beginPath(); g.arc(0, 10, rr + (r() - 0.5), -2.6, -0.55); g.stroke(); }
      g.restore();
      g.fillStyle = '#c8a890'; g.beginPath(); g.moveTo(0, 10); g.lineTo(-5.4, 7); g.lineTo(-5, 11.2); g.closePath(); g.fill(); g.beginPath(); g.moveTo(0, 10); g.lineTo(5.4, 7); g.lineTo(5, 11.2); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(90,60,44,0.35)'; g.lineWidth = 0.4; outline(); g.stroke();
    } else if (kind === 'pearls') {
      // a loose string of pearls lying in a lazy curve: each pearl its own small round with a soft sheen and a pink cast
      // lying flat on the table (Danny): one smooth open curve that never crosses itself, pearls all the same size,
      // each touching the next, so nothing reads as twisting in depth
      const pts = []; { let x = -24, y = (r() - 0.5) * 6, h = (r() - 0.5) * 0.6, dh = (r() < 0.5 ? 1 : -1) * (0.09 + r() * 0.05); for (let k = 0; k < 26 && x < 25; k++) { pts.push([x, y]); x += Math.cos(h) * 4.1; y += Math.sin(h) * 4.1; h += dh; if (Math.abs(y) > 9) dh = -Math.sign(y) * Math.abs(dh); } }
      const n = pts.length;
      g.strokeStyle = 'rgba(160,140,120,0.6)'; g.lineWidth = 0.4; g.beginPath(); pts.forEach(p => g.lineTo(p[0], p[1])); g.stroke();
      for (const [x, y] of pts) { sh(); const q = g.createRadialGradient(x - 0.6, y - 0.7, 0, x, y, 2.2); q.addColorStop(0, '#ffffff'); q.addColorStop(0.45, '#f2e8e2'); q.addColorStop(1, '#b8a8a4'); g.fillStyle = q; g.beginPath(); g.arc(x, y, 2.05, 0, 7); g.fill(); nosh(); }
      g.fillStyle = lin(-2, 2, '#f2dc98', '#a07428'); g.beginPath(); g.arc(pts[n - 1][0] + 2.6, pts[n - 1][1], 1.4, 0, 7); g.fill();   // the clasp
    } else if (kind === 'key') {
      // a big iron chest key: a ring bow, a long round shank, a toothed bit; dark iron, a little rust
      sh(); g.strokeStyle = '#3a3634'; g.lineWidth = 2.6; g.beginPath(); g.arc(-17, 0, 6, 0, 7); g.stroke(); g.lineWidth = 2.4; g.beginPath(); g.moveTo(-11, 0); g.lineTo(22, 0); g.stroke();
      g.fillStyle = '#3a3634'; g.fillRect(15, 0, 8, 7); nosh(); g.fillStyle = 'rgba(28,24,22,1)'; g.fillRect(17.5, 3.4, 2.2, 3.6);
      g.strokeStyle = 'rgba(200,200,200,0.35)'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(-10, -0.8); g.lineTo(21, -0.8); g.stroke();
      g.fillStyle = 'rgba(140,70,30,0.4)'; g.beginPath(); g.arc(3, 0.3, 1.8, 0, 7); g.fill(); g.beginPath(); g.arc(-19, 4.6, 1.3, 0, 7); g.fill();
    } else if (kind === 'pistol') {
      // a flintlock pistol on its side: a walnut stock curving down to a ball butt with a brass cap, a long iron
      // barrel with a brass muzzle band, the lock plate with the cock (hammer) and frizzen, a trigger in its guard
      sh();
      g.fillStyle = lin(-6, 12, '#7a4a26', '#5a3418', '#3a200c'); g.beginPath(); g.moveTo(-6, -4); g.lineTo(18, -4); g.lineTo(18, 2); g.lineTo(-4, 2.6); g.quadraticCurveTo(-16, 4, -26, 12); g.quadraticCurveTo(-34, 14, -36, 8); g.quadraticCurveTo(-30, 2, -20, -3); g.closePath(); g.fill();
      g.fillStyle = lin(-3.4, 1.4, '#8a8e92', '#4a4e52', '#2a2c30'); g.beginPath(); g.roundRect(-6, -4.6, 54, 4.2, 1.2); g.fill(); nosh();
      g.fillStyle = lin(-5, 0, '#f0d890', '#b08a38', '#6e5418'); g.fillRect(44, -5, 3.4, 5); g.beginPath(); g.ellipse(-33, 9.4, 4, 3.6, -0.6, 0, 7); g.fill();
      g.fillStyle = lin(-4, 3, '#9a9ea2', '#5a5e62'); g.beginPath(); g.roundRect(-10, -3, 14, 5, 1.5); g.fill();                   // lock plate
      g.strokeStyle = '#3a3c40'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-8, -2); g.quadraticCurveTo(-11, -7, -7, -9); g.stroke(); // the cock
      g.strokeStyle = '#4a4c50'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-1, -4.6); g.lineTo(0, -8.4); g.stroke();                     // the frizzen
      g.strokeStyle = '#b08a38'; g.lineWidth = 0.8; g.beginPath(); g.arc(-8, 5.6, 3.4, 0.1, 3.2); g.stroke();                          // trigger guard
      g.strokeStyle = '#3a3c40'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-8, 2.6); g.lineTo(-9, 5.6); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.45)'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(-4, -3.8); g.lineTo(46, -3.8); g.stroke();
    }
  }
  global.TFCabinDecor = { items: ITEMS, strew, repeat: 'coin', repeatN: [3, 5], rare: ['pistol'], areaPer: 80000, block: '.display,.hero,.keys' };
})(window);
