/* Teller's Forge skin textures: "Investigator's Office" (1920s cosmic horror).
 * Mood only (the most-played horror game is set in the 1920s); nothing is
 * copied from any game. A small private investigator's office, late at night:
 * faded, water-stained damask wallpaper, a frosted glass door panel with gilt
 * sign-painter's lettering, typed case notes on thin bond paper, round glass-
 * topped typewriter keys in nickel rims, a manila case folder for the hero
 * card, and small Bakelite pilot lamps for status.
 * Uses the shared helpers in ../lib/textures.js and the paper painter from
 * ../imperial/imperial.js. See SOURCES.md.
 * Every painter takes real screen pixels (W, H) plus opt.scale
 * (devicePixelRatio): fine detail stays one screen pixel in size, light comes
 * from the top left, and anything that would show a repeat is painted at its
 * own size.
 */
(function (global) {
  'use strict';
  const T = global.TFTex, I = global.TFImp;
  const { mulberry32, Fbm } = T;
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const sstep = (e0, e1, x) => { const t = clamp01((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const pxNoise = (X, Y, s) => { let n = Math.imul(X, 0x27d4eb2d) ^ Math.imul(Y + 0x9e37, 0x165667b1) ^ s; n ^= n >>> 15; n = Math.imul(n, 0x85ebca6b); n ^= n >>> 13; n = Math.imul(n, 0xc2b2ae35); n ^= n >>> 16; return (n >>> 0) / 4294967296 - 0.5; };
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  // ---------------------------------------------------------------------
  // 1. DAMASK WALLPAPER (whole screen). Block- or roller-printed paper hung
  //    in vertical strips (rolls). Damask is a two-tone pattern of the same
  //    colour: a satin-sheen motif on a matte ground, mirrored left to right,
  //    each repeat dropped half a step on the next column (half-drop match).
  //    Each roll faded a little differently, the seams show as hairlines and
  //    sometimes lift; brown tide-line water stains run down from the top.
  //    The motif repeats, as printed paper does, but fading, stains and roll
  //    differences break it up across the screen.
  // ---------------------------------------------------------------------
  function motif(x, y, RW, RH) {          // x, y inside one repeat; returns 0..1 coverage-ish distance field (positive inside)
    const ax = Math.abs(x - RW / 2), ny = y / RH;
    // ogee frame: two S-curves meeting top and bottom
    const ogX = RW * 0.42 * Math.sin(Math.PI * ny);
    let d = 2.2 - Math.abs(ax - ogX);
    // central medallion: a four-lobed flower with a heart
    const cy = RH * 0.5, dx = ax, dy = y - cy, rr = Math.hypot(dx, dy), th = Math.atan2(dy, dx);
    const petal = RW * 0.16 * (0.62 + 0.38 * Math.cos(4 * th));
    d = Math.max(d, petal - rr);
    if (rr < RW * 0.035) d = Math.min(d, rr - RW * 0.035);      // a small ground-coloured heart in the flower
    // pointed leaves (a lens shape with a ground-coloured midrib) springing up and down from the flower
    const leaf = (x0, y0, ang, L, Wd) => {
      const ca = Math.cos(ang), sa = Math.sin(ang), qx = (ax - x0) * ca + (y - y0) * sa, qy = -(ax - x0) * sa + (y - y0) * ca;
      if (qx < 0 || qx > L) return -9;
      const half = Wd * Math.sin(Math.PI * qx / L) * (1 - 0.3 * qx / L);
      const inside = half - Math.abs(qy);
      return Math.abs(qy) < 0.6 && qx > L * 0.12 && qx < L * 0.8 ? Math.min(inside, -0.4) : inside;
    };
    for (const s of [-1, 1]) {
      d = Math.max(d, leaf(RW * 0.03, cy + s * RH * 0.08, s * 1.25, RH * 0.26, RW * 0.075));
      d = Math.max(d, leaf(RW * 0.06, cy + s * RH * 0.14, s * 0.55, RH * 0.17, RW * 0.05));
      // a curling scroll off the ogee near its widest point
      const scx = RW * 0.3, scy = cy + s * RH * 0.2, sr = Math.hypot(ax - scx, y - scy), sth = Math.atan2(y - scy, ax - scx);
      const spiral = RW * 0.012 * (((sth * s) + Math.PI) % (2 * Math.PI) + 0.6) * 2.2;
      if (sr < RW * 0.11) d = Math.max(d, 1.3 - Math.abs(sr - spiral));
    }
    // small buds where the ogees meet, at the repeat's top/bottom
    for (const by of [0, RH]) d = Math.max(d, RW * 0.05 - Math.hypot(ax, y - by));
    // tiny dots between the curves
    const ddx = ax - RW * 0.36, ddy = y - RH * 0.5; d = Math.max(d, 2.2 - Math.hypot(ddx, ddy));
    return d;
  }
  function wallpaper(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, ground: '#33402f', satin: '#4a5841', roll: 270, stains: 3 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc, G = hex(opt.ground), S = hex(opt.satin);
    const RW = opt.roll / 2, RH = RW * 1.45;
    const fade = Fbm(4, 4, 4, r), mottle = Fbm(Math.max(8, Math.round(cw / 60)), Math.max(8, Math.round(ch / 60)), 3, r), fib = Fbm(Math.max(20, Math.round(cw / 6)), Math.max(20, Math.round(ch / 6)), 2, r);
    const sw = Fbm(6, 6, 4, r);
    const rolls = []; for (let x = -r() * opt.roll, k = 0; x < cw; x += opt.roll, k++) rolls.push({ x, off: (r() - 0.5) * 3, tone: (r() - 0.5) * 0.06, lift: r() < 0.45 });
    // TEARS AND PEELS (Danny): old paper cracks first, then lifts from the cracked corners.
    // Each tear: a hinge line where the paper still holds, a jagged hole beyond it (bare plaster,
    // old paste), the torn-off flap folded back over the hinge (its pale back, foreshortened by
    // how far it has lifted, casting a shadow), and fine cracks running on from the hole's corners.
    // Every tear gets its own shape, size, direction and lift, so no two look alike.
    const tears = [], nT = opt.tears || 4;
    for (let k = 0; k < nT; k++) {
      const atSeam = r() < 0.6 && rolls.length > 1, ro = rolls[1 + Math.floor(r() * (rolls.length - 1))] || rolls[0];
      const ang = atSeam ? (r() < 0.5 ? 0 : Math.PI) + (r() - 0.5) * 0.5 : r() * Math.PI * 2;   // hole opens away from the hinge, this way
      const ax0 = atSeam ? ro.x : cw * (0.08 + r() * 0.84), ay0 = ch * (0.05 + r() * 0.85), big = r(), hl = 9 + big * big * 26;
      const hx = -Math.sin(ang), hy = Math.cos(ang), nx = Math.cos(ang), ny = Math.sin(ang);      // hinge direction, opening normal
      const A = [ax0 - hx * hl / 2, ay0 - hy * hl / 2], B = [ax0 + hx * hl / 2, ay0 + hy * hl / 2];
      const depth = hl * (0.45 + r() * 0.6) + 4, tips = 1 + Math.floor(r() * 4), poly = [A];
      for (let q = 1; q <= tips; q++) {                    // ragged far edge: 1 to 3 tip points
        const tt = q / (tips + 1) + (r() - 0.5) * 0.25, dd = depth * (0.35 + r() * 0.9);
        poly.push([A[0] + (B[0] - A[0]) * tt + nx * dd, A[1] + (B[1] - A[1]) * tt + ny * dd]);
      }
      poly.push(B);
      const tipPts = poly.slice(1, -1);
      { // torn paper never tears straight: walk each torn edge in ~1.2 px steps, pushed in and out by
        // layers of wobble (long wander, medium bites, fine fibre ragging), pinned at the corners
        const rag = [poly[0]];
        for (let q = 1; q < poly.length; q++) {
          const p0 = poly[q - 1], p1 = poly[q], ex = p1[0] - p0[0], ey = p1[1] - p0[1], L = Math.hypot(ex, ey) || 1, en = [-ey / L, ex / L];
          const ph = [r() * 6.3, r() * 6.3], n = Math.max(2, Math.round(L / 1.2));
          for (let j = 1; j <= n; j++) {
            const t = j / n, taper = Math.sin(Math.PI * t), sl = t * L;
            const off = taper * (Math.sin(sl / 7 + ph[0]) * 1.9 + Math.sin(sl / 2.6 + ph[1]) * 0.9) + (j < n ? (r() - 0.5) * 1.1 : 0);
            rag.push([p0[0] + ex * t + en[0] * off, p0[1] + ey * t + en[1] * off]);
          }
        }
        poly.length = 0; poly.push(...rag);
      }
      const lift = r() < 0.8 ? -(0.25 + r() * 0.35) : 0.2 + r() * 0.15;   // folded back past the hinge, or still hanging over the hole
      const cracks = [];
      for (const tp of tipPts.concat(r() < 0.6 ? [A] : [], r() < 0.6 ? [B] : [])) {
        let x = tp[0], y = tp[1], a2 = ang + (r() - 0.5) * 1.6; const pts = [[x, y]], n = 4 + Math.floor(r() * 10);
        for (let q = 0; q < n; q++) { a2 += (r() - 0.5) * 1.3; const L = 1.5 + r() * 3.5; x += Math.cos(a2) * L; y += Math.sin(a2) * L; pts.push([x, y]); }
        cracks.push(pts);
      }
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (const pp of poly.concat(...cracks)) { x0 = Math.min(x0, pp[0]); y0 = Math.min(y0, pp[1]); x1 = Math.max(x1, pp[0]); y1 = Math.max(y1, pp[1]); }
      const reach = depth * 1.4 * Math.abs(lift) + 8;
      tears.push({ A, B, poly, hx, hy, nx, ny, lift, cracks, s: r() * 9, box: [x0 - reach, y0 - reach, x1 + reach, y1 + reach] });
    }
    if (opt.debug) opt.debug.tears = tears;
    const inPoly = (poly, x, y) => { let c2 = false; for (let a2 = 0, b2 = poly.length - 1; a2 < poly.length; b2 = a2++) { const [xa, ya] = poly[a2], [xb, yb] = poly[b2]; if ((ya > y) !== (yb > y) && x < (xb - xa) * (y - ya) / (yb - ya) + xa) c2 = !c2; } return c2; };
    const segD = (x, y, a2, b2) => { const dx = b2[0] - a2[0], dy = b2[1] - a2[1], t = clamp01(((x - a2[0]) * dx + (y - a2[1]) * dy) / (dx * dx + dy * dy || 1)); return Math.hypot(x - a2[0] - dx * t, y - a2[1] - dy * t); };
    const polyD = (poly, x, y) => { let m2 = 1e9; for (let a2 = 0, b2 = poly.length - 1; a2 < poly.length; b2 = a2++) m2 = Math.min(m2, segD(x, y, poly[b2], poly[a2])); return inPoly(poly, x, y) ? m2 : -m2; };
    // THE OLD PICTURE (Danny): a nail left in the wall with a twist of picture wire hanging from it,
    // and below it the darker, unfaded patch where the picture kept the sun off the paper
    const nail = { x: cw * (0.25 + r() * 0.5), y: ch * (0.12 + r() * 0.25) };
    const pic = { x0: nail.x - 70 - r() * 50, y0: nail.y + 14 + r() * 10, w: 0, h: 0 }; pic.w = (nail.x - pic.x0) * 2; pic.h = pic.w * (0.7 + r() * 0.4);
    const wire = [];                                       // a twist of wire round the nail, and the broken end hanging down with a kink
    { const pts = []; for (let q = 0; q <= 16; q++) { const a2 = q / 16 * Math.PI * 2; pts.push([nail.x + Math.cos(a2) * 3.4, nail.y + Math.sin(a2) * 2.6 + 0.6]); } wire.push(pts); }
    { const L = 28 + r() * 30, sd = r() < 0.5 ? -1 : 1, kink = 0.4 + r() * 0.3, pts = [];
      for (let q = 0; q <= 30; q++) { const t = q / 30; pts.push([nail.x + sd * (2 + t * 6 + (t > kink ? (t - kink) * 14 : 0)), nail.y + 3 + t * L]); } wire.push(pts); }
    const stains = []; for (let k = 0; k < opt.stains; k++) stains.push({ x: r() * cw, w: 60 + r() * 110, L: ch * (0.25 + r() * 0.45), s: r() * 10 });
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      let ri = 0; while (ri < rolls.length - 1 && rolls[ri + 1].x <= px) ri++;
      const ro = rolls[ri], lx = px - ro.x, col2 = Math.floor(lx / RW);
      const yy = py + ro.off + (col2 % 2 ? RH / 2 : 0), mx = lx - col2 * RW, my = ((yy % RH) + RH) % RH;
      const md = motif(mx, my, RW, RH), m = clamp01(md * sc * 0.5 + 0.5);   // about one screen pixel of edge
      let col = mix(G, S, m * 0.85);
      // satin sheen on the motif: it catches the light a little more toward the top left
      const sat = m * (0.04 + 0.05 * (1 - v));
      let k = 1 + ro.tone + (mottle(u, v) - 0.5) * 0.12 + (fib(u, v) - 0.5) * 0.05 + pxNoise(X, Y, seed) * 0.05 + sat;
      // sun and age: faded paler and yellower in broad patches
      const ge = Math.min(px - pic.x0, pic.x0 + pic.w - px, py - pic.y0, pic.y0 + pic.h - py), ghost = sstep(-1.5, 2.5, ge);
      const f = sstep(0.45, 0.85, fade(u, v)) * 0.35 * (1 - ghost * 0.85);          // the picture kept the sun off
      col = mix(col, [118, 116, 88], f); k *= 1 - ghost * 0.1; if (ge > -1.2 && ge < 1.5) k *= 0.93;   // a faint grime line round its edge
      // seams: a fine dark line, and on a lifted seam a lit curling edge beside it
      const sd = Math.min(lx, opt.roll - lx);
      if (sd < 0.6) k *= 0.62; else if (ro.lift && lx < 3) k *= 1.08 + 0.05 * (3 - lx); else if (ro.lift && opt.roll - lx < 2.5) k *= 0.85;
      // water stains: tea-brown wash inside, a darker tide line at the edge
      for (const st of stains) {
        const t = py / st.L; if (t > 1.3) continue;
        // a broad tongue of water soaked down from the ceiling: widest near the top, rounded at its foot,
        // its edge wandering softly (no straight cuts); paper stained there goes paler and tea-brown
        const halfW = st.w * (0.55 + 0.25 * Math.sin(t * 2.1 + st.s)) * Math.sqrt(Math.max(0, 1 - t * t * 0.8)) + (sw(u * 2 + st.s, v * 2) - 0.5) * 26 + (sw(u * 7 + st.s, v * 7) - 0.5) * 6;
        const foot = (t - 0.9) * st.w * 1.4;
        const e = halfW - Math.abs(px - st.x) - Math.max(0, foot);
        if (e > -3) {
          const inside = sstep(-0.5, 18, e) * 0.42 * (1 - 0.5 * t);
          const ring = Math.exp(-((e - 1) * (e - 1)) / 3) * 0.5 * (1 - 0.6 * t);
          col = mix(col, [col[0] * 1.15 + 10, col[1] * 1.05 + 6, col[2] * 0.85], inside);
          col = mix(col, [col[0] * 0.75, col[1] * 0.62, col[2] * 0.45], ring);
        }
      }
      for (const te of tears) {
        const bx = te.box; if (px < bx[0] || px > bx[2] || py < bx[1] || py > bx[3]) continue;
        // cracks: a fine dark split with a pale torn fibre edge on its lit side
        let cd = 1e9; for (const cr of te.cracks) for (let q = 1; q < cr.length; q++) cd = Math.min(cd, segD(px, py, cr[q - 1], cr[q]));
        if (cd < 0.5) k *= 0.68; else if (cd < 1.2) k *= 1.06;
        // hole: the torn outline itself is ragged (built into the polygon); the wall side and the
        // peeled flap share that one outline, and both show the same thin fibrous torn fringe
        const sH = (px - te.A[0]) * te.nx + (py - te.A[1]) * te.ny, tH = (px - te.A[0]) * te.hx + (py - te.A[1]) * te.hy;
        const hd = polyD(te.poly, px, py);
        const fr = 0.45 + sw(px / 7 + te.s, py / 7) * 0.9;          // fringe width varies pixel to pixel: torn fibres
        if (hd > 0) {                                     // bare plaster with old paste; a hairline of shadow from the paper's thickness
          const pl = 1 + pxNoise(X, Y, seed + 7) * 0.08 + (mottle(u * 3, v * 3) - 0.5) * 0.15;
          col = mix([126, 120, 106], [118, 100, 66], sstep(0.5, 0.8, sw(px / 40 + te.s, py / 40)) * 0.6);
          k = pl * (0.8 + 0.2 * sstep(0, 1.6, hd));
        } else if (hd > -fr) { col = mix(col, [214, 206, 184], 0.55); k = Math.max(k, 0.95); }   // torn edge: the paper's pale core
        // the flap: points of the hole folded over the hinge, foreshortened by the lift
        const src = sH / te.lift;
        if (src > 0 && (te.lift < 0 ? sH < 0 : sH > 0)) {
          const qx = te.A[0] + te.hx * tH + te.nx * src, qy = te.A[1] + te.hy * tH + te.ny * src;
          const fd = polyD(te.poly, qx, qy) * Math.abs(te.lift);              // distance to the torn edge, measured on screen
          if (fd > -0.5) {
            // the back of old wallpaper: never clean. Yellowed rag paper with visible fibres, brown blotches
            // of dried paste, and grey crumbs of plaster still stuck to it. Rolled, not flat: dark in the
            // fold, brightest where it faces the light, darker again at the tip.
            const t2 = clamp01(Math.abs(sH) / (Math.abs(te.lift) * 30)), faceL = clamp01(0.5 - (te.nx + te.ny) * 0.35 * Math.sign(-te.lift));
            const fx = Math.round(qx * 1.3), fy = Math.round(qy * 1.3);
            let bc = [196, 182, 148];
            bc = mix(bc, [150, 118, 74], sstep(0.45, 0.72, sw(qx / 26 + te.s, qy / 26)) * 0.65);                // dried paste
            bc = mix(bc, [176, 160, 124], (mottle(qx / cw * 4, qy / ch * 4) - 0.5) * 1.2 + 0.3);               // uneven yellowing
            if (pxNoise(fx, fy, seed + 21) > 0.46) bc = mix(bc, [150, 146, 134], 0.7);                         // plaster crumbs
            const fib = pxNoise(Math.round(qx * 2), Math.round(qy * 0.6), seed + 8) * 0.07 + pxNoise(X, Y, seed + 8) * 0.04;
            let fk = (0.62 + 0.42 * Math.sin(Math.PI * Math.min(1, t2 * 1.4 + 0.12)) * (0.7 + 0.5 * faceL)) * (1 + fib);
            if (fd < fr * 0.9) { bc = mix(bc, [222, 214, 192], 0.5); fk = Math.max(fk, 0.95); }             // same torn fringe as the wall side
            const al = clamp01((fd + 0.5) * sc);                                                               // anti-aliased torn outline
            col = mix([col[0] * k, col[1] * k, col[2] * k], [bc[0] * fk, bc[1] * fk, bc[2] * fk], al); k = 1;
            if (al >= 1) continue;
          }
        }
        // shadow the lifted flap throws, down and to the right
        const sx = px - 2.2, sy = py - 3, sHs = (sx - te.A[0]) * te.nx + (sy - te.A[1]) * te.ny, tHs = (sx - te.A[0]) * te.hx + (sy - te.A[1]) * te.hy, ss = sHs / te.lift;
        if (ss > 0 && (te.lift < 0 ? sHs < 0 : sHs > 0) && polyD(te.poly, te.A[0] + te.hx * tHs + te.nx * ss, te.A[1] + te.hy * tHs + te.ny * ss) > -1.5) k *= 0.62;
      }
      // the picture nail and its wire
      { const dx = px - nail.x, dy = py - nail.y, rr = Math.hypot(dx, dy);
        if (Math.hypot(dx - 1.2, dy - 1.8) < 2.6 && rr >= 2.2) k *= 0.55;                         // shadow
        let wd = 1e9, wq = 0; for (const wpts of wire) for (let q = 1; q < wpts.length; q++) { const dd = segD(px, py, wpts[q - 1], wpts[q]); if (dd < wd) { wd = dd; wq = q; } }
        if (wd < 2.6 && wd >= 0.9) { const sdd = segD(px - 1, py - 1.6, wire[0][0], wire[0][1]); void sdd; k *= 0.8; }       // wire shadow
        if (wd < 0.9) { const tw = (wq % 2) ? 1.25 : 0.8; col = [150 * tw, 140 * tw, 118 * tw]; k = 1; }                   // twisted brass-steel wire
        if (rr < 2.2) { const lit = 1 - (dx + dy) / 4; col = [70 * lit + 20, 70 * lit + 20, 74 * lit + 22]; k = 1; if (Math.hypot(dx + 0.8, dy + 0.8) < 0.7) col = [200, 200, 205]; }   // nail head
      }
      d[i] = col[0] * k; d[i + 1] = col[1] * k; d[i + 2] = col[2] * k; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 2. FROSTED GLASS DOOR PANEL (header, its own size). The office door's
  //    upper panel: acid-etched glass, lit from the hall behind, held in a
  //    dark varnished oak frame. Frosting scatters light, so it shows as a
  //    fine even grain over a soft glow; the glass is greener at its edges.
  //    The title goes on in CSS as gold leaf with a black outline, the way
  //    sign painters lettered office doors.
  // ---------------------------------------------------------------------
  function doorGlass(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, frame: 9 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = T.oakTable(W, H, seed, { scale: sc, oneBoard: true, light: [92, 58, 34], dark: [38, 22, 12], ringDepth: 0.45, fibre: 0.5, size: 0.8 });
    const g = c.getContext('2d'), im = g.getImageData(0, 0, W, H), d = im.data;
    const glow = Fbm(4, 2, 3, r), mot = Fbm(Math.max(10, Math.round(cw / 20)), Math.max(4, Math.round(ch / 20)), 2, r), F = opt.frame;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const ey = Math.min(py - F, ch - F - py);
      if (ey < 0) {                                            // the oak frame rails, a moulded edge lit along its top
        let k = 1; if (py < F) k *= py < 1.5 ? 1.25 : py > F - 2 ? 0.55 : 1; else k *= py > ch - 1.5 ? 0.6 : py < ch - F + 2 ? 1.18 : 1;
        d[i] *= k; d[i + 1] *= k; d[i + 2] *= k; continue;
      }
      const lightK = 0.86 + 0.16 * glow(u, v) + 0.06 * (1 - Math.abs(v - 0.45) * 2) - 0.06 * u;
      const grain = pxNoise(X, Y, seed + 3) * 0.07 + (mot(u, v) - 0.5) * 0.05;
      const edge = sstep(4, 0, ey);                            // glass thickness shows green where it meets the frame
      let col = [196, 192, 174];
      col = mix(col, [120, 136, 116], edge * 0.6);
      const k = (lightK + grain) * (ey < 1.2 ? 0.7 : 1);       // shadow of the frame's lip on the glass
      d[i] = col[0] * k; d[i + 1] = col[1] * k; d[i + 2] = col[2] * k;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 3. TYPEWRITER KEY BUTTONS (each button, its own size). The round keys of
  //    a 1920s typewriter: a black legend card under a domed glass or
  //    celluloid cap, held in a polished nickel ring. Stretched into a pill
  //    for long labels. Nickel is read from its reflections: bright above,
  //    a dark band through the middle, bright again below. The glass shows a
  //    soft crescent of reflected light toward the top left.
  // ---------------------------------------------------------------------
  function typeKey(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc, m = 1.5, R = ch / 2 - m, ring = Math.max(2.2, Math.min(3.2, R * 0.2));
    const sdf = (px, py) => {                                   // distance inside the pill (positive inside)
      const cx = Math.min(Math.max(px, m + R), cw - m - R), cy = ch / 2;
      return R - Math.hypot(px - cx, py - cy);
    };
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc;
      const e = sdf(px, py), a = clamp01(e * sc + 0.5);
      const sA = 0.45 * clamp01((sdf(px - 1, py - 1.6) + 1.5) / 2.5);   // cast shadow, lower right
      if (a <= 0) { d[i] = 10; d[i + 1] = 8; d[i + 2] = 6; d[i + 3] = 255 * sA; continue; }
      let col;
      if (e < ring) {                                           // nickel ring: a rounded bead, so its reflection follows the bead's slope
        const t = e / ring, ny = (py / ch);                     // 0 at outer edge, 1 at inner edge
        const bead = Math.sin(t * Math.PI);                     // bulge of the ring
        const refl = ny < 0.5 ? lerp(0.95, 0.35, sstep(0.15, 0.55, ny)) : lerp(0.35, 0.85, sstep(0.55, 0.95, ny));
        const v = (0.35 + 0.65 * refl) * (0.6 + 0.4 * bead) + (t < 0.5 && ny < 0.5 ? 0.08 : 0);
        col = [228 * v, 230 * v, 232 * v + 4];
        if (e < 0.8) col = col.map(x => x * 0.7);               // the ring's outer rim
      } else {                                                  // black legend card under a glass dome
        const ex = (px - ch / 2), inner = e - ring;
        const vign = 0.7 + 0.3 * sstep(0, 5, inner);
        let v = 22 * vign + pxNoise(X, Y, seed) * 3;
        // the dome's reflection: a soft pale crescent near the upper left of the cap, never across the words' middle
        const cyN = (py - ch / 2) / (R - ring);
        const cres = sstep(0.95, 0.35, Math.abs(cyN + 0.62)) * sstep(-0.2, -0.75, cyN) * sstep(cw * 0.75, cw * 0.15, px);
        v += 60 * cres;
        // a small hard glint at the top left
        const gx = px - (m + R * 0.75), gy = py - (m + ring + 2.2);
        if (gx * gx * 0.25 + gy * gy < 1.2) v = 230;
        col = [v, v, v * 1.02];
        if (inner < 1) col = col.map(x => x * 0.55);            // shadow where the glass meets the ring
        void ex;
      }
      const oa = a + sA * (1 - a), f = a / oa;
      d[i] = lerp(10, col[0], f); d[i + 1] = lerp(8, col[1], f); d[i + 2] = lerp(6, col[2], f); d[i + 3] = 255 * oa;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 4. MANILA CASE FOLDER (hero card, its own size). Heavy buff manila
  //    board: an even warm tone with long pale and dark fibres, softly
  //    darkened and scuffed at the edges from handling, a pressed score line
  //    near the left like a folder's spine, and a faint ring where a coffee
  //    cup once sat (kept to a corner, never under the words).
  // ---------------------------------------------------------------------
  function folder(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, base: '#d3bd86' }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc, B = hex(opt.base);
    const tone = Fbm(3, 3, 4, r), fineX = Fbm(Math.max(8, Math.round(cw / 3)), Math.max(30, Math.round(ch / 1.2)), 2, r), edge = Fbm(8, 8, 3, r);
    const ring = { x: cw - 34 - r() * 20, y: ch - 34 - r() * 16, R: 24 + r() * 4 };
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      let k = 1 + (tone(u, v) - 0.5) * 0.14 + (fineX(u, v) - 0.5) * 0.09 + pxNoise(X, Y, seed) * 0.05;
      const e = Math.min(px, py, cw - px, ch - py);
      k *= 1 - sstep(10, 0, e + (edge(u, v) - 0.5) * 8) * 0.22;      // handled edges
      if (Math.abs(px - 12) < 0.6) k *= 0.86; else if (Math.abs(px - 13.2) < 0.6) k *= 1.06;   // score line
      const rr = Math.hypot(px - ring.x, py - ring.y), rd = Math.abs(rr - ring.R);
      let col = B.slice();
      if (rd < 3) { const t = Math.exp(-rd * rd / 1.2) * 0.35 * (0.6 + 0.4 * Math.sin(Math.atan2(py - ring.y, px - ring.x) * 3 + 1)); col = mix(col, [120, 80, 40], t); }
      d[i] = col[0] * k; d[i + 1] = col[1] * k; d[i + 2] = col[2] * k * 0.98; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 5. BAKELITE PILOT LAMP (status mark, 30 x 32 area). A small jewel lens
  //    in a black Bakelite bezel, as on radios and switchboards of the day.
  //    On: warm amber glow with a halo. Off: dark amber glass, a glint only.
  // ---------------------------------------------------------------------
  function lamp(w, h, seed, opt) {
    opt = Object.assign({ scale: 1, on: false }, opt || {});
    const sc = opt.scale, W = Math.round(w * sc), H = Math.round(h * sc), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cx = w / 2, cy = h / 2, Rb = 9, Rl = 5.6;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, dx = px - cx, dy = py - cy, rr = Math.hypot(dx, dy);
      let col = [0, 0, 0], a = 0;
      if (opt.on && rr < 15) { const t = Math.pow(1 - rr / 15, 2) * 0.55; col = [255, 170, 70]; a = t; }       // halo
      const sh = 0.4 * clamp01((Rb + 0.5 - Math.hypot(dx - 1, dy - 1.5)));
      if (!opt.on && sh > 0) { col = [8, 6, 4]; a = Math.max(a, sh); }
      if (rr < Rb + 0.5) {
        const ab = clamp01(Rb + 0.5 - rr) * 1;
        const t = rr / Rb, lit = -(dx + dy) / (Rb * 1.4);
        let v = 26 + 30 * Math.max(0, lit) * Math.sin(t * Math.PI);                      // black Bakelite bezel with a soft sheen
        let bc = [v, v * 0.92, v * 0.85];
        if (rr < Rl + 0.6) {
          const al = clamp01(Rl + 0.6 - rr);
          let lc;
          if (opt.on) { const q = 1 - rr / Rl; lc = [255, lerp(150, 236, q * q), lerp(40, 170, q * q)]; }
          else { const q = 1 - rr / Rl; lc = [lerp(48, 92, q), lerp(24, 48, q), lerp(8, 14, q)]; }
          const gx = dx + 1.9, gy = dy + 2; if (gx * gx + gy * gy < 1.6) lc = [255, 240, 210];       // glint, top left
          bc = mix(bc, lc, al);
        }
        col = mix(col, bc, ab); a = a + (1 - a) * ab;
      }
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * a;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  global.TFOffice = { wallpaper, doorGlass, typeKey, folder, lamp, paper: I.laidPaper };
})(window);
