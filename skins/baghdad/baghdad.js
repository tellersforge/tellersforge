/* Teller's Forge skin: "House of Learning". A scholar's room in Abbasid Baghdad, about 830: carved stucco walls, a band of patterned brick, Baghdad paper, lustreware buttons, indigo silk, glazed oil lamps. */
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
  // 1. CARVED STUCCO (whole screen): Samarra-style bevelled stucco, cream gypsum plaster cut in deep slanted cuts
  //    into abstract lobed shapes, mirror-symmetric in each panel, panels framed by a plain raised band. Lit top left.
  function wall(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc, P = 96;
    const mot = Fbm(5, 5, 3, r), tone = Fbm(Math.max(4, Math.round(cw / 150)), Math.max(4, Math.round(ch / 150)), 3, r), grit = Fbm(Math.max(20, Math.round(cw / 6)), Math.max(20, Math.round(ch / 6)), 2, r);
    return litSurface(W, H, sc, (px, py, u, v) => {
      const fx = ((px % P) + P) % P, fy = ((py % P) + P) % P, e = Math.min(fx, P - fx, fy, P - fy);
      const ax = Math.abs(fx - P / 2), ay = Math.abs(fy - P / 2), cx = Math.max(ax, ay), cy = Math.min(ax, ay);
      const lobe = Math.hypot(cx - 18, cy) - 13, core = Math.hypot(ax, ay) - 9, leaf = Math.hypot((ax - 36) * 0.8 + (ay - 36) * 0.6, (ax - 36) * 0.6 - (ay - 36) * 0.8) - 6.5;
      const sd = Math.min(lobe, core, leaf), eye = Math.min(Math.hypot(cx - 22, cy), Math.hypot(ax, ay)) - 2.6;
      let h; if (e < 6) h = 0.55 + (e < 1.5 ? -0.5 : 0); else { h = 0.05 + 0.6 * sstep(-0.5, 6, -sd); if (eye < 0) h -= 0.35; h += (grit(u * 3, v * 3) - 0.5) * 0.04; }
      const col = mix([222, 200, 160], [240, 222, 186], tone(u, v)).map(q => q * (0.96 + (grit(u, v) - 0.5) * 0.08));
      return [col[0], col[1], col[2], h];
    }, 2.2, seed);
  }

  // 2. PATTERNED BRICKWORK (header): buff fired bricks laid in a patterned band, upright pairs between flat ones,
  //    with sunk joints, as in the brick decoration of early Abbasid palaces.
  function header(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const r = mulberry32(seed), cw = W / opt.scale;
    const tone = Fbm(Math.max(4, Math.round(cw / 60)), 3, 3, r);
    return surface(W, H, seed, opt, (px, py, u, v, cw, ch) => {
      const RH = ch / 4, row = Math.floor(py / RH), fy = py - row * RH, BW = row % 2 ? 30 : 11, sx = px + (row % 4 === 1 ? 15 : 0), cell = Math.floor(sx / BW), fx = sx - cell * BW;
      const e = Math.min(fx, BW - fx, fy, RH - fy), id = hash(cell, row);
      let col = mix([198, 166, 120], [212, 180, 132], id * 0.5 + tone(u, v) * 0.5);
      if (e < 1.4) col = [176, 158, 126]; else if (e < 2.4) col = col.map(q => q * (fx < 2.4 || fy < 2.4 ? 1.05 : 0.9));
      return col;
    }, 0.05);
  }

  // 3. BAGHDAD PAPER (pages): early rag paper from the Baghdad mills, warm buff, a little thick, with visible fibres.
  function page(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const r = mulberry32(seed), cw = W / opt.scale, ch = H / opt.scale;
    const tone = Fbm(Math.max(3, Math.round(cw / 100)), Math.max(3, Math.round(ch / 100)), 4, r), fib = Fbm(Math.max(30, Math.round(cw / 3)), Math.max(30, Math.round(ch / 3)), 2, r);
    return pageShell(W, H, seed, opt, (px, py, u, v, e) => {
      let col = mix([236, 224, 196], [222, 206, 172], sstep(0.3, 0.8, tone(u, v))).map(q => q * (0.98 + (fib(u, v) - 0.5) * 0.05));
      if (hash(Math.floor(px / 1.4), Math.floor(py / 1.4) + (seed & 511)) > 0.996) col = col.map(q => q * 0.8);
      if (e < 4) col = col.map(q => q * (0.92 + e * 0.02));
      return col;
    }, 3);
  }

  // 4. LUSTREWARE (buttons): a white tin glaze with a border of golden-brown metallic lustre between thin lines,
  //    a row of small reserved white dots in the band, and a lustre dot at each end clear of the text.
  function button(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, textW: 60 }, opt || {}); const tw = opt.textW / 2 + 9;
    return buttonShell(W, H, seed, opt, (px, py, u, v, e, cw, ch) => {
      let col = [242, 236, 222];
      const lus = mix([140, 96, 40], [204, 160, 80], clamp01(0.5 + Math.sin((px - py) * 0.12) * 0.5));
      if (e < 5.5) { col = lus; if (e > 2 && e < 4.6 && Math.hypot(((px + py) % 7) - 3.5, e - 3.3) < 0.9) col = [238, 230, 212]; }
      if (Math.abs(e - 6.2) < 0.45) col = lus;
      const dx = Math.abs(px - cw / 2), dy = py - ch / 2; if (dx > tw && Math.hypot(dx - tw - 3.5, dy) < 2.3) col = lus;
      return col;
    }, 7, 0.32, 0.4);
  }

  // 5. INDIGO SILK (hero): deep indigo silk with a faint woven lozenge damask and a border of small pearl roundels
  //    between thin gold lines.
  function hero(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const r = mulberry32(seed), ch0 = H / opt.scale;
    const tone = Fbm(3, Math.max(3, Math.round(ch0 / 80)), 3, r);
    return surface(W, H, seed, opt, (px, py, u, v, cw, ch) => {
      const e = Math.min(px, py, cw - px, ch - py);
      const base = mix([24, 30, 70], [36, 44, 92], tone(u, v));
      if (e < 2.5) return [20, 22, 46];
      if (Math.abs(e - 4) < 0.8 || Math.abs(e - 15) < 0.8) return [196, 160, 86];
      if (e < 15) { const s = (Math.abs(px - cw / 2) / cw > Math.abs(py - ch / 2) / ch) ? py : px, m = ((s % 12) + 12) % 12 - 6, d = Math.hypot(m, e - 9.5); return d < 3 ? mix([170, 170, 176], [236, 234, 228], clamp01(1 - (m + (e - 9.5)) / 6)) : base.map(q => q * 0.85); }
      const lz = (Math.abs(((px + py) % 28) - 14) < 0.7 || Math.abs(((px - py + 2800) % 28) - 14) < 0.7) ? 1.08 : 1;
      const tw = 1 + ((Math.floor(px) + Math.floor(py)) % 2 ? 0.025 : -0.025);
      return base.map(q => q * lz * tw);
    }, 0.02);
  }

  // 6. GLAZED OIL LAMP (status): a small turquoise-glazed clay lamp with a spout. On: a flame at the spout.
  function status(w, h, seed, opt) {
    opt = Object.assign({ scale: 1, on: false }, opt || {});
    return lampShell(w, h, seed, opt, (x, y, on) => {
      const b = Math.hypot((x - 12) / 8, (y - 21) / 5.5), nz = x > 17 && x < 25 && Math.abs(y - 20 + (x - 17) * 0.2) < 2 - (x - 17) * 0.12, hd = Math.hypot((x - 7) / 1.4, (y - 17) / 2.4) < 1 && x < 8;
      if (b < 1 || nz || hd) { const n = -((x - 12) * 0.6 + (y - 21) * 0.8) / 8; let col = mix([20, 110, 116], [120, 210, 206], clamp01(0.4 + n * 0.6)); if (Math.hypot(x - 10, y - 18) < 1.4) col = [250, 255, 250]; if (Math.hypot(x - 24, y - 18.6) < 1) return on ? [255, 220, 140, 255] : [30, 20, 10, 255]; return col.concat(255); }
      if (Math.hypot((x - 13) / 9, (y - 26.5) / 2.2) < 1) return [8, 6, 4, 90];
      return null;
    }, [[24, 14, 2.2, 4.6]]);
  }

  global.TFBaghdad = { wall, header, page, button, hero, status };
})(window);
