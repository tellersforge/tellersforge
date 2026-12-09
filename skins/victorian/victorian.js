/* Teller's Forge skin: "Victorian Parlour". A Victorian front parlour of the 1870s: oxblood embossed wallcovering, mahogany cornice, cream notepaper with black rules, ebonised buttons with gilt lines, deep-buttoned green velvet, gas lamps. Genteel, not gothic. */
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

  // 1. EMBOSSED WALLCOVERING (whole screen): a Lincrusta-style relief paper painted deep oxblood and glazed, a
  //    diamond trellis of raised bands with a small four-petalled flower in each diamond; the glaze pools darker in
  //    the hollows and wears lighter on the high points. Height map lit from the top left.
  function wall(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const tone = Fbm(Math.max(4, Math.round(cw / 120)), Math.max(4, Math.round(ch / 120)), 4, r), S = 54;
    return litSurface(W, H, sc, (px, py, u, v) => {
      const a = (px + py) / S, b = (px - py) / S, fa = a - Math.floor(a) - 0.5, fb = b - Math.floor(b) - 0.5;
      const band = Math.max(sstep(0.36, 0.46, Math.abs(fa)), sstep(0.36, 0.46, Math.abs(fb)));
      const cx = fa * S * 0.707, cy = fb * S * 0.707, rr = Math.hypot(cx, cy), ang = Math.atan2(cy, cx);
      const petal = rr < 9 * (0.55 + 0.45 * Math.abs(Math.cos(ang * 2))) ? cyl(rr / 9) : 0, boss = rr < 2.4 ? 0.4 : 0;
      const h = band * 0.9 + petal * 0.7 + boss;
      let col = mix([96, 26, 24], [124, 40, 32], tone(u, v)); col = mix(col, [150, 72, 56], (h > 0.6 ? 0.25 : 0) * tone(u * 3, v * 3));
      if (h < 0.05) col = col.map(q => q * 0.86);
      return [col[0], col[1], col[2], h];
    }, 3, seed);
  }

  // 2. MAHOGANY CORNICE (header): a run of moulded mahogany, a broad flat frieze between a lit ovolo at the top and
  //    a shadowed cove below, the figure of the wood showing in long ribbons through French polish.
  function header(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const r = mulberry32(seed), cw = W / opt.scale;
    const fig = Fbm(Math.max(4, Math.round(cw / 160)), 3, 4, r), ray = Fbm(Math.max(20, Math.round(cw / 6)), 3, 2, r);
    return surface(W, H, seed, opt, (px, py, u, v, cw, ch) => {
      const f = Math.sin(py * 0.5 + fig(u, v) * 14), rib = 0.5 + 0.5 * f;
      let col = mix([84, 34, 20], [128, 58, 32], rib * 0.6 + ray(u, v) * 0.4);
      if (v < 0.14) col = col.map(q => q * (1.25 - (v / 0.14) * 0.3)); else if (v > 0.84) col = col.map(q => q * (0.6 + (1 - v) / 0.16 * 0.3));
      else if (Math.abs(v - 0.16) < 0.012 || Math.abs(v - 0.82) < 0.012) col = col.map(q => q * 0.6);
      col = mix(col, [255, 220, 190], Math.exp(-(((v - 0.3) / 0.1) ** 2)) * 0.12);
      return col;
    });
  }

  // 3. NOTEPAPER (pages): heavy cream wove paper, the faint felt texture of the mill, a fine printed black rule set
  //    in from the edge, and gilt-edged corners rounded off.
  function page(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const r = mulberry32(seed), cw = W / opt.scale, ch = H / opt.scale;
    const tone = Fbm(Math.max(3, Math.round(cw / 140)), Math.max(3, Math.round(ch / 140)), 4, r), felt = Fbm(Math.max(20, Math.round(cw / 3)), Math.max(20, Math.round(ch / 3)), 2, r);
    return pageShell(W, H, seed, opt, (px, py, u, v, e) => {
      let col = mix([242, 234, 214], [232, 222, 198], tone(u, v)).map(q => q * (0.985 + (felt(u, v) - 0.5) * 0.04));
      if (Math.abs(e - 12) < 0.5) col = [60, 46, 36]; else if (Math.abs(e - 14.5) < 0.3) col = mix(col, [60, 46, 36], 0.6);
      if (e < 1.5) col = mix(col, [196, 160, 80], 0.7);
      return col;
    }, 0);
  }

  // 4. EBONISED BUTTONS: wood stained and polished glossy black, a fine incised gilt line set in round the edge and a
  //    small gilt bead at each end clear of the text, a sharp window reflection along the top.
  function button(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, textW: 60 }, opt || {}); const tw = opt.textW / 2 + 8;
    return buttonShell(W, H, seed, opt, (px, py, u, v, e, cw, ch) => {
      let col = [22, 18, 16];
      if (Math.abs(e - 4.5) < 0.6) col = [200, 164, 84];
      const dx = Math.abs(px - cw / 2); if (dx > tw && dx < tw + 5 && Math.hypot(dx - tw - 2.5, py - ch / 2) < 1.8) col = [222, 186, 100];
      if (v < 0.4 && v > 0.18 && e > 3) col = mix(col, [120, 120, 124], 0.25 * Math.sin((v - 0.18) / 0.22 * Math.PI));
      return col;
    }, 9, 0.05, 0.6);
  }

  // 5. DEEP-BUTTONED VELVET (hero): bottle-green silk velvet drawn into a diamond grid by covered buttons, soft folds
  //    running between them, the pile catching light on the swells and dark in the pleats.
  function hero(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {}); const r = mulberry32(seed), cw = W / opt.scale, ch = H / opt.scale, S = 56;
    const pile = Fbm(Math.max(20, Math.round(cw / 2)), Math.max(20, Math.round(ch / 2)), 2, r);
    return surface(W, H, seed, opt, (px, py, u, v) => {
      const a = (px + py) / S, b = (px - py) / S, fa = a - Math.round(a), fb = b - Math.round(b), dd = Math.hypot(fa, fb), swell = Math.sqrt(Math.min(1, dd * 1.6));
      const lit = -(fa + fb) * 0.5 * swell;
      let col = [24, 58, 36].map(q => q * (0.7 + 0.5 * swell + lit * 0.4) * (0.96 + (pile(u, v) - 0.5) * 0.1));
      const pleat = Math.min(Math.abs(fa), Math.abs(fb)); if (pleat < 0.03 && dd > 0.08) col = col.map(q => q * 0.7);
      if (dd < 0.07) col = mix([30, 70, 44], [70, 120, 84], 1 - dd / 0.07);
      return col;
    }, 0.02);
  }

  // 6. GAS LAMP (status): a frosted glass globe on a brass burner. On: glowing warm white with a soft halo. Off: cold
  //    milky glass with a grey mantle inside.
  function status(w, h, seed, opt) {
    opt = Object.assign({ scale: 1, on: false }, opt || {});
    return lampShell(w, h, seed, opt, (x, y, on) => {
      const dx = x - 15, dg = Math.hypot(dx / 8, (y - 13) / 9);
      if (dg < 1) { const n = -(dx * 0.6 + (y - 13) * 0.8) / 10; let col = on ? mix([255, 250, 226], [255, 214, 150], dg) : mix([212, 214, 210], [160, 164, 162], dg).map(q => q * (1 + n * 0.2)); if (!on && Math.hypot(dx, y - 15) < 2.6) col = [140, 136, 128]; return [col[0], col[1], col[2], 255 * clamp01((1 - dg) * 12)]; }
      if (Math.abs(dx) < 5 - (y - 22) * 0.6 && y > 21 && y < 28) { const t = (dx + 5) / 10; return mix([120, 90, 40], [230, 196, 120], Math.sin(t * Math.PI) * 0.9 + 0.1).concat(255); }
      if (y > 21 && y < 30 && Math.hypot((dx - 1) / 6, (y - 28) / 2.5) < 1) return [8, 6, 4, 90];
      return null;
    }, [[15, 13, 0.001, 0.001]], [255, 226, 170]);
  }

  global.TFVictorian = { wall, header, page, button, hero, status };
})(window);
