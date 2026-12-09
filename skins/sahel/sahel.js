/* Teller's Forge skin: "Salt Road House". A trading house on the Saharan salt and gold road, Mali empire, about 1340: red mud plaster walls with palm-wood stick ends, a studded wooden door beam, trade paper, mud cloth buttons, strip-woven cotton and clay lamps. */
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
  // 1. BANCO MUD PLASTER (whole screen): red-ochre mud plaster smoothed on by hand in broad overlapping arcs, with
  //    faint courses of the mud bricks beneath, small cracks and the odd round end of a palm-wood stick (toron).
  function wall(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const tone = Fbm(Math.max(4, Math.round(cw / 120)), Math.max(4, Math.round(ch / 120)), 3, r), lump = Fbm(Math.max(10, Math.round(cw / 25)), Math.max(10, Math.round(ch / 25)), 3, r), cr = Cells(Math.max(4, Math.round(cw / 160)), Math.max(4, Math.round(ch / 160)), 0.9, r);
    return litSurface(W, H, sc, (px, py, u, v) => {
      const A = 46, gx = Math.floor(px / A), gy = Math.floor(py / A), ox = (gx + hash(gx, gy)) * A, oy = (gy + hash(gy, gx)) * A, d = Math.hypot(px - ox, py - oy);
      let h = (lump(u, v) - 0.5) * 0.7 + Math.sin(d * 0.28) * 0.05;
      const crs = Math.abs((py % 64) - 32) > 31 ? -0.06 : 0; h += crs;
      let col = mix([150, 82, 48], [184, 112, 70], tone(u, v)).map(q => q * (0.95 + (lump(u * 2, v * 2) - 0.5) * 0.12));
      const c = cr(u, v); if (c && c.f2 - c.f1 < 0.012 && lump(u * 3, v * 3) > 0.55) { h -= 0.3; col = col.map(q => q * 0.7); }
      const TX = 240, TY = 192, tx = ((px % TX) + TX) % TX - TX / 2, ty = ((py + (Math.floor(px / TX) % 2) * 96) % TY + TY) % TY - TY / 2, tr = Math.hypot(tx, ty);
      if (tr < 6) { h = 0.9 * cyl(tr / 6) + 0.2; col = mix([70, 52, 34], [110, 84, 58], clamp01(0.5 + Math.sin(tr * 3) * 0.3)); }
      else if (tr < 8) { h = 0.15 - (8 - tr) * 0.05; col = col.map(q => q * 0.85); }
      return [col[0], col[1], col[2], h];
    }, 2.0, seed);
  }

  // 2. STUDDED DOOR (header): dark carved wood like a Sahel town door, planks running across, rows of round iron
  //    studs top and bottom.
  function header(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const r = mulberry32(seed), cw = W / opt.scale;
    const str = Fbm(3, 40, 5, r), fig = Fbm(Math.max(4, Math.round(cw / 120)), 3, 3, r);
    return surface(W, H, seed, opt, (px, py, u, v, cw, ch) => {
      let col = mix([58, 38, 24], [88, 60, 38], clamp01(0.2 + str(u * 0.7, v + (fig(u, v) - 0.5) * 0.3)));
      if (Math.abs(py - ch / 2) < 0.8) col = col.map(q => q * 0.55);
      for (const sy of [9, ch - 9]) { const sx = ((px % 28) + 28) % 28 - 14, d = Math.hypot(sx, py - sy); if (d < 4) { const n = -(sx * 0.6 + (py - sy) * 0.8) / 4; col = mix([40, 38, 36], [150, 146, 140], clamp01(0.35 + n * 0.5)); } else if (d < 5.2 && sx + (py - sy) > 0) col = col.map(q => q * 0.6); }
      if (py < 2 || py > ch - 2) col = col.map(q => q * 0.6);
      return col;
    }, 0.03);
  }

  // 3. TRADE PAPER (pages): imported rag paper of the kind carried south across the Sahara, warm cream, fibre flecks.
  function page(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const r = mulberry32(seed), cw = W / opt.scale, ch = H / opt.scale;
    const tone = Fbm(Math.max(3, Math.round(cw / 100)), Math.max(3, Math.round(ch / 100)), 4, r);
    return pageShell(W, H, seed, opt, (px, py, u, v, e) => {
      let col = mix([238, 226, 198], [230, 214, 182], sstep(0.3, 0.8, tone(u, v)));
      if (hash(Math.floor(px / 1.4), Math.floor(py / 1.4) + (seed & 511)) > 0.996) col = col.map(q => q * 0.8);
      if (e < 4) col = col.map(q => q * (0.9 + e * 0.025));
      return col;
    }, 3);
  }

  // 4. MUD CLOTH (buttons): hand-woven cotton dyed dark brown, a cream line along each edge, short cream ticks in the
  //    margin and a cluster of cream dots at each end clear of the text, the weave showing.
  function button(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, textW: 60 }, opt || {}); const tw = opt.textW / 2 + 9;
    return buttonShell(W, H, seed, opt, (px, py, u, v, e, cw, ch) => {
      const wv = ((Math.floor(px) + Math.floor(py)) % 2 ? 0.94 : 1.04) * (0.96 + hash(Math.floor(px / 2), Math.floor(py)) * 0.08);
      let col = [58, 38, 24];
      if (Math.abs(e - 3.6) < 0.8) col = [214, 196, 160];
      if (e < 3 && (Math.floor(px / 4) + Math.floor(py / 4)) % 2 === 0 && e > 1.2) col = [200, 182, 146];
      const dx = Math.abs(px - cw / 2), dy = py - ch / 2; if (dx > tw) { const q = dx - tw - 3; for (const [a, b] of [[0, 0], [2.4, -2.4], [2.4, 2.4], [4.8, 0]]) if (Math.hypot(q - a, dy - b) < 1) col = [214, 196, 160]; }
      return col.map(c => c * wv);
    }, 5, 0.12, 0.35);
  }

  // 5. STRIP CLOTH (hero): narrow hand-loomed cotton strips sewn edge to edge, dark indigo-black and earth brown
  //    in turn, a thin pale stripe near each seam, the weave fine and soft.
  function hero(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const r = mulberry32(seed);
    const tone = Fbm(2, 8, 3, r);
    return surface(W, H, seed, opt, (px, py, u, v, cw, ch) => {
      const S = 76, k = Math.floor(px / S), fx = px - k * S, e = Math.min(px, py, cw - px, ch - py);
      let col = k % 2 ? [56, 38, 30] : [34, 32, 44];
      col = col.map(q => q * (0.92 + tone(u, v) * 0.16));
      if (Math.abs(fx - 3) < 0.6 || Math.abs(fx - S + 3) < 0.6) col = [140, 124, 100];
      if (fx < 0.8 || fx > S - 0.8) col = col.map(q => q * 0.6);
      if (e < 3) col = col.map(q => q * 0.7);
      return col.map(q => q * (((Math.floor(px) + Math.floor(py)) % 2) ? 0.96 : 1.04));
    }, 0.02);
  }

  // 6. CLAY LAMP (status): a small open terracotta dish lamp with a pinched spout. On: a flame at the spout.
  function status(w, h, seed, opt) {
    opt = Object.assign({ scale: 1, on: false }, opt || {});
    return lampShell(w, h, seed, opt, (x, y, on) => {
      const b = Math.hypot((x - 13) / 9, (y - 21) / 4.5), sp = x > 20 && x < 25 && Math.abs(y - 19.5) < 1.8 - (x - 20) * 0.2;
      if (b < 1 || sp) { if (Math.hypot((x - 13) / 6.5, (y - 19.6) / 2) < 1) return [60, 40, 20, 255]; const n = -((x - 13) * 0.6 + (y - 21) * 0.8) / 8; if (Math.hypot(x - 24, y - 19.2) < 1) return on ? [255, 220, 140, 255] : [30, 20, 10, 255]; return mix([120, 60, 34], [206, 130, 86], clamp01(0.45 + n * 0.6)).concat(255); }
      if (Math.hypot((x - 14) / 10, (y - 26) / 2) < 1) return [8, 6, 4, 90];
      return null;
    }, [[24, 14.6, 2.2, 4.6]]);
  }

  global.TFSahel = { wall, header, page, button, hero, status };
})(window);
