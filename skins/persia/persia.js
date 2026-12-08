/* Teller's Forge skin: "Garden Pavilion" (Safavid Persia, Isfahan, 17th century).
 * A pavilion off a walled garden: a wall of buff brick with glazed turquoise and cobalt bricks set among the plain
 * ones in a geometric lozenge pattern; a frieze of glazed tile with an eight-point star and cross pattern; pages of
 * burnished manuscript paper ruled with gold and blue frame lines inside a gold-flecked margin; polished turquoise
 * buttons; a hand-knotted madder-red carpet for the hero card; brass lanterns with amber glass for status.
 * Geometric ornament only: no script, no sacred words or symbols.
 * Uses ../lib/textures.js. Every painter takes real screen pixels (W, H) plus opt.scale (devicePixelRatio);
 * light from the top left; nothing repeats.
 */
(function (global) {
  'use strict';
  const T = global.TFTex;
  const { mulberry32, Fbm, Cells } = T;
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const sstep = (e0, e1, x) => { const t = clamp01((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const pxNoise = (X, Y, s) => { let n = Math.imul(X, 0x27d4eb2d) ^ Math.imul(Y + 0x9e37, 0x165667b1) ^ s; n ^= n >>> 15; n = Math.imul(n, 0x85ebca6b); n ^= n >>> 13; n = Math.imul(n, 0xc2b2ae35); n ^= n >>> 16; return (n >>> 0) / 4294967296 - 0.5; };
  const hash = (a, b) => { let n = Math.imul(a, 0x27d4eb2d) ^ Math.imul(b + 0x51ed, 0x165667b1); n ^= n >>> 15; n = Math.imul(n, 0x85ebca6b); n ^= n >>> 13; return (n >>> 0) / 4294967296; };
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  const sdRound = (px, py, w, h, rr) => { const qx = Math.abs(px - w / 2) - (w / 2 - rr), qy = Math.abs(py - h / 2) - (h / 2 - rr); return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - rr; };
  const slopeLit = (hm, W, H, X, Y, k) => hm[Math.min(H - 1, Y + k) * W + Math.min(W - 1, X + k)] - hm[Math.max(0, Y - k) * W + Math.max(0, X - k)];
  const TURQ = [38, 150, 156], COBALT = [30, 58, 140], GOLD = [204, 164, 84], BRASS = [190, 150, 80];

  // ---------------------------------------------------------------------
  // 1. BRICK WITH GLAZED BRICKS (whole screen). Buff fired brick in stretcher
  //    courses with wide recessed lime joints, and here and there whole bricks
  //    glazed turquoise or cobalt so that, seen together, they make a big
  //    geometric pattern of nested lozenges over the wall. Glaze is glossy and
  //    a little uneven, some glazed bricks chipped at a corner. Height map lit
  //    from the top left; joints sunk, no outlines.
  // ---------------------------------------------------------------------
  function brick(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const tone = Fbm(Math.max(4, Math.round(cw / 60)), Math.max(4, Math.round(ch / 60)), 4, r), grit = Fbm(Math.max(20, Math.round(cw / 4)), Math.max(20, Math.round(ch / 4)), 2, r);
    const BW = 40, BH = 13, J = 4, ox = r() * 400, oy = r() * 200, P = 12, lk = r() < 0.5 ? 1 : 2;   // pattern period in bricks
    const hm = new Float32Array(W * H), cb = new Float32Array(W * H * 3);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const px = (X + 0.5) / sc + ox, py = (Y + 0.5) / sc + oy, u = px / cw, v = py / ch, j = Y * W + X;
      const row = Math.floor(py / (BH + J)), fy = py - row * (BH + J), shift = (row & 1) * (BW + J) / 2;
      const col_ = Math.floor((px + shift) / (BW + J)), fx = px + shift - col_ * (BW + J);
      const inB = fx < BW && fy < BH, e = Math.min(fx, BW - fx, fy, BH - fy);
      let colr, h;
      if (!inB) { colr = [196, 184, 160].map(q => q * (0.95 + (grit(u, v) - 0.5) * 0.15)); h = -0.5 + (grit(u * 2, v * 2) - 0.5) * 0.1; }
      else {
        // pattern cell coordinates: bricks are 2 wide per course-height unit, so stretch x
        // lozenge pattern decided per brick from its centre: nested diamonds tiling the wall
        const PX = 13 * (BW + J), PY = 2 * 9 * (BH + J), bcx = col_ * (BW + J) - shift + BW / 2, bcy = row * (BH + J) + BH / 2;
        const qx = ((bcx % PX) + PX) % PX - PX / 2, qy = ((bcy % PY) + PY) % PY - PY / 2, dia = Math.abs(qx) / (PX / 2) + Math.abs(qy) / (PY / 2);
        const tb = 0.75 * (BW + J) / (PX / 2), ring = Math.abs(dia - 1) < tb ? 1 : Math.abs(dia - 0.5) < tb ? 2 : (dia < tb * 1.1 && lk) ? 3 : 0, glazed = ring > 0;
        const id = hash(col_ * 7 + 3, row);
        if (glazed) { const base = ring === 1 ? COBALT : TURQ; colr = base.map(q => q * (0.9 + id * 0.18 + (tone(u * 3, v * 3) - 0.5) * 0.2));
          const gl = Math.exp(-(((fy / BH) - 0.25) ** 2) / 0.04) * 0.25; colr = mix(colr, [220, 240, 240], gl);
          if (id > 0.85 && fx < 6 && fy < 5 && fx + fy < 7) colr = [176, 128, 88];         // chipped corner shows the clay
          h = 0.15; }
        else { colr = mix([186, 140, 96], [208, 168, 120], id).map(q => q * (0.93 + (tone(u, v) - 0.5) * 0.18) * (0.95 + (grit(u, v) - 0.5) * 0.14)); h = 0; }
        h -= (1 - sstep(0, 1.5, e)) * 0.3;
        h += (grit(u * 3, v * 3) - 0.5) * 0.08;
      }
      hm[j] = h; cb[j * 3] = colr[0]; cb[j * 3 + 1] = colr[1]; cb[j * 3 + 2] = colr[2];
    }
    const k = Math.max(1, Math.round(sc));
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, j = Y * W + X, lit = slopeLit(hm, W, H, X, Y, k) * 2.4, m = 1 + Math.max(-0.35, Math.min(0.35, lit)), n = 1 + pxNoise(X, Y, seed) * 0.05;
      d[i] = cb[j * 3] * m * n; d[i + 1] = cb[j * 3 + 1] * m * n; d[i + 2] = cb[j * 3 + 2] * m * n; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 2. TILE FRIEZE (header, its own size). A band of square glazed tiles laid
  //    as eight-point stars and crosses: cobalt stars with a turquoise centre,
  //    white crosses between, each tile glossy and a touch uneven, the joints
  //    thin and sunk; a plain turquoise border tile along the bottom.
  // ---------------------------------------------------------------------
  function frieze(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const tone = Fbm(Math.max(4, Math.round(cw / 30)), 4, 4, r);
    const bord = 8, S = 22, sy = ch - bord - S, WT = 30;                             // white wall tiles above, star band, border
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      let col, joint = 1;
      if (py >= ch - bord) { const t = (py - ch + bord) / bord; col = TURQ.map(q => q * (0.85 + (tone(u * 4, v) - 0.5) * 0.25)); if (t < 0.15) joint = 0.6; if (t > 0.8) col = col.map(q => q * 0.6);
        if (px - Math.floor(px / 24) * 24 < 0.9) joint = 0.65; }
      else if (py >= sy) {
        // star-and-cross band: 8-point stars (a square joined with the same square turned 45 degrees), crosses between
        const k = Math.floor(px / S), fx = px - k * S - S / 2, fy = py - sy - S / 2, ax = Math.abs(fx), ay = Math.abs(fy);
        const sq = Math.max(ax, ay), dm = (ax + ay) / Math.SQRT2, R = S * 0.34, st = Math.min(sq, dm), star = st < R, inner = Math.max(sq, dm) < R * 0.55;
        if (star) { col = (inner ? TURQ : COBALT).map(q => q * (0.9 + hash(k, 3) * 0.14 + (tone(u * 5, v) - 0.5) * 0.2)); if (Math.abs(st - R) < 0.7) joint = 0.6; }
        else col = [234, 230, 216].map(q => q * (0.95 + (tone(u * 5, v) - 0.5) * 0.08));
        if (py - sy < 1 || py - sy > S - 1) joint = 0.6;
        col = mix(col, [255, 255, 255], Math.exp(-(((py - sy) / S - 0.25) ** 2) / 0.04) * 0.15);
      } else {
        // plain white glazed wall tiles, each a touch different, glossy near its top, thin sunk joints
        const tx = Math.floor(px / WT), ty = Math.floor((py - sy) / WT), fx = px - tx * WT, fy = (py - sy) - ty * WT;
        col = [238, 234, 222].map(q => q * (0.96 + hash(tx, ty) * 0.04 + (tone(u * 3, v) - 0.5) * 0.05));
        col = mix(col, [255, 255, 255], Math.exp(-((fy / WT - 0.25) ** 2) / 0.03) * 0.12);
        if (fx < 0.9 || fy < 0.9) joint = 0.72;
        if (py < 2) col = col.map(q => q * 1.05);
      }
      col = col.map(q => q * joint * (1 + pxNoise(X, Y, seed) * 0.03));
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 3. MANUSCRIPT PAPER (pages, each its own size). Burnished, sized paper:
  //    smooth warm cream with a faint polish. Inside a margin flecked with gold
  //    (gold dust and small leaf flakes scattered on a tinted ground), the text
  //    field is ruled with frame lines: a gold band edged in black with a thin
  //    blue line inside it, as in Persian books.
  // ---------------------------------------------------------------------
  function folio(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const tone = Fbm(Math.max(3, Math.round(cw / 120)), Math.max(3, Math.round(ch / 120)), 4, r), fib = Fbm(Math.max(20, Math.round(cw / 3)), Math.max(20, Math.round(ch / 3)), 2, r);
    const M = 12;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const e = -sdRound(px, py, cw, ch, 2);
      if (e < 0) { d[i + 3] = 0; continue; }
      let col = [240, 228, 202].map(q => q * (0.97 + (tone(u, v) - 0.5) * 0.06) * (0.995 + (fib(u, v) - 0.5) * 0.02));
      if (e < M) {
        col = mix(col, [214, 196, 168], 0.45);                                        // tinted margin
        const fl = pxNoise(Math.floor(px / 1.3), Math.floor(py / 1.3), seed + 5), flake = pxNoise(Math.floor(px / 3.2), Math.floor(py / 2.4), seed + 9);
        if (fl > 0.43 || flake > 0.488) { const gk = 0.8 + (pxNoise(X, Y, seed + 3) + 0.5) * 0.5; col = GOLD.map(q => q * gk); }
      } else {
        const f = e - M;
        if (f < 1) col = [30, 24, 20];                                                // black edge
        else if (f < 4) col = GOLD.map(q => q * (1.05 - (f - 1) * 0.08));             // gold band
        else if (f < 5) col = [30, 24, 20];
        else if (f > 7 && f < 8.2) col = [44, 70, 140];                                 // thin blue line
      }
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * clamp01(e * sc);
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 4. TURQUOISE (buttons, each its own size). A slab of polished turquoise:
  //    sky-blue with soft greener patches and a fine web of brown matrix veins
  //    (kept out from under the text), domed a little so the top catches a broad
  //    soft light; thin gold bezel round it. Raised, with a soft cast shadow.
  // ---------------------------------------------------------------------
  function turquoise(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, textW: 60 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const tone = Fbm(Math.max(3, Math.round(cw / 24)), 3, 4, r), cells = Cells(Math.max(3, Math.round(cw / 16)), Math.max(2, Math.round(ch / 16)), 0.9, r);
    const m = 3, rr = 8, w = cw - 2 * m, h = ch - 2 * m, bz = 2.2, tw = opt.textW / 2 + 10;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const sd = sdRound(px - m, py - m, w, h, rr), e = -sd;
      if (sd > 0) { const sh = 0.5 * clamp01((rr + 2 - sdRound(px - m - 1, py - m - 2, w, h, rr) - rr) / 3.5); d[i] = 8; d[i + 1] = 10; d[i + 2] = 10; d[i + 3] = 255 * sh; continue; }
      const gx = sdRound(px - m + 0.5, py - m, w, h, rr) - sdRound(px - m - 0.5, py - m, w, h, rr), gy = sdRound(px - m, py - m + 0.5, w, h, rr) - sdRound(px - m, py - m - 0.5, w, h, rr);
      let col;
      if (e < bz) { const s = Math.cos(e / bz * Math.PI); col = GOLD.map(q => q * (1 - (gx * 0.6 + gy * 0.8) * s * 0.5)); }
      else {
        const t = tone(u, v); col = mix([92, 184, 190], [110, 176, 150], sstep(0.45, 0.7, t)).map(q => q * (0.95 + (t - 0.5) * 0.1));
        const cc = cells(u, v), vein = (cc.f2 - cc.f1) * 16, away = sstep(tw - 6, tw + 6, Math.abs(px - cw / 2));
        if (vein < 0.6 && away > 0) col = mix(col, [96, 70, 46], (1 - vein / 0.6) * 0.75 * away);
        const dome = clamp01((e - bz) / 6); col = col.map(q => q * (1 - (gx * 0.6 + gy * 0.8) * (1 - dome) * 0.35));
        const sheen = Math.exp(-(((v - 0.3) / 0.22) ** 2)) * 0.22; col = mix(col, [240, 255, 255], sheen);
      }
      d[i] = col[0] + pxNoise(X, Y, seed) * 3; d[i + 1] = col[1] + pxNoise(X, Y, seed) * 3; d[i + 2] = col[2] + pxNoise(X, Y, seed) * 3; d[i + 3] = 255 * clamp01(e * sc + 0.5);
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 5. KNOTTED CARPET (hero card, its own size). Hand-knotted wool: every knot
  //    a small rounded bump at screen pixels, the madder-red field showing abrash
  //    (soft bands where a new dye lot began), an indigo border with a row of
  //    small stepped diamonds in ivory, guard lines either side, and the pile
  //    lit from the top left. Pale text reads on the field.
  // ---------------------------------------------------------------------
  function carpet(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const abr = Fbm(3, Math.max(4, Math.round(ch / 50)), 3, r), tone = Fbm(Math.max(4, Math.round(cw / 40)), Math.max(4, Math.round(ch / 40)), 3, r);
    const KS = 2.2, B = 20;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const e = Math.min(px, py, cw - px, ch - py);
      const kx = Math.floor(px / KS), ky = Math.floor(py / KS), fx = px / KS - kx - 0.5, fy = py / KS - ky - 0.5;
      const qx = (kx + 0.5) * KS, qy = (ky + 0.5) * KS, qe = Math.min(qx, qy, cw - qx, ch - qy);   // colour decided per knot
      let col;
      if (qe < 3) col = [46, 30, 40];                                                  // overcast edge
      else if (qe < 4.5 || (qe > B - 1.5 && qe < B)) col = [214, 196, 160];           // ivory guard lines
      else if (qe < B - 1.5) {
        // border: indigo with small stepped diamonds in ivory along its middle
        const along = (Math.abs(qy - qe) < 0.01 || Math.abs(ch - qy - qe) < 0.01) ? qx : qy, mid = (qe - (4.5 + B - 1.5) / 2);
        const dm = Math.abs(((along % 22) + 22) % 22 - 11) + Math.abs(mid) * 1.4, stepped = Math.floor(dm / KS) * KS;
        col = stepped < 6 ? (stepped < 2.5 ? [170, 40, 34] : [222, 206, 170]) : [36, 46, 92];
      } else col = mix([150, 32, 30], [128, 26, 28], sstep(0.4, 0.6, abr(u, v)));       // madder field with abrash
      col = col.map(q => q * (0.93 + (tone(u, v) - 0.5) * 0.12) * (0.96 + hash(kx, ky) * 0.08));
      const bump = Math.cos(Math.min(1, Math.hypot(fx, fy) * 1.4) * Math.PI / 2), lit = (-fx * 0.6 - fy * 0.8) * 0.35;   // rounded knot lit top left
      col = col.map(q => q * (0.86 + bump * 0.14 + lit * bump));
      if (qe >= B && e - B < 4) col = col.map(q => q * (0.8 + 0.2 * (e - B) / 4));     // field sits just below the border pile
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 6. LANTERN (status marks, 30 x 32). A small brass lantern seen from the
  //    front: a pierced brass cap and base, amber glass between. On: the glass
  //    glows warm, hottest at the flame, with a soft halo. Off: dark amber glass.
  // ---------------------------------------------------------------------
  function lantern(w, h, seed, opt) {
    opt = Object.assign({ scale: 1, on: false }, opt || {});
    const sc = opt.scale, W = Math.round(w * sc), H = Math.round(h * sc), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cx = 15, top = 5, bot = 28;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, x = (X + 0.5) / sc, y = (Y + 0.5) / sc, dx = x - cx;
      // profile: cap dome 5-10, glass 10-23 (bulging), base 23-28, a small ring on top 2-5
      let hw = 0, part = '';
      if (y >= 2 && y < 5) { hw = 1.6; part = 'ring'; }
      else if (y >= 5 && y < 10) { hw = 2 + (y - 5) * 1.2; part = 'cap'; }
      else if (y >= 10 && y < 23) { hw = 6.2 + Math.sin((y - 10) / 13 * Math.PI) * 1.6; part = 'glass'; }
      else if (y >= 23 && y < bot) { hw = 7 - (y - 23) * 0.4; part = 'base'; }
      const inside = Math.abs(dx) < hw;
      if (!inside) {
        const halo = opt.on ? clamp01(1 - Math.hypot(dx, y - 16.5) / 15) * 0.55 : 0, sh = (y > 6 && y < bot + 2 && Math.abs(dx - 1.2) < hw + 1.5 && dx > 0) ? 0.35 : 0;
        if (halo > sh * 0.4) { d[i] = 255; d[i + 1] = 170; d[i + 2] = 70; d[i + 3] = 255 * halo * halo; } else { d[i] = 8; d[i + 1] = 5; d[i + 2] = 2; d[i + 3] = 255 * sh; }
        continue;
      }
      const n = -dx / hw; let col;
      if (part === 'glass') {
        const fl = Math.hypot(dx / 2.2, (y - 17) / 3.6);
        col = opt.on ? mix([255, 236, 180], [214, 110, 30], sstep(0, 1.2, fl)) : mix([110, 60, 20], [56, 28, 10], clamp01(Math.abs(n)));
        if (Math.abs(dx) < 0.7 || Math.abs(Math.abs(dx) - hw * 0.6) < 0.5) col = BRASS.map(q => q * 0.7);   // brass ribs over the glass
        col = mix(col, [255, 250, 230], Math.exp(-((dx + hw * 0.5) ** 2) / 0.6) * 0.35);
      } else {
        col = BRASS.map(q => q * (0.85 + n * 0.35));
        if (part === 'cap' && pxNoise(Math.floor(x * 1.2), Math.floor(y * 1.2), 7) > 0.3) col = opt.on ? [255, 190, 90] : [40, 26, 12];   // pierced holes
      }
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * clamp01((hw - Math.abs(dx)) * sc + 0.5);
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  global.TFPersia = { brick, frieze, folio, turquoise, carpet, lantern };
})(window);
