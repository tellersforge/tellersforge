/* Teller's Forge skin textures: "Deep Hauler" (far-future era, working cargo ship).
 * A tired, well-used freighter: rubber deck mat, brushed aluminium plates,
 * worn hazard-stripe paint, and frosted backlit acrylic keys.
 * Uses the shared helpers in ../lib/textures.js. See SOURCES.md.
 * Every painter takes real screen pixels (W, H) plus opt.scale
 * (devicePixelRatio), so fine detail stays one screen pixel in size.
 */
(function (global) {
  'use strict';
  const T = global.TFTex;
  const { mulberry32, Grid, Fbm, brushedField } = T;
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const sstep = (e0, e1, x) => { const t = clamp01((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  // a proper integer hash per screen pixel (mixes the bits, so no blocky pattern), -0.5..0.5
  const pxNoise = (X, Y) => { let n = Math.imul(X, 0x27d4eb2d) ^ Math.imul(Y + 0x9e37, 0x165667b1); n ^= n >>> 15; n = Math.imul(n, 0x85ebca6b); n ^= n >>> 13; n = Math.imul(n, 0xc2b2ae35); n ^= n >>> 16; return (n >>> 0) / 4294967296 - 0.5; };
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  // =====================================================================
  // 1. RUBBER DECK MAT (whole screen)
  //    Book of Shaders "Patterns": tile the plane (fract), draw one shape per
  //    tile. Here the shape is a raised round stud, offset every other row.
  //    The studs are a height map lit from the top left (as the leather).
  //    Dust collects in the low ground between studs; stud tops are rubbed
  //    smooth and a touch shinier where feet pass most.
  // =====================================================================
  function deckMat(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, pitch: 17, radius: 5.2, base: '#2a2c2d', dust: '#77726a' }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc;
    const dustN = Fbm(5, 4, 5, r), traffic = Fbm(2, 2, 3, r), scuff = Fbm(40, 30, 3, r);
    const B = hex(opt.base), D = hex(opt.dust), P = opt.pitch, R = opt.radius;
    const prof = dd => 1 - sstep(R - 1.3, R + 0.5, dd); // flat top, rounded shoulder
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc;
      const row = Math.floor(py / P), ox = (row & 1) ? P / 2 : 0;
      const fx = ((px + ox) % P) - P / 2, fy = (py % P) - P / 2, dd = Math.hypot(fx, fy);
      const h = prof(dd);
      // slope of the stud shoulder, lit from the top left
      const dh = prof(dd - 0.4) - prof(dd + 0.4), lit = dd > 0.01 ? dh * (-(fx + fy) / dd) * 0.7071 : 0;
      const u = px / cw, v = py / ch;
      let k = 1 + lit * 0.9 + h * 0.06;
      const t = traffic(u, v);
      k += h * sstep(0.45, 0.8, t) * 0.08;                    // rubbed stud tops
      // the flat mat between studs is matte (Danny): low contrast, a little darker
      const gc = lerp(0.45, 1, h);
      k += (scuff(u, v) - 0.5) * 0.08 * gc;                    // faint scuffs
      k += pxNoise(X, Y) * 0.07 * gc; // matte grain, one screen pixel
      k *= lerp(0.84, 1, h);
      let col = [B[0] * k, B[1] * k, B[2] * k];
      const dust = sstep(0.42, 0.85, dustN(u, v)) * (1 - h) * 0.22 + (1 - h) * 0.03;
      col = [lerp(col[0], D[0], dust), lerp(col[1], D[1], dust), lerp(col[2], D[2], dust)];
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    // soft vignette
    const vg = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.2, W / 2, H / 2, Math.max(W, H) * 0.75);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.45)');
    g.fillStyle = vg; g.fillRect(0, 0, W, H);
    return c;
  }


  // =====================================================================
  // 1b. STEEL FLOOR GRATING (whole screen) (Danny, 2026-12-08: other
  //    background surfaces than the rubber mat). Bar-grating floor panels as
  //    in a ship's corridor: each panel a frame of flat steel round a run of
  //    parallel bars, deep dark between the bars (the void under the deck),
  //    each bar's top worn brighter where feet pass, lit from the top left
  //    (left edge of a bar catches light, right edge falls dark); solid cross
  //    plates between panels; panel lengths and wear differ, so nothing tiles.
  // =====================================================================
  function grating(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const w = W / sc, h = H / sc, wear = Fbm(Math.max(3, Math.round(w / 160)), Math.max(3, Math.round(h / 160)), 4, r), grime = Fbm(Math.max(4, Math.round(w / 60)), Math.max(4, Math.round(h / 60)), 3, r);
    // rows of panels: each row its own height; cross plates between rows
    const rows = []; for (let y = -r() * 60; y < h; ) { const ph = 150 + r() * 70; rows.push({ y0: y, y1: y + ph, seed: r() }); y += ph; }
    const PITCH = 9, BAR = 4.4, FR = 9, PLATE = 14;
    for (let Y = 0; Y < H; Y++) {
      const py = (Y + 0.5) / sc; let row = rows[0]; for (const q of rows) if (py >= q.y0) row = q;
      const ry = py - row.y0, rh = row.y1 - row.y0;
      for (let X = 0; X < W; X++) {
        const i = (Y * W + X) * 4, px = (X + 0.5) / sc, u = px / w, v = py / h;
        let k, base = [86, 92, 96];
        const wr = wear(u, v), gr = grime(u, v);
        if (ry < PLATE) {
          // solid cross plate: flat steel, top edge lit, bottom edge shadowed, a faint diamond tread
          const tread = (Math.abs(((px + ry * 1.2) % 12) - 6) < 0.7 || Math.abs(((px - ry * 1.2 + 600) % 12) - 6) < 0.7) ? 0.9 : 1;
          k = 0.8 * tread * (ry < 1.2 ? 1.35 : ry > PLATE - 1.5 ? 0.55 : 1);
        } else if (ry < PLATE + FR || ry > rh - FR) {
          // the panel frame along the row
          const fy = ry < PLATE + FR ? ry - PLATE : rh - ry;
          k = 0.72 * (fy < 1.2 ? (ry < PLATE + FR ? 0.6 : 1.3) : 1);
        } else {
          // the bars: vertical, with the dark void between
          const ox = row.seed * PITCH, bx = ((px + ox) % PITCH + PITCH) % PITCH;
          if (bx > BAR) { const dv = (bx - BAR) / (PITCH - BAR); k = 0.1 + 0.12 * (1 - dv) * (ry > PLATE + FR + 3 ? 1 : 0.5); base = [40, 46, 50]; }
          else { k = 0.85 + 0.35 * sstep(0.45, 0.8, wr) * (0.6 + 0.4 * Math.sin(Math.PI * bx / BAR)); if (bx < 0.9) k *= 1.35; else if (bx > BAR - 0.9) k *= 0.55; }
        }
        k *= 1 + pxNoise(X, Y) * 0.05 - sstep(0.55, 0.85, gr) * 0.18;
        d[i] = base[0] * k; d[i + 1] = base[1] * k; d[i + 2] = base[2] * k * 1.02; d[i + 3] = 255;
      }
    }
    g.putImageData(im, 0, 0);
    return c;
  }
  // =====================================================================
  // 2. BRUSHED ALUMINIUM PLATE (painted at each panel's own size)
  //    The classic recipe (Purdy, "Brushed aluminum"): grey gradient, add
  //    monochrome noise, then motion-blur it along one direction. Our
  //    brushedField does the noise + blur at screen pixels, so the grain
  //    stays one pixel fine. Then: a few long fine scratches, a bevelled
  //    edge, and a socket-head screw in each corner.
  // =====================================================================
  function aluminium(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, base: '#b4babd', dark: '#8e9599', stroke: 40, strength: 0.032, screws: true, bevel: true }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const field = brushedField(W, H, Math.round(opt.stroke * sc), r), tone = Fbm(3, 2, 4, r), smudge = Fbm(6, 4, 4, r);
    const A = hex(opt.base), Dk = hex(opt.dark);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, u = X / W, v = Y / H;
      const t = clamp01(0.55 + (tone(u, v) - 0.5) * 0.5 - v * 0.15);   // soft light falloff, top to bottom
      let k = 1 + field[Y * W + X] * opt.strength + (smudge(u, v) - 0.5) * 0.05;
      d[i] = lerp(Dk[0], A[0], t) * k; d[i + 1] = lerp(Dk[1], A[1], t) * k; d[i + 2] = lerp(Dk[2], A[2], t) * k * 1.01; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    g.save(); g.scale(sc, sc);
    const w = W / sc, h = H / sc;
    // long fine scratches, almost along the brushing, very faint
    g.lineCap = 'round';
    for (let n = 0; n < Math.round(w * h / 16000); n++) {
      const x = r() * w, y = r() * h, L = lerp(20, 140, r()), a = (r() - 0.5) * 0.5, lite = r() < 0.6;
      g.strokeStyle = lite ? `rgba(255,255,255,${lerp(0.05, 0.12, r())})` : `rgba(30,35,40,${lerp(0.03, 0.08, r())})`;
      g.lineWidth = 1 / sc;
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + L / 2, y + Math.sin(a) * L / 2 + (r() - 0.5) * 3, x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke();
    }
    if (opt.bevel) { // 1 px lit top-left edge, dark bottom-right edge
      g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(0, 0, w, 1); g.fillRect(0, 0, 1, h);
      g.fillStyle = 'rgba(20,24,28,.55)'; g.fillRect(0, h - 1, w, 1); g.fillRect(w - 1, 0, 1, h);
    }
    if (opt.screws) for (const [x, y] of [[10, 10], [w - 10, 10], [10, h - 10], [w - 10, h - 10]]) screw(g, x, y, r);
    g.restore();
    return c;
  }

  // =====================================================================
  // 2b. OFF-WHITE MOULDED PANEL (Danny, 2026-12-08: off-white instead of
  //    brushed aluminium). Moulded fibreglass / plastic as on a working
  //    ship's interior: a warm off-white with a satin finish, no grain;
  //    a fine orange-peel skin, big soft rounded edges (the moulding rolls
  //    away: lit on the top-left, shaded on the bottom-right), a moulded
  //    groove set in from the edge, overhead light brighter at the top, and
  //    the grime of long use, gathered toward the bottom and the edges.
  // =====================================================================
  function moulded(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, base: '#e8e4da', shade: '#c9c3b5', grime: '#8e8370', radius: 12, roll: 9, groove: 13, band: null, bandCol: ['#8a5a34', '#bd8150', '#dfae80'] }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const w = W / sc, h = H / sc, R = opt.radius;
    const dirt = Fbm(Math.max(3, Math.round(w / 70)), Math.max(3, Math.round(h / 70)), 4, r), blot = Fbm(Math.max(4, Math.round(w / 25)), Math.max(4, Math.round(h / 25)), 3, r);
    const peelA = Fbm(Math.max(8, Math.round(w / 2.2)), Math.max(8, Math.round(h / 2.2)), 2, r);
    const B = hex(opt.base), S = hex(opt.shade), G = hex(opt.grime), Lx = -0.6, Ly = -0.8;
    // signed distance inside a rounded rectangle (positive inside), and the outward direction
    const sd = (px, py) => { const qx = Math.abs(px - w / 2) - (w / 2 - R), qy = Math.abs(py - h / 2) - (h / 2 - R); const ox = Math.max(qx, 0), oy = Math.max(qy, 0); return R - (Math.hypot(ox, oy) + Math.min(Math.max(qx, qy), 0)); };
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / w, v = py / h;
      const e = sd(px, py);
      // outward normal of the edge from the distance field
      const gx = sd(px + 0.5, py) - sd(px - 0.5, py), gy = sd(px, py + 0.5) - sd(px, py - 0.5), gm = Math.hypot(gx, gy) || 1, ox = -gx / gm, oy = -gy / gm;
      let t = 0.78 + 0.22 * (1 - v) + (dirt(u, v) - 0.5) * 0.12;              // overhead light: brighter at the top
      let k = 1 + (peelA(u, v) - 0.5) * 0.035 + pxNoise(X, Y) * 0.012;
      // rolled moulded edge: the surface curves down toward the edge, so it faces the light (top-left) or away
      if (e < opt.roll) { const sl = Math.pow(1 - Math.max(0, e) / opt.roll, 1.6); k *= 1 + 0.55 * sl * (ox * Lx + oy * Ly) - 0.12 * sl; }
      // moulded groove set in from the edge: its wall nearer the light is in shadow, the far wall catches light
      const gq = e - opt.groove;
      if (gq > -1.2 && gq < 1.2) { const side = (ox * Lx + oy * Ly); k *= gq < 0 ? 1 - 0.16 * Math.max(0.3, side) : 1 + 0.08 * Math.max(0, side); }
      let col = [lerp(S[0], B[0], t) * k, lerp(S[1], B[1], t) * k, lerp(S[2], B[2], t) * k];
      // padded caramel vinyl band set into the frame (Danny: cream and caramel on the frame bevel): pillowed
      // between its two seams, so it rolls down at both sides; lit from the top left like the rim
      if (opt.band && (opt.band[0] <= 0 || e > opt.band[0] - 0.6) && e < opt.band[1] + 0.6) {   // an outer band also fills everything past the edge, so no panel can show
        const [b0, b1] = opt.band, m = b0 <= 0 ? Math.min(1, (e - b0) / (b1 - b0) * 2) * 0.5 : (e - b0) / (b1 - b0), hgt = Math.sin(Math.PI * clamp01(m)), dh = Math.cos(Math.PI * clamp01(m));
        const lit = (ox * Lx + oy * Ly) * dh, tt = clamp01(0.55 + 0.45 * lit + (hgt - 0.6) * 0.25 + (peelA(u, v) - 0.5) * 0.08);
        const C0 = hex(opt.bandCol[0]), C1 = hex(opt.bandCol[1]), C2 = hex(opt.bandCol[2]);
        let bc = tt < 0.5 ? C0.map((q, n) => lerp(q, C1[n], tt * 2)) : C1.map((q, n) => lerp(q, C2[n], (tt - 0.5) * 2 * 0.7));
        const seam = b0 <= 0 ? b1 - e : Math.min(e - b0, b1 - e);                                    // a dark tuck where the vinyl meets the moulding
        if (b0 > 0 && seam < 0.8) bc = bc.map(q => q * ((b0 <= 0 ? 0.8 : 0.45) + (b0 <= 0 ? 0.2 : 0.55) * clamp01(seam / 0.8)));  // outer-only roll (Danny: no inner bevel): just a faint tuck at the page
        const aa = (b0 <= 0 ? 1 : clamp01((e - b0 + 0.6) / 0.6)) * clamp01((b1 + 0.6 - e) / 0.6);
        col = col.map((q, n) => lerp(q, bc[n] * (1 + pxNoise(X, Y) * 0.02), aa));
      }
      // grime: in soft patches, more toward the bottom and along the edges and the groove
      const gm2 = clamp01(sstep(0.55, 0.82, dirt(u * 1.7, v * 1.7)) * 0.09 + sstep(0.62, 0.8, blot(u, v)) * 0.05 + (1 - sstep(0, 26, e)) * 0.14 + v * v * 0.12 + (Math.abs(gq) < 2 ? 0.1 : 0));
      col = col.map((q, n) => lerp(q, G[n], gm2 * 0.6));
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // =====================================================================
  // 2c. CARAMEL VINYL CUSHION (each button, its own size) (Danny, 2026-12-08:
  //    the set's tan upholstery). A padded vinyl pad: the stuffing lifts the
  //    middle, so the edges roll down (a height map lit from the top left);
  //    a fine soft pebble grain kept low (leather/vinyl always soft); a broad
  //    satin sheen on the upper-left of the pad, never a hard shine.
  // =====================================================================
  function vinyl(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, base: '#bd8150', shade: '#8a5a34', hi: '#dfae80', radius: 7 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const w = W / sc, h = H / sc, R = Math.min(opt.radius, h / 2 - 1), pad = Math.min(9, h / 2.6);
    const pebble = Fbm(Math.max(6, Math.round(w / 1.6)), Math.max(6, Math.round(h / 1.6)), 2, r), tone = Fbm(3, 2, 3, r);
    const B = hex(opt.base), S = hex(opt.shade), Hh = hex(opt.hi), Lv = [-0.6, -0.8, 0.9], Lm = Math.hypot(...Lv), L = Lv.map(q => q / Lm);
    const sd = (px, py) => { const qx = Math.abs(px - w / 2) - (w / 2 - R), qy = Math.abs(py - h / 2) - (h / 2 - R); return R - (Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0)); };
    const ht = (px, py) => { const e = sd(px, py); return e <= 0 ? 0 : Math.sin(Math.min(1, e / pad) * Math.PI / 2); };
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / w, v = py / h;
      const e = sd(px, py);
      if (e <= -0.5) { d[i + 3] = 0; continue; }
      const hx = (ht(px + 0.5, py) - ht(px - 0.5, py)) * pad * 0.9, hy = (ht(px, py + 0.5) - ht(px, py - 0.5)) * pad * 0.9;
      const nm = Math.hypot(hx, hy, 1), dif = (-hx * L[0] - hy * L[1] + L[2]) / nm;
      let t = clamp01(0.5 + (dif - L[2]) * 1.4 + (tone(u, v) - 0.5) * 0.1);
      let col = t < 0.5 ? S.map((q, n) => lerp(q, B[n], t * 2)) : B.map((q, n) => lerp(q, Hh[n], (t - 0.5) * 2 * 0.6));
      const k = 1 + (pebble(u, v) - 0.5) * 0.06 + pxNoise(X, Y) * 0.015;
      const sheen = Math.exp(-(((u - 0.34) ** 2) / 0.06 + ((v - 0.32) ** 2) / 0.08)) * 0.16 * ht(px, py);
      col = col.map(q => Math.min(255, q * k + 255 * sheen * 0.5));
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * clamp01(e + 0.5);
    }
    g.putImageData(im, 0, 0);
    return c;
  }
  // a socket-head screw: domed head lit top-left, hex socket, thin shadow ring
  function screw(g, x, y, r) {
    const R = 4.2;
    g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(x + 0.5, y + 0.7, R + 0.6, 0, 7); g.fill();
    const hg = g.createRadialGradient(x - 1.5, y - 1.5, 0.3, x, y, R);
    hg.addColorStop(0, '#e6eaec'); hg.addColorStop(0.6, '#9aa1a5'); hg.addColorStop(1, '#5d6468');
    g.fillStyle = hg; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill();
    const a0 = r() * Math.PI / 3; g.fillStyle = '#25292c'; g.beginPath();
    for (let k = 0; k < 6; k++) { const a = a0 + k * Math.PI / 3; g[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * 1.7, y + Math.sin(a) * 1.7); }
    g.closePath(); g.fill();
  }

  // =====================================================================
  // 3. WORN HAZARD-STRIPE PAINT (header band)
  //    Stripes from the Book of Shaders "Patterns" chapter: fract() of a
  //    diagonal coordinate. Wear follows the procedural-wear guide: one
  //    shared wear noise, cut by a threshold; where the paint is gone the
  //    dark steel underneath shows, with a thin darker paint edge round each
  //    worn patch (paint has thickness). Wear is heavier near the band's
  //    edges, where it gets knocked (as the Substance "metal edge wear").
  // =====================================================================
  function hazard(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, period: 30, yellow: '#c99a2a', black: '#1c1d1e', steel: '#5d6266', wear: 0.71 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc;
    const wearN = Fbm(Math.max(4, Math.round(cw / 40)), 2, 5, r, 0.6), fade = Fbm(6, 1, 3, r), steelF = brushedField(W, H, Math.round(30 * sc), r);
    const Y1 = hex(opt.yellow), K = hex(opt.black), S = hex(opt.steel);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const s = ((px + py) / opt.period) % 1, aa = 0.7 / (opt.period * sc);
      const yel = sstep(0.5 - aa, 0.5 + aa, s) * (1 - sstep(1 - aa, 1, s)) + (1 - sstep(0, aa, s)) * 0; // soft stripe edges (no stair-steps)
      const f = 1 + (fade(u, v) - 0.5) * 0.25;
      let col = [lerp(K[0], Y1[0] * f, yel), lerp(K[1], Y1[1] * f, yel), lerp(K[2], Y1[2] * f * 0.95, yel)];
      const edge = Math.min(py, ch - py) / ch;                   // knocks along the band's edges
      const w = wearN(u, v) + (1 - sstep(0, 0.35, edge)) * 0.22;
      const t0 = opt.wear, t1 = t0 + 0.02;
      const gone = sstep(t0, t1, w), rim = sstep(t0 - 0.05, t0, w) * (1 - gone);
      const sk = 1 + steelF[Y * W + X] * 0.12;
      col = [lerp(col[0], S[0] * sk, gone), lerp(col[1], S[1] * sk, gone), lerp(col[2], S[2] * sk, gone)];
      const rk = 1 - rim * 0.35; col = [col[0] * rk, col[1] * rk, col[2] * rk];
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // =====================================================================
  // 4. FROSTED ACRYLIC (tile, for backlit keys and the display panel)
  //    A frosted face scatters light into a fine, even grain. Painted as
  //    single-screen-pixel speckles of light and dark over transparency;
  //    the blur, glow and glassy edge come from CSS (backdrop-filter,
  //    as in Josh Comeau's "Next-level frosted glass").
  // =====================================================================
  function frost(W, H, seed) {
    const r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cloud = Fbm(4, 4, 4, r); // frosting scatters light unevenly: soft milky clouds
    for (let k = 0; k < W * H; k++) {
      const i = k * 4, v = r(), x = k % W, y = (k / W) | 0, cl = cloud(x / W, y / H);
      d[i] = d[i + 1] = d[i + 2] = 255;
      d[i + 3] = Math.round(Math.abs(v - 0.5) * 2 * 12 + sstep(0.4, 0.75, cl) * 3); // faint one-pixel grain; clouds kept tiny so the tile never shows a repeat
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // =====================================================================
  // 5. DARK SCREEN GLASS (painted at each display's own size, never tiled)
  //    A switched-on black panel: near black, the faintest one-pixel grain
  //    so it isn't dead flat, and a soft falloff toward the corners.
  // =====================================================================
  function screen(W, H, seed) {
    const r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, u = X / W - 0.5, v = Y / H - 0.5;
      const k = 1 - Math.min(1, (u * u + v * v) * 1.4) * 0.35 + (r() - 0.5) * 0.12;
      d[i] = 11 * k; d[i + 1] = 14 * k; d[i + 2] = 16 * k; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  global.TFHaul = { deckMat, grating, aluminium, moulded, vinyl, hazard, frost, screen };
})(window);
