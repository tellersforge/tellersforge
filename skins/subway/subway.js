/* Teller's Forge skin: "Subway Station". An old city subway station: white glazed subway tile, a riveted green steel girder, pasted poster paper, brushed stainless push plates, a green enamel station sign and signal lamps. */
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
  // 1. SUBWAY TILE (whole screen): white glazed ceramic tiles, three by six, in running bond, grey grimy grout, each
  //    tile a slightly different white with a soft glaze bulge, the odd hairline crack and dirt low in the joints.
  function wall(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const grime = Fbm(Math.max(6, Math.round(cw / 60)), Math.max(6, Math.round(ch / 60)), 4, r);
    return litSurface(W, H, sc, (px, py, u, v) => {
      const TH = 24, TW = 48, row = Math.floor(py / TH), fy = py - row * TH, sx = px + (row % 2) * TW / 2, k = Math.floor(sx / TW), fx = sx - k * TW, id = hash(k, row);
      const e = Math.min(fx, TW - fx, fy, TH - fy), gr = grime(u, v);
      if (e < 1.1) { const m = mix([176, 172, 162], [130, 126, 116], gr); return [m[0], m[1], m[2], 0]; }
      let col = mix([226, 228, 222], [240, 240, 234], id).map(q => q * (1 - Math.max(0, gr - 0.55) * 0.5));
      const bulge = sstep(1.1, 4, e); let h = 0.45 + 0.3 * bulge; if (Math.abs(fy - 6 - fx * 0.05) < 1.2 && fx > 6 && fx < TW - 10) col = col.map(q => Math.min(255, q * 1.06));
      if (id > 0.93) { const cx = fx - TW * 0.5 - (fy - TH * 0.5) * (id - 0.95) * 30; if (Math.abs(cx) < 0.5) { col = col.map(q => q * 0.7); h -= 0.05; } }
      return [col[0], col[1], col[2], h];
    }, 1.4, seed);
  }

  // 2. GREEN STEEL GIRDER (header): a riveted steel girder painted dark station green, chipped here and there to
  //    rust, with a row of round rivets near the top and bottom.
  function header(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const r = mulberry32(seed), cwh = W / opt.scale, chip = Fbm(Math.max(30, Math.round(cwh / 10)), 10, 3, r);
    return surface(W, H, seed, opt, (px, py, u, v, cw, ch) => {
      let col = mix([40, 78, 58], [30, 62, 46], py / ch).map(q => q * (0.97 + hash(Math.floor(px / 3), Math.floor(py / 3)) * 0.05));
      if (chip(u, v) > 0.74) col = [92, 52, 30];
      for (const ry of [7, ch - 7]) { const rx = ((px % 40) + 40) % 40 - 20, d = Math.hypot(rx, py - ry); if (d < 4) { col = mix([60, 104, 80], [24, 48, 36], clamp01((rx + (py - ry)) / 8 + 0.5)); } else if (d < 5.2 && rx + (py - ry) > 0) col = col.map(q => q * 0.7); }
      if (ch - py < 2) col = col.map(q => q * 0.6); if (py < 1.5) col = col.map(q => q * 1.25);
      return col;
    }, 0.02);
  }

  // 3. POSTER PAPER (pages): smooth off-white poster paper pasted to the wall, a little grey from the air.
  function page(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const r = mulberry32(seed), cw = W / opt.scale, ch = H / opt.scale;
    const tone = Fbm(Math.max(3, Math.round(cw / 120)), Math.max(3, Math.round(ch / 120)), 4, r);
    return pageShell(W, H, seed, opt, (px, py, u, v, e) => {
      let col = mix([236, 234, 226], [222, 220, 212], tone(u, v));
      if (e < 2) col = col.map(q => q * 0.94);
      return col;
    }, 0.6);
  }

  // 4. STAINLESS PUSH PLATE (buttons): brushed stainless steel push plates with a soft broad sheen.
  function button(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, textW: 60 }, opt || {});
    return buttonShell(W, H, seed, opt, (px, py, u, v, e, cw, ch) => {
      const br = 0.96 + hash(Math.floor(px / 6) + Math.floor(py) * 7, Math.floor(py)) * 0.06;
      let col = mix([206, 210, 214], [160, 164, 170], py / ch).map(q => q * br);
      if (e < 1.4) col = col.map(q => q * 0.7);
      return col;
    }, 4, 0.3, 0.4);
  }

  // 5. ENAMEL STATION SIGN (hero): a flat vitreous enamel sign plate in deep station green with a thin white border.
  function hero(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    return surface(W, H, seed, opt, (px, py, u, v, cw, ch) => {
      const e = Math.min(px, py, cw - px, ch - py);
      let col = mix([24, 82, 60], [18, 66, 48], py / ch);
      if (e > 5 && e < 7.5) col = [232, 234, 226];
      if (e < 1.5) col = [12, 30, 22];
      return col;
    }, 0.006);
  }

  // 6. SIGNAL LAMP (status): a round signal lens in a black hood. On: green. Off: a dark lens.
  function status(w, h, seed, opt) {
    opt = Object.assign({ scale: 1, on: false }, opt || {});
    return lampShell(w, h, seed, opt, (x, y, on) => {
      const d = Math.hypot(x - 15, y - 15);
      if (d < 5.5) return (on ? mix([120, 255, 170], [30, 200, 100], d / 5.5) : mix([40, 70, 50], [16, 30, 22], d / 5.5)).concat(255);
      if (d < 7.5) return mix([60, 60, 62], [14, 14, 16], clamp01((x + y - 24) / 12)).concat(255);
      return null;
    }, [[15, 15, 0.001, 0.001]], [60, 230, 120]);
  }

  global.TFSubway = { wall, header, page, button, hero, status };
})(window);
