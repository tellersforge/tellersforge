/* Teller's Forge skin: "Woodland Longhouse". A bark longhouse of the Eastern Woodlands: elm bark sheets over a pole frame, a lashed sapling pole, birch bark, quilled leather buttons, black deerskin with quill bands and a collared clay pot of coals. */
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





  // ---- kit helpers (shared shells: each painter supplies only its surface colour) ----
  function paint(W, H, fn) { const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data; for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) { const i = (Y * W + X) * 4, o = fn(X, Y); if (!o) continue; d[i] = o[0]; d[i + 1] = o[1]; d[i + 2] = o[2]; d[i + 3] = o.length > 3 ? o[3] : 255; } g.putImageData(im, 0, 0); return c; }
  // height-map lit surface: fn(px,py,u,v,X,Y) -> [r,g,b,h]; light top left
  function litSurface(W, H, sc, fn, strength, seed) { const hm = new Float32Array(W * H), cb = new Float32Array(W * H * 3);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) { const px = (X + 0.5) / sc, py = (Y + 0.5) / sc, j = Y * W + X, o = fn(px, py, px / (W / sc), py / (H / sc), X, Y); hm[j] = o[3]; cb[j * 3] = o[0]; cb[j * 3 + 1] = o[1]; cb[j * 3 + 2] = o[2]; }
    const k = Math.max(1, Math.round(sc * 1.5));
    return paint(W, H, (X, Y) => { const j = Y * W + X, lit = slopeLit(hm, W, H, X, Y, k) * (strength || 2), m = 1 + Math.max(-0.4, Math.min(0.35, lit)), n = 1 + pxNoise(X, Y, seed || 1) * 0.03; return [cb[j * 3] * m * n, cb[j * 3 + 1] * m * n, cb[j * 3 + 2] * m * n]; }); }
  // raised button: fn(px,py,u,v,e) -> colour; rr corner radius; sheen strength
  function buttonShell(W, H, seed, opt, fn, rr, sheen, bevel) { const sc = opt.scale, cw = W / sc, ch = H / sc, m = 3, w = cw - 2 * m, h = ch - 2 * m; rr = Math.min(rr == null ? 8 : rr, h / 2); bevel = bevel == null ? 0.45 : bevel;
    return paint(W, H, (X, Y) => { const px = (X + 0.5) / sc, py = (Y + 0.5) / sc, sd = sdRound(px - m, py - m, w, h, rr), e = -sd;
      if (sd > 0) { const sh = 0.5 * clamp01((2 - sdRound(px - m - 1, py - m - 2, w, h, rr)) / 3.5); return [10, 8, 6, 255 * sh]; }
      const gx = sdRound(px - m + 0.5, py - m, w, h, rr) - sdRound(px - m - 0.5, py - m, w, h, rr), gy = sdRound(px - m, py - m + 0.5, w, h, rr) - sdRound(px - m, py - m - 0.5, w, h, rr);
      let col = fn(px, py, px / cw, py / ch, e, cw, ch); const rim = 1 - sstep(0, 6, e); col = col.map(q => q * (1 - (gx * 0.6 + gy * 0.8) * rim * bevel));
      col = mix(col, [255, 252, 244], Math.exp(-(((py / ch - 0.3) / 0.22) ** 2)) * (sheen == null ? 0.12 : sheen)); const n = pxNoise(X, Y, seed) * 2.5; return [col[0] + n, col[1] + n, col[2] + n, 255 * clamp01(e * sc + 0.5)]; }); }
  // page sheet with soft irregular edge: fn(px,py,u,v,e) -> colour; amp = edge wobble (0 = straight)
  function pageShell(W, H, seed, opt, fn, amp) { const sc = opt.scale, cw = W / sc, ch = H / sc, r = mulberry32(seed ^ 0x5bd1), edge = Fbm(Math.max(6, Math.round((cw + ch) / 30)), 2, 3, r); amp = amp == null ? 3 : amp;
    return paint(W, H, (X, Y) => { const px = (X + 0.5) / sc, py = (Y + 0.5) / sc, per = (px + py) / (cw + ch), e = Math.min(px, py, cw - px, ch - py) - (edge(per * 4, 0.3) - 0.3) * amp; if (e < 0) return null;
      const col = fn(px, py, px / cw, py / ch, e, cw, ch).map(q => q * (1 + pxNoise(X, Y, seed) * 0.02)); return [col[0], col[1], col[2], 255 * clamp01(e * sc)]; }); }
  // full surface (header, hero): fn(px,py,u,v,cw,ch) -> colour
  function surface(W, H, seed, opt, fn, grain) { const sc = opt.scale, cw = W / sc, ch = H / sc; return paint(W, H, (X, Y) => { const px = (X + 0.5) / sc, py = (Y + 0.5) / sc; const col = fn(px, py, px / cw, py / ch, cw, ch); const n = 1 + pxNoise(X, Y, seed) * (grain == null ? 0.03 : grain); return [col[0] * n, col[1] * n, col[2] * n]; }); }
  // round beam shading for a header band
  const beamShade = (v) => { const n = (v - 0.5) * 2; return 1 - n * n * 0.3 - Math.max(0, n) * 0.22 + Math.exp(-(((v - 0.28) / 0.12) ** 2)) * 0.06; };
  // status lamp: body(x,y) -> colour|null (in 30x32 units); flames: [[x,y,w,h]]; on adds flames + halo; glowCol optional for electric lamps
  function lampShell(w, h, seed, opt, body, flames, glow) { const sc = opt.scale, W = Math.round(w * sc), H = Math.round(h * sc);
    return paint(W, H, (X, Y) => { const x = (X + 0.5) / sc, y = (Y + 0.5) / sc;
      if (opt.on) for (const [fx, fy, fw, fh] of flames) { const dy = y - fy, fl = Math.hypot((x - fx) / fw, dy > 0 ? dy / (fh * 0.45) : dy / fh); if (fl < 1) { const col = glow ? mix([255, 255, 250], glow, sstep(0.1, 1, fl)) : mix([255, 252, 236], [255, 140, 30], sstep(0.2, 1, fl)); return [col[0], col[1], col[2], 255 * clamp01((1 - fl) * 5)]; } }
      const b = body(x, y, !!opt.on); if (b) return b;
      if (opt.on) { let best = 0; for (const [fx, fy] of flames) best = Math.max(best, clamp01(1 - Math.hypot(x - fx, y - fy) / 13)); if (best > 0) { const gc = glow || [255, 176, 80]; return [gc[0], gc[1], gc[2], 255 * best * best * 0.6]; } }
      return null; }); }
  // 1. ELM BARK SHEETS (whole screen): broad slabs of elm bark laid like shingles over a pole frame, rough grey-brown
  //    outer bark in long vertical ridges, each slab overlapping the one below, horizontal poles lashed across.
  function wall(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const tone = Fbm(Math.max(4, Math.round(cw / 140)), Math.max(4, Math.round(ch / 140)), 3, r), rid = Fbm(Math.max(30, Math.round(cw / 4)), Math.max(4, Math.round(ch / 60)), 4, r);
    return litSurface(W, H, sc, (px, py, u, v) => {
      const SH = 150, row = Math.floor(py / SH), fy = py - row * SH, SW = 110 + hash(row, 2) * 40, sx = px + hash(row, 4) * SW, k = Math.floor(sx / SW), fx = sx - k * SW, id = hash(k, row);
      const pole = Math.abs(fy - 20) < 6;
      if (pole) { const yy = (fy - 20) / 6, wrap = (((px + row * 37) % 180) + 180) % 180 < 10; const col = wrap ? [150, 124, 84] : [120, 96, 70]; return [col[0], col[1], col[2], 0.9 + 0.5 * Math.sqrt(1 - yy * yy) + (wrap ? 0.1 : 0)]; }
      const rr = rid(u + id, v), over = fy > SH - 10 ? (SH - fy) / 10 : 1;
      let col = mix([96, 86, 74], [126, 112, 96], id * 0.4 + tone(u, v) * 0.6).map(q => q * (0.86 + rr * 0.26));
      const edge = Math.min(fx, SW - fx);
      let h = 0.2 + rr * 0.5 + fy / SH * 0.25;
      if (edge < 2) { h -= 0.3; col = col.map(q => q * 0.6); }
      if (fy < 3) { h -= 0.2; col = col.map(q => q * 0.65); }
      return [col[0], col[1], col[2], h * over + (1 - over) * 0.1];
    }, 2.0, seed);
  }

  // 2. LASHED POLE (header): a peeled sapling pole laid across, pale wood with knots, lashed at intervals with wraps
  //    of twisted basswood cord.
  function header(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const r = mulberry32(seed);
    const str = Fbm(3, 30, 5, r);
    return surface(W, H, seed, opt, (px, py, u, v, cw, ch) => {
      const yy = (py / ch) * 2 - 1, round = Math.sqrt(Math.max(0, 1 - yy * yy));
      let col = mix([150, 120, 84], [184, 152, 110], clamp01(0.2 + str(u * 0.6, v) * 1.0));
      const P = 260, fx = ((px % P) + P) % P;
      if (fx < 22) { const tw = Math.sin((fx + py * 0.8) * 1.2) * 0.12; col = mix([110, 92, 62], [150, 128, 90], 0.5 + tw * 3); }
      const kx = ((px + 130) % 520 + 520) % 520 - 260, kn = Math.hypot(kx / 5, (py - ch * 0.45) / 4);
      if (kn < 1) col = col.map(q => q * (0.55 + kn * 0.35));
      return col.map(q => q * (0.45 + 0.65 * round * (1 - yy * 0.25)));
    }, 0.04);
  }

  // 3. BIRCH BARK (pages): the white outer face of birch bark, papery and creamy, with a few faint short horizontal
  //    lenticels and a warm tan edge where the bark was cut.
  function page(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const r = mulberry32(seed), cw = W / opt.scale, ch = H / opt.scale;
    const tone = Fbm(Math.max(3, Math.round(cw / 100)), Math.max(3, Math.round(ch / 100)), 4, r);
    return pageShell(W, H, seed, opt, (px, py, u, v, e) => {
      let col = mix([242, 238, 226], [232, 226, 210], tone(u, v));
      const ly = Math.floor(py / 9), lx = Math.floor(px / 60 + hash(ly, 3) * 7);
      if (hash(lx, ly) > 0.93 && Math.abs((py % 9) - 4.5) < 0.6) { const f = ((px / 60 + hash(ly, 3) * 7) % 1); if (f > 0.2 && f < 0.6) col = col.map(q => q * 0.88); }
      if (e < 6) col = mix([206, 160, 110], col, sstep(0, 6, e));
      return col;
    }, 3);
  }

  // 4. QUILLED LEATHER (buttons): soft dark smoked leather, a band of flattened porcupine quills wrapped round each end
  //    in white, red and black stripes, clear of the text.
  function button(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, textW: 60 }, opt || {}); const tw = opt.textW / 2 + 8, r = mulberry32(seed), lt = Fbm(6, 3, 3, r);
    return buttonShell(W, H, seed, opt, (px, py, u, v, e, cw, ch) => {
      let col = mix([70, 46, 30], [88, 60, 40], lt(u, v));
      const dx = Math.abs(px - cw / 2), q = dx - tw;
      if (q > 0 && q < 10 && e > 2.5) { const s = Math.floor(q / 2.5) % 4; col = [[232, 224, 204], [170, 36, 30], [20, 18, 16], [232, 224, 204]][s].map(c => c * (0.9 + 0.1 * Math.sin(py * 1.6))); }
      return col;
    }, 6, 0.1, 0.3);
  }

  // 5. BLACK DEERSKIN (hero): deerskin dyed black and smoked soft, bordered with bands of flattened quills in white,
  //    red and yellow.
  function hero(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const r = mulberry32(seed), tone = Fbm(4, 6, 3, r), cr = Fbm(12, 16, 2, r);
    return surface(W, H, seed, opt, (px, py, u, v, cw, ch) => {
      const e = Math.min(px, py, cw - px, ch - py), s = (Math.abs(px - cw / 2) / cw > Math.abs(py - ch / 2) / ch) ? py : px;
      if (e > 4 && e < 14) { const band = Math.floor((e - 4) / 3.4), seg = Math.floor(s / 14) % 2; const cols = [[232, 224, 204], seg ? [176, 40, 32] : [220, 176, 60], [232, 224, 204]]; return cols[Math.min(2, band)].map(c => c * (0.88 + 0.12 * Math.abs(Math.sin(s * 1.3)))); }
      return mix([30, 26, 24], [44, 38, 34], tone(u, v) * 0.7 + cr(u, v) * 0.3);
    }, 0.02);
  }

  // 6. COLLARED POT (status): a small clay cooking pot with a raised collar and incised lines, holding coals.
  //    On: glowing coals and a low flame. Off: grey ash.
  function status(w, h, seed, opt) {
    opt = Object.assign({ scale: 1, on: false }, opt || {});
    return lampShell(w, h, seed, opt, (x, y, on) => {
      if (y < 15.5 && y > 13 && Math.abs(x - 15) < 6) { const k = hash(Math.floor(x * 1.2), Math.floor(y * 1.2)); return on ? mix([180, 40, 10], [255, 200, 80], k).concat(255) : mix([50, 48, 46], [120, 116, 110], k).concat(255); }
      const n = -((x - 15) * 0.6) / 8;
      if (y >= 15 && y < 19 && Math.abs(x - 15) < 7.5) { const inc = ((x + y) % 2.4) < 0.6; return mix([110, 74, 50], [176, 128, 92], clamp01(0.5 + n)).map(q => q * (inc ? 0.75 : 1)).concat(255); }
      const b = Math.hypot((x - 15) / 7.5, (y - 19) / 7); if (b < 1 && y >= 19) return mix([100, 66, 44], [166, 118, 84], clamp01(0.45 + n * 0.6 - (y - 19) * 0.04)).concat(255);
      if (Math.hypot((x - 15.5) / 9, (y - 26.8) / 1.8) < 1) return [8, 6, 4, 90];
      return null;
    }, [[15, 9.5, 3.6, 4]], [255, 150, 60]);
  }

  global.TFLonghouse = { wall, header, page, button, hero, status };
})(window);
