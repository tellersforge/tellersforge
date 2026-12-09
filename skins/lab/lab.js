/* Teller's Forge skin: "Galvanic Laboratory". A tower laboratory of an obsessed electrical experimenter, classic monster-story mood: grimy crazed white tiles, a slate switchboard with copper bus bars, squared notebook pages, bakelite buttons, an ebonite instrument panel and violet glow tubes. */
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
  // 1. OLD LAB TILES (whole screen): white glazed wall tiles in a running bond gone grimy and crazed, dark grout,
  //    a few tiles cracked or chipped, rust-brown drip stains below old fittings. Lit from the top left.
  function wall(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const tone = Fbm(Math.max(4, Math.round(cw / 120)), Math.max(4, Math.round(ch / 120)), 3, r), grime = Fbm(Math.max(6, Math.round(cw / 40)), Math.max(6, Math.round(ch / 40)), 4, r), drip = Fbm(Math.max(30, Math.round(cw / 6)), 2, 3, r);
    return litSurface(W, H, sc, (px, py, u, v) => {
      const TH = 38, TW = 76, row = Math.floor(py / TH), fy = py - row * TH, sx = px + (row % 2) * TW / 2, k = Math.floor(sx / TW), fx = sx - k * TW, id = hash(k, row);
      const e = Math.min(fx, TW - fx, fy, TH - fy);
      if (e < 1.6) return [70, 66, 58, -0.4];
      let col = mix([214, 210, 196], [228, 224, 210], id * 0.5 + tone(u, v) * 0.5);
      col = mix(col, [150, 140, 112], sstep(0.55, 0.85, grime(u, v)) * 0.5);
      const d = drip(u, v); if (d > 0.7 && hash(Math.floor(px / 30), 9) > 0.7) col = mix(col, [150, 96, 60], (d - 0.7) * 1.4);
      let h = 0.4 + 0.15 * sstep(1.6, 5, e);
      if (hash(Math.floor(px / 6), Math.floor(py / 6)) > 0.9 && (Math.abs((px % 6) - 3) < 0.3 || Math.abs((py % 6) - 3) < 0.3)) col = col.map(q => q * 0.93);
      if (id > 0.92 && Math.abs((fx - TW * 0.3) - (fy - TH * 0.5) * 1.4) < 0.7) { col = col.map(q => q * 0.6); h -= 0.15; }
      return [col[0], col[1], col[2], h];
    }, 1.6, seed);
  }

  // 2. SLATE SWITCHBOARD (header): a black slate panel with a heavy copper bus bar along it, brass terminal nuts
  //    at intervals.
  function header(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const r = mulberry32(seed), tone = Fbm(12, 4, 3, r);
    return surface(W, H, seed, opt, (px, py, u, v, cw, ch) => {
      let col = mix([30, 32, 34], [44, 46, 48], tone(u, v));
      const by = ch * 0.84; if (Math.abs(py - by) < 3.5) { const yy = (py - by) / 3.5; col = mix([110, 50, 26], [226, 140, 90], clamp01(0.6 - yy * 0.5)); }
      const P = 120, fx = ((px % P) + P) % P - P / 2, d = Math.hypot(fx, py - by);
      if (d < 5.5) { const ang = Math.atan2(py - by, fx), hex = 5.5 * Math.cos(Math.PI / 6) / Math.cos(((ang % (Math.PI / 3)) + Math.PI / 3) % (Math.PI / 3) - Math.PI / 6); if (d < hex) { const k = -(fx * 0.6 + (py - by) * 0.8) / 5; col = mix([120, 90, 30], [236, 204, 120], clamp01(0.45 + k * 0.5)); if (d < 1.6) col = [40, 32, 20]; } }
      if (py < 2) col = col.map(q => q * 1.6); if (py > ch - 2) col = col.map(q => q * 0.6);
      return col;
    }, 0.04);
  }

  // 3. SQUARED NOTEBOOK (pages): a laboratory notebook page, pale grey-green with a faint blue-grey square grid.
  function page(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const r = mulberry32(seed), cw = W / opt.scale, ch = H / opt.scale;
    const tone = Fbm(Math.max(3, Math.round(cw / 100)), Math.max(3, Math.round(ch / 100)), 4, r);
    return pageShell(W, H, seed, opt, (px, py, u, v, e) => {
      let col = mix([236, 238, 226], [226, 228, 212], tone(u, v));
      if (((px % 16) + 16) % 16 < 0.7 || ((py % 16) + 16) % 16 < 0.7) col = mix(col, [150, 170, 186], 0.22);
      if (e < 3) col = col.map(q => q * (0.92 + e * 0.025));
      return col;
    }, 1);
  }

  // 4. BAKELITE (buttons): glossy dark brown moulded phenolic plates with a faint mottle, a sharp moulded edge.
  function button(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, textW: 60 }, opt || {}); const r = mulberry32(seed), m = Fbm(6, 3, 3, r);
    return buttonShell(W, H, seed, opt, (px, py, u, v) => mix([46, 26, 16], [72, 42, 24], m(u, v)), 5, 0.55, 0.5);
  }

  // 5. EBONITE PANEL (hero): a matte black hard-rubber instrument panel with a faint satin sheen and nickel-plated
  //    screws in each corner.
  function hero(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const r = mulberry32(seed), tone = Fbm(3, 4, 3, r);
    return surface(W, H, seed, opt, (px, py, u, v, cw, ch) => {
      let col = mix([22, 22, 24], [34, 34, 36], tone(u, v) * 0.6 + (1 - v) * 0.4);
      const e = Math.min(px, py, cw - px, ch - py); if (e < 2) col = col.map(q => q * 1.8);
      for (const [cx, cy] of [[10, 10], [cw - 10, 10], [10, ch - 10], [cw - 10, ch - 10]]) { const d = Math.hypot(px - cx, py - cy); if (d < 4) { const k = -((px - cx) * 0.6 + (py - cy) * 0.8) / 4; col = mix([90, 92, 96], [236, 238, 240], clamp01(0.45 + k * 0.5)); if (Math.abs((px - cx) - (py - cy)) < 0.6 && d < 3.2) col = [40, 40, 44]; } }
      return col;
    }, 0.02);
  }

  // 6. GLOW TUBE (status): a small glass gas tube on a black base. On: a violet-pink electric glow. Off: clear glass.
  function status(w, h, seed, opt) {
    opt = Object.assign({ scale: 1, on: false }, opt || {});
    return lampShell(w, h, seed, opt, (x, y, on) => {
      if (y > 22 && y < 26 && Math.abs(x - 15) < 5) return mix([20, 20, 22], [70, 70, 74], clamp01(0.6 - (y - 22) * 0.15)).concat(255);
      const b = Math.hypot((x - 15) / 4.5, (y - 14) / 8.5); if (b < 1) { if (Math.abs(x - 15) < 0.5 && y > 9 && y < 21) return (on ? [255, 220, 250] : [120, 110, 120]).concat(255); if (on) return mix([200, 90, 220], [255, 190, 255], 1 - b).concat(230); const rim = b > 0.82 || Math.abs(x - 13.2) < 0.4; return rim ? [210, 214, 220, 200] : [200, 206, 214, 60]; }
      if (Math.hypot((x - 15.5) / 7, (y - 27) / 1.6) < 1) return [8, 6, 4, 90];
      return null;
    }, [[15, 14, 0.001, 0.001]], [220, 120, 255]);
  }

  global.TFLab = { wall, header, page, button, hero, status };
})(window);
