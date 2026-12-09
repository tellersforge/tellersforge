/* Teller's Forge skin: "City Loft". A converted warehouse loft in a big modern city: old red brick with salt bloom, an exposed spiral air duct, kraft paper, matte black powder-coated buttons, a charcoal felt panel and hanging filament bulbs. */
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
  // 1. WAREHOUSE BRICK (whole screen): old red brick of a converted warehouse in running bond, each brick a slightly
  //    different red-brown, worn edges, recessed mortar, soot and white salt bloom in patches. Lit from the top left.
  function wall(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const tone = Fbm(Math.max(4, Math.round(cw / 140)), Math.max(4, Math.round(ch / 140)), 3, r), rough = Fbm(Math.max(20, Math.round(cw / 8)), Math.max(20, Math.round(ch / 8)), 3, r), salt = Fbm(Math.max(6, Math.round(cw / 50)), Math.max(6, Math.round(ch / 50)), 4, r);
    return litSurface(W, H, sc, (px, py, u, v) => {
      const BH = 22, BW = 64, row = Math.floor(py / BH), fy = py - row * BH, sx = px + (row % 2) * BW / 2, k = Math.floor(sx / BW), fx = sx - k * BW, id = hash(k, row);
      const e = Math.min(fx, BW - fx, fy, BH - fy) + (rough(u, v) - 0.5) * 1.6;
      if (e < 2.4) { const m = mix([150, 140, 126], [176, 168, 154], rough(u * 2, v * 2)); return [m[0], m[1], m[2], -0.2]; }
      let col = mix([124, 52, 36], [164, 78, 52], id * 0.7 + tone(u, v) * 0.3);
      if (id > 0.9) col = mix(col, [70, 40, 34], 0.5);
      const s = salt(u, v); if (s > 0.64) col = mix(col, [214, 206, 196], (s - 0.64) * 1.6);
      if (s < 0.3) col = col.map(q => q * (0.75 + s));
      return [col[0], col[1], col[2], 0.35 + 0.35 * sstep(2.4, 6, e) + (rough(u, v) - 0.5) * 0.3];
    }, 2.0, seed);
  }

  // 2. SPIRAL DUCT (header): an exposed galvanised steel air duct running along the ceiling, round in section, with
  //    a raised spiral seam every few inches and a dull zinc spangle.
  function header(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const r = mulberry32(seed), sp = Cells(60, 6, 0.9, r);
    return surface(W, H, seed, opt, (px, py, u, v, cw, ch) => {
      const yy = (py / ch) * 2 - 1, round = Math.sqrt(Math.max(0, 1 - yy * yy));
      const c = sp(u, v); let col = mix([168, 173, 177], [178, 183, 187], c.id);
      const seam = ((px + yy * 14) % 34 + 34) % 34; if (seam < 2.4) col = col.map(q => q * (seam < 1.2 ? 1.18 : 0.72));
      const lt = 0.45 + 0.6 * round * (1 - yy * 0.4) + 0.14 * Math.exp(-((yy + 0.4) * (yy + 0.4)) / 0.06);
      return col.map(q => Math.min(255, q * lt));
    }, 0.03);
  }

  // 3. KRAFT PAPER (pages): unbleached brown kraft paper, smooth with short darker fibres.
  function page(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const r = mulberry32(seed), cw = W / opt.scale, ch = H / opt.scale;
    const tone = Fbm(Math.max(3, Math.round(cw / 100)), Math.max(3, Math.round(ch / 100)), 4, r);
    return pageShell(W, H, seed, opt, (px, py, u, v, e) => {
      let col = mix([206, 176, 132], [196, 164, 118], tone(u, v));
      const f = hash(Math.floor(px / 3), Math.floor(py)); if (f > 0.985) col = col.map(q => q * 0.86);
      if (e < 2) col = col.map(q => q * 0.94);
      return col;
    }, 0.5);
  }

  // 4. POWDER-COATED STEEL (buttons): matte black powder-coated metal with a fine orange-peel texture and a soft
  //    worn edge.
  function button(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, textW: 60 }, opt || {});
    return buttonShell(W, H, seed, opt, (px, py, u, v, e) => {
      const op = 0.95 + hash(Math.floor(px / 1.5), Math.floor(py / 1.5)) * 0.1;
      return (e < 1.5 ? [70, 70, 72] : [34, 34, 36]).map(q => q * op);
    }, 4, 0.12, 0.4);
  }

  // 5. ACOUSTIC FELT (hero): a thick charcoal wool felt panel, soft and fuzzy, with a crisp cut edge.
  function hero(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const r = mulberry32(seed), tone = Fbm(6, 6, 3, r);
    return surface(W, H, seed, opt, (px, py, u, v, cw, ch) => {
      const e = Math.min(px, py, cw - px, ch - py);
      let col = mix([46, 48, 50], [58, 60, 62], tone(u, v));
      col = col.map(q => q * (0.9 + hash(Math.floor(px), Math.floor(py)) * 0.2));
      if (e < 1.5) col = col.map(q => q * 1.25);
      return col;
    }, 0.02);
  }

  // 6. FILAMENT BULB (status): a clear glass bulb with a looped carbon filament hanging from a black socket.
  //    On: an amber glow. Off: a dark filament in clear glass.
  function status(w, h, seed, opt) {
    opt = Object.assign({ scale: 1, on: false }, opt || {});
    return lampShell(w, h, seed, opt, (x, y, on) => {
      if (y < 9 && Math.abs(x - 15) < 2.6 && y > 3) return mix([20, 20, 22], [70, 70, 72], clamp01(0.7 - (x - 13) * 0.15)).concat(255);
      if (y < 3 && Math.abs(x - 15) < 0.4) return [20, 20, 22, 255];
      const b = Math.hypot((x - 15) / 5.6, (y - 16) / 7); if (b < 1 || (y >= 9 && y < 12 && Math.abs(x - 15) < 2.8)) {
        const fil = (Math.abs(Math.hypot(x - 15, (y - 16) * 0.8) - 2.6) < 0.35 && y > 13) || (Math.abs(Math.abs(x - 15) - 2.4) < 0.3 && y > 9 && y < 16);
        if (fil) return (on ? [255, 220, 140] : [60, 40, 20]).concat(255);
        if (on) return mix([255, 170, 70], [255, 220, 160], 1 - b).concat(170);
        return (b > 0.88 || Math.abs(x - 12.4) < 0.4 ? [200, 196, 186, 170] : [210, 206, 196, 40]); }
      return null;
    }, [[15, 16, 0.001, 0.001]], [255, 170, 80]);
  }

  global.TFLoft = { wall, header, page, button, hero, status };
})(window);
