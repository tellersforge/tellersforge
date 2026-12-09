/* Teller's Forge skin: "Counting House". A merchant's counting house in Antwerp, about 1530: gilt leather wall hangings, an oak ceiling beam, ledger paper, ebony and brass buttons, a Turkey carpet on the table, brass candlesticks. */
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
  // 1. GILT LEATHER HANGING (whole screen): Antwerp-style wall leather, silvered and varnished gold, embossed with a
  //    soft ogee lattice and a rosette in each cell on a dark punched ground, hung in skins with a seam between.
  function wall(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const tone = Fbm(Math.max(4, Math.round(cw / 140)), Math.max(4, Math.round(ch / 140)), 3, r), wear = Fbm(Math.max(8, Math.round(cw / 40)), Math.max(8, Math.round(ch / 40)), 3, r), TW = 96, TH = 128, SK = 288;
    return litSurface(W, H, sc, (px, py, u, v) => {
      const fx = ((px % TW) + TW) % TW, fy = ((py % TH) + TH) % TH, c = (TW / 2) * (0.5 + 0.5 * Math.sin(2 * Math.PI * fy / TH));
      const dl = Math.min(Math.abs(fx - c), Math.abs(fx - (TW - c)));
      const rx = fx - TW / 2, ry = fy - 3 * TH / 4, rr = Math.hypot(rx, ry), th = Math.atan2(ry, rx), pet = 11 + 3.5 * Math.cos(6 * th);
      let h = 0, gilt = 0;
      if (dl < 5) { h = 0.9 * cyl(dl / 5); gilt = 1; }
      if (rr < pet) { h = Math.max(h, 0.8 * cyl(rr / pet)); gilt = 1; }
      if (rr < 3) { h = 0.4; gilt = 1; }
      const seam = Math.abs(((px % SK) + SK) % SK - SK / 2) < 0.8;
      let col;
      if (gilt) col = mix([168, 128, 56], [210, 170, 88], tone(u, v)).map(q => q * (0.85 + wear(u, v) * 0.3));
      else { const pd = hash(Math.floor(px / 3), Math.floor(py / 3)) > 0.5 && Math.hypot((px % 3) - 1.5, (py % 3) - 1.5) < 0.8; col = mix([72, 36, 22], [92, 48, 28], tone(u * 2, v * 2)); if (pd) { col = col.map(q => q * 0.8); h -= 0.08; } }
      if (seam) { col = [40, 22, 14]; h = -0.3; }
      return [col[0], col[1], col[2], h];
    }, 1.4, seed);
  }

  // 2. OAK CEILING BEAM (header): a moulded oak beam with straight grain, a lit ovolo on the top edge and a shadowed
  //    soffit below.
  function header(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const r = mulberry32(seed), cw = W / opt.scale;
    const str = Fbm(3, 40, 5, r), fig = Fbm(Math.max(4, Math.round(cw / 120)), 3, 3, r);
    return surface(W, H, seed, opt, (px, py, u, v) => {
      const f = str(u * 0.7, v + (fig(u, v) - 0.5) * 0.3);
      let col = mix([92, 62, 36], [128, 90, 54], clamp01(0.2 + f * 1.1));
      if (v < 0.14) col = col.map(q => q * (0.85 + cyl((v - 0.07) / 0.07) * 0.35));
      else if (v > 0.84) col = col.map(q => q * 0.55);
      else if (Math.abs(v - 0.17) < 0.015) col = col.map(q => q * 0.6);
      else if (Math.abs(v - 0.8) < 0.02) col = col.map(q => q * 1.12);
      return col;
    }, 0.025);
  }

  // 3. LEDGER PAPER (pages): good white rag paper of a merchant's account book, slightly cool, with fibre flecks.
  function page(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const r = mulberry32(seed), cw = W / opt.scale, ch = H / opt.scale;
    const tone = Fbm(Math.max(3, Math.round(cw / 110)), Math.max(3, Math.round(ch / 110)), 4, r);
    return pageShell(W, H, seed, opt, (px, py, u, v, e) => {
      let col = mix([240, 236, 222], [228, 222, 204], sstep(0.35, 0.8, tone(u, v)));
      if (hash(Math.floor(px / 1.4), Math.floor(py / 1.4) + (seed & 511)) > 0.997) col = col.map(q => q * 0.82);
      if (e < 3) col = col.map(q => q * (0.93 + e * 0.02));
      return col;
    }, 2);
  }

  // 4. EBONY AND BRASS (buttons): a black ebony plaque with fine close grain, edged with a thin strip of brass.
  function button(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, textW: 60 }, opt || {}); const r = mulberry32(seed), str = Fbm(3, 30, 4, r);
    return buttonShell(W, H, seed, opt, (px, py, u, v, e) => {
      if (e < 2.2) return mix([150, 110, 44], [230, 196, 120], clamp01(1 - v * 1.1));
      if (e < 2.8) return [20, 14, 10];
      return mix([22, 16, 12], [46, 34, 26], clamp01(str(u, v) * 1.2 - 0.1));
    }, 4, 0.3, 0.45);
  }

  // 5. TURKEY CARPET (hero): a knotted-pile table carpet as in Flemish paintings: a madder-red field with soft
  //    colour bands (abrash), a yellow main border with blue and red stepped diamonds, dark blue guard stripes.
  function hero(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const r = mulberry32(seed), ch0 = H / opt.scale;
    const ab = Fbm(2, Math.max(3, Math.round(ch0 / 60)), 3, r);
    return surface(W, H, seed, opt, (px, py, u, v, cw, ch) => {
      const e = Math.min(px, py, cw - px, ch - py), kn = 0.94 + hash(Math.floor(px / 2), Math.floor(py / 2)) * 0.1;
      let col;
      if (e < 4) { col = [34, 42, 74]; if (Math.hypot(((px + py) % 8) - 4, e - 2) < 0.9) col = [214, 180, 100]; }
      else if (e < 18) { const s = (Math.abs(px - cw / 2) / cw > Math.abs(py - ch / 2) / ch) ? py : px, m = Math.abs(((s % 20) + 20) % 20 - 10), n = Math.abs(e - 11), d = Math.round(m) + Math.round(n);
        col = d < 3 ? [40, 56, 110] : d < 7 ? [156, 36, 30] : [214, 178, 104]; }
      else if (e < 22) col = [34, 42, 74];
      else col = mix([128, 26, 24], [158, 40, 32], ab(u, v));
      return col.map(q => q * kn);
    }, 0.03);
  }

  // 6. CANDLESTICK (status): a brass pricket candlestick with a short cream candle. On: a flame with a warm halo.
  function status(w, h, seed, opt) {
    opt = Object.assign({ scale: 1, on: false }, opt || {});
    return lampShell(w, h, seed, opt, (x, y, on) => {
      if (Math.abs(x - 15) < 0.4 && y > 7.6 && y < 9.5) return [30, 20, 12, 255];
      if (Math.abs(x - 15) < 2.4 && y >= 9.5 && y < 20) { const n = 1 - (x - 12.6) / 4.8; return mix([200, 186, 150], [246, 238, 214], clamp01(n)).concat(255); }
      const brass = (k) => mix([140, 100, 36], [236, 204, 130], clamp01(k)).concat(255);
      if (Math.hypot((x - 15) / 7, (y - 20.5) / 1.4) < 1) return brass(0.7 - (y - 20.5) * 0.3);
      if (Math.abs(x - 15) < 1.2 && y > 21 && y < 26) return brass(1 - (x - 13.8) / 2.4);
      if (Math.hypot((x - 15) / 6, (y - 26.8) / 1.6) < 1) return brass(0.6 - (y - 26.8) * 0.3);
      if (Math.hypot((x - 15.5) / 8, (y - 28.6) / 1.6) < 1) return [8, 6, 4, 90];
      return null;
    }, [[15, 5.2, 2, 4.2]]);
  }

  global.TFAntwerp = { wall, header, page, button, hero, status };
})(window);
