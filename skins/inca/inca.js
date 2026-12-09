/* Teller's Forge skin: "Mountain Hall". A hall in an Andean mountain capital like Cusco, about 1500: fitted polygonal stone walls, a course of trapezoid niches, cotton cloth, hammered gold buttons, a tapestry tunic and stone braziers. */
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
  // 1. FITTED POLYGONAL STONE (whole screen): grey andesite blocks of many sides fitted without mortar, each face
  //    gently pillowed so the joints sit in soft recesses, a few blocks a shade warmer. Lit from the top left.
  function wall(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const cells = Cells(Math.max(4, Math.round(cw / 70)), Math.max(4, Math.round(ch / 60)), 0.85, r), tone = Fbm(Math.max(4, Math.round(cw / 150)), Math.max(4, Math.round(ch / 150)), 3, r), grit = Fbm(Math.max(20, Math.round(cw / 5)), Math.max(20, Math.round(ch / 5)), 2, r);
    const sx = Math.max(4, Math.round(cw / 70)), sy = Math.max(4, Math.round(ch / 60));
    return litSurface(W, H, sc, (px, py, u, v) => {
      const c = cells(u, v), e = (c.f2 - c.f1) * Math.min(cw / sx, ch / sy);
      const id = c.id;
      let col = mix([150, 146, 138], [184, 178, 166], id * 0.6 + tone(u, v) * 0.4);
      if (id > 0.85) col = mix(col, [150, 130, 110], 0.4);
      col = col.map(q => q * (0.95 + (grit(u, v) - 0.5) * 0.12));
      let h;
      if (e < 1.2) { col = col.map(q => q * 0.45); h = 0; } else h = 0.15 + 0.85 * Math.sqrt(sstep(0, 22, e)) + (grit(u, v) - 0.5) * 0.1;
      return [col[0], col[1], col[2], h];
    }, 2.0, seed);
  }

  // 2. TRAPEZOID NICHES (header): a fine-cut stone course pierced by a row of trapezoid niches, narrower at the top,
  //    their insides deep in shadow.
  function header(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const r = mulberry32(seed), cw = W / opt.scale;
    const tone = Fbm(Math.max(4, Math.round(cw / 80)), 3, 3, r);
    return surface(W, H, seed, opt, (px, py, u, v, cw, ch) => {
      let col = mix([136, 132, 122], [160, 154, 142], tone(u, v));
      if (hash(Math.floor(px), Math.floor(py)) > 0.94) col = col.map(q => q * 0.85);
      if (py < 2) return col.map(q => q * 1.12); if (py > ch - 2) return col.map(q => q * 0.6);
      const P = 64, fx = ((px % P) + P) % P - P / 2, t0 = ch * 0.2, t1 = ch * 0.86, t = (py - t0) / (t1 - t0), hw = 9 + t * 4;
      if (t >= 0 && t <= 1 && Math.abs(fx) < hw) { const inner = Math.abs(fx) < hw - 1.5 && t > 0.04; return col.map(q => q * (inner ? 0.32 + t * 0.12 : (fx < 0 || t < 0.04 ? 0.5 : 1.1))); }
      return col;
    }, 0.04);
  }

  // 3. COTTON CLOTH (pages): undyed hand-spun cotton in a fine plain weave, warm cream, slubs in the thread.
  function page(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const r = mulberry32(seed), cw = W / opt.scale, ch = H / opt.scale;
    const tone = Fbm(Math.max(3, Math.round(cw / 100)), Math.max(3, Math.round(ch / 100)), 4, r);
    return pageShell(W, H, seed, opt, (px, py, u, v, e) => {
      let col = mix([238, 228, 206], [228, 216, 190], tone(u, v));
      const wv = ((Math.floor(px) + Math.floor(py)) % 2) ? 0.985 : 1.015, slub = hash(Math.floor(px / 7), Math.floor(py)) > 0.985 ? 0.94 : 1;
      col = col.map(q => q * wv * slub);
      if (e < 3) col = col.map(q => q * (0.9 + e * 0.03));
      return col;
    }, 1.2);
  }

  // 4. HAMMERED GOLD (buttons): thin gold sheet beaten over a plaque, small shallow hammer dents catching the light,
  //    a row of tiny raised dots punched round the edge.
  function button(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, textW: 60 }, opt || {}); const r = mulberry32(seed), dn = Cells(14, 4, 0.9, r);
    return buttonShell(W, H, seed, opt, (px, py, u, v, e) => {
      const c = dn(u, v), k = clamp01(c.f1 * 6);
      let col = mix([200, 150, 50], [248, 214, 120], clamp01(0.3 + (1 - v) * 0.4 + (k - 0.5) * 0.3));
      if (Math.abs(e - 3.2) < 1 && Math.hypot(((px + py) % 5) - 2.5, e - 3.2) < 0.9) col = [255, 236, 160];
      return col;
    }, 4, 0.5, 0.45);
  }

  // 5. TAPESTRY TUNIC (hero): fine camelid tapestry in deep red, bordered by a black-and-white checker band and a row
  //    of small square geometric blocks in gold, blue and green.
  function hero(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const r = mulberry32(seed);
    const tone = Fbm(3, 6, 3, r), TC = [[214, 170, 60], [40, 70, 130], [50, 110, 70], [230, 220, 196]];
    return surface(W, H, seed, opt, (px, py, u, v, cw, ch) => {
      const e = Math.min(px, py, cw - px, ch - py), s = (Math.abs(px - cw / 2) / cw > Math.abs(py - ch / 2) / ch) ? py : px;
      let col;
      if (e < 6) col = ((Math.floor(s / 3) + Math.floor(e / 3)) % 2) ? [20, 18, 18] : [232, 224, 206];
      else if (e < 18) { const k = Math.floor(s / 12), m = ((s % 12) + 12) % 12, n = e - 6, bc = TC[Math.floor(hash(k, 2) * 4)]; const motif = (Math.floor(hash(k, 5) * 3)); const on = motif === 0 ? (Math.abs(m - 6) + Math.abs(n - 6) < 4) : motif === 1 ? (Math.floor(m / 4) + Math.floor(n / 4)) % 2 === 0 : (m > 3 && m < 9) || (n > 3 && n < 9);
        col = (m < 1 || n < 1 || n > 11) ? [20, 18, 18] : on ? bc : [150, 30, 30]; }
      else col = mix([124, 24, 26], [150, 34, 32], tone(u, v));
      return col.map(q => q * (((Math.floor(px) + Math.floor(py)) % 2) ? 0.96 : 1.04));
    }, 0.02);
  }

  // 6. STONE BRAZIER (status): a small carved stone bowl of charcoal. On: glowing coals and a low flame. Off: ash.
  function status(w, h, seed, opt) {
    opt = Object.assign({ scale: 1, on: false }, opt || {});
    return lampShell(w, h, seed, opt, (x, y, on) => {
      if (y < 19.5 && y > 16.5 && Math.abs(x - 15) < 7) { const k = hash(Math.floor(x * 1.2), Math.floor(y * 1.2)); return on ? mix([180, 40, 10], [255, 200, 80], k).concat(255) : mix([50, 48, 46], [120, 116, 110], k).concat(255); }
      if (y >= 19 && y < 25 && Math.abs(x - 15) < 9 - (y - 19) * 0.5) { const n = -((x - 15) * 0.6 + (y - 19) * 0.8) / 8; return mix([90, 88, 82], [160, 156, 146], clamp01(0.45 + n * 0.6)).concat(255); }
      if (Math.hypot((x - 15.5) / 9, (y - 26) / 1.8) < 1) return [8, 6, 4, 90];
      return null;
    }, [[15, 13, 4, 4]], [255, 150, 60]);
  }

  global.TFInca = { wall, header, page, button, hero, status };
})(window);
