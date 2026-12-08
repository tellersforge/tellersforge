/* Teller's Forge skin: "Mammoth Camp" (Ice Age, Upper Palaeolithic hunters' rock shelter).
 * The back of a limestone rock shelter smoked by many fires; a beam of mammoth tusk bound with sinew; pages of
 * peeled birch bark; buttons of smoothed reindeer antler; a hero card of reindeer pelt; stone fat lamps for status.
 * Materials and crafts only: no cave paintings or figurines.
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
  const hs1 = n => { let q = Math.imul(n * 374761393 + 977, 1274126177); q ^= q >>> 13; q = Math.imul(q, 1103515245); return ((q ^ (q >>> 16)) >>> 0) / 4294967296; };
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  const sdRound = (px, py, w, h, rr) => { const qx = Math.abs(px - w / 2) - (w / 2 - rr), qy = Math.abs(py - h / 2) - (h / 2 - rr); return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - rr; };
  const slopeLit = (hm, W, H, X, Y, k) => hm[Math.min(H - 1, Y + k) * W + Math.min(W - 1, X + k)] - hm[Math.max(0, Y - k) * W + Math.max(0, X - k)];


  // ---------------------------------------------------------------------
  // 1. ROCK-SHELTER WALL (whole screen). The back wall of a limestone rock
  //    shelter: buff-grey limestone in big soft lumps, with pale calcite
  //    flowstone running down in rounded vertical ribs, and the upper part
  //    blackened by the smoke of many fires. Height map lit from the top left.
  // ---------------------------------------------------------------------
  function cave(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const lump = Fbm(Math.max(4, Math.round(cw / 160)), Math.max(4, Math.round(ch / 160)), 5, r), fine = Fbm(Math.max(10, Math.round(cw / 30)), Math.max(10, Math.round(ch / 30)), 3, r);
    const flowX = Fbm(Math.max(6, Math.round(cw / 70)), 3, 3, r), flowA = Fbm(Math.max(4, Math.round(cw / 200)), 3, 2, r), soot = Fbm(Math.max(3, Math.round(cw / 300)), 3, 3, r), grit = Fbm(Math.max(20, Math.round(cw / 3)), Math.max(20, Math.round(ch / 3)), 2, r);
    const hm = new Float32Array(W * H), cb = new Float32Array(W * H * 3);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch, j = Y * W + X;
      const L = lump(u, v), f = fine(u, v);
      const rib = Math.pow(Math.abs(Math.sin((u * cw / (22 + flowA(u * 3, 0.3) * 30)) * Math.PI + flowX(u, v * 0.3) * 14)), 1.5), fa = sstep(0.5, 0.72, flowA(u, v * 0.2)) * sstep(0.1, 0.5, v + (flowX(u * 2, 0.5) - 0.5));
      let col = mix([176, 164, 144], [200, 186, 160], L).map(q => q * (0.94 + (f - 0.5) * 0.14) * (0.96 + (grit(u, v) - 0.5) * 0.12));
      col = mix(col, [228, 220, 204], fa * (0.4 + 0.4 * rib));
      const sm = sstep(0.3, 0.0, v + (soot(u, v) - 0.5) * 0.35) * 0.35; col = mix(col, [44, 40, 36], sm);
      if (pxNoise(Math.floor(px / 1.5), Math.floor(py / 1.5), seed) > 0.497) col = col.map(q => q * 0.8);
      hm[j] = L * 2.2 + (f - 0.5) * 0.6 + fa * rib * 0.35 + (grit(u, v) - 0.5) * 0.08;
      cb[j * 3] = col[0]; cb[j * 3 + 1] = col[1]; cb[j * 3 + 2] = col[2];
    }
    const k = Math.max(1, Math.round(sc * 2));
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, j = Y * W + X, lit = slopeLit(hm, W, H, X, Y, k) * 4, m = 1 + Math.max(-0.25, Math.min(0.25, lit)), n = 1 + pxNoise(X, Y, seed) * 0.04;
      d[i] = cb[j * 3] * m * n; d[i + 1] = cb[j * 3 + 1] * m * n; d[i + 2] = cb[j * 3 + 2] * m * n; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 2. MAMMOTH TUSK BEAM (header, its own size). A length of weathered
  //    mammoth ivory: cream with honey-brown staining, fine lengthwise cracks
  //    where the layers part, round in section (lit top, shaded below), and
  //    bound at intervals with wraps of dark sinew.
  // ---------------------------------------------------------------------
  function tusk(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const stain = Fbm(Math.max(4, Math.round(cw / 120)), 3, 4, r), cr = Fbm(Math.max(8, Math.round(cw / 40)), 4, 3, r);
    const wraps = [14 + r() * 8, 34 + r() * 8, cw - 36 - r() * 8, cw - 16 - r() * 8];
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const n = (v - 0.5) * 2, shade = 1 - Math.abs(n) ** 2 * 0.35 - Math.max(0, n) * 0.25;
      let col = mix([236, 224, 196], [196, 156, 98], sstep(0.4, 0.8, stain(u, v)) * 0.8);
      const lane = py * 1.4 + (cr(u, v) - 0.5) * 7, crack = hash(Math.floor(lane), seed & 255) > 0.9 && Math.abs(lane - Math.floor(lane) - 0.5) < 0.12 && cr(u * 3, v) > 0.45;
      if (crack) col = mix(col, [96, 72, 44], 0.7);
      col = col.map(q => q * (0.97 + (cr(u * 6, v * 3) - 0.5) * 0.06));
      for (const wx of wraps) { const dx = px - wx; if (Math.abs(dx) < 6) { const turn = Math.sin((dx - py * 0.45) * 2.1); col = [86, 62, 40].map(q => q * (0.65 + 0.55 * Math.pow(turn * 0.5 + 0.5, 0.7))); } }
      col = col.map(q => q * shade + Math.exp(-(((v - 0.28) / 0.12) ** 2)) * 18);
      col = col.map(q => q * (1 + pxNoise(X, Y, seed) * 0.03));
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 3. BIRCH BARK (pages, each its own size). A peeled sheet of birch bark:
  //    chalky white with a faint pink-tan cast, dark horizontal lenticels (short
  //    dashes, each its own length), thin papery layers lifting at the edges
  //    where the warm tan inner bark shows.
  // ---------------------------------------------------------------------
  function bark(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const tone = Fbm(Math.max(3, Math.round(cw / 140)), Math.max(3, Math.round(ch / 100)), 4, r), edge = Fbm(Math.max(6, Math.round((cw + ch) / 30)), 2, 3, r), streak = Fbm(3, Math.max(8, Math.round(ch / 6)), 2, r);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const per = (px + py) / (cw + ch), e = Math.min(px, py, cw - px, ch - py) - (edge(per * 4, 0.3) - 0.3) * 6;
      if (e < 0) { d[i + 3] = 0; continue; }
      let col = mix([238, 232, 220], [228, 210, 196], sstep(0.4, 0.75, tone(u, v))).map(q => q * (0.97 + (streak(u, v) - 0.5) * 0.06));
      const row = Math.floor(py / 7 + hash(Math.floor(px / 40), 9) * 0.0), rowY = (py / 7) - Math.floor(py / 7), cell = Math.floor(px / 22), cx0 = (hash(cell, row + 31) - 0.5) * 14, len = 2 + hash(cell, row + 57) * 7, on = hash(cell, row + (seed & 511)) > 0.86 && Math.abs(px - (cell + 0.5) * 22 - cx0) < len;
      if (on && Math.abs(rowY - 0.5) < 0.06) col = mix(col, [110, 84, 72], 0.32);
      if (e < 4) { const inner = sstep(4, 1, e) * (edge(per * 9, 0.7) > 0.5 ? 1 : 0.3); col = mix(col, [196, 130, 82], inner * 0.8); }
      col = col.map(q => q * (1 + pxNoise(X, Y, seed) * 0.02));
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * clamp01(e * sc);
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 4. ANTLER PLAQUE (buttons, each its own size). A slab cut from reindeer
  //    antler and rubbed smooth: grey-tan dense antler with fine lengthwise
  //    fibres and a soft polish, the rim left with the natural pearled bumps
  //    of the antler's outer surface. Raised, soft cast shadow; no outline.
  // ---------------------------------------------------------------------
  function antler(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, textW: 60 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const tone = Fbm(Math.max(3, Math.round(cw / 30)), 3, 4, r), fib = Fbm(Math.max(4, Math.round(cw / 40)), Math.max(10, Math.round(ch / 1.6)), 2, r);
    const m = 3, rr = 12, w = cw - 2 * m, h = ch - 2 * m;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const pearl = (hash(Math.floor(px / 2.4), Math.floor(py / 2.4) + 99) - 0.5) * 1.1, sd = sdRound(px - m, py - m, w, h, rr) + pearl * 0.6, e = -sd;
      if (sd > 0) { const sh = 0.5 * clamp01((2 - sdRound(px - m - 1, py - m - 2, w, h, rr)) / 3.5); d[i] = 14; d[i + 1] = 10; d[i + 2] = 6; d[i + 3] = 255 * sh; continue; }
      const gx = sdRound(px - m + 0.5, py - m, w, h, rr) - sdRound(px - m - 0.5, py - m, w, h, rr), gy = sdRound(px - m, py - m + 0.5, w, h, rr) - sdRound(px - m, py - m - 0.5, w, h, rr);
      let col = mix([206, 192, 166], [184, 166, 136], tone(u, v)).map(q => q * (0.96 + (fib(u, v) - 0.5) * 0.1));
      const rim = 1 - sstep(0, 5, e);
      if (e < 4) { const bump = hash(Math.floor(px / 2.2) + 7, Math.floor(py / 2.2)); col = mix(col, [150, 128, 98], (1 - e / 4) * 0.5).map(q => q * (0.9 + bump * 0.2)); }
      col = col.map(q => q * (1 - (gx * 0.6 + gy * 0.8) * rim * 0.4));
      col = mix(col, [255, 250, 236], Math.exp(-(((v - 0.3) / 0.25) ** 2)) * 0.12);
      const n = pxNoise(X, Y, seed) * 3; d[i] = col[0] + n; d[i + 1] = col[1] + n; d[i + 2] = col[2] + n; d[i + 3] = 255 * clamp01(e * sc + 0.5);
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 5. REINDEER PELT (hero card, its own size). Dense winter hair, grey-brown
  //    with paler tips, lying in one direction in short overlapping strokes,
  //    darker along a soft band, softly lit from the top left.
  // ---------------------------------------------------------------------
  function fur(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const tone = Fbm(Math.max(3, Math.round(cw / 120)), Math.max(3, Math.round(ch / 120)), 4, r), flow = Fbm(4, 4, 3, r);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const ca = Math.cos(1.2), sa = Math.sin(1.2), along = px * ca + py * sa + (flow(v, u) - 0.5) * 30, across = -px * sa + py * ca + (flow(u, v) - 0.5) * 14;
      const lw = 1.3, lf = across / lw, lane = Math.floor(lf), fr = lf - lane, seg = (along + hash(lane, 1) * 40) / (14 + hash(lane, 3) * 10), t = seg - Math.floor(seg), id = hash(lane, Math.floor(seg));
      let col = mix([62, 52, 42], [118, 102, 84], sstep(0.3, 0.75, tone(u, v)));
      const strand = Math.sin(fr * Math.PI) * (0.4 + 0.6 * Math.sin(t * Math.PI));
      col = col.map(q => q * (0.6 + 0.55 * strand * (0.7 + id * 0.5)));
      if (t > 0.7 && id > 0.35) col = mix(col, [206, 194, 172], 0.45 * strand * (t - 0.7) / 0.3);
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 6. STONE FAT LAMP (status marks, 30 x 32). A flat stone hollowed into a
  //    shallow bowl, holding rendered fat. On: a juniper wick burning at the
  //    rim, white-yellow core and soft halo. Off: a charred wick, no glow.
  // ---------------------------------------------------------------------
  function lamp(w, h, seed, opt) {
    opt = Object.assign({ scale: 1, on: false }, opt || {});
    const sc = opt.scale, W = Math.round(w * sc), H = Math.round(h * sc), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cx = 14, cy = 21, sx = 21, sy = 19;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, x = (X + 0.5) / sc, y = (Y + 0.5) / sc, dx = x - cx, dy = y - cy, a = Math.atan2(dy, dx);
      const Re = 10.5 * (1 + 0.06 * Math.sin(a * 3 + seed) + 0.04 * Math.sin(a * 5)), rr = Math.hypot(dx, dy * 1.3), inside = rr < Re;
      const fx = x - sx, fy = y - (sy - 4.8), fl = Math.hypot(fx / 2.4, fy > 0 ? fy / 3 : fy / 6.5);
      if (opt.on && fl < 1) { const col = mix([255, 252, 236], [255, 140, 30], sstep(0.2, 1, fl)); d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * clamp01((1 - fl) * 5); continue; }
      if (!inside) {
        const halo = opt.on ? clamp01(1 - Math.hypot(fx, fy) / 13) * 0.6 : 0, sh = 0.45 * clamp01((Re + 2 - Math.hypot(dx - 1, (dy - 1.4) * 1.3)) / 3);
        if (halo > sh * 0.4) { d[i] = 255; d[i + 1] = 176; d[i + 2] = 80; d[i + 3] = 255 * halo * halo; } else { d[i] = 10; d[i + 1] = 6; d[i + 2] = 2; d[i + 3] = 255 * sh; }
        continue;
      }
      const t = rr / Re, nn = -(dx * 0.6 + dy * 0.8) / Math.max(1, rr), gr = 1 + pxNoise(Math.floor(x * 2), Math.floor(y * 2), seed) * 0.12;
      let col;
      if (t > 0.62) col = [150, 140, 124].map(q => q * gr * (1 + nn * 0.3 * Math.sin((t - 0.62) / 0.38 * Math.PI)));
      else col = mix([236, 222, 180], [200, 180, 130], t / 0.62).map(q => q * (1 - nn * 0.1));     // fat
      if (Math.hypot(x - sx, y - sy) < 1.3) col = opt.on ? [255, 210, 130] : [24, 18, 12];
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * clamp01((Re - rr) * sc + 0.5);
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  global.TFIce = { cave, tusk, bark, antler, fur, lamp };
})(window);
