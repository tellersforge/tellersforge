/* Teller's Forge skin: "Philosopher's Stoa" (Classical Greece, Athens, 5th to 4th c. BC).
 * A covered colonnade on the agora where people teach, argue and post public notices: a wall of honey-coloured
 * limestone ashlar in even courses, each block with a smooth drafted margin round a point-dressed face; a white
 * marble frieze with a painted running key; notice boards whitened with gypsum (the Athenian way of posting
 * notices); black-glaze buttons with a reserved clay line like the painted pots; a dark bronze plaque with silver
 * inlay for the hero card; small black-glaze oil lamps for status.
 * Uses ../lib/textures.js. Every painter takes real screen pixels (W, H) plus opt.scale (devicePixelRatio);
 * light from the top left; nothing repeats.
 */
(function (global) {
  'use strict';
  const T = global.TFTex;
  const { mulberry32, Fbm } = T;
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const sstep = (e0, e1, x) => { const t = clamp01((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const pxNoise = (X, Y, s) => { let n = Math.imul(X, 0x27d4eb2d) ^ Math.imul(Y + 0x9e37, 0x165667b1) ^ s; n ^= n >>> 15; n = Math.imul(n, 0x85ebca6b); n ^= n >>> 13; n = Math.imul(n, 0xc2b2ae35); n ^= n >>> 16; return (n >>> 0) / 4294967296 - 0.5; };
  const hash = (a, b) => { let n = Math.imul(a, 0x27d4eb2d) ^ Math.imul(b + 0x51ed, 0x165667b1); n ^= n >>> 15; n = Math.imul(n, 0x85ebca6b); n ^= n >>> 13; return (n >>> 0) / 4294967296; };
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  const sdRound = (px, py, w, h, rr) => { const qx = Math.abs(px - w / 2) - (w / 2 - rr), qy = Math.abs(py - h / 2) - (h / 2 - rr); return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - rr; };
  const slopeLit = (hm, W, H, X, Y, k) => hm[Math.min(H - 1, Y + k) * W + Math.min(W - 1, X + k)] - hm[Math.max(0, Y - k) * W + Math.max(0, X - k)];

  // ---------------------------------------------------------------------
  // 1. LIMESTONE ASHLAR (whole screen). Honey-coloured shelly limestone laid
  //    in even courses (isodomic), joints so fine they are only a hairline of
  //    shade. Each block: a smooth drafted margin cut with a flat chisel round
  //    its edge, and inside it a face dressed with a point, so it is stippled
  //    with tiny pits and stands a hair proud. Small pores and shell bits.
  //    No outlines: a block edge shows only by the margin and the light.
  // ---------------------------------------------------------------------
  function ashlar(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const tone = Fbm(Math.max(4, Math.round(cw / 80)), Math.max(4, Math.round(ch / 80)), 4, r), weath = Fbm(Math.max(3, Math.round(cw / 220)), Math.max(3, Math.round(ch / 220)), 3, r);
    const CH = 74, courseOff = [];
    for (let k = 0; k < Math.ceil(ch / CH) + 2; k++) courseOff.push(r() * 400);
    const hm = new Float32Array(W * H), cb = new Float32Array(W * H * 3);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch, j = Y * W + X;
      const row = Math.floor(py / CH), fy = py - row * CH;
      // blocks along the course: lengths 150-260, each course starting at its own offset
      let x0 = -courseOff[row], bi = 0, L = 150 + hash(0, row * 13) * 110;
      while (x0 + L <= px) { x0 += L; bi++; L = 150 + hash(bi, row * 13) * 110; }
      const fx = px - x0, e = Math.min(fx, L - fx, fy, CH - fy), id = hash(bi * 7 + 1, row);
      const base = mix([226, 176, 112], [238, 196, 138], id).map(q => q * (0.93 + (tone(u, v) - 0.5) * 0.16));
      let col = mix(base, [204, 170, 130], sstep(0.6, 0.85, weath(u, v)) * 0.3);   // weathered grey where rain runs
      const M = 8 + hash(bi, row + 5) * 2;                                          // drafted margin width
      let h = 0;
      if (e < M) { h = -0.15 + 0.02 * Math.sin(fx * 1.9 + fy * 0.4); col = col.map(q => q * 1.03); }   // chiselled margin: smooth, fine strokes
      else { const pit = pxNoise(Math.floor(px / 1.6), Math.floor(py / 1.6), seed + bi) > 0.4 ? 1 : 0;      // point-dressed face, proud
        h = 0.1 + sstep(M, M + 3, e) * 0.12 - pit * 0.09 + (tone(u * 3, v * 3) - 0.5) * 0.08; if (pit) col = col.map(q => q * 0.97); }
      h -= (1 - sstep(0, 1.2, e)) * 0.35;                                           // hairline joint, blended over 1 px
      if (pxNoise(X, Y, seed + 9) > 0.485) col = col.map(q => q * 0.8);             // pores
      if (pxNoise(X >> 1, Y >> 1, seed + 11) > 0.493) col = mix(col, [240, 228, 200], 0.6);   // shell bits
      hm[j] = h; cb[j * 3] = col[0]; cb[j * 3 + 1] = col[1]; cb[j * 3 + 2] = col[2];
    }
    const k = Math.max(1, Math.round(sc));
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, j = Y * W + X, lit = slopeLit(hm, W, H, X, Y, k) * 2.6;
      const m = 1 + Math.max(-0.35, Math.min(0.35, lit)), n = 1 + pxNoise(X, Y, seed) * 0.07;
      d[i] = cb[j * 3] * m * n; d[i + 1] = cb[j * 3 + 1] * m * n; d[i + 2] = cb[j * 3 + 2] * m * n; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 2. MARBLE FRIEZE (header, its own size). A band of warm white marble,
  //    fine-grained with faint soft clouding (no lightning veins), a small
  //    raised moulding along the top, and along the bottom a painted running
  //    key in red ochre between two painted lines, the paint worn thin in
  //    places. The key is a single hook rising off a continuous base line.
  // ---------------------------------------------------------------------
  const KEY = ['#####.', '#...#.', '#.###.', '#.....', '######'];
  function frieze(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cloud = Fbm(Math.max(4, Math.round(cw / 70)), 4, 5, r), wear = Fbm(Math.max(6, Math.round(cw / 18)), 4, 4, r), grit = Fbm(Math.max(20, Math.round(cw / 5)), 8, 2, r);
    const cell = 3.2, bandH = KEY.length * cell, by0 = ch - bandH - 9;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      let col = [236, 230, 218].map(q => q * (0.95 + (cloud(u, v) - 0.5) * 0.1) * (0.985 + (grit(u, v) - 0.5) * 0.05));
      if (py < 7) col = col.map(q => q * (py < 1.5 ? 1.05 : py < 4.5 ? 1.0 - (py - 1.5) * 0.02 : 0.84));      // moulding: lit top, shade under
      if (py > ch - 4) col = col.map(q => q * 0.82);                                 // under edge in shade
      let paint = 0;
      const ky = py - by0;
      if (ky >= 0 && ky < bandH) { const cx = Math.floor(px / cell) % 6, cy = Math.floor(ky / cell); if (KEY[cy][cx] === '#') paint = 1; }
      if (Math.abs(py - (by0 - 4)) < 0.9 || Math.abs(py - (by0 + bandH + 3)) < 0.9) paint = 1;   // framing lines
      if (paint) { const w = sstep(0.62, 0.8, wear(u, v)) * 0.8 + (pxNoise(X, Y, seed) > 0.3 ? 0.25 : 0); col = mix(col, [150, 58, 36], 0.85 * (1 - clamp01(w))); }
      col = col.map(q => q * (1 + pxNoise(X, Y, seed + 1) * 0.04));
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 3. WHITENED BOARD (pages, each its own size). A wooden notice board
  //    coated in gypsum white, as Athenians posted public notices: a chalky
  //    off-white skin with broad brush marks running along the board, the pine
  //    grain faintly showing through, the edges rounded and worn so a little
  //    bare wood shows at the corners, and a few chips in the coat.
  // ---------------------------------------------------------------------
  function board(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const tone = Fbm(Math.max(3, Math.round(cw / 120)), Math.max(3, Math.round(ch / 120)), 4, r), brush = Fbm(3, Math.max(20, Math.round(ch / 3)), 3, r);
    const grainW = Fbm(4, Math.max(8, Math.round(ch / 14)), 3, r), chips = Fbm(Math.max(6, Math.round(cw / 25)), Math.max(6, Math.round(ch / 25)), 4, r);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const e = -sdRound(px, py, cw, ch, 3);
      if (e < 0) { d[i + 3] = 0; continue; }
      let col = [234, 228, 212].map(q => q * (0.96 + (tone(u, v) - 0.5) * 0.08));
      const gl = Math.sin((py + grainW(u, v) * 30) * 0.9 + Math.sin(px * 0.004) * 4);  // pine grain ghosting through
      col = col.map(q => q * (1 - Math.max(0, gl - 0.6) * 0.06));
      col = col.map(q => q * (1 + (brush(u * 0.3, v) - 0.5) * 0.05));                 // brush marks along the board
      const ch2 = chips(u, v); const cd = Math.min(Math.hypot(px, py), Math.hypot(cw - px, py), Math.hypot(px, ch - py), Math.hypot(cw - px, ch - py)), bare = cd < 4 + ch2 * 3 && e < 1.2 + ch2;
      if (bare) col = mix([198, 160, 112], [176, 136, 90], clamp01(gl * 0.5 + 0.5)).map(q => q * (0.95 + (tone(u * 4, v) - 0.5) * 0.1));
      if (e < 2.5) col = col.map(q => q * (py < ch / 2 && px < cw - 3 && py < cw ? 1.02 : 0.88));   // rounded edge
      col = col.map(q => q * (1 + pxNoise(X, Y, seed) * 0.03));
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * clamp01(e * sc);
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 4. BLACK-GLAZE PLAQUE (buttons, each its own size). Fired clay coated in
  //    the lustrous black gloss of Athenian pots, with a thin line left in bare
  //    orange clay just inside the rim (as the painters reserved lines), the
  //    clay showing at the very edge. A broad soft sheen near the top, never
  //    small smears. Raised: lit top edge, dark under it, a soft cast shadow.
  // ---------------------------------------------------------------------
  function glaze(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, textW: 60 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const tone = Fbm(Math.max(3, Math.round(cw / 40)), 3, 3, r);
    const m = 3, rr = 4, w = cw - 2 * m, h = ch - 2 * m;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const sd = sdRound(px - m, py - m, w, h, rr), e = -sd;
      if (sd > 0) { const sh = 0.5 * clamp01((rr + 2 - sdRound(px - m - 1, py - m - 2, w, h, rr) - rr) / 3.5); d[i] = 14; d[i + 1] = 8; d[i + 2] = 4; d[i + 3] = 255 * sh; continue; }
      let col = [26, 22, 20].map(q => q * (0.94 + (tone(u, v) - 0.5) * 0.14));
      if (e < 1.4) col = [178, 98, 56];                                              // clay at the very edge
      else if (Math.abs(e - 4.6) < 0.75) col = [196, 112, 64].map(q => q * (0.95 + (tone(u * 5, v) - 0.5) * 0.15));   // reserved line
      const gx = sdRound(px - m + 0.5, py - m, w, h, rr) - sdRound(px - m - 0.5, py - m, w, h, rr);
      const gy = sdRound(px - m, py - m + 0.5, w, h, rr) - sdRound(px - m, py - m - 0.5, w, h, rr), rim = 1 - sstep(1.4, 3.2, e);
      col = col.map(q => q * (1 - (gx * 0.6 + gy * 0.8) * rim * 0.45));
      if (e >= 1.4 && Math.abs(e - 4.6) >= 0.75) {
        const sheen = Math.exp(-(((v - 0.25) / 0.2) ** 2)) * (0.55 + 0.45 * Math.sin(u * Math.PI)) * 0.2;   // broad window sheen, a faint blue-black lustre
        col = mix(col, [150, 160, 176], sheen);
        if (rim > 0 && gy < 0) col = mix(col, [120, 120, 128], rim * -gy * 0.35);
      }
      d[i] = col[0] + pxNoise(X, Y, seed) * 3; d[i + 1] = col[1] + pxNoise(X, Y, seed) * 3; d[i + 2] = col[2] + pxNoise(X, Y, seed) * 3; d[i + 3] = 255 * clamp01(e * sc + 0.5);
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 5. BRONZE PLAQUE (hero card, its own size). A cast bronze plaque darkened
  //    to a deep brown with age, a broad soft sheen across its middle, green
  //    patina gathered at the rim and corners, a raised rolled rim (lit top,
  //    dark bottom), and a domed rivet in each corner. Text reads as silver inlay.
  // ---------------------------------------------------------------------
  function bronze(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const tone = Fbm(5, 5, 4, r), pat = Fbm(Math.max(4, Math.round(cw / 30)), Math.max(4, Math.round(ch / 30)), 4, r), rimW = 7;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const e = -sdRound(px, py, cw, ch, 6);
      if (e < 0) { d[i + 3] = 0; continue; }
      let col = [86, 58, 34].map(q => q * (0.9 + (tone(u, v) - 0.5) * 0.24));
      const sheen = Math.exp(-(((u + v * 0.5 - 0.6) / 0.32) ** 2)) * 0.22;           // one broad soft sheen
      col = mix(col, [196, 150, 96], sheen);
      if (e < rimW) { const t = e / rimW, s = Math.cos(t * Math.PI);                  // rolled rim: rounded profile
        const top = py < ch - py && py < Math.min(px, cw - px) + 2, left = px < cw - px && px < Math.min(py, ch - py) + 2;
        const facing = (top || left) ? 1 : -1; col = col.map(q => q * (1 + facing * s * 0.3)); }
      const pg = sstep(0.5, 0.75, pat(u, v)) * (1 - sstep(4, 22, e)) + sstep(0.72, 0.9, pat(u * 1.7, v * 1.7)) * 0.4;
      col = mix(col, [86, 128, 104], clamp01(pg) * 0.75);                            // green patina at rim and corners
      for (const [rx, ry] of [[14, 14], [cw - 14, 14], [14, ch - 14], [cw - 14, ch - 14]]) {
        const dx = px - rx, dy = py - ry, dd = Math.hypot(dx, dy);
        if (dd < 4.2) { const n = (-dx * 0.6 - dy * 0.8) / 4.2; col = [120, 84, 48].map(q => q * (1 + n * 0.55)); }
        else if (dd < 6.5 && dx + dy > 0) col = col.map(q => q * (0.75 + 0.25 * (dd - 4.2) / 2.3));
      }
      col = col.map(q => q * (1 + pxNoise(X, Y, seed) * 0.06));
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * clamp01(e * sc);
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 6. OIL LAMP (status marks, 30 x 32). A small black-glaze oil lamp seen
  //    from above: round body, a dark filling hole, a short nozzle toward the
  //    upper right. On: a flame at the nozzle, white-yellow at its core, orange
  //    at the tip, with a soft warm halo. Off: a charred wick and no glow.
  // ---------------------------------------------------------------------
  function lamp(w, h, seed, opt) {
    opt = Object.assign({ scale: 1, on: false }, opt || {});
    const sc = opt.scale, W = Math.round(w * sc), H = Math.round(h * sc), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    // terracotta lamp seen from above, long axis left to right: oval body, a long nozzle to the right with the wick
    // hole at its tip, a small dark filling hole in the sunk top. The flame stands over the wick.
    const cx = 10, cy = 21, ax = 7.2, ay = 5.6, tipX = 23, tipY = 21;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, x = (X + 0.5) / sc, y = (Y + 0.5) / sc, dx = x - cx, dy = y - cy;
      const eb = Math.hypot(dx / ax, dy / ay), [nd, nt] = (() => { const t = clamp01((x - cx) / (tipX - cx)); return [Math.abs(y - cy) - (3 - t * 0.9), t]; })();
      const inBody = eb < 1, inNoz = x > cx && x < tipX + 2.1 && (nd < 0 || Math.hypot(x - tipX, y - tipY) < 2.1);
      const fx = x - tipX, fy = y - (tipY - 5.5), fl = Math.hypot(fx / 2.6, fy > 0 ? fy / 3.4 : fy / 7.5);
      if (opt.on && fl < 1) { const col = mix([255, 252, 236], [255, 140, 30], sstep(0.2, 1, fl + Math.max(0, -fy) * 0.03));
        d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * clamp01((1 - fl) * 5); continue; }
      if (!inBody && !inNoz) {
        const halo = opt.on ? clamp01(1 - Math.hypot(fx, fy) / 13) * 0.6 : 0;
        const sh = 0.45 * clamp01(1.6 - Math.hypot((dx - 1) / ax, (dy - 1.4) / ay)) * 1.2;
        if (halo > sh * 0.4) { d[i] = 255; d[i + 1] = 176; d[i + 2] = 80; d[i + 3] = 255 * halo * halo; } else { d[i] = 10; d[i + 1] = 6; d[i + 2] = 2; d[i + 3] = 255 * clamp01(sh); }
        continue;
      }
      let col = [186, 104, 60];
      if (inBody) { const n = (-dx / ax * 0.6 - dy / ay * 0.8), prof = Math.sin(clamp01(eb) * Math.PI * 0.5);
        col = col.map(q => q * (1 + n * prof * 0.35));
        if (eb < 0.62) col = col.map(q => q * (eb > 0.52 ? 0.78 : 0.92));            // sunk top inside a raised ring
        if (Math.hypot(dx + 0.8, dy) < 1.4) col = [30, 14, 8];                          // filling hole
      } else { col = col.map(q => q * (1 - (y - cy) * 0.08)); if (Math.hypot(x - tipX, y - tipY) < 1.3) col = opt.on ? [255, 210, 130] : [16, 10, 6]; }
      const edge = inBody ? (1 - eb) * ay : Math.max(-nd, 2.1 - Math.hypot(x - tipX, y - tipY));
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * clamp01(edge * sc + 0.5);
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  global.TFGreek = { ashlar, frieze, board, glaze, bronze, lamp };
})(window);
