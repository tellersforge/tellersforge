/* Teller's Forge skin: "Hill Country House" (Iron Age Israel, about the 8th c. BC).
 * The main room of a stone house in the hill country: walls of pale, roughly dressed limestone laid in uneven courses
 * with small chinking stones; a lintel beam of olive wood with its wild swirling grain; pages of undyed linen; buttons
 * of red-slipped, hand-burnished pottery; a hero card of purple-dyed wool; small pinched clay lamps for status.
 * Everyday life only: no sacred objects, symbols or script.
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
  const hs1 = n => { let q = Math.imul(n * 374761393 + 977, 1274126177); q ^= q >>> 13; q = Math.imul(q, 1103515245); return ((q ^ (q >>> 16)) >>> 0) / 4294967296; };
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  const sdRound = (px, py, w, h, rr) => { const qx = Math.abs(px - w / 2) - (w / 2 - rr), qy = Math.abs(py - h / 2) - (h / 2 - rr); return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - rr; };
  const slopeLit = (hm, W, H, X, Y, k) => hm[Math.min(H - 1, Y + k) * W + Math.min(W - 1, X + k)] - hm[Math.max(0, Y - k) * W + Math.max(0, X - k)];

  // ---------------------------------------------------------------------
  // 1. HILL-COUNTRY STONE (whole screen). Pale cream-to-rose limestone, each
  //    stone roughly dressed so its face bulges and is pocked with chisel
  //    bites, laid in uneven courses in mud mortar; small chinking stones fill
  //    the gaps. Stones are warped Voronoi cells stretched along the course; no
  //    outlines, the edges read only by the face rolling down into the mortar.
  // ---------------------------------------------------------------------
  function stone(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const big = Cells(Math.max(3, Math.round(cw / 120)), Math.max(3, Math.round(ch / 60)), 0.8, r), small = Cells(Math.max(8, Math.round(cw / 28)), Math.max(8, Math.round(ch / 22)), 0.9, r);
    const warp = Fbm(Math.max(4, Math.round(cw / 120)), Math.max(4, Math.round(ch / 120)), 3, r), tone = Fbm(Math.max(4, Math.round(cw / 60)), Math.max(4, Math.round(ch / 60)), 4, r), grit = Fbm(Math.max(20, Math.round(cw / 3)), Math.max(20, Math.round(ch / 3)), 2, r);
    const hm = new Float32Array(W * H), cb = new Float32Array(W * H * 3);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch, j = Y * W + X;
      const wu = u + (warp(u, v) - 0.5) * 0.05 + (tone(u * 3, v * 3) - 0.5) * 0.012, wv = v + (warp(v, u) - 0.5) * 0.07 + (tone(v * 3, u * 3) - 0.5) * 0.02;
      const b = big(wu, wv), gap = (b.f2 - b.f1) * Math.min(cw / 120, ch / 60);
      let col, h;
      if (gap > 0.08) {
        const id = b.id, face = Math.sqrt(sstep(0.08, 0.7, gap));
        const hue = hs1(Math.floor(id * 9973)), lum = 0.9 + hs1(Math.floor(id * 7919) + 3) * 0.16;
        col = (hue < 0.45 ? mix([230, 208, 172], [236, 198, 176], hue / 0.45) : hue < 0.8 ? mix([224, 204, 160], [214, 196, 170], (hue - 0.45) / 0.35) : mix([210, 200, 184], [232, 214, 190], (hue - 0.8) / 0.2))
          .map(q => q * lum * (0.9 + (tone(u * 2, v * 2) - 0.5) * 0.24) * (0.95 + (grit(u, v) - 0.5) * 0.16));
        const bite = pxNoise(Math.floor(px / 2.2), Math.floor(py / 2.2), seed + Math.floor(id * 99)) > 0.38;
        h = face * 1.1 + (tone(u * 4 + id, v * 4) - 0.5) * 0.7 + (grit(u * 0.5, v * 0.5) - 0.5) * 0.25 - (bite ? 0.06 : 0);
        if (bite) col = col.map(q => q * 0.95);
      } else {
        const s2 = small(u, v), sg = (s2.f2 - s2.f1) * Math.min(cw / 28, ch / 22);
        if (sg > 0.18 && s2.id > 0.45) { col = mix([200, 184, 156], [180, 168, 150], s2.id).map(q => q * (0.95 + (grit(u, v) - 0.5) * 0.12)); h = sstep(0.18, 0.4, sg) * 0.35 - 0.2; }   // chinking stone
        else { col = [184, 156, 120].map(q => q * (0.94 + (grit(u, v) - 0.5) * 0.18)); h = -0.3 + (pxNoise(X, Y, seed + 5) > 0.6 ? 0.04 : 0); }                                    // mud mortar
      }
      hm[j] = h; cb[j * 3] = col[0]; cb[j * 3 + 1] = col[1]; cb[j * 3 + 2] = col[2];
    }
    const k = Math.max(1, Math.round(sc * 1.5));
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, j = Y * W + X, lit = slopeLit(hm, W, H, X, Y, k) * 1.4, m = 1 + Math.max(-0.45, Math.min(0.4, lit)), n = 1 + pxNoise(X, Y, seed) * 0.05;
      d[i] = cb[j * 3] * m * n; d[i + 1] = cb[j * 3 + 1] * m * n; d[i + 2] = cb[j * 3 + 2] * m * n; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 2. OLIVE-WOOD LINTEL (header, its own size). Olive wood: creamy yellow
  //    sapwood shot through with wild dark brown swirls and loops of figure,
  //    smoothed and oiled with one broad soft sheen; the ends of the beam a
  //    little darker, a rounded top edge lit and the underside in shade.
  // ---------------------------------------------------------------------
  function olive(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const wa = Fbm(Math.max(4, Math.round(cw / 140)), 3, 4, r), wb = Fbm(Math.max(6, Math.round(cw / 70)), 4, 4, r), tone = Fbm(Math.max(4, Math.round(cw / 100)), 3, 3, r);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const f = py * 0.24 + wa(u, v) * 14 + wb(u, v) * 11 + (tone(u * 4, v * 2) - 0.5) * 6;
      const sn = Math.abs(Math.sin(f)), wid = 0.12 + tone(u * 2, v) * 0.35, patch = sstep(0.38, 0.62, wa(u * 2.2 + 3, v * 0.7));
      const dark = (1 - sstep(wid * 0.6, wid, sn)) * (0.35 + 0.65 * patch), swirl = sstep(0.58, 0.8, wb(u * 1.3, v)) * patch;
      let col = mix([226, 198, 140], [204, 170, 112], tone(u * 3, v * 2)).map(q => q * (0.94 + (tone(u, v) - 0.5) * 0.14));
      col = mix(col, [104, 66, 34], Math.min(1, dark * 0.85 + swirl * 0.3));
      col = mix(col, [255, 240, 210], Math.exp(-(((v - 0.3) / 0.22) ** 2)) * 0.1);
      const end = Math.min(px, cw - px); if (end < 30) col = col.map(q => q * (0.85 + 0.15 * end / 30));
      if (py < 3) col = col.map(q => q * 1.1); if (py > ch - 4) col = col.map(q => q * (0.75 - (py - ch + 4) * 0.05));
      col = col.map(q => q * (1 + pxNoise(X, Y, seed) * 0.03));
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 3. UNDYED LINEN (pages, each its own size). Fine flax linen, the colour of
  //    oatmeal: a plain weave at screen pixels with the uneven thick-and-thin
  //    slubs that flax yarn has, a few darker flecks of straw, soft creases, and
  //    a rolled hem with a whipped stitch.
  // ---------------------------------------------------------------------
  function linen(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const tone = Fbm(Math.max(3, Math.round(cw / 120)), Math.max(3, Math.round(ch / 120)), 4, r), crease = Fbm(Math.max(3, Math.round(cw / 160)), Math.max(3, Math.round(ch / 160)), 3, r);
    const slubR = new Float32Array(H + 2).map((_, k) => hash(k, seed & 1023) > 0.93 ? 1 : 0), slubC = new Float32Array(W + 2).map((_, k) => hash(seed & 1023, k) > 0.94 ? 1 : 0);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const e = Math.min(px, py, cw - px, ch - py) + (hash(Math.floor(px), Math.floor(py)) - 0.5) * 0.6;
      if (e < 0) { d[i + 3] = 0; continue; }
      const over = (X + Y) & 1;
      let col = [224, 212, 186].map(q => q * (0.96 + (tone(u, v) - 0.5) * 0.08) * (over ? 1.015 : 0.985));
      if ((over ? slubC[X] : slubR[Y]) && pxNoise(X >> 3, Y >> 3, seed) > -0.1) col = col.map(q => q * 1.05);   // slubs
      if (pxNoise(Math.floor(px / 1.6), Math.floor(py / 1.6), seed + 4) > 0.4975) col = mix(col, [150, 120, 80], 0.6);   // straw flecks
      const cr = crease(u, v); col = col.map(q => q * (1 + (cr - 0.5) * 0.06));
      if (e < 5) { col = col.map(q => q * (e < 1.5 ? 0.88 : 0.96)); const along = Math.abs(px - cw / 2) / cw > Math.abs(py - ch / 2) / ch ? py : px; if (e > 2 && e < 3.6 && (along % 5) < 1.4) col = [170, 150, 116]; }
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * clamp01(e * sc);
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 4. BURNISHED RED SLIP (buttons, each its own size). Clay coated with a red
  //    slip and rubbed with a pebble while leather-hard, so it shines in fine
  //    horizontal burnish strokes (each stroke its own length and brightness),
  //    a little patchy where the burnishing missed. Raised, soft shadow.
  // ---------------------------------------------------------------------
  function slip(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, textW: 60 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const tone = Fbm(Math.max(3, Math.round(cw / 24)), 3, 4, r);
    const m = 3, rr = 9, w = cw - 2 * m, h = ch - 2 * m;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const sd = sdRound(px - m, py - m, w, h, rr), e = -sd;
      if (sd > 0) { const sh = 0.5 * clamp01((rr + 2 - sdRound(px - m - 1, py - m - 2, w, h, rr) - rr) / 3.5); d[i] = 14; d[i + 1] = 8; d[i + 2] = 4; d[i + 3] = 255 * sh; continue; }
      const gx = sdRound(px - m + 0.5, py - m, w, h, rr) - sdRound(px - m - 0.5, py - m, w, h, rr), gy = sdRound(px - m, py - m + 0.5, w, h, rr) - sdRound(px - m, py - m - 0.5, w, h, rr);
      let col = [150, 58, 36].map(q => q * (0.92 + (tone(u, v) - 0.5) * 0.2));
      const row = Math.floor(py / 1.6), seg = Math.floor((px + hash(row, 3) * 40) / (10 + hash(row, 7) * 20)), bur = hash(seg, row) * (tone(u * 2, v) > 0.35 ? 1 : 0.3);
      col = col.map(q => q * (1 + bur * 0.12));
      const rim = 1 - sstep(0, 5, e); col = col.map(q => q * (1 - (gx * 0.6 + gy * 0.8) * rim * 0.45));
      col = mix(col, [250, 200, 170], Math.exp(-(((v - 0.28) / 0.22) ** 2)) * 0.12);
      d[i] = col[0] + pxNoise(X, Y, seed) * 3; d[i + 1] = col[1] + pxNoise(X, Y, seed) * 3; d[i + 2] = col[2] + pxNoise(X, Y, seed) * 3; d[i + 3] = 255 * clamp01(e * sc + 0.5);
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 5. PURPLE WOOL (hero card, its own size). Hand-spun wool woven in a tabby,
  //    dyed a deep purple from sea snails (dark, reddish, never even: lighter and
  //    darker where the dye took differently), soft and slightly fuzzy, with a
  //    woven band of natural undyed wool along top and bottom.
  // ---------------------------------------------------------------------
  function wool(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const dye = Fbm(4, Math.max(4, Math.round(ch / 40)), 4, r), fuzz = Fbm(Math.max(20, Math.round(cw / 3)), Math.max(20, Math.round(ch / 3)), 2, r), B = 10, P = 3;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const e = Math.min(py, ch - py), cx = Math.floor(px / P), cy = Math.floor(py / P), over = (cx + cy) & 1, f = over ? (px / P - cx) : (py / P - cy), bump = Math.sin(clamp01(f) * Math.PI);
      let col;
      if (e < B) col = [214, 200, 172].map(q => q * (e < 2 || Math.abs(e - B / 2) < 0.8 ? 0.8 : 1));
      else col = mix([78, 24, 52], [104, 34, 66], sstep(0.35, 0.7, dye(u, v)));
      col = col.map(q => q * (0.86 + bump * 0.16) * (0.95 + (fuzz(u, v) - 0.5) * 0.12));
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 6. PINCHED LAMP (status marks, 30 x 32). An everyday clay saucer lamp seen
  //    from above, its rim pinched at one side to hold the wick, a little olive
  //    oil inside. On: a flame at the pinch, white-yellow core, soft halo.
  //    Off: a dark wick and no glow.
  // ---------------------------------------------------------------------
  function lamp(w, h, seed, opt) {
    opt = Object.assign({ scale: 1, on: false }, opt || {});
    const sc = opt.scale, W = Math.round(w * sc), H = Math.round(h * sc), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cx = 12.5, cy = 20, R = 9, sx = 21.5, sy = 18;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, x = (X + 0.5) / sc, y = (Y + 0.5) / sc, dx = x - cx, dy = y - cy, rr = Math.hypot(dx, dy);
      const a = Math.atan2(dy, dx), pinch = Math.max(0, Math.cos(a + 0.2)) ** 10 * 2.6, Re = R + pinch, inside = rr < Re;
      const fx = x - sx, fy = y - (sy - 4.8), fl = Math.hypot(fx / 2.4, fy > 0 ? fy / 3 : fy / 6.5);
      if (opt.on && fl < 1) { const col = mix([255, 252, 236], [255, 140, 30], sstep(0.2, 1, fl)); d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * clamp01((1 - fl) * 5); continue; }
      if (!inside) {
        const halo = opt.on ? clamp01(1 - Math.hypot(fx, fy) / 13) * 0.6 : 0, sh = 0.45 * clamp01((Re + 2 - Math.hypot(dx - 1, dy - 1.4)) / 3);
        if (halo > sh * 0.4) { d[i] = 255; d[i + 1] = 176; d[i + 2] = 80; d[i + 3] = 255 * halo * halo; } else { d[i] = 10; d[i + 1] = 6; d[i + 2] = 2; d[i + 3] = 255 * sh; }
        continue;
      }
      const t = rr / Re, n = -(dx * 0.6 + dy * 0.8) / Math.max(1, rr);
      let col = [196, 150, 110];
      if (t > 0.75) col = col.map(q => q * (1 + n * 0.3 * Math.sin((t - 0.75) / 0.25 * Math.PI)));
      else col = mix([150, 130, 60], [100, 84, 36], t).map(q => q * (1 - n * 0.15));     // olive oil inside
      if (Math.hypot(x - sx, y - sy) < 1.2) col = opt.on ? [255, 210, 130] : [20, 14, 8];
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * clamp01((Re - rr) * sc + 0.5);
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  global.TFIsrael = { stone, olive, linen, slip, wool, lamp };
})(window);
