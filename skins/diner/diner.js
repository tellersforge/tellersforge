/* Teller's Forge skin: "Rocket Diner". A greasy-spoon diner on a far-future space lane, done in retro atomic-age style for comic sci-fi: boomerang laminate walls, ribbed chrome trim, menu card pages, cherry vinyl buttons, a space porthole and red dome lights. */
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
  // 1. BOOMERANG LAMINATE (whole screen): atomic-age plastic laminate, pale aqua with a scatter of little boomerangs
  //    in coral, black and gold, tiny starbursts and flecks. Flat and slightly glossy.
  function wall(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const tone = Fbm(Math.max(4, Math.round(cw / 140)), Math.max(4, Math.round(ch / 140)), 3, r), BC = [[230, 110, 90], [40, 44, 50], [214, 170, 70], [250, 246, 236]];
    return litSurface(W, H, sc, (px, py, u, v) => {
      let col = mix([150, 206, 200], [168, 220, 212], tone(u, v));
      const G = 54, gx = Math.floor(px / G), gy = Math.floor(py / G);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const cx = gx + dx, cy = gy + dy, ox = (cx + hash(cx, cy)) * G, oy = (cy + hash(cy, cx + 5)) * G, a = hash(cx + 3, cy) * 6.283, x = (px - ox) * Math.cos(a) + (py - oy) * Math.sin(a), y = -(px - ox) * Math.sin(a) + (py - oy) * Math.cos(a), kind = hash(cx, cy + 9);
        if (kind < 0.6) { const ang = Math.atan2(y, x), rr = Math.hypot(x, y); if (Math.abs(rr - 9) < 1.6 * (1 - Math.abs(ang) / 2.2) && Math.abs(ang) < 2.0) col = BC[Math.floor(hash(cx, cy + 2) * 4)]; }
        else if (kind < 0.8) { const ang = Math.atan2(y, x), rr = Math.hypot(x, y); if (rr < 5 && Math.abs(Math.sin(ang * 4)) < 0.12 || rr < 1.2) col = [60, 64, 70]; } }
      if (hash(Math.floor(px / 2), Math.floor(py / 2)) > 0.985) col = [250, 246, 236];
      return [col[0], col[1], col[2], 0.3];
    }, 0.5, seed);
  }

  // 2. CHROME TRIM (header): a band of polished ribbed chrome like diner counter trim, the ribs catching bright
  //    highlights against dark reflected bands.
  function header(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    return surface(W, H, seed, opt, (px, py, u, v, cw, ch) => {
      const t = v; let k = 0.5 + 0.45 * Math.sin(t * 9.5 + 0.6) * Math.cos(t * 2.3);
      if (t > 0.45 && t < 0.55) k *= 0.35;
      const rib = Math.abs(((py % 6) + 6) % 6 - 3) < 0.6 && t > 0.7 ? 1.18 : 1;
      return mix([60, 66, 76], [236, 240, 246], clamp01(k)).map(q => Math.min(255, q * rib));
    }, 0.01);
  }

  // 3. MENU CARD (pages): smooth off-white menu card stock with a thin red double rule inset from the edge.
  function page(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const r = mulberry32(seed), cw = W / opt.scale, ch = H / opt.scale;
    const tone = Fbm(Math.max(3, Math.round(cw / 100)), Math.max(3, Math.round(ch / 100)), 4, r);
    return pageShell(W, H, seed, opt, (px, py, u, v, e) => {
      let col = mix([250, 246, 236], [242, 236, 222], tone(u, v));
      if (Math.abs(e - 7) < 0.6 || Math.abs(e - 9.5) < 0.4) col = [200, 50, 50];
      return col;
    }, 0);
  }

  // 4. CHERRY VINYL (buttons): glossy cherry-red booth vinyl with a fine pebble grain and a white piped edge.
  function button(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, textW: 60 }, opt || {});
    return buttonShell(W, H, seed, opt, (px, py, u, v, e) => {
      if (e < 2.4 && e > 0.6) return [244, 240, 232];
      const pb = 0.96 + hash(Math.floor(px / 1.5), Math.floor(py / 1.5)) * 0.08;
      return [176, 24, 34].map(q => q * pb);
    }, 10, 0.55, 0.5);
  }

  // 5. SPACE PORTHOLE (hero): a view of deep space through the diner window, navy black with a scatter of small
  //    stars and a  low in one corner, in a chrome frame.
  function hero(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const r = mulberry32(seed), neb = Fbm(4, 4, 4, r);
    return surface(W, H, seed, opt, (px, py, u, v, cw, ch) => {
      const e = Math.min(px, py, cw - px, ch - py);
      if (e < 6) { const k = 0.5 + 0.45 * Math.sin(e / 6 * Math.PI * 1.6 + 0.4); return mix([70, 76, 86], [236, 240, 246], clamp01(k)); }
      let col = mix([8, 10, 24], [26, 20, 52], neb(u, v) * 0.7);
      if (hash(Math.floor(px), Math.floor(py)) > 0.9985) col = mix(col, [220, 220, 240], 0.7);
      return col;
    }, 0.01);
  }

  // 6. DOME LIGHT (status): a red glass dome on a chrome base. On: a bright red-orange glow. Off: dark red glass.
  function status(w, h, seed, opt) {
    opt = Object.assign({ scale: 1, on: false }, opt || {});
    return lampShell(w, h, seed, opt, (x, y, on) => {
      const d = Math.hypot((x - 15) / 7, (y - 18) / 7); if (d < 1 && y <= 18) { const hl = Math.hypot(x - 12.5, y - 14) < 1.4; return hl ? [255, 230, 220, 255] : on ? mix([255, 80, 40], [255, 200, 140], 1 - d).concat(250) : mix([90, 10, 14], [150, 30, 34], clamp01(0.6 - (x - 15) * 0.06)).concat(255); }
      if (y > 18 && y < 22 && Math.abs(x - 15) < 8) { const k = 0.5 + 0.45 * Math.sin((y - 18) * 1.6); return mix([70, 76, 86], [236, 240, 246], clamp01(k)).concat(255); }
      if (Math.hypot((x - 15.5) / 9, (y - 23) / 1.6) < 1) return [8, 6, 4, 90];
      return null;
    }, [[15, 14, 0.001, 0.001]], [255, 90, 50]);
  }

  global.TFDiner = { wall, header, page, button, hero, status };
})(window);
