/* Teller's Forge skin: "Stone Enclosure". A royal enclosure of a southern African stone city like Great Zimbabwe, about 1350: dry-stone granite walls, a chevron band, burnished clay plaster, soapstone buttons, cloth bordered with traded glass beads, ember bowls. */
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
  // 1. DRY-STONE GRANITE (whole screen): small split granite blocks laid in long, even courses without mortar, as in
  //    the great enclosure walls; grey speckled stone, tight dark gaps, a few lichen patches. Lit from the top left.
  function wall(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const tone = Fbm(Math.max(4, Math.round(cw / 140)), Math.max(4, Math.round(ch / 140)), 3, r), rough = Fbm(Math.max(12, Math.round(cw / 14)), Math.max(12, Math.round(ch / 14)), 3, r), lich = Fbm(Math.max(6, Math.round(cw / 50)), Math.max(6, Math.round(ch / 50)), 3, r);
    return litSurface(W, H, sc, (px, py, u, v) => {
      const RH = 15 + 0, row = Math.floor(py / RH), fy = py - row * RH, rh = RH - 1.2 - hash(row, 9) * 1.2, bw = 34 + hash(row, 5) * 16, sx = px + hash(row, 3) * bw, c0 = Math.floor(sx / bw), fx = sx - c0 * bw, len = bw - 1.2 - hash(row, c0) * 3, id = hash(c0, row);
      const ex = Math.min(fx, len - fx), ey = Math.min(fy, rh - fy);
      if (ex < 0 || ey < 0) return [60, 56, 50, -0.6];
      const e = Math.min(ex, ey);
      let col = mix([164, 158, 146], [200, 192, 178], id * 0.5 + tone(u, v) * 0.5);
      if (hash(Math.floor(px), Math.floor(py)) > 0.93) col = col.map(q => q * 0.7); else if (hash(Math.floor(px) + 7, Math.floor(py)) > 0.95) col = col.map(q => q * 1.2);
      if (lich(u, v) > 0.68 && hash(Math.floor(px / 2), Math.floor(py / 2)) > 0.35) col = mix(col, [150, 150, 110], 0.5);
      const h = 0.3 * sstep(0, 3, e) + (rough(u, v) - 0.5) * 0.4 + (id - 0.5) * 0.15;
      return [col[0], col[1], col[2], h];
    }, 2.2, seed);
  }

  // 2. CHEVRON BAND (header): the decorative course near the wall top: thin granite slabs set on edge at a slant in
  //    two rows, giving a running chevron of light and shadow.
  function header(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const r = mulberry32(seed), cw = W / opt.scale;
    const tone = Fbm(Math.max(4, Math.round(cw / 80)), 3, 3, r);
    return surface(W, H, seed, opt, (px, py, u, v, cw, ch) => {
      let col = mix([124, 118, 108], [152, 146, 134], tone(u, v));
      const P = 26, A = ch * 0.16, t = ((px % P) + P) % P / P, tri = (t < 0.5 ? t : 1 - t) * 2, mid = ch / 2;
      const zz = [mid - A * 0.9 + tri * A * 1.8 - A * 0.55, mid - A * 0.9 + tri * A * 1.8 + A * 0.55].map(z => Math.abs(py - z));
      const inBand = Math.abs(py - mid) < A * 1.6;
      if (inBand) { const d = Math.min(...zz); if (d < 1.2) col = [44, 40, 36]; else if (py > mid - A * 0.9 + tri * A * 1.8 - A * 0.55 && py < mid - A * 0.9 + tri * A * 1.8 + A * 0.55) col = col.map(c => c * 1.06); else col = col.map(c => c * 0.9); }
      else { const rr = Math.floor(py / 7), sx = px + hash(rr, 2) * 30; if ((py % 7) < 1 || (sx % 30) < 1) col = col.map(c => c * 0.55); }
      if (Math.abs(Math.abs(py - mid) - A * 1.6) < 1) col = [44, 40, 36];
      if (hash(Math.floor(px), Math.floor(py)) > 0.93) col = col.map(c => c * 0.75);
      return col;
    }, 0.03);
  }

  // 3. BURNISHED DAGA (pages): smooth clay plaster of the kind used for floors and benches, pale ochre, rubbed to a
  //    low shine, with faint polishing strokes.
  function page(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const r = mulberry32(seed), cw = W / opt.scale, ch = H / opt.scale;
    const tone = Fbm(Math.max(3, Math.round(cw / 100)), Math.max(3, Math.round(ch / 100)), 4, r), strk = Fbm(Math.max(4, Math.round(cw / 40)), Math.max(30, Math.round(ch / 3)), 2, r);
    return pageShell(W, H, seed, opt, (px, py, u, v, e) => {
      let col = mix([226, 200, 160], [234, 212, 176], tone(u, v)).map(q => q * (0.99 + (strk(u, v) - 0.5) * 0.04));
      if (hash(Math.floor(px / 1.5), Math.floor(py / 1.5) + (seed & 511)) > 0.997) col = col.map(q => q * 0.85);
      if (e < 4) col = col.map(q => q * (0.9 + e * 0.025));
      return col;
    }, 1.5);
  }

  // 4. SOAPSTONE (buttons): smooth grey-green steatite plaques with a soft waxy sheen and faint darker veins.
  function button(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, textW: 60 }, opt || {}); const r = mulberry32(seed), vn = Fbm(4, 2, 4, r);
    return buttonShell(W, H, seed, opt, (px, py, u, v) => {
      const m = vn(u, v), vein = Math.abs(m - 0.5) < 0.015 ? 0.94 : 1;
      return mix([150, 156, 136], [176, 180, 160], m).map(q => q * vein);
    }, 6, 0.3, 0.5);
  }

  // 5. BEAD-BORDERED CLOTH (hero): dark brown hand-spun cotton with a fine weave, bordered by a row of traded glass
  //    beads in blue, green, red and yellow between rows of tiny gold beads.
  function hero(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const r = mulberry32(seed);
    const tone = Fbm(3, 6, 3, r), BC = [[40, 80, 160], [40, 130, 90], [170, 40, 34], [220, 180, 60]];
    return surface(W, H, seed, opt, (px, py, u, v, cw, ch) => {
      const e = Math.min(px, py, cw - px, ch - py);
      const base = mix([44, 30, 22], [58, 40, 28], tone(u, v)).map(q => q * (((Math.floor(px) + Math.floor(py)) % 2) ? 0.95 : 1.05));
      if (e < 15 && e > 3) { const s = (Math.abs(px - cw / 2) / cw > Math.abs(py - ch / 2) / ch) ? py : px, k = Math.floor(s / 6), m = s - k * 6 - 3;
        if (Math.abs(e - 9) < 3.4) { const d = Math.hypot(m, e - 9); if (d < 2.7) { const c = BC[Math.floor(hash(k, 1) * 4)], n = -(m + (e - 9)) / 4; return mix(c.map(q => q * 0.6), c.map(q => Math.min(255, q * 1.5 + 30)), clamp01(0.5 + n)); } }
        else if (Math.abs(e - 4.5) < 1.3 || Math.abs(e - 13.5) < 1.3) { const mm = ((s % 3) + 3) % 3 - 1.5; if (Math.hypot(mm, (e > 9 ? e - 13.5 : e - 4.5)) < 1.2) return [220, 176, 70]; } }
      return base;
    }, 0.02);
  }

  // 6. EMBER BOWL (status): a small clay bowl of charcoal. On: the coals glow and a low flame rises. Off: grey ash.
  function status(w, h, seed, opt) {
    opt = Object.assign({ scale: 1, on: false }, opt || {});
    return lampShell(w, h, seed, opt, (x, y, on) => {
      if (y < 19.5 && y > 16.5 && Math.abs(x - 15) < 7) { const k = hash(Math.floor(x * 1.2), Math.floor(y * 1.2)); return on ? mix([180, 40, 10], [255, 200, 80], k).concat(255) : mix([50, 48, 46], [120, 116, 110], k).concat(255); }
      const b = Math.hypot((x - 15) / 9, (y - 19) / 6.5); if (b < 1 && y >= 19) { const n = -((x - 15) * 0.6 + (y - 19) * 0.8) / 8; return mix([100, 56, 34], [176, 108, 70], clamp01(0.45 + n * 0.6)).concat(255); }
      if (Math.hypot((x - 15.5) / 10, (y - 26.5) / 1.8) < 1) return [8, 6, 4, 90];
      return null;
    }, [[15, 13, 4, 4]], [255, 150, 60]);
  }

  global.TFZimbabwe = { wall, header, page, button, hero, status };
})(window);
