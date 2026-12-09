/* Teller's Forge skin: "Topsy-Turvy Parlour". A dreamlike Victorian parlour where nothing sits quite straight, storybook-nonsense mood: warped striped wallpaper, a harlequin frieze, tea-stained paper, pink lustre china buttons, a smoky looking-glass and pink glass lamps. */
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
  // 1. WARPED STRIPE WALLPAPER (whole screen): Victorian striped paper in teal and cream with tiny printed sprigs,
  //    the stripes bending in slow waves as if seen through old looking-glass. Flat paper, faint paper grain.
  function wall(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const warp = Fbm(3, 3, 3, r), tone = Fbm(Math.max(4, Math.round(cw / 140)), Math.max(4, Math.round(ch / 140)), 3, r);
    return litSurface(W, H, sc, (px, py, u, v) => {
      const wx = px + (warp(u, v) - 0.5) * 160 + Math.sin(py / 90 + u * 4) * 14, S = 48, k = Math.floor(wx / S), f = wx - k * S;
      let col = k % 2 ? [36, 104, 104] : [228, 214, 180];
      if (Math.abs(f - 2) < 1 || Math.abs(f - S + 2) < 1) col = [196, 150, 70];
      if (k % 2 === 0) { const sy = ((py % 34) + 34) % 34 - 17, sx = f - S / 2; if (Math.hypot(sx, sy) < 2.4) col = [180, 60, 90]; else if (Math.abs(sx) < 0.5 && sy > 2 && sy < 7) col = [60, 110, 70]; }
      col = col.map(q => q * (0.92 + tone(u, v) * 0.12));
      return [col[0], col[1], col[2], 0.3 + hash(Math.floor(px), Math.floor(py)) * 0.02];
    }, 1.0, seed);
  }

  // 2. HARLEQUIN BAND (header): a frieze of red, black and cream diamonds between gilt pipings.
  function header(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const r = mulberry32(seed);
    return surface(W, H, seed, opt, (px, py, u, v, cw, ch) => {
      const b0 = ch - 18;
      if (py < b0 - 3) return mix([56, 20, 34], [72, 28, 44], clamp01(1 - py / b0)).map(q => q * (0.97 + hash(Math.floor(px), Math.floor(py)) * 0.06));
      if (py < b0 || py > ch - 3) return mix([150, 110, 40], [236, 204, 120], 0.6);
      const D = 7.5, yy = py - b0 - D, a = Math.floor((px + yy) / (D * 1.4)), bb = Math.floor((px - yy) / (D * 1.4)), k = ((a + bb) % 3 + 3) % 3;
      return [[150, 26, 36], [26, 22, 26], [232, 220, 196]][k];
    }, 0.03);
  }

  // 3. TEA-STAINED PAPER (pages): cream paper with a warm tea tint, now and then the faint ring of a teacup.
  function page(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const r = mulberry32(seed), cw = W / opt.scale, ch = H / opt.scale;
    const tone = Fbm(Math.max(3, Math.round(cw / 90)), Math.max(3, Math.round(ch / 90)), 4, r), rx = 40 + r() * (cw - 80), ry = 40 + r() * (ch - 80), ring = r() < 0.5;
    return pageShell(W, H, seed, opt, (px, py, u, v, e) => {
      let col = mix([240, 230, 206], [230, 214, 182], tone(u, v));
      if (ring) { const d = Math.abs(Math.hypot(px - rx, py - ry) - 26); if (d < 1.6) col = mix(col, [190, 150, 100], 0.14 * (1 - d / 1.6)); }
      if (e < 3) col = col.map(q => q * (0.92 + e * 0.025));
      return col;
    }, 3);
  }

  // 4. PINK LUSTRE CHINA (buttons): glossy white porcelain with a band of pink lustre round the rim and a tiny pink
  //    rosebud at each end clear of the text.
  function button(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, textW: 60 }, opt || {}); const tw = opt.textW / 2 + 9;
    return buttonShell(W, H, seed, opt, (px, py, u, v, e, cw, ch) => {
      let col = [246, 242, 238];
      if (e < 3.4) col = mix([180, 90, 120], [236, 170, 196], clamp01(0.5 + Math.sin((px - py) * 0.15) * 0.5));
      const dx = Math.abs(px - cw / 2), dy = py - ch / 2;
      if (dx > tw) { const q = dx - tw - 3.5; if (Math.hypot(q, dy) < 2.2) col = Math.hypot(q - 0.5, dy + 0.5) < 0.9 ? [240, 160, 180] : [200, 70, 100]; else if (Math.abs(dy - 1.5) < 0.5 && q > 2 && q < 6) col = [80, 130, 80]; }
      return col;
    }, 8, 0.4, 0.5);
  }

  // 5. LOOKING-GLASS (hero): an old silvered mirror gone dark and smoky, foxed with grey spots near the edges, in a
  //    narrow gilt frame.
  function hero(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const r = mulberry32(seed), tone = Fbm(3, 4, 3, r), fx = Fbm(14, 14, 3, r);
    return surface(W, H, seed, opt, (px, py, u, v, cw, ch) => {
      const e = Math.min(px, py, cw - px, ch - py);
      if (e < 7) { const k = clamp01(Math.sin(e / 7 * Math.PI) * 0.8 + (px + py < cw ? 0.1 : -0.1)); return mix([120, 84, 30], [240, 210, 130], k); }
      let col = mix([40, 44, 50], [70, 76, 84], tone(u, v) * 0.5 + (1 - v) * 0.3 + (1 - u) * 0.2);
      const f = fx(u, v); if (f > 0.62 && e < 40) col = mix(col, [120, 118, 110], (f - 0.62) * 1.5 * (1 - e / 40));
      return col;
    }, 0.02);
  }

  // 6. PINK GLASS LAMP (status): a small brass oil lamp under a pink glass globe. On: the globe glows rosy. Off: dim glass.
  function status(w, h, seed, opt) {
    opt = Object.assign({ scale: 1, on: false }, opt || {});
    return lampShell(w, h, seed, opt, (x, y, on) => {
      const gl = Math.hypot((x - 15) / 6, (y - 12) / 6.5);
      if (gl < 1) return on ? mix([240, 130, 170], [255, 230, 236], 1 - gl).concat(240) : mix([150, 90, 110], [200, 150, 170], clamp01(0.5 - (x - 15) * 0.06 - (y - 12) * 0.06)).concat(230);
      const brass = (k) => mix([140, 100, 36], [236, 204, 130], clamp01(k)).concat(255);
      if (y > 18 && y < 24 && Math.abs(x - 15) < 5 - (y - 18) * 0.4) return brass(0.8 - (x - 12) * 0.1);
      if (Math.hypot((x - 15) / 5.5, (y - 25) / 1.4) < 1) return brass(0.6);
      if (Math.hypot((x - 15.5) / 8, (y - 27) / 1.6) < 1) return [8, 6, 4, 90];
      return null;
    }, [[15, 12, 0.001, 0.001]], [255, 150, 190]);
  }

  global.TFWonder = { wall, header, page, button, hero, status };
})(window);
