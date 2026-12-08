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
  const ITEMS = { spyglass: { L: 112, T: 18 }, compass: { L: 34, T: 34 }, rum: { L: 84, T: 32 }, shell: { L: 30, T: 30 }, pearls: { L: 50, T: 30 }, key: { L: 50, T: 18 }, coin: { L: 18, T: 18 }, pistol: { L: 96, T: 30 } };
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
  // ---------------------------------------------------------------------
  // SWEPT TUBE, painted per pixel (Danny 2026-12-08: the pistol's wood read flat, its steel as plastic, its brass as
  // flat yellow). A part is a spine (a list of points) with a radius along it; each pixel finds its nearest spot on
  // the spine, so it knows how far along it is and where across the rounded section it sits; from that a normal.
  //  walnut: grain lines running along the spine, bent by noise, pores, darker heartwood streaks, an oiled satin
  //    sheen, darker toward the edges of the rounded section;
  //  steel / brass: a metal is mostly what it reflects, so the reflected direction samples a simple room (bright
  //    sky band above a hard horizon, dark floor), tinted by the metal; fine polishing lines along the spine; brass
  //    gets warm tarnish in patches. Lit from the top left like everything else.
  // ---------------------------------------------------------------------
  function tube(g, pts, radAt, mat, r, opt) {
    opt = opt || {};
    const T = g.getTransform(), px = Math.hypot(T.a, T.b) || 1, rot = Math.atan2(T.b, T.a);
    const n = pts.length, cum = [0]; for (let i = 1; i < n; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const len = cum[n - 1]; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    pts.forEach((p, i) => { const rr = radAt(cum[i] / len) + 1; x0 = Math.min(x0, p[0] - rr); y0 = Math.min(y0, p[1] - rr); x1 = Math.max(x1, p[0] + rr); y1 = Math.max(y1, p[1] + rr); });
    const W = Math.ceil((x1 - x0) * px), H = Math.ceil((y1 - y0) * px), oc = document.createElement('canvas'); oc.width = W; oc.height = H;
    const og = oc.getContext('2d'), im = og.createImageData(W, H), dd = im.data;
    // light in the part's own frame (the item may be turned on the page)
    const Lw = [-0.45, -0.6, 0.66], c = Math.cos(-rot), sn = Math.sin(-rot), Lm = Math.hypot(...Lw), L = [(Lw[0] * c - Lw[1] * sn) / Lm, (Lw[0] * sn + Lw[1] * c) / Lm, Lw[2] / Lm];
    const hs = (i, j) => { let q = Math.imul(i * 374761393 + j * 668265263 + 977, 1274126177); q ^= q >>> 13; q = Math.imul(q, 1103515245); return ((q ^ (q >>> 16)) >>> 0) / 4294967296; };
    const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy); return (hs(i, j) * (1 - ux) + hs(i + 1, j) * ux) * (1 - uy) + (hs(i, j + 1) * (1 - ux) + hs(i + 1, j + 1) * ux) * uy; };
    const off = r() * 500, flat = opt.flat || 0;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const x = x0 + (X + 0.5) / px, y = y0 + (Y + 0.5) / px;
      let best = 1e9, bi = 0, bt = 0;
      for (let i = 0; i < n - 1; i++) { const ax = pts[i][0], ay = pts[i][1], bx = pts[i + 1][0] - ax, by = pts[i + 1][1] - ay, l2 = bx * bx + by * by || 1e-6; let t = ((x - ax) * bx + (y - ay) * by) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t; const dx = x - ax - bx * t, dy = y - ay - by * t, d = dx * dx + dy * dy; if (d < best) { best = d; bi = i; bt = t; } }
      const ax = pts[bi][0], ay = pts[bi][1], bx = pts[bi + 1][0] - ax, by = pts[bi + 1][1] - ay, bl = Math.hypot(bx, by) || 1e-6, tx = bx / bl, ty = by / bl;
      const s = (cum[bi] + bt * bl) / len, R = radAt(s), dx = x - ax - bx * bt, dy = y - ay - by * bt, side = dx * -ty + dy * tx, ad = Math.abs(side);
      // ends are rounded (a hemisphere), so a part never stops in a square cut
      const endCap = (bi === 0 && bt === 0) || (bi === n - 2 && bt === 1), rd = Math.hypot(dx, dy);
      if (endCap ? rd > R : ad > R) continue;
      const aa = Math.min(1, (R - (endCap ? rd : ad)) * px), u = side / R;
      let nx, ny, nz;
      if (endCap) { nx = dx / R; ny = dy / R; nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)) * (1 - flat) + flat; }
      else { const w = Math.sqrt(Math.max(0, 1 - u * u)) * (1 - flat) + flat; nx = -ty * u; ny = tx * u; nz = w; }
      { const m = Math.hypot(nx, ny, nz); nx /= m; ny /= m; nz /= m; }
      const along = s * len, dif = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]);
      let cr, cg, cb;
      if (mat === 'walnut') {
        const wob = (vn(along * 0.25 + off, u * 2) - 0.5) * 2.2 + (vn(along * 0.08 + off, 3) - 0.5) * 3;
        const gl = Math.abs(Math.sin((u * 3.2 + wob) * Math.PI)), line = Math.pow(1 - gl, 6), streak = vn(along * 0.05 + off, u * 1.5 + 9);
        const pore = hs(Math.floor(along * 3), Math.floor((u + 1) * R * 3)) < 0.06 ? 0.75 : 1;
        let k = (0.95 - 0.42 * line) * (0.75 + 0.45 * streak) * pore;
        cr = 112 * k; cg = 66 * k; cb = 34 * k;
        const hz = L[2] + 1, hm = Math.hypot(L[0], L[1], hz), sp = Math.pow(Math.max(0, (nx * L[0] + ny * L[1] + nz * hz) / hm), 22) * 0.32;
        const sh2 = 0.42 + 0.75 * dif; cr = cr * sh2 + 255 * sp; cg = cg * sh2 + 230 * sp; cb = cb * sh2 + 190 * sp;
      } else {
        // reflected view direction; the room: a bright sky band above, a hard horizon, a dark warm floor
        const ry = 2 * nz * ny, rz = 2 * nz * nz - 1, rx = 2 * nz * nx, lit = -(rx * L[0] + ry * L[1]) * 0.5 + 0.5;
        const hor = ry + 0.15 * rz;
        let E = hor < -0.25 ? 1.15 - 0.45 * Math.min(1, (-hor - 0.25) / 0.6) : hor < -0.15 ? 1.15 - (hor + 0.25) / 0.1 * 1.0 : 0.15 + 0.2 * Math.max(0, Math.min(1, hor * 1.5)) * (hor > 0.55 ? 0.4 : 1);
        E = E * (0.55 + 0.65 * lit) + 0.04;
        const hz = L[2] + 1, hm = Math.hypot(L[0], L[1], hz); E += Math.pow(Math.max(0, (nx * L[0] + ny * L[1] + nz * hz) / hm), 60) * 0.9;   // the sun's own hot glint
        const tint = mat === 'brass' ? [255, 214, 136] : [196, 204, 214], tar = mat === 'brass' ? Math.max(0, vn(along * 0.3 + off, u * 2 + 4) - 0.45) * 1.4 : 0;
        const brush = 0.94 + 0.06 * hs(Math.floor(along * 0.5), Math.floor((u + 1) * R * px * 0.9));
        cr = tint[0] * E * brush; cg = tint[1] * E * brush; cb = tint[2] * E * brush;
        if (tar > 0) { cr = cr * (1 - tar * 0.5) + 120 * tar * 0.5; cg = cg * (1 - tar * 0.5) + 96 * tar * 0.5; cb = cb * (1 - tar * 0.5) + 52 * tar * 0.5; }
        const edge = 1 - 0.4 * Math.pow(Math.abs(u), 6); cr *= edge; cg *= edge; cb *= edge;
      }
      const o = (Y * W + X) * 4; dd[o] = Math.min(255, cr); dd[o + 1] = Math.min(255, cg); dd[o + 2] = Math.min(255, cb); dd[o + 3] = 255 * aa;
    }
    og.putImageData(im, 0, 0);
    if (opt.shadow !== false) { g.save(); g.shadowColor = 'rgba(40,26,10,0.45)'; g.shadowOffsetX = 1.3 * px / (g.__sc || 1) * (g.__sc || 1) / px * (g.__sc || 1); g.shadowOffsetY = 1.7 * (g.__sc || 1); g.shadowBlur = 2.2 * (g.__sc || 1); g.drawImage(oc, x0, y0, W / px, H / px); g.restore(); }
    else g.drawImage(oc, x0, y0, W / px, H / px);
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
      // a rum bottle lying on its side: a standard wine bottle shape (Danny), the body in a wicker sleeve. Built in
      // Danny's layer order (2026-12-08): a turned silhouette (radius by position along the bottle), painted per pixel
      // as a surface of revolution so everything wraps the form:
      //  glass: near-black olive; a honey-amber glow where light passes through the rum; bright crescent refractions
      //    where the thick glass pools at the base; a hard window reflection along the shoulder and neck, faded on
      //    one side; faint ripples of hand-blown glass;
      //  wicker over the body: the weave bent round the cylinder (reeds round it, ribs along it, over and under),
      //    fibre grain running along each reed, tight contact shadows where a reed tucks under a rib, bright tops;
      //  on top: stray reed hairs catching the light along the sleeve's silhouette; a cork with pores; a twisted hemp
      //    rope round the neck looped into a handle, with stray fibres; a torn label tucked into the wicker.
      const X0 = -36, XS = 2, XN = 14, XL = 32, XE = 35, RB = 9, RN = 3.1;      // base, sleeve end, neck start, lip, end; radii
      const sst = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
      const Rx = x => x < X0 ? 0 : x < -2 ? RB - (x < X0 + 1.2 ? (1 - (x - X0) / 1.2) * 1.2 : 0) : x < XN ? RN + (RB - RN) * (1 - sst((x + 2) / (XN + 2))) : x < XL ? RN : x <= XE ? RN + 0.7 : 0;
      const dR = x => (Rx(x + 0.05) - Rx(x - 0.05)) / 0.1;
      // the leak: rum soaked into the chart paper (Danny: the flat blob read as cartoonish): an irregular outline
      // warped by layered waves, a pale stained inside, a darker tide line where the liquid dried at its edge, fibres
      // wicking a little past it; a small wet pool still standing under the mouth, with a glint
      const T = g.getTransform();
      { const px = Math.hypot(T.a, T.b) || 1, sx = XE + 1, sy = -3, w = 18, h = 13, Wd = Math.ceil(w * px), Hd = Math.ceil(h * px);
        const oc2 = document.createElement('canvas'); oc2.width = Wd; oc2.height = Hd; const og2 = oc2.getContext('2d'), im2 = og2.createImageData(Wd, Hd), d2 = im2.data;
        const ph = [0, 1, 2, 3, 4, 5].map(() => r() * 6.283), cx = 7, cy = 7.5;
        const hs2 = (i, j) => { let n = Math.imul(i * 374761393 + j * 668265263 + 977, 1274126177); n ^= n >>> 13; n = Math.imul(n, 1103515245); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
        const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy); return (hs2(i, j) * (1 - ux) + hs2(i + 1, j) * ux) * (1 - uy) + (hs2(i, j + 1) * (1 - ux) + hs2(i + 1, j + 1) * ux) * uy; };
        const off = r() * 100;
        for (let Y = 0; Y < Hd; Y++) for (let X = 0; X < Wd; X++) {
          const x = X / px - cx, y = Y / px - cy, an = Math.atan2(y, x), rad = Math.hypot(x / 1.5, y / 0.85);
          const edge = 4.8 + 0.55 * Math.sin(an * 2 + ph[0]) + 0.3 * Math.sin(an * 5 + ph[1]) + 0.14 * Math.sin(an * 11 + ph[2]) + 0.07 * Math.sin(an * 23 + ph[3]) + 0.1 * Math.sin(X * 1.7 / px + Y * 2.3 / px + ph[4]);
          const dd = edge - rad; if (dd < -0.8) continue;
          const fib = 0.6 + 0.4 * vn(x * 2.2 + off, y * 2.2);
          // uneven soak: blotchy density inside (paper takes it up unevenly), heavier toward the mouth it ran from;
          // the tide line is strong along some stretches of the edge and gone along others, where the edge just feathers out
          const mott = 0.6 + 0.5 * vn(x * 0.45 + off, y * 0.45) + 0.2 * (vn(x * 1.3 + off, y * 1.3 + 7) - 0.5);
          const src = Math.exp(-(((x + 5) ** 2) + y * y) / 30), tide = Math.max(0, Math.sin(an * 2 + ph[4]) * 0.6 + Math.sin(an * 5 + ph[5]) * 0.4);
          let a2 = dd > 0 ? (0.14 + 0.18 * src) * mott + 0.34 * tide * Math.exp(-dd / 0.3) : (0.22 * (1 - tide) + 0.06) * Math.max(0, 1 + dd / 0.8) * fib;
          const o = (Y * Wd + X) * 4; d2[o] = 150; d2[o + 1] = 82; d2[o + 2] = 16; d2[o + 3] = 255 * Math.max(0, a2);
        }
        og2.putImageData(im2, 0, 0); g.drawImage(oc2, sx, sy, w, h);
        // the standing pool under the mouth: a little darker, a sharp lit rim on the far side and a glint
        g.fillStyle = 'rgba(110,56,14,0.35)'; g.beginPath(); g.ellipse(sx + 3, 0.6, 2.6, 1.8, 0.2, 0, 7); g.fill();
        g.strokeStyle = 'rgba(255,236,200,0.55)'; g.lineWidth = 0.3; g.beginPath(); g.ellipse(sx + 3, 0.6, 2.5, 1.7, 0.2, 0.3, 1.6); g.stroke();
        g.fillStyle = 'rgba(255,248,230,0.8)'; g.beginPath(); g.ellipse(sx + 2.2, -0.2, 0.7, 0.3, 0.2, 0, 7); g.fill(); }
      const px = Math.hypot(T.a, T.b) || 1, U0 = X0 - 0.5, V0 = -RB - 0.5;
      const W = Math.ceil((XE - U0 + 0.5) * px), H = Math.ceil(2 * (RB + 0.5) * px), oc = document.createElement('canvas'); oc.width = W; oc.height = H;
      const og = oc.getContext('2d'), im = og.createImageData(W, H), dd = im.data, Lv = [-0.45, -0.6, 0.66], Lm = Math.hypot(...Lv), L = Lv.map(q => q / Lm);
      const hsh = n => { n = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); n ^= n >>> 13; n = Math.imul(n, 0xc2b2ae35); n ^= n >>> 16; return (n >>> 0) / 4294967296; };
      const sd0 = Math.floor(r() * 1e6), SPA = 2.3, NR = 22;                    // rib spacing along; reeds round the full turn
      const sleeveEnd = y => XS + 0.8 * Math.sin(y * 1.7 + 1) + 0.5 * Math.sin(y * 4.3);    // a slightly ragged sleeve edge
      for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
        const x = U0 + (X + 0.5) / px, y = V0 + (Y + 0.5) / px, R = Rx(x); if (R <= 0 || Math.abs(y) >= R) continue;
        const sv = y / R, cz = Math.sqrt(1 - sv * sv), th = Math.asin(sv), o = (Y * W + X) * 4, aa = Math.min(1, (R - Math.abs(y)) * px);
        let nx = -dR(x), ny = sv, nz = cz; { const m = Math.hypot(nx, ny, nz); nx /= m; ny /= m; nz /= m; }
        const dif = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]);
        // glass and rum
        const rip = 0.04 * Math.sin(x * 1.3 + sv * 5) * Math.sin(x * 0.4);
        const glow = (x < XN ? Math.exp(-((sv - 0.15) ** 2) / 0.18) * Math.exp(-(((x + 14) / 22) ** 2)) : 0) * (0.5 + 0.5 * cz);
        let cr = 14 + 26 * dif + 175 * glow, cg = 22 + 30 * dif + 110 * glow, cb = 10 + 12 * dif + 28 * glow;
        const win = x > -6 ? Math.max(0, 1 - Math.abs(sv + 0.5 + rip) / 0.07) * (sv + 0.5 + rip > 0 ? 1 : Math.max(0, 1 + (sv + 0.5) / 0.12)) : 0;   // hard on one side, faded on the other
        cr += 200 * win; cg += 215 * win; cb += 215 * win;
        if (x < X0 + 3) { const cres = Math.max(0, 1 - Math.abs((x - X0) - 1.6 - 0.9 * sv * sv) / 0.5) * (sv > 0 ? 1 : 0.4); cr += 190 * cres; cg += 120 * cres; cb += 30 * cres; }   // base refraction crescents
        // wicker
        if (x < sleeveEnd(sv * 9)) {
          const fa = (x - X0) / SPA, fr = (th / Math.PI + 0.5) * NR / 2;
          const ia = Math.floor(fa), ir = Math.floor(fr), ta = fa - ia, tr = fr - ir, over = (ia + ir) % 2 === 0;
          const t = over ? tr : ta, tc = over ? ta : tr, cane = Math.sin(Math.PI * t), dn = Math.cos(Math.PI * t) * 0.6;
          if (!(cane < 0.2 && Math.sin(Math.PI * tc) < 0.3)) {
            let mx = nx, my = ny, mz = nz; if (over) my += dn * 0.6; else mx += dn * 0.6;
            const m = Math.hypot(mx, my, mz); mx /= m; my /= m; mz /= m;
            const d2 = Math.max(0, mx * L[0] + my * L[1] + mz * L[2]), hz = L[2] + 1, hm = Math.hypot(L[0], L[1], hz);
            const spec = Math.pow(Math.max(0, (mx * L[0] + my * L[1] + mz * hz) / hm), 14) * 0.3 * cane;
            const tuck = 1 - 0.6 * Math.pow(1 - Math.sin(Math.PI * tc), 6);
            const across = over ? fr : fa, sid = over ? ir * 977 : ia * 131 + 5000;
            const grain = 0.86 + 0.14 * hsh(Math.floor(across * 9 * (over ? 1 : 1)) * 31 + sid + sd0);        // fibres run along each reed
            const tone = 0.85 + 0.25 * hsh(sid + sd0), core = 1 - 0.3 * Math.max(0, sv);
            const k = tone * grain * (0.35 + 0.65 * Math.pow(cane, 0.45)) * tuck * (0.25 + 0.85 * d2) * core;
            cr = 214 * k + 255 * spec; cg = 170 * k + 238 * spec; cb = 98 * k + 190 * spec;
          } else { cr *= 0.5; cg *= 0.5; cb *= 0.5; }
        } else if (x < sleeveEnd(sv * 9) + 2.2) { const k = 0.55 + 0.45 * (x - sleeveEnd(sv * 9)) / 2.2; cr *= k; cg *= k; cb *= k; }   // the sleeve's shadow on the glass
        dd[o] = Math.min(255, cr); dd[o + 1] = Math.min(255, cg); dd[o + 2] = Math.min(255, cb); dd[o + 3] = 255 * aa;
      }
      og.putImageData(im, 0, 0);
      sh(); g.drawImage(oc, U0, V0, W / px, H / px); nosh();
      // stray reed hairs catching the light along the sleeve's top silhouette and its end
      g.strokeStyle = 'rgba(246,222,170,0.75)'; g.lineWidth = 0.22;
      for (let k = 0; k < 9; k++) { const x = X0 + 2 + r() * (XS - X0 - 2); g.beginPath(); g.moveTo(x, -RB + 0.3); g.lineTo(x + (r() - 0.3) * 2, -RB - 0.6 - r() * 1.4); g.stroke(); }
      for (let k = 0; k < 5; k++) { const y = (r() - 0.5) * 2 * RB * 0.8; g.beginPath(); g.moveTo(sleeveEnd(y) - 0.2, y); g.lineTo(sleeveEnd(y) + 0.8 + r() * 1.6, y + (r() - 0.5) * 1.6); g.stroke(); }
      // the cork: rough, porous
      g.fillStyle = lin(-3, 3, '#c49a68', '#9a7244', '#664828'); g.beginPath(); g.moveTo(XE, -2.9); g.lineTo(XE + 5.2, -2.6); g.lineTo(XE + 5.6, 2.6); g.lineTo(XE, 2.9); g.closePath(); g.fill();
      for (let k = 0; k < 14; k++) { g.fillStyle = `rgba(${50 + r() * 30 | 0},32,14,${0.35 + r() * 0.3})`; g.beginPath(); g.ellipse(XE + 0.6 + r() * 4.6, (r() - 0.5) * 5, 0.2 + r() * 0.4, 0.15 + r() * 0.25, r() * 3, 0, 7); g.fill(); }
      g.strokeStyle = 'rgba(60,36,16,0.6)'; g.lineWidth = 0.25; g.beginPath(); g.moveTo(XE + 2, -2.7); g.lineTo(XE + 2.6, -0.6); g.lineTo(XE + 2.2, 0.8); g.stroke();
      // twisted hemp rope: a shaded tube, diagonal twist grooves, its shadow, stray fibres off its edges
      const rope = (path, w) => {
        g.save(); g.lineCap = 'round';
        g.strokeStyle = 'rgba(30,20,8,0.4)'; g.lineWidth = w + 0.6; g.translate(0.5, 0.8); path(); g.stroke(); g.translate(-0.5, -0.8);
        g.strokeStyle = '#7a5e30'; g.lineWidth = w; path(); g.stroke();
        g.strokeStyle = '#b8955a'; g.lineWidth = w * 0.62; path(); g.stroke();
        g.setLineDash([0.35, 0.75]); g.strokeStyle = 'rgba(60,40,14,0.8)'; g.lineWidth = w * 0.95; path(); g.stroke();
        g.setLineDash([0.3, 0.8]); g.lineDashOffset = -0.45; g.strokeStyle = 'rgba(240,214,156,0.7)'; g.lineWidth = w * 0.3; path(); g.stroke();
        g.restore();
      };
      const nx0 = XN + 4;
      rope(() => { g.beginPath(); for (let k = 0; k < 3; k++) { g.moveTo(nx0 + k * 1.3, -RN - 0.2); g.lineTo(nx0 + k * 1.3 + 1, RN + 0.2); } }, 1.25);
      rope(() => { g.beginPath(); g.moveTo(nx0 + 1, -RN); g.bezierCurveTo(nx0 - 4, -13, -10, -16, -18, -RB + 0.2); }, 1.25);
      g.strokeStyle = 'rgba(214,186,128,0.7)'; g.lineWidth = 0.2; for (let k = 0; k < 8; k++) { const t = r(), bx = nx0 + 1 + (-18 - nx0 - 1) * t, by = -RN + (-RB - 2 + RN) * Math.sin(t * Math.PI) - 4 * Math.sin(t * Math.PI); g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + (r() - 0.5) * 1.6, by - 0.6 - r() * 0.8); g.stroke(); }
      // a torn parchment label tucked into the wicker
      g.save(); g.translate(-16, 1.5); g.rotate(-0.08 + (r() - 0.5) * 0.1);
      g.fillStyle = 'rgba(30,20,8,0.35)'; g.fillRect(-5.6, -3, 11.6, 6.8);
      g.fillStyle = '#e6d6b0'; g.beginPath(); g.moveTo(-6, -3.4); for (let x = -6; x <= 5.6; x += 1.4) g.lineTo(x, -3.4 + (r() - 0.5) * 0.6); g.lineTo(5.6, 3); for (let x = 5.6; x >= -6; x -= 1.2) g.lineTo(x, 3 + (r() - 0.5) * 0.7); g.closePath(); g.fill();
      g.fillStyle = 'rgba(150,110,60,0.25)'; g.beginPath(); g.ellipse(2.4, 1, 2.6, 1.8, 0.3, 0, 7); g.fill();
      g.strokeStyle = 'rgba(60,40,26,0.55)'; g.lineWidth = 0.4; g.beginPath(); g.moveTo(-4.4, -1.2); g.bezierCurveTo(-2.6, -2, -0.8, -0.4, 1.2, -1.4); g.bezierCurveTo(2.2, -1.8, 3.2, -0.8, 4.2, -1.4); g.moveTo(-3.8, 1); g.lineTo(2, 1); g.stroke();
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
      // a flintlock pistol on its side, each part a swept tube painted per pixel: the walnut stock curving down into
      // a ball butt, a long steel barrel, a brass muzzle band and butt cap, a steel lock plate with cock and frizzen,
      // a brass trigger guard
      const curve = (a, b, c2, d, N) => { const out = []; for (let k = 0; k <= N; k++) { const t = k / N, m = 1 - t; out.push([m * m * m * a[0] + 3 * m * m * t * b[0] + 3 * m * t * t * c2[0] + t * t * t * d[0], m * m * m * a[1] + 3 * m * m * t * b[1] + 3 * m * t * t * c2[1] + t * t * t * d[1]]); } return out; };
      tube(g, curve([16, -1.6], [0, -1], [-18, 0], [-31, 9.5], 24), t => 3.2 + 1.2 * t + (t > 0.85 ? (t - 0.85) * 14 : 0), 'walnut', r);
      tube(g, [[-4, -2.6], [46, -2.6]], t => 2.1 - 0.25 * t, 'steel', r);
      tube(g, [[43, -2.6], [46.5, -2.6]], () => 2.5, 'brass', r, { shadow: false });
      tube(g, [[-33, 10.2], [-32.4, 9.8]], () => 3.6, 'brass', r, { shadow: false });
      // the lock plate: a flat piece of steel polished nearly to a mirror (Danny). A flat mirror shows the room above it
      // with sharp edges: a cool dim field, a hard-edged bright window band crossing it on the diagonal, a thin
      // softer second reflection; its rounded bevel shows a bright lit upper edge and a dark lower edge
      { const plate = () => { g.beginPath(); g.moveTo(-12.5, -0.6); g.bezierCurveTo(-12.5, -3.2, -10, -3.1, -6, -3); g.lineTo(1.5, -2.8); g.quadraticCurveTo(4.6, -1.6, 5.6, -0.4); g.quadraticCurveTo(4.6, 0.9, 1.5, 1.7); g.lineTo(-6, 1.9); g.bezierCurveTo(-10, 2, -12.5, 2, -12.5, -0.6); g.closePath(); };
        sh(); g.fillStyle = '#5a636c'; plate(); g.fill(); nosh();
        g.save(); plate(); g.clip();
        const q = g.createLinearGradient(-12, -3, -4, 4); q.addColorStop(0, '#9aa6b2'); q.addColorStop(1, '#4a525c'); g.fillStyle = q; g.fillRect(-13, -4, 20, 8);
        const wx = -6 + (r() - 0.5) * 4;
        g.fillStyle = 'rgba(248,252,255,0.95)'; g.beginPath(); g.moveTo(wx, -4); g.lineTo(wx + 2.6, -4); g.lineTo(wx - 0.6, 4); g.lineTo(wx - 3.2, 4); g.closePath(); g.fill();
        g.fillStyle = 'rgba(230,238,246,0.5)'; g.beginPath(); g.moveTo(wx + 3.6, -4); g.lineTo(wx + 4.3, -4); g.lineTo(wx + 1.1, 4); g.lineTo(wx + 0.4, 4); g.closePath(); g.fill();
        g.fillStyle = 'rgba(20,24,30,0.35)'; g.fillRect(-13, 1.1, 20, 3);                                  // the dark floor seen in the lower part
        g.restore();
        g.lineWidth = 0.35; g.strokeStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.moveTo(-12.2, -1); g.bezierCurveTo(-12, -2.9, -10, -2.8, -6, -2.75); g.lineTo(1.5, -2.55); g.stroke();
        g.strokeStyle = 'rgba(16,20,26,0.75)'; g.beginPath(); g.moveTo(5.3, -0.4); g.quadraticCurveTo(4.4, 0.7, 1.5, 1.45); g.lineTo(-6, 1.65); g.bezierCurveTo(-10, 1.75, -12.2, 1.8, -12.3, -0.2); g.stroke();
        for (const [sx, sy] of [[-9.6, -0.5], [2.4, -0.5]]) { g.fillStyle = '#7c8690'; g.beginPath(); g.arc(sx, sy, 0.8, 0, 7); g.fill(); g.strokeStyle = 'rgba(20,24,30,0.7)'; g.lineWidth = 0.25; g.beginPath(); g.moveTo(sx - 0.6, sy); g.lineTo(sx + 0.6, sy); g.stroke(); } }
      tube(g, curve([-6, 2.4], [-9, 8], [-4, 9], [0, 2.4], 10), () => 0.65, 'brass', r);
      tube(g, curve([-8.5, -1.5], [-12, -5], [-10, -8.5], [-6.6, -8.6], 10), t => 1 - 0.3 * t, 'steel', r);       // the cock
      tube(g, [[-0.6, -3.4], [0.4, -8]], () => 0.7, 'steel', r);                                                      // the frizzen
      tube(g, [[-4.4, 1.6], [-5, 5]], () => 0.45, 'steel', r, { shadow: false });                                     // trigger
    }
  }
  global.TFCabinDecor = { items: ITEMS, strew, repeat: 'coin', repeatN: [3, 5], rare: ['pistol'], areaPer: 80000, prefer: { pistol: { page: 2, x0: 0.45, x1: 0.95, y0: 0.03, y1: 0.2, ang: 0.15 } }, block: '.display,.hero,.keys' };
})(window);
