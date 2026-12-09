/* Teller's Forge skin: "Cedar Plank House". A big-house of the Pacific Northwest coast: adzed red-cedar planks, a great cedar roof beam, wool twill, abalone buttons, a plaited cedar-bark mat and stone oil lamps. */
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
  // 1. ADZED CEDAR PLANKS (whole screen): wide upright split red-cedar planks, their faces dressed with an adze in
  //    rows of shallow overlapping scoops, weathered grey-brown with warm red showing in the hollows.
  function wall(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const tone = Fbm(Math.max(4, Math.round(cw / 140)), Math.max(4, Math.round(ch / 140)), 3, r), gr = Fbm(Math.max(20, Math.round(cw / 6)), 3, 4, r);
    return litSurface(W, H, sc, (px, py, u, v) => {
      const PW = 120, k = Math.floor(px / PW), fx = px - k * PW, pw = PW - 3 - hash(k, 1) * 4, id = hash(k, 7);
      if (fx > pw) return [30, 22, 18, -0.6];
      const SW = 28, SH = 46, row = Math.floor((py + hash(k, 3) * 40) / SH), sy = (py + hash(k, 3) * 40) - row * SH, sx = fx + (row % 2) * SW / 2, cx = sx - Math.floor(sx / SW) * SW;
      const scoop = Math.pow(Math.max(0, 1 - Math.hypot((cx - SW / 2) / (SW * 0.62), (sy - SH / 2) / (SH * 0.6))), 0.6);
      const g = gr(px / (cw * 1), py / ch * 0.2 + id);
      let col = mix([128, 104, 86], [150, 120, 96], id * 0.5 + tone(u, v) * 0.5);
      col = mix(col, [160, 92, 64], scoop * 0.25);
      col = col.map(q => q * (0.94 + (g - 0.5) * 0.18));
      const h = 0.4 - scoop * 0.4 + (g - 0.5) * 0.08 - (fx < 3 || pw - fx < 3 ? 0.15 : 0);
      return [col[0], col[1], col[2], h];
    }, 2.0, seed);
  }

  // 2. CEDAR BEAM (header): a great round cedar roof beam, adzed smooth, smoke-darkened from the house fires.
  function header(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const r = mulberry32(seed);
    const str = Fbm(3, 30, 5, r), sm = Fbm(6, 3, 3, r);
    return surface(W, H, seed, opt, (px, py, u, v, cw, ch) => {
      const yy = (py / ch) * 2 - 1, round = Math.sqrt(Math.max(0, 1 - yy * yy));
      const ad = Math.sin(px * 0.35 + Math.sin(py * 0.2) * 2) * 0.03;
      let col = mix([92, 60, 44], [124, 84, 60], clamp01(0.2 + str(u * 0.6, v) * 1.0));
      col = mix(col, [40, 30, 26], sm(u, v) * 0.45);
      return col.map(q => q * (0.45 + 0.65 * round * (1 - yy * 0.25) + ad));
    }, 0.04);
  }

  // 3. WOOL TWILL (pages): undyed mountain-goat and dog wool woven in a fine twill, warm cream, soft.
  function page(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const r = mulberry32(seed), cw = W / opt.scale, ch = H / opt.scale;
    const tone = Fbm(Math.max(3, Math.round(cw / 100)), Math.max(3, Math.round(ch / 100)), 4, r);
    return pageShell(W, H, seed, opt, (px, py, u, v, e) => {
      let col = mix([236, 226, 204], [226, 214, 188], tone(u, v));
      const tw = (((Math.floor(px) + Math.floor(py)) % 4) < 2) ? 0.985 : 1.015;
      col = col.map(q => q * tw * (0.99 + hash(Math.floor(px / 3), Math.floor(py)) * 0.02));
      if (e < 3) col = col.map(q => q * (0.9 + e * 0.03));
      return col;
    }, 2);
  }

  // 4. ABALONE (buttons): polished abalone shell: pale nacre with soft bands of green, blue and pink playing across it.
  function button(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, textW: 60 }, opt || {}); const r = mulberry32(seed), f = Fbm(4, 2, 4, r), f2 = Fbm(10, 3, 2, r);
    return buttonShell(W, H, seed, opt, (px, py, u, v) => {
      const t = f(u, v) * 3 + f2(u, v) * 0.6 + u * 0.8;
      const iri = [Math.sin(t * 6.28) * 0.5 + 0.5, Math.sin(t * 6.28 + 2.1) * 0.5 + 0.5, Math.sin(t * 6.28 + 4.2) * 0.5 + 0.5];
      const b = 0.5 + 0.5 * Math.sin(t * 3.1); return mix([206, 206, 200], [150 + iri[0] * 60, 190 + iri[1] * 40, 186 + iri[2] * 50], 0.35 + b * 0.25);
    }, 8, 0.5, 0.5);
  }

  // 5. CEDAR-BARK MAT (hero): a plaited mat of cedar-bark strips, the field in strips dyed black, a border of natural
  //    and black strips in a checker.
  function hero(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const r = mulberry32(seed), tone = Fbm(3, 6, 3, r);
    return surface(W, H, seed, opt, (px, py, u, v, cw, ch) => {
      const e = Math.min(px, py, cw - px, ch - py), S = 8, a = Math.floor(px / S), b = Math.floor(py / S), over = (a + b) % 2, fx = (over ? px : py) % S, f2 = (over ? py : px) % S;
      const strip = 0.92 + 0.1 * Math.sin(Math.PI * fx / S) - (f2 < 0.8 ? 0.15 : 0);
      let col;
      if (e < 18 && e > 2) col = ((Math.floor(px / 12) + Math.floor(py / 12)) % 2) ? [168, 122, 84] : [36, 28, 24];
      else col = mix([34, 28, 24], [46, 36, 30], tone(u, v));
      if (e <= 2) col = [24, 18, 14];
      return col.map(q => q * strip * (0.97 + hash(Math.floor(px), Math.floor(py / 3)) * 0.06));
    }, 0.02);
  }

  // 6. STONE LAMP (status): a shallow grey stone bowl of fish oil with a moss wick. On: a flame. Off: a dark wick.
  function status(w, h, seed, opt) {
    opt = Object.assign({ scale: 1, on: false }, opt || {});
    return lampShell(w, h, seed, opt, (x, y, on) => {
      if (Math.hypot((x - 15) / 7, (y - 18.6) / 1.4) < 1) return mix([60, 50, 30], [110, 96, 60], 0.5).concat(255);
      if (Math.abs(x - 19) < 1 && y > 16 && y < 18.6) return (on ? [255, 220, 140] : [30, 22, 16]).concat(255);
      const b = Math.hypot((x - 15) / 9.5, (y - 19) / 5.5); if (b < 1 && y >= 18) { const n = -((x - 15) * 0.6 + (y - 19) * 0.8) / 8; return mix([84, 84, 82], [150, 148, 142], clamp01(0.45 + n * 0.6)).concat(255); }
      if (Math.hypot((x - 15.5) / 10, (y - 25.5) / 1.8) < 1) return [8, 6, 4, 90];
      return null;
    }, [[19, 12.4, 2.4, 4.6]]);
  }

  global.TFCedar = { wall, header, page, button, hero, status };
})(window);
