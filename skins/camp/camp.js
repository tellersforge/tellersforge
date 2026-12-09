/* Teller's Forge skin: "Lakeside Camp Cabin". A counsellors' cabin at a lakeside summer camp in the 1980s, the night things go wrong, slasher mood only: knotty pine panelling, a flaking green camp sign, mimeograph sheets, embroidered camp patch buttons, buffalo check flannel and hurricane lanterns. */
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
  // 1. KNOTTY PINE PANELLING (whole screen): narrow upright tongue-and-groove pine boards under old amber varnish,
  //    a dark V-groove between boards, soft grain and the occasional dark knot.
  function wall(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const grain = Fbm(Math.max(30, Math.round(cw / 5)), 3, 4, r), fig = Fbm(Math.max(6, Math.round(cw / 60)), Math.max(4, Math.round(ch / 100)), 3, r);
    return litSurface(W, H, sc, (px, py, u, v) => {
      const BW = 64, k = Math.floor(px / BW), fx = px - k * BW, id = hash(k, 1);
      if (fx < 2) return [60, 34, 16, -0.5 + fx * 0.15];
      let gx = fx + (fig(u, v) - 0.5) * 20, kn = 0;
      for (let j = -1; j <= 1; j++) { const ky = (Math.floor(py / 260) + j) * 260 + hash(k, Math.floor(py / 260) + j) * 200, kx = 10 + hash(k + 5, Math.floor(py / 260) + j) * (BW - 20), present = hash(k + 9, Math.floor(py / 260) + j) > 0.45; if (!present) continue; const d = Math.hypot((fx - kx) / 5, (py - ky) / 7); if (d < 1) kn = 1 - d; gx += 8 * Math.exp(-Math.pow((py - ky) / 20, 2)) * Math.sign(fx - kx) * clamp01(1 - Math.abs(fx - kx) / 18); }
      const g = grain(gx / cw * 1.0 + id, py / ch * 0.15);
      let col = mix([196, 128, 64], [222, 160, 92], id * 0.4 + g * 0.6);
      if (Math.abs(Math.sin(gx * 0.5 + id * 9)) > 0.96) col = col.map(q => q * 0.86);
      if (kn > 0) col = mix(col, [90, 46, 20], clamp01(kn * 1.6));
      return [col[0], col[1], col[2], 0.4 + (fx < 5 ? (fx - 5) * 0.05 : 0)];
    }, 1.4, seed);
  }

  // 2. CAMP SIGN (header): a weathered plank painted forest green, the paint flaking to grey wood along the grain.
  function header(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const r = mulberry32(seed), str = Fbm(3, 30, 5, r), fl = Fbm(30, 6, 3, r);
    return surface(W, H, seed, opt, (px, py, u, v, cw, ch) => {
      const g = str(u * 0.6, v);
      let col = mix([30, 70, 46], [42, 88, 58], g);
      if (fl(u, v) > 0.72 && Math.abs(Math.sin(py * 0.9 + g * 6)) > 0.2) col = mix([84, 80, 70], [104, 98, 86], g);
      if (py < 2) col = col.map(q => q * 1.3); if (py > ch - 2) col = col.map(q => q * 0.5);
      return col;
    }, 0.04);
  }

  // 3. MIMEOGRAPH SHEET (pages): cheap off-white duplicator paper with a faint purple cast and a few ink specks.
  function page(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const r = mulberry32(seed), cw = W / opt.scale, ch = H / opt.scale;
    const tone = Fbm(Math.max(3, Math.round(cw / 100)), Math.max(3, Math.round(ch / 100)), 4, r);
    return pageShell(W, H, seed, opt, (px, py, u, v, e) => {
      let col = mix([244, 240, 242], [232, 226, 234], tone(u, v));
      if (hash(Math.floor(px / 1.5), Math.floor(py / 1.5) + (seed & 511)) > 0.9993) col = [190, 170, 206];
      if (e < 2) col = col.map(q => q * 0.92);
      return col;
    }, 1);
  }

  // 4. CAMP PATCH (buttons): an embroidered twill patch in forest green with a thick satin-stitched gold border.
  function button(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, textW: 60 }, opt || {});
    return buttonShell(W, H, seed, opt, (px, py, u, v, e) => {
      if (e < 3.6) { const st = 0.85 + 0.15 * Math.abs(Math.sin((px + py) * 1.4)); return [214, 170, 60].map(q => q * st); }
      const tw = (((Math.floor(px) + Math.floor(py)) % 3) === 0) ? 0.92 : 1.03;
      return [34, 82, 52].map(q => q * tw);
    }, 9, 0.12, 0.4);
  }

  // 5. BUFFALO CHECK FLANNEL (hero): a soft brushed wool flannel in a dark red and black check, the fibres fuzzy.
  function hero(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const r = mulberry32(seed);
    return surface(W, H, seed, opt, (px, py, u, v, cw, ch) => {
      const S = 34, a = Math.floor(px / S) % 2, b = Math.floor(py / S) % 2, n = a + b;
      let col = n === 0 ? [112, 28, 28] : n === 1 ? [70, 18, 18] : [34, 14, 14];
      const fz = 0.92 + hash(Math.floor(px), Math.floor(py)) * 0.14 + ((Math.floor(px) + Math.floor(py)) % 2 ? 0.02 : -0.02);
      return col.map(q => q * fz);
    }, 0.02);
  }

  // 6. HURRICANE LANTERN (status): a red tin kerosene lantern with a glass globe. On: a warm flame. Off: dark glass.
  function status(w, h, seed, opt) {
    opt = Object.assign({ scale: 1, on: false }, opt || {});
    return lampShell(w, h, seed, opt, (x, y, on) => {
      const gl = Math.hypot((x - 15) / 4.6, (y - 14) / 5.5); if (gl < 1) return on ? mix([255, 170, 70], [255, 236, 190], 1 - gl).concat(220) : mix([150, 150, 146], [196, 196, 192], clamp01(0.6 - (x - 15) * 0.08)).concat(140);
      const red = (k) => mix([110, 20, 20], [210, 60, 50], clamp01(k)).concat(255);
      if (y > 19 && y < 25 && Math.abs(x - 15) < 6) return red(0.8 - (x - 12) * 0.1);
      if (y > 6 && y < 8.5 && Math.abs(x - 15) < 4) return red(0.7);
      if ((Math.abs(x - 9.6) < 0.5 || Math.abs(x - 20.4) < 0.5) && y > 8 && y < 20) return red(0.6);
      if (Math.abs(Math.hypot(x - 15, y - 6) - 3) < 0.4 && y < 6) return [60, 60, 62, 255];
      if (Math.hypot((x - 15.5) / 8, (y - 26) / 1.6) < 1) return [8, 6, 4, 90];
      return null;
    }, [[15, 14, 1.6, 3.2]]);
  }

  global.TFCamp = { wall, header, page, button, hero, status };
})(window);
