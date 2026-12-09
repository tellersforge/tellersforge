/* Teller's Forge skin: "Cliff Dwelling". A room in a canyon-wall cliff village of the American Southwest, about 1250: sandstone blocks in mud mortar, a juniper roof beam, buckskin, black-on-white pottery buttons, a turquoise mosaic border and corrugated ember bowls. */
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
  // 1. SANDSTONE AND MUD MORTAR (whole screen): pecked tan sandstone blocks laid in thick mud mortar, small flat
  //    chinking stones pressed into the joints, the faces dimpled by pecking. Lit from the top left.
  function wall(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const tone = Fbm(Math.max(4, Math.round(cw / 140)), Math.max(4, Math.round(ch / 140)), 3, r), rough = Fbm(Math.max(10, Math.round(cw / 20)), Math.max(10, Math.round(ch / 20)), 3, r);
    return litSurface(W, H, sc, (px, py, u, v) => {
      const RH = 30, row = Math.floor(py / RH), fy = py - row * RH, bw = 54 + hash(row, 5) * 30, sx = px + hash(row, 3) * bw, c0 = Math.floor(sx / bw), fx = sx - c0 * bw, id = hash(c0, row);
      const g0 = 3 + hash(c0, row + 50) * 2, w0 = bw - g0 - 2 - hash(row, c0) * 4, h0 = RH - 5 - hash(c0 + 9, row) * 4, wob = Math.sin(fx * 0.12 + id * 9) * 1.2;
      const ex = Math.min(fx - g0, w0 - fx + g0), ey = Math.min(fy - 2 - wob * 0.5, h0 - fy + wob);
      const e = Math.min(ex, ey);
      if (e < 0) { // mortar, with chinking spalls
        const cx = Math.floor(px / 7), ck = hash(cx, row * 3 + 1) > 0.7 && Math.abs(((px % 7) + 7) % 7 - 3.5) < 2.6 && e > -3.5;
        if (ck) return [150, 120, 88, 0.25];
        const m = mix([150, 116, 84], [170, 134, 98], rough(u * 3, v * 3)); return [m[0], m[1], m[2], -0.2 + (rough(u * 4, v * 4) - 0.5) * 0.2];
      }
      let col = mix([186, 146, 102], [214, 176, 128], id * 0.5 + tone(u, v) * 0.5);
      const pk = hash(Math.floor(px / 2.2), Math.floor(py / 2.2)) > 0.8 ? -0.08 : 0;
      if (pk) col = col.map(q => q * 0.92);
      const h = 0.25 + 0.5 * Math.sqrt(sstep(0, 6, e)) + (rough(u, v) - 0.5) * 0.35 + pk;
      return [col[0], col[1], col[2], h];
    }, 2.0, seed);
  }

  // 2. JUNIPER BEAM (header): a round juniper log laid across as a roof beam, bark stripped, grey-tan with long
  //    twisting grain and drying checks, rounded so it is lit on top and dark below.
  function header(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const r = mulberry32(seed), cw = W / opt.scale;
    const str = Fbm(3, 30, 5, r), chk = Fbm(2, 40, 3, r);
    return surface(W, H, seed, opt, (px, py, u, v, cw, ch) => {
      const yy = (py / ch) * 2 - 1, round = Math.sqrt(Math.max(0, 1 - yy * yy));
      let col = mix([126, 108, 86], [170, 150, 122], clamp01(0.2 + str(u * 0.6, v + u * 0.15) * 1.1));
      return col.map(q => q * (0.45 + 0.65 * round * (1 - yy * 0.25)));
    }, 0.04);
  }

  // 3. BUCKSKIN (pages): soft brain-tanned deerskin, pale cream-tan and smoked faintly at the edges, a fine suede nap.
  function page(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const r = mulberry32(seed), cw = W / opt.scale, ch = H / opt.scale;
    const tone = Fbm(Math.max(3, Math.round(cw / 90)), Math.max(3, Math.round(ch / 90)), 4, r);
    return pageShell(W, H, seed, opt, (px, py, u, v, e) => {
      let col = mix([232, 214, 182], [222, 200, 164], tone(u, v));
      col = col.map(q => q * (0.985 + hash(Math.floor(px), Math.floor(py) + 3) * 0.03));
      if (e < 14) col = mix([196, 166, 126], col, 0.4 + 0.6 * sstep(0, 14, e));
      return col;
    }, 6);
  }

  // 4. BLACK-ON-WHITE POTTERY (buttons): white slipped and polished clay with fine black painted bands, hatched
  //    blocks at each end clear of the text, the slip a little uneven.
  function button(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, textW: 60 }, opt || {}); const tw = opt.textW / 2 + 9, r = mulberry32(seed), sl = Fbm(5, 2, 3, r);
    return buttonShell(W, H, seed, opt, (px, py, u, v, e, cw, ch) => {
      let col = mix([226, 220, 204], [240, 236, 224], sl(u, v));
      if (Math.abs(e - 3.4) < 0.9) col = [34, 30, 28];
      const dx = Math.abs(px - cw / 2); if (dx > tw && dx < tw + 9 && e > 5.5) { if (((px + py) % 4) < 1.3 || dx > tw + 7.5) col = [34, 30, 28]; }
      return col;
    }, 7, 0.22, 0.45);
  }

  // 5. TURQUOISE BORDER (hero): a dark smoke-brown cotton blanket with a border of turquoise mosaic, small chips of
  //    blue-green stone of uneven size set in black gum.
  function hero(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const r = mulberry32(seed), tes = Cells(40, 30, 0.9, r), tone = Fbm(3, 6, 3, r);
    return surface(W, H, seed, opt, (px, py, u, v, cw, ch) => {
      const e = Math.min(px, py, cw - px, ch - py);
      if (e > 2 && e < 14) { const c = tes(px / 400, py / 400); if (c.f2 - c.f1 < 0.004) return [16, 14, 12]; const n = -(((px * 7) % 3) - 1.5) * 0.1; return mix([40, 140, 136], [110, 196, 176], clamp01(c.id * 0.8 + n)); }
      if (e <= 2 || (e >= 14 && e < 16)) return [16, 14, 12];
      return mix([46, 36, 30], [62, 48, 38], tone(u, v)).map(q => q * (((Math.floor(px) + Math.floor(py)) % 2) ? 0.95 : 1.05));
    }, 0.02);
  }

  // 6. CORRUGATED BOWL (status): a small grey cooking bowl with pinched coil ridges, holding coals. On: glowing coals
  //    and a low flame. Off: grey ash.
  function status(w, h, seed, opt) {
    opt = Object.assign({ scale: 1, on: false }, opt || {});
    return lampShell(w, h, seed, opt, (x, y, on) => {
      if (y < 19.5 && y > 16.5 && Math.abs(x - 15) < 7) { const k = hash(Math.floor(x * 1.2), Math.floor(y * 1.2)); return on ? mix([180, 40, 10], [255, 200, 80], k).concat(255) : mix([50, 48, 46], [120, 116, 110], k).concat(255); }
      const b = Math.hypot((x - 15) / 9, (y - 19) / 6.5); if (b < 1 && y >= 19) { const n = -((x - 15) * 0.6 + (y - 19) * 0.8) / 8, rid = (y % 1.6) < 0.5 ? 0.85 : 1; return mix([100, 96, 90], [170, 164, 154], clamp01(0.45 + n * 0.6)).map(q => q * rid).concat(255); }
      if (Math.hypot((x - 15.5) / 10, (y - 26.5) / 1.8) < 1) return [8, 6, 4, 90];
      return null;
    }, [[15, 13, 4, 4]], [255, 150, 60]);
  }

  global.TFCliff = { wall, header, page, button, hero, status };
})(window);
