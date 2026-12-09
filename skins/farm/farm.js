/* Teller's Forge skin: "Farmhouse Kitchen". A modern country farmhouse kitchen: white-painted shiplap, a barn-red board, flour-sack cotton, speckled blue enamelware buttons, a seasoned cast-iron griddle and candles in enamel tins. */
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
  // 1. PAINTED SHIPLAP (whole screen): horizontal pine boards painted white, a shadow line in each lapped joint,
  //    soft brush marks along the boards and worn spots where bare pine shows through. Lit from the top left.
  function wall(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const wear = Fbm(Math.max(8, Math.round(cw / 40)), Math.max(8, Math.round(ch / 40)), 4, r), tone = Fbm(Math.max(4, Math.round(cw / 160)), Math.max(4, Math.round(ch / 160)), 3, r);
    return litSurface(W, H, sc, (px, py, u, v) => {
      const BH = 30, row = Math.floor(py / BH), fy = py - row * BH, id = hash(row, 7);
      if (fy < 2) return [60, 54, 46, -0.4];
      const brush = hash(Math.floor(px / 14) + row * 991, Math.floor(fy / 1.5));
      let col = mix([226, 222, 210], [238, 234, 224], id * 0.5 + tone(u, v) * 0.5).map(q => q * (0.985 + brush * 0.03));
      const w = wear(u, v) + (fy > BH - 4 ? 0.08 : 0); let h = 0.55 + 0.12 * sstep(2, 6, fy) - (fy > BH - 3 ? 0.08 : 0);
      if (w > 0.7) { col = mix([186, 140, 90], [206, 162, 110], hash(Math.floor(px / 3), row)); h -= 0.08; }
      else if (w > 0.66) col = col.map(q => q * 0.9);
      return [col[0], col[1], col[2], h];
    }, 1.6, seed);
  }

  // 2. BARN-RED BOARD (header): a wide pine board painted barn red, the paint worn thin along the grain.
  function header(W, H, seed, opt) {
    const hs2 = (x, y) => hash(Math.floor(x / 2), Math.floor(y));
    opt = Object.assign({ scale: 1 }, opt || {}); const r = mulberry32(seed), cwh = W / opt.scale;
    const grain = Fbm(Math.max(6, Math.round(cwh / 120)), 3, 3, r), wear = Fbm(Math.max(40, Math.round(cwh / 8)), 12, 3, r);
    return surface(W, H, seed, opt, (px, py, u, v, cw, ch) => {
      const g = Math.sin((py + grain(u, v) * 26) * 0.9) * 0.5 + 0.5;
      let col = mix([128, 36, 30], [150, 46, 36], g * 0.6 + hash(Math.floor(px / 20), Math.floor(py)) * 0.2);
      const w = wear(u, v) * 0.8 + g * 0.2 + (hs2(px, py) - 0.5) * 0.1; if (w > 0.76) col = mix(col, [150, 112, 76], Math.min(0.8, (w - 0.76) * 8));
      if (ch - py < 2) col = col.map(q => q * 0.6); if (py < 1.5) col = col.map(q => q * 1.15);
      return col;
    }, 0.03);
  }

  // 3. FLOUR-SACK COTTON (pages): unbleached cotton from an old flour sack, a fine plain weave, soft and calm.
  function page(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const r = mulberry32(seed), cw = W / opt.scale, ch = H / opt.scale;
    const tone = Fbm(Math.max(3, Math.round(cw / 120)), Math.max(3, Math.round(ch / 120)), 4, r);
    return pageShell(W, H, seed, opt, (px, py, u, v, e) => {
      let col = mix([238, 230, 210], [228, 218, 196], tone(u, v));
      const wv = ((Math.floor(px / 2) + Math.floor(py / 2)) % 2 ? 0.975 : 1.0) * (0.985 + hash(Math.floor(px / 2), Math.floor(py / 6)) * 0.03);
      col = col.map(q => q * wv); if (e < 2) col = col.map(q => q * 0.95);
      return col;
    }, 0.6);
  }

  // 4. SPECKLED ENAMELWARE (buttons): cobalt blue enamelware with fine white speckles and a dark rolled rim,
  //    speckles kept clear of the text.
  function button(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, textW: 60 }, opt || {});
    return buttonShell(W, H, seed, opt, (px, py, u, v, e, cw, ch) => {
      if (e < 1.6) return [24, 30, 50];
      let col = mix([40, 72, 150], [28, 52, 116], py / ch);
      const nearEdge = e < 6 || Math.abs(px - cw / 2) > opt.textW / 2 + 8;
      if (nearEdge && hash(Math.floor(px), Math.floor(py)) > 0.96) col = mix(col, [220, 226, 236], 0.8);
      return col;
    }, 6, 0.3, 0.35);
  }

  // 5. SEASONED CAST IRON (hero): a black seasoned cast-iron griddle, a soft satin sheen and a fine sandy grain.
  function hero(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const r = mulberry32(seed), tone = Fbm(5, 5, 3, r);
    return surface(W, H, seed, opt, (px, py, u, v, cw, ch) => {
      const e = Math.min(px, py, cw - px, ch - py);
      let col = mix([30, 30, 30], [44, 42, 40], tone(u, v) * 0.6 + (1 - py / ch) * 0.4);
      col = col.map(q => q * (0.92 + hash(Math.floor(px), Math.floor(py)) * 0.16));
      if (e < 2) col = col.map(q => q * (py < 2 || px < 2 ? 1.5 : 0.6));
      return col;
    }, 0.02);
  }

  // 6. CANDLE IN A TIN (status): a short white candle in a blue enamel tin. On: a small flame. Off: a black wick.
  function status(w, h, seed, opt) {
    opt = Object.assign({ scale: 1, on: false }, opt || {});
    return lampShell(w, h, seed, opt, (x, y, on) => {
      if (y > 19 && y < 26 && Math.abs(x - 15) < 7) return mix([30, 56, 120], [70, 110, 190], clamp01(1 - (x - 8) / 14)).concat(255);
      if (y > 13 && y <= 19 && Math.abs(x - 15) < 4.5) return mix([220, 214, 196], [250, 246, 234], clamp01(1 - (x - 10.5) / 9)).concat(255);
      if (y > 10 && y <= 13 && Math.abs(x - 15) < 0.6) return [30, 26, 22, 255];
      return null;
    }, [[15, 7, 3, 6]]);
  }

  global.TFFarm = { wall, header, page, button, hero, status };
})(window);
