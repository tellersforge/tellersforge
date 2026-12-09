/* Teller's Forge skin: "Mountain Castle". A guest chamber in a lonely castle high in the eastern mountains, about 1890, classic vampire-story mood: damp grey castle stone, a blackened oak beam bound in iron, foxed letter paper, tarnished silver buttons, faded blood-red damask and dripping candles. */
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
  // 1. CASTLE STONE (whole screen): big rough grey blocks of an old mountain castle, irregular courses, deep joints
  //    with crumbling mortar, damp dark streaks running down and moss in the lower joints. Lit from the top left.
  function wall(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const tone = Fbm(Math.max(4, Math.round(cw / 140)), Math.max(4, Math.round(ch / 140)), 3, r), rough = Fbm(Math.max(10, Math.round(cw / 24)), Math.max(10, Math.round(ch / 24)), 4, r), damp = Fbm(Math.max(20, Math.round(cw / 8)), 3, 3, r);
    return litSurface(W, H, sc, (px, py, u, v) => {
      const RH = 56, row = Math.floor(py / RH), fy = py - row * RH, bw = 90 + hash(row, 5) * 70, sx = px + hash(row, 3) * bw, c0 = Math.floor(sx / bw), fx = sx - c0 * bw, id = hash(c0, row);
      const e = Math.min(fx, bw - fx, fy, RH - fy) + (rough(u * 2, v * 2) - 0.5) * 6;
      let col = mix([96, 96, 94], [126, 124, 118], id * 0.5 + tone(u, v) * 0.5);
      col = col.map(q => q * (1 - sstep(0.55, 0.8, damp(u, v)) * 0.3));
      let h;
      if (e < 3) { col = mix([60, 58, 54], [70, 82, 54], fy > RH - 6 ? 0.6 : 0); h = -0.3; }
      else h = 0.2 + 0.6 * Math.sqrt(sstep(3, 18, e)) + (rough(u, v) - 0.5) * 0.7;
      return [col[0], col[1], col[2], h];
    }, 2.4, seed);
  }

  // 2. BLACKENED OAK AND IRON (header): an old oak beam gone near black with age and smoke, bound with wide
  //    hand-forged iron straps, each held by domed rivets.
  function header(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const r = mulberry32(seed);
    const str = Fbm(3, 30, 5, r), ir = Fbm(20, 6, 3, r);
    return surface(W, H, seed, opt, (px, py, u, v, cw, ch) => {
      let col = mix([38, 28, 22], [62, 46, 34], clamp01(0.2 + str(u * 0.6, v) * 1.0));
      const P = 300, fx = ((px % P) + P) % P;
      if (fx < 40) { const n = ir(u, v); col = mix([34, 34, 36], [74, 72, 72], n).map(q => q * (fx < 2 ? 1.3 : fx > 38 ? 0.6 : 1));
        for (const ry of [ch * 0.25, ch * 0.75]) { const d = Math.hypot(fx - 20, py - ry); if (d < 3.6) { const k = -((fx - 20) * 0.6 + (py - ry) * 0.8) / 3.6; col = mix([30, 30, 32], [140, 138, 136], clamp01(0.35 + k * 0.5)); } } }
      if (py < 2) col = col.map(q => q * 1.3); if (py > ch - 2) col = col.map(q => q * 0.5);
      return col;
    }, 0.04);
  }

  // 3. FOXED PAPER (pages): old letter paper gone ivory-yellow, with scattered small rust-brown foxing spots and a
  //    darker tide at the edges.
  function page(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const r = mulberry32(seed), cw = W / opt.scale, ch = H / opt.scale;
    const tone = Fbm(Math.max(3, Math.round(cw / 90)), Math.max(3, Math.round(ch / 90)), 4, r), sp = Cells(Math.max(4, Math.round(cw / 40)), Math.max(4, Math.round(ch / 40)), 0.9, r);
    return pageShell(W, H, seed, opt, (px, py, u, v, e) => {
      let col = mix([234, 222, 190], [222, 204, 164], tone(u, v));
      const c = sp(u, v); if (c.id > 0.8 && c.f1 < 0.004 + (c.id - 0.8) * 0.02) col = mix(col, [176, 120, 70], 0.35);
      if (e < 18) col = mix([196, 166, 116], col, 0.3 + 0.7 * sstep(0, 18, e));
      return col;
    }, 4);
  }

  // 4. TARNISHED SILVER (buttons): old silver plates gone grey with tarnish, darker in the hollows and round the rim,
  //    rubbed brighter on the high middle.
  function button(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, textW: 60 }, opt || {}); const r = mulberry32(seed), tn = Fbm(8, 3, 3, r);
    return buttonShell(W, H, seed, opt, (px, py, u, v, e) => {
      const t = tn(u, v), rub = sstep(2, 10, e);
      return mix([96, 92, 84], [206, 204, 198], clamp01(0.25 + rub * 0.5 + (t - 0.5) * 0.4)).map((q, i) => q * (i === 2 ? 0.96 : 1));
    }, 4, 0.45, 0.45);
  }

  // 5. FADED DAMASK (hero): heavy silk damask in a deep blood red, its woven pattern of leaves showing only where the
  //    light catches the sheen, faded in places, edged with a worn gold cord.
  function hero(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const r = mulberry32(seed), tone = Fbm(3, 5, 3, r);
    return surface(W, H, seed, opt, (px, py, u, v, cw, ch) => {
      const e = Math.min(px, py, cw - px, ch - py);
      if (e < 4) { const tw = Math.sin((px + py) * 1.5) * 0.5 + 0.5; return mix([110, 84, 40], [200, 166, 90], tw * (e > 0.8 && e < 3.2 ? 1 : 0.3)); }
      const TX = 60, TY = 90, fx = Math.abs(((px % TX) + TX) % TX - TX / 2), fy = ((py + (Math.floor(px / TX) % 2) * TY / 2) % TY + TY) % TY - TY / 2;
      const lr = Math.hypot(fx / (10 - Math.abs(fy) * 0.25), fy / 26), leaf = lr < 1 && fx > 0.7 && !(Math.abs(((fy + fx * 1.2) % 7 + 7) % 7 - 3.5) < 0.5 && lr < 0.85);
      const base = mix([88, 14, 20], [110, 22, 28], tone(u, v));
      return base.map(q => q * (leaf ? 1.07 : 0.97));
    }, 0.02);
  }

  // 6. IRON CANDLESTICK (status): a black iron pricket holding a dripping ivory candle. On: a flame. Off: a dark wick.
  function status(w, h, seed, opt) {
    opt = Object.assign({ scale: 1, on: false }, opt || {});
    return lampShell(w, h, seed, opt, (x, y, on) => {
      if (Math.abs(x - 15) < 0.4 && y > 7.6 && y < 9.5) return [30, 20, 12, 255];
      const drip = (Math.abs(x - 12.8) < 0.7 && y < 14 + hash(1, 1) * 2) || (Math.abs(x - 17) < 0.6 && y < 12.5);
      if ((Math.abs(x - 15) < 2.4 && y >= 9.5 && y < 20) || (drip && y >= 9.5)) { const n = 1 - (x - 12.6) / 4.8; return mix([196, 184, 156], [244, 236, 214], clamp01(n)).concat(255); }
      const iron = (k) => mix([20, 20, 22], [110, 108, 106], clamp01(k)).concat(255);
      if (Math.hypot((x - 15) / 6.5, (y - 20.5) / 1.3) < 1) return iron(0.6 - (y - 20.5) * 0.3);
      if (Math.abs(x - 15) < 1 && y > 21 && y < 26) return iron(0.9 - (x - 14) / 2);
      if (Math.hypot((x - 15) / 5.5, (y - 26.8) / 1.5) < 1) return iron(0.5 - (y - 26.8) * 0.3);
      if (Math.hypot((x - 15.5) / 8, (y - 28.6) / 1.6) < 1) return [8, 6, 4, 90];
      return null;
    }, [[15, 5.2, 2, 4.2]]);
  }

  global.TFCastle = { wall, header, page, button, hero, status };
})(window);
