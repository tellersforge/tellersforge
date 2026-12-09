/* Teller's Forge skin: "Resistance Bunker". A buried command bunker of human survivors in a war against the machines, mood only: board-formed concrete, a gunmetal blast-door lintel, fanfold printout pages, olive drab steel buttons, a dark tactical screen and caged work lamps. */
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
  // 1. BOARD-FORMED CONCRETE (whole screen): poured concrete showing the grain of the wooden formwork boards, round
  //    tie holes in a grid, hairline cracks and dark scorch blooms. Lit from the top left.
  function wall(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const tone = Fbm(Math.max(4, Math.round(cw / 140)), Math.max(4, Math.round(ch / 140)), 3, r), grain = Fbm(Math.max(4, Math.round(cw / 200)), Math.max(30, Math.round(ch / 4)), 4, r), sc2 = Fbm(Math.max(4, Math.round(cw / 120)), Math.max(4, Math.round(ch / 120)), 4, r), cr = Cells(Math.max(3, Math.round(cw / 200)), Math.max(3, Math.round(ch / 200)), 0.9, r), pit = Fbm(Math.max(40, Math.round(cw / 3)), Math.max(40, Math.round(ch / 3)), 2, r);
    return litSurface(W, H, sc, (px, py, u, v) => {
      const BH = 22, b = Math.floor(py / BH), fb = py - b * BH, id = hash(b, 3);
      let col = mix([118, 116, 110], [142, 140, 132], tone(u, v) * 0.7 + id * 0.3);
      let h = 0.3 + (grain(u + id, v) - 0.5) * 0.25 + (id - 0.5) * 0.08 - (fb < 1 ? 0.15 : 0);
      if (pit(u, v) > 0.72) { h -= 0.12; col = col.map(q => q * 0.85); }
      const TX = 132, TY = BH * 6, tx = ((px % TX) + TX) % TX - TX / 2, ty = ((py % TY) + TY) % TY - TY / 2, tr = Math.hypot(tx, ty);
      if (tr < 4.5) { h = 0.3 - (4.5 - tr) * 0.12; col = col.map(q => q * (tr < 2.5 ? 0.45 : 0.75)); }
      const c = cr(u, v); if (c.f2 - c.f1 < 0.006 && pit(u * 2, v * 2) > 0.45) { h -= 0.2; col = col.map(q => q * 0.6); }
      const s = sc2(u, v); if (s > 0.62) col = col.map(q => q * (1 - (s - 0.62) * 1.6));
      return [col[0], col[1], col[2], h];
    }, 2.0, seed);
  }

  // 2. GUNMETAL LINTEL (header): a dark steel blast-door lintel, heavy welded plate with a bead of weld along it and
  //    hex bolts at intervals, scuffed bright on the edges.
  function header(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const r = mulberry32(seed), tone = Fbm(16, 4, 3, r);
    return surface(W, H, seed, opt, (px, py, u, v, cw, ch) => {
      let col = mix([44, 48, 50], [62, 66, 68], tone(u, v));
      const wy = ch * 0.78; if (Math.abs(py - wy) < 2.2) { const rip = Math.sin(px * 1.4) * 0.5 + 0.5; col = mix([50, 50, 50], [120, 116, 110], rip * (1 - Math.abs(py - wy) / 2.2)); }
      const P = 150, fx = ((px % P) + P) % P - P / 2, by = ch * 0.4, d = Math.hypot(fx, py - by);
      if (d < 6) { const ang = Math.atan2(py - by, fx), hex = 6 * Math.cos(Math.PI / 6) / Math.cos(((ang % (Math.PI / 3)) + Math.PI / 3) % (Math.PI / 3) - Math.PI / 6); if (d < hex) { const k = -(fx * 0.6 + (py - by) * 0.8) / 6; col = mix([30, 32, 34], [130, 134, 136], clamp01(0.4 + k * 0.5)); } }
      if (py < 2) col = [150, 152, 150]; if (py > ch - 2) col = col.map(q => q * 0.5);
      return col;
    }, 0.04);
  }

  // 3. FANFOLD PRINTOUT (pages): old continuous computer paper with faint pale-green bars, sprocket holes down both
  //    edges and a perforation line.
  function page(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const r = mulberry32(seed), cw = W / opt.scale, ch = H / opt.scale;
    const tone = Fbm(Math.max(3, Math.round(cw / 100)), Math.max(3, Math.round(ch / 100)), 4, r);
    return pageShell(W, H, seed, opt, (px, py, u, v, e, cw, ch) => {
      let col = mix([238, 236, 226], [226, 222, 206], tone(u, v));
      if (Math.floor(py / 26) % 2 === 0 && px > 16 && px < cw - 16) col = mix(col, [200, 226, 196], 0.35);
      for (const hx of [8, cw - 8]) { const hy = ((py % 13) + 13) % 13 - 6.5, d = Math.hypot(px - hx, hy); if (d < 2.4) return [90, 88, 84]; }
      if (Math.abs(px - 16) < 0.4 || Math.abs(px - cw + 16) < 0.4) { if ((py % 4) < 2) col = col.map(q => q * 0.85); }
      if (e < 2) col = col.map(q => q * 0.9);
      return col;
    }, 0);
  }

  // 4. OLIVE DRAB STEEL (buttons): stamped steel plates in worn olive drab paint, chipped back to grey metal near the
  //    rim, never under the text.
  function button(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, textW: 60 }, opt || {}); const r = mulberry32(seed), ch1 = Fbm(14, 4, 3, r);
    return buttonShell(W, H, seed, opt, (px, py, u, v, e) => {
      let col = mix([70, 76, 50], [86, 92, 62], ch1(u * 2, v * 2));
      if (e < 3 && ch1(u * 3, v * 3) > 0.7) col = mix([96, 98, 96], [140, 142, 140], (1 - v));
      return col;
    }, 4, 0.18, 0.45);
  }

  // 5. TACTICAL SCREEN (hero): a dark cathode-ray screen with a faint cyan glow, fine scanlines and a dim grid, the
  //    glass curving darker at the corners.
  function hero(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const r = mulberry32(seed);
    return surface(W, H, seed, opt, (px, py, u, v, cw, ch) => {
      const cx = (u - 0.5) * 2, cy = (v - 0.5) * 2, vig = clamp01(1 - (cx * cx * cx * cx + cy * cy * cy * cy) * 0.6);
      let col = mix([6, 14, 18], [14, 40, 46], vig * 0.8);
      if ((Math.floor(py) % 3) === 0) col = col.map(q => q * 0.75);
      if (((px % 40) + 40) % 40 < 0.8 || ((py % 40) + 40) % 40 < 0.8) col = mix(col, [40, 110, 120], 0.35);
      const e = Math.min(px, py, cw - px, ch - py); if (e < 5) col = mix([20, 20, 22], [50, 52, 54], e / 5);
      return col;
    }, 0.03);
  }

  // 6. CAGED WORK LAMP (status): a bulkhead lamp, a glass bulb inside a wire cage on a steel base. On: a warm
  //    glow. Off: a grey bulb.
  function status(w, h, seed, opt) {
    opt = Object.assign({ scale: 1, on: false }, opt || {});
    return lampShell(w, h, seed, opt, (x, y, on) => {
      const b = Math.hypot((x - 15) / 6, (y - 14) / 6.5);
      if (b < 1) { if ((Math.abs(x - 15) < 0.5) || (Math.abs(((x - 15) % 4 + 4) % 4) < 0.5 && b > 0.3) || Math.abs(y - 12) < 0.4 || Math.abs(y - 16.5) < 0.4) return [50, 52, 54, 255]; return on ? mix([255, 170, 80], [255, 240, 200], 1 - b).concat(240) : mix([110, 110, 106], [170, 170, 166], clamp01(0.6 - (x - 15) * 0.05)).concat(230); }
      if (y > 20 && y < 25 && Math.abs(x - 15) < 6) return mix([40, 42, 44], [96, 100, 102], clamp01(0.7 - (y - 20) * 0.15)).concat(255);
      if (Math.hypot((x - 15.5) / 8, (y - 26.6) / 1.6) < 1) return [8, 6, 4, 90];
      return null;
    }, [[15, 14, 0.001, 0.001]], [255, 190, 110]);
  }

  global.TFBunker = { wall, header, page, button, hero, status };
})(window);
