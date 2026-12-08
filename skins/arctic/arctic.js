/* Teller's Forge skin: "Snow House" (stone-age far north; no particular people).
 * A wall of cut snow blocks; a whalebone beam; pages of bleached sealskin; buttons of soapstone; a hero card of seal
 * fur; soapstone oil lamps for status. Materials and crafts only, no sacred objects or amulets.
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
  const cyl = q => Math.sqrt(Math.max(0, 1 - q * q));
  const sdRound = (px, py, w, h, rr) => { const qx = Math.abs(px - w / 2) - (w / 2 - rr), qy = Math.abs(py - h / 2) - (h / 2 - rr); return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - rr; };
  const slopeLit = (hm, W, H, X, Y, k) => hm[Math.min(H - 1, Y + k) * W + Math.min(W - 1, X + k)] - hm[Math.max(0, Y - k) * W + Math.max(0, X - k)];





  // ---------------------------------------------------------------------
  // 1. SNOW-BLOCK WALL (whole screen). Blocks cut from wind-packed snow, laid
  //    in courses that climb a little as they go round: blue-white, each block
  //    its own size, the faces scored by the knife in broad shallow strokes,
  //    the joints filled with packed snow and lit faintly blue from within.
  // ---------------------------------------------------------------------
  function snow(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const tone = Fbm(Math.max(4, Math.round(cw / 90)), Math.max(4, Math.round(ch / 90)), 4, r), grain = Fbm(Math.max(20, Math.round(cw / 3)), Math.max(20, Math.round(ch / 3)), 2, r);
    const rowH = 84, slope = 0.06, jw = Fbm(Math.max(6, Math.round(cw / 40)), Math.max(6, Math.round(ch / 40)), 2, r), hm = new Float32Array(W * H), cb = new Float32Array(W * H * 3);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch, j = Y * W + X;
      const yy = py + px * slope + (jw(u, v) - 0.5) * 8, row = Math.floor(yy / rowH), fy = yy - row * rowH, bw = 170 + hash(row, 1) * 80, sx = px + hash(row, 2) * bw + (jw(v, u) - 0.5) * 10, blk = Math.floor(sx / (bw * (0.85 + 0.3 * hash(row, Math.floor(sx / bw))))), fx = sx - Math.floor(sx / bw) * bw;
      const ex = Math.min(fx, bw - fx), ey = Math.min(fy, rowH - fy), e = Math.min(ex, ey);
      const id = hash(row * 31 + 7, Math.floor(sx / bw));
      let col, h;
      if (e < 1.6) { col = [196, 214, 230]; h = -0.2; }
      else {
        const stroke = Math.sin((px * 0.7 + py * 0.25 + id * 50) * 0.18) * 0.5 + 0.5;
        col = mix([226, 234, 240], [240, 244, 246], id).map(q => q * (0.96 + (tone(u, v) - 0.5) * 0.08) * (0.98 + (grain(u, v) - 0.5) * 0.05));
        h = sstep(1.6, 26, e) * 0.7 + stroke * 0.12 + (tone(u * 3, v * 3) - 0.5) * 0.2;
      }
      hm[j] = h; cb[j * 3] = col[0]; cb[j * 3 + 1] = col[1]; cb[j * 3 + 2] = col[2];
    }
    const k = Math.max(1, Math.round(sc * 1.5));
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, j = Y * W + X, lit = slopeLit(hm, W, H, X, Y, k) * 2.4, m = 1.06 + Math.max(-0.22, Math.min(0.12, lit)), n = 1 + pxNoise(X, Y, seed) * 0.02;
      d[i] = cb[j * 3] * m * n; d[i + 1] = cb[j * 3 + 1] * m * n; d[i + 2] = Math.min(255, cb[j * 3 + 2] * (m * 0.85 + 0.15) * n); d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 2. WHALEBONE BEAM (header, its own size). A length of weathered whale
  //    jawbone: grey-cream, the hard outer shell worn through in patches to
  //    the spongy honeycombed bone beneath, a few lengthwise cracks, round in
  //    section.
  // ---------------------------------------------------------------------
  function whalebone(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const wear = Fbm(Math.max(4, Math.round(cw / 70)), 3, 4, r), tone = Fbm(Math.max(4, Math.round(cw / 120)), 3, 3, r), cr = Fbm(Math.max(8, Math.round(cw / 50)), 4, 3, r);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch, n = (v - 0.5) * 2;
      let col = mix([200, 194, 178], [222, 214, 196], tone(u, v));
      const wv = wear(u, v);
      if (wv > 0.68) { const pore = hash(Math.floor(px / 1.8), Math.floor(py / 1.8) + (seed & 255)) > 0.6; col = mix(col, [184, 172, 150], sstep(0.68, 0.8, wv)).map(q => q * (pore ? 0.9 : 1)); }
      const lane = py * 1.2 + (cr(u, v) - 0.5) * 6; if (hash(Math.floor(lane), seed & 255) > 0.92 && Math.abs(lane - Math.floor(lane) - 0.5) < 0.12 && cr(u * 3, v) > 0.5) col = mix(col, [90, 80, 64], 0.6);
      col = col.map(q => q * (1 - n * n * 0.32 - Math.max(0, n) * 0.22) + Math.exp(-(((v - 0.28) / 0.12) ** 2)) * 12);
      col = col.map(q => q * (1 + pxNoise(X, Y, seed) * 0.03));
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 3. BLEACHED SEALSKIN (pages, each its own size). Hair-free sealskin
  //    bleached in the cold sun: pale cream with the faint ghost of the seal's
  //    ringed spots, fine grain, and a crimped, stitched edge.
  // ---------------------------------------------------------------------
  function sealskin(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const tone = Fbm(Math.max(3, Math.round(cw / 120)), Math.max(3, Math.round(ch / 120)), 4, r), nap = Fbm(Math.max(20, Math.round(cw / 2.5)), Math.max(20, Math.round(ch / 2.5)), 2, r), ring = Cells(Math.max(3, Math.round(cw / 34)), Math.max(3, Math.round(ch / 34)), 0.9, r), edge = Fbm(Math.max(6, Math.round((cw + ch) / 40)), 2, 3, r);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const per = (px + py) / (cw + ch), e = Math.min(px, py, cw - px, ch - py) - (edge(per * 3, 0.3) - 0.3) * 4;
      if (e < 0) { d[i + 3] = 0; continue; }
      let col = mix([232, 226, 210], [220, 210, 188], sstep(0.35, 0.75, tone(u, v))).map(q => q * (0.98 + (nap(u, v) - 0.5) * 0.05));
      const rc = ring(u, v), rr = rc.f1 * Math.min(cw / 34, ch / 34); if (rr > 0.18 && rr < 0.3 && rc.id > 0.5) col = col.map(q => q * 0.955);
      if (e < 7) { col = col.map(q => q * (e < 2 ? 0.86 : 0.97)); const along = Math.abs(px - cw / 2) / cw > Math.abs(py - ch / 2) / ch ? py : px; if (e > 3.5 && e < 5 && (along % 6) < 3) col = [150, 130, 100]; }
      col = col.map(q => q * (1 + pxNoise(X, Y, seed) * 0.02));
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * clamp01(e * sc);
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 4. SOAPSTONE (buttons, each its own size). Plates of soft grey-green
  //    soapstone shaped with a knife and rubbed with oil: matte, faintly
  //    mottled, with broad shallow tool facets and a soft waxy sheen.
  // ---------------------------------------------------------------------
  function soapstone(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, textW: 60 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const tone = Fbm(Math.max(3, Math.round(cw / 24)), 3, 4, r), m = 3, w = cw - 2 * m, h = ch - 2 * m, rr = 8;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const sd = sdRound(px - m, py - m, w, h, rr), e = -sd;
      if (sd > 0) { const sh = 0.5 * clamp01((2 - sdRound(px - m - 1, py - m - 2, w, h, rr)) / 3.5); d[i] = 6; d[i + 1] = 8; d[i + 2] = 8; d[i + 3] = 255 * sh; continue; }
      const gx = sdRound(px - m + 0.5, py - m, w, h, rr) - sdRound(px - m - 0.5, py - m, w, h, rr), gy = sdRound(px - m, py - m + 0.5, w, h, rr) - sdRound(px - m, py - m - 0.5, w, h, rr);
      let col = mix([88, 98, 92], [110, 118, 108], tone(u, v));
      const facet = Math.floor((px + py * 0.4) / 16 + hash(Math.floor(py / 10), 3) * 0.5); col = col.map(q => q * (0.96 + hash(facet, seed & 255) * 0.08));
      const rim = 1 - sstep(0, 6, e); col = col.map(q => q * (1 - (gx * 0.6 + gy * 0.8) * rim * 0.45));
      col = mix(col, [210, 220, 214], Math.exp(-(((v - 0.3) / 0.22) ** 2)) * 0.12);
      const n = pxNoise(X, Y, seed) * 2.5; d[i] = col[0] + n; d[i + 1] = col[1] + n; d[i + 2] = col[2] + n; d[i + 3] = 255 * clamp01(e * sc + 0.5);
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 5. SEAL FUR (hero card, its own size). Short, dense, sleek grey fur with
  //    paler oval rings scattered over a darker back, the hairs lying flat in
  //    one direction with a soft sheen.
  // ---------------------------------------------------------------------
  function sealfur(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const tone = Fbm(Math.max(3, Math.round(cw / 120)), Math.max(3, Math.round(ch / 120)), 4, r), flow = Fbm(4, 4, 3, r), ring = Cells(Math.max(3, Math.round(cw / 60)), Math.max(3, Math.round(ch / 50)), 0.9, r), blot = Fbm(Math.max(6, Math.round(cw / 12)), Math.max(6, Math.round(ch / 12)), 2, r);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const ca = Math.cos(0.25), sa = Math.sin(0.25), along = px * ca + py * sa + (flow(v, u) - 0.5) * 12, across = -px * sa + py * ca + (flow(u, v) - 0.5) * 3;
      const lf = across / 1.1, lane = Math.floor(lf), fr = lf - lane, seg = (along + hash(lane, 1) * 40) / (8 + hash(lane, 3) * 6), t = seg - Math.floor(seg);
      let col = mix([46, 50, 54], [70, 74, 78], sstep(0.3, 0.75, tone(u, v)));
      const rc = ring(u, v), rr = rc.f1 * Math.min(cw / 60, ch / 50) + (blot(u, v) - 0.5) * 0.12; if (rc.id > 0.35) col = mix(col, [118, 120, 118], 0.45 * sstep(0.12, 0.2, rr) * sstep(0.42, 0.32, rr));
      const strand = Math.sin(fr * Math.PI) * (0.5 + 0.5 * Math.sin(t * Math.PI));
      col = col.map(q => q * (0.75 + 0.4 * strand));
      col = mix(col, [200, 210, 220], Math.exp(-(((v - 0.3) / 0.2) ** 2)) * 0.06);
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 6. SOAPSTONE LAMP (status marks, 30 x 32). A shallow half-moon dish of
  //    soapstone holding seal oil, a moss wick along the straight edge.
  //    On: a low row of small flames with a soft halo. Off: a dark wick line.
  // ---------------------------------------------------------------------
  function lamp(w, h, seed, opt) {
    opt = Object.assign({ scale: 1, on: false }, opt || {});
    const sc = opt.scale, W = Math.round(w * sc), H = Math.round(h * sc), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cx = 15, cy = 17;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, x = (X + 0.5) / sc, y = (Y + 0.5) / sc, dx = x - cx, dy = y - cy;
      const inside = dy > 0 && Math.hypot(dx / 12, dy / 10) < 1 || (dy <= 0 && dy > -2 && Math.abs(dx) < 12);
      const fl = Math.min(...[-7, -3.5, 0, 3.5, 7].map(fxo => Math.hypot((x - cx - fxo) / 1.6, (y - (cy - 4)) / (y < cy - 4 ? 4 : 2.2))));
      if (opt.on && fl < 1) { const col = mix([255, 252, 236], [255, 150, 40], sstep(0.2, 1, fl)); d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * clamp01((1 - fl) * 5); continue; }
      if (!inside) {
        const halo = opt.on ? clamp01(1 - Math.hypot(dx / 1.6, y - (cy - 4)) / 10) * 0.6 : 0, sh = (dy > -1 && Math.hypot((dx - 1) / 12.5, (dy - 1.5) / 10.5) < 1) ? 0.4 : 0;
        if (halo > sh * 0.4) { d[i] = 255; d[i + 1] = 176; d[i + 2] = 80; d[i + 3] = 255 * halo * halo; } else { d[i] = 6; d[i + 1] = 6; d[i + 2] = 6; d[i + 3] = 255 * sh; }
        continue;
      }
      let col = dy < 0.6 ? (opt.on ? [255, 214, 140] : [30, 26, 20]) : dy < 4 && Math.abs(dx) < 10 ? [170, 156, 96] : [108, 118, 110].map(q => q * (1 - dy * 0.02));
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  global.TFArctic = { snow, whalebone, sealskin, soapstone, sealfur, lamp };
})(window);
