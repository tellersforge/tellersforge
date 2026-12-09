/* Teller's Forge skin: "Jungle Palace". A palace court of a Classic Maya city, about 750: red-painted stucco walls, a carved limestone lintel with a stepped fret, gessoed bark paper, jade buttons, a Maya blue panel and pine torch bowls. */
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
  // 1. RED STUCCO (whole screen): lime stucco over limestone blocks, painted deep red as palace walls were, weathered
  //    so the paint has thinned and flaked in patches showing cream plaster and, where the stucco fell, grey stone.
  function wall(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const tone = Fbm(Math.max(4, Math.round(cw / 120)), Math.max(4, Math.round(ch / 120)), 3, r), wear = Fbm(Math.max(6, Math.round(cw / 40)), Math.max(6, Math.round(ch / 40)), 4, r), lump = Fbm(Math.max(14, Math.round(cw / 12)), Math.max(14, Math.round(ch / 12)), 2, r);
    return litSurface(W, H, sc, (px, py, u, v) => {
      const w = wear(u, v), l = lump(u, v);
      let col = mix([140, 36, 26], [170, 52, 36], tone(u, v)), h = 0.3 + (l - 0.5) * 0.12;
      if (w > 0.64) { const k = sstep(0.64, 0.7, w); col = mix(col, [214, 196, 162], k); }
      if (w > 0.77) { col = mix([150, 146, 132], [176, 170, 154], l); h = 0.02 + (l - 0.5) * 0.3; if (w < 0.782) col = col.map(q => q * 0.7); }
      return [col[0], col[1], col[2], h];
    }, 1.8, seed);
  }

  // 2. STEPPED FRET LINTEL (header): a cream limestone lintel carved with a running stepped fret, the cut faces in
  //    shadow, lit from the top left.
  function header(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const r = mulberry32(seed), cw = W / opt.scale;
    const tone = Fbm(Math.max(4, Math.round(cw / 80)), 3, 3, r);
    return surface(W, H, seed, opt, (px, py, u, v, cw, ch) => {
      let col = mix([204, 192, 166], [224, 212, 186], tone(u, v));
      if (py < 2.5) return col.map(q => q * 1.15);
      if (py > ch - 2.5) return col.map(q => q * 0.6);
      const b0 = ch * 0.62, b1 = ch - 6, S = 5, P = S * 8, fx = ((px % P) + P) % P, step = Math.floor((fx < P / 2 ? fx : P - fx) / S), lev = b1 - step * (b1 - b0) / 4;
      if (Math.abs(py - b0 + 2) < 1) return col.map(q => q * 0.7);
      if (py > b0 && py < b1) { if (py > lev) { const edgeTop = py - lev < 1.5, edgeL = ((fx % S) < 1.2) && fx < P / 2; return col.map(q => q * (edgeTop ? 1.12 : edgeL ? 1.06 : 1)); } return col.map(q => q * (py - b0 < 2 ? 0.55 : 0.72)); }
      if (hash(Math.floor(px), Math.floor(py)) > 0.94) col = col.map(q => q * 0.86);
      return col;
    }, 0.04);
  }

  // 3. GESSOED BARK PAPER (pages): fig-bark paper coated with fine white lime gesso, as in the screenfold books,
  //    smooth and chalky with faint fibre ridges showing through.
  function page(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const r = mulberry32(seed), cw = W / opt.scale, ch = H / opt.scale;
    const tone = Fbm(Math.max(3, Math.round(cw / 100)), Math.max(3, Math.round(ch / 100)), 4, r), fib = Fbm(Math.max(40, Math.round(cw / 2)), Math.max(4, Math.round(ch / 30)), 2, r);
    return pageShell(W, H, seed, opt, (px, py, u, v, e) => {
      let col = mix([240, 234, 220], [230, 222, 202], tone(u, v)).map(q => q * (0.985 + (fib(u, v) - 0.5) * 0.04));
      if (hash(Math.floor(px / 1.4), Math.floor(py / 1.4) + (seed & 511)) > 0.997) col = col.map(q => q * 0.85);
      if (e < 3) col = col.map(q => q * (0.9 + e * 0.03));
      return col;
    }, 2);
  }

  // 4. JADE (buttons): polished jadeite plaques, apple to deep green with cloudy white and dark mottling, glassy sheen.
  function button(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, textW: 60 }, opt || {}); const r = mulberry32(seed), m1 = Fbm(4, 2, 4, r), m2 = Fbm(8, 3, 3, r);
    return buttonShell(W, H, seed, opt, (px, py, u, v) => {
      let col = mix([96, 150, 108], [140, 186, 146], m1(u, v));
      const c = m2(u, v); if (c > 0.62) col = mix(col, [206, 224, 206], (c - 0.62) * 2); if (c < 0.36) col = mix(col, [50, 96, 64], (0.36 - c) * 2);
      return col;
    }, 7, 0.45, 0.5);
  }

  // 5. MAYA BLUE PANEL (hero): a plaster panel painted in the bright turquoise-blue pigment, framed by a red band
  //    and a thin cream line, the lime surface faintly mottled.
  function hero(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const r = mulberry32(seed), cw0 = W / opt.scale;
    const tone = Fbm(Math.max(3, Math.round(cw0 / 60)), 4, 3, r);
    return surface(W, H, seed, opt, (px, py, u, v, cw, ch) => {
      const e = Math.min(px, py, cw - px, ch - py);
      if (e < 9) return mix([140, 36, 26], [164, 50, 34], tone(u * 2, v * 2));
      if (e < 11) return [226, 212, 180];
      return mix([30, 96, 120], [44, 120, 140], tone(u, v));
    }, 0.03);
  }

  // 6. PINE TORCH BOWL (status): a red-slipped clay bowl holding split pitch-pine sticks. On: a flame. Off: charred ends.
  function status(w, h, seed, opt) {
    opt = Object.assign({ scale: 1, on: false }, opt || {});
    return lampShell(w, h, seed, opt, (x, y, on) => {
      for (const [a, b] of [[12, 8], [15, 7], [18, 8]]) { const t = (y - b) / (20 - b); if (t >= 0 && t <= 1 && Math.abs(x - (a + (15 - a) * t * 0.6)) < 0.9) return (t < 0.15 ? (on ? [255, 200, 100] : [30, 22, 16]) : [150, 110, 70]).concat(255); }
      const b = Math.hypot((x - 15) / 8, (y - 19) / 6.5); if (b < 1 && y >= 19) { const n = -((x - 15) * 0.6 + (y - 19) * 0.8) / 8; return mix([110, 40, 26], [190, 84, 56], clamp01(0.45 + n * 0.6)).concat(255); }
      if (Math.hypot((x - 15.5) / 9.5, (y - 26.5) / 1.8) < 1) return [8, 6, 4, 90];
      return null;
    }, [[15, 5.5, 3.2, 5]]);
  }

  global.TFMaya = { wall, header, page, button, hero, status };
})(window);
