/* Teller's Forge skin: "Shell Beach Camp" (stone-age tropical coast; no particular people).
 * A shelter walled with dry-laid lava rock; a driftwood beam; pages of plaited pandanus leaf; buttons of polished
 * coconut shell; a hero card of bark-dyed plaiting; clam-shell oil lamps for status. Materials and crafts only.
 */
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




  // ---------------------------------------------------------------------
  // 1. LAVA ROCK WALL (whole screen). Dry-laid blocks of dark vesicular
  //    basalt: rounded boulders, each its own size, charcoal grey to rusty
  //    brown, pitted with gas bubbles (each pit dark inside with a lit lower
  //    rim), dark voids between. Relief from a height map lit from the top left.
  // ---------------------------------------------------------------------
  function lava(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const big = Cells(Math.max(3, Math.round(cw / 110)), Math.max(3, Math.round(ch / 80)), 0.85, r), warp = Fbm(Math.max(4, Math.round(cw / 100)), Math.max(4, Math.round(ch / 100)), 3, r), tone = Fbm(Math.max(4, Math.round(cw / 50)), Math.max(4, Math.round(ch / 50)), 4, r);
    const hm = new Float32Array(W * H), cb = new Float32Array(W * H * 3);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch, j = Y * W + X;
      const b = big(u + (warp(u, v) - 0.5) * 0.06, v + (warp(v, u) - 0.5) * 0.08), gap = (b.f2 - b.f1) * Math.min(cw / 110, ch / 80);
      let col, h;
      if (gap > 0.06) {
        const face = Math.sqrt(sstep(0.06, 0.6, gap)), id = b.id;
        col = mix([104, 100, 96], [136, 104, 84], hs1(Math.floor(id * 7919)) * 0.8).map(q => q * (0.88 + (tone(u * 2, v * 2) - 0.5) * 0.3));
        const bx = Math.floor(px / 4.5), by = Math.floor(py / 4.5), bh = hash(bx + 3, by + (seed & 255)), fx = px / 4.5 - bx - 0.5, fy = py / 4.5 - by - 0.5, br = 0.12 + bh * 0.22, bd = Math.hypot(fx, fy);
        h = face * 1.2 + (tone(u * 5 + id, v * 5) - 0.5) * 0.6;
        if (bh > 0.55 && bd < br) { h -= 0.25 * cyl(bd / br); col = col.map(q => q * 0.7); }
      } else { col = [30, 26, 22]; h = -0.4; }
      hm[j] = h; cb[j * 3] = col[0]; cb[j * 3 + 1] = col[1]; cb[j * 3 + 2] = col[2];
    }
    const k = Math.max(1, Math.round(sc));
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, j = Y * W + X, lit = slopeLit(hm, W, H, X, Y, k) * 2.2, m = 1 + Math.max(-0.45, Math.min(0.5, lit)), n = 1 + pxNoise(X, Y, seed) * 0.08;
      d[i] = cb[j * 3] * m * n; d[i + 1] = cb[j * 3 + 1] * m * n; d[i + 2] = cb[j * 3 + 2] * m * n; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 2. DRIFTWOOD BEAM (header, its own size). A sea-worn log, bleached silver
  //    grey with warm brown in the grooves: the soft wood between growth lines
  //    eaten away so the grain stands in long raised ridges, a few deep checks,
  //    round in section (lit top, shade below).
  // ---------------------------------------------------------------------
  function driftwood(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const wa = Fbm(Math.max(4, Math.round(cw / 160)), 3, 4, r), tone = Fbm(Math.max(4, Math.round(cw / 80)), 3, 3, r), chk = Fbm(Math.max(6, Math.round(cw / 60)), 3, 2, r);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const f = py * 0.8 + (wa(u, v) - 0.5) * 5, ridge = Math.pow(Math.abs(Math.sin(f)), 0.6), n = (v - 0.5) * 2;
      let col = mix([120, 96, 72], [196, 192, 182], ridge * (0.7 + 0.3 * tone(u, v)));
      const lane = Math.floor(f / Math.PI); if (hash(lane, seed & 255) > 0.93 && chk(u * 2, v) > 0.5 && Math.abs(Math.sin(f)) < 0.2) col = [46, 36, 28];
      col = col.map(q => q * (1 - n * n * 0.3 - Math.max(0, n) * 0.25) * (1 + pxNoise(X, Y, seed) * 0.04));
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 3. PANDANUS PLAIT (pages; hero with opt.dark). Strips of dried pandanus
  //    leaf plaited on the diagonal, over one, under one: each strip a flat
  //    ribbon with fine lengthwise veins, slightly paler on its crossing, the
  //    strips straw-cream (pages) or dyed a deep bark brown (hero), each strip
  //    its own shade. Pages get a folded, bound edge.
  // ---------------------------------------------------------------------
  function pandanus(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, dark: false }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const tone = Fbm(Math.max(3, Math.round(cw / 120)), Math.max(3, Math.round(ch / 120)), 4, r), S = opt.dark ? 10 : 14;
    const A = opt.dark ? [[70, 44, 30], [92, 60, 40]] : [[226, 210, 168], [208, 190, 144]];
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const e = opt.dark ? 99 : Math.min(px, py, cw - px, ch - py);
      if (e < 0) { d[i + 3] = 0; continue; }
      const a = (px + py) / S, b = (px - py) / S, ia = Math.floor(a), ib = Math.floor(b), fa = a - ia, fb = b - ib;
      const top = ((ia + ib) & 1) === 0, lane = top ? ia : ib, f = top ? fb : fa, across = top ? fa : fb;
      const strip = hash(lane * 2 + (top ? 0 : 1), seed & 1023);
      let col = mix(A[0], A[1], strip).map(q => q * (0.95 + (tone(u, v) - 0.5) * (opt.dark ? 0.2 : 0.08)));
      const edgeSh = Math.min(across, 1 - across); col = col.map(q => q * (edgeSh < 0.07 ? (opt.dark ? 0.8 : 0.9) : 1) * (0.96 + 0.06 * Math.sin(f * Math.PI)));
      const vein = Math.abs(((across * 6) % 1) - 0.5) < 0.06; if (vein) col = col.map(q => q * 0.95);
      if (!opt.dark) { const eb = e < 7; if (eb) col = mix([196, 172, 124], [172, 148, 104], (Math.floor((px + py) / 3) & 1)).map(q => q * (e < 1.5 ? 0.8 : 1)); }
      col = col.map(q => q * (1 + pxNoise(X, Y, seed) * 0.025));
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * clamp01(e * sc);
    }
    g.putImageData(im, 0, 0);
    return c;
  }
  const mat = (W, H, seed, opt) => pandanus(W, H, seed, Object.assign({}, opt, { dark: true }));

  // ---------------------------------------------------------------------
  // 4. COCONUT SHELL (buttons, each its own size). A plate cut from a coconut
  //    shell and rubbed smooth: deep brown with darker fibre streaks running
  //    lengthwise, a warm satin sheen, raised with a soft cast shadow.
  // ---------------------------------------------------------------------
  function coconut(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, textW: 60 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const tone = Fbm(Math.max(3, Math.round(cw / 30)), 3, 4, r), fib = Fbm(Math.max(3, Math.round(cw / 60)), Math.max(8, Math.round(ch / 2)), 2, r), m = 3, w = cw - 2 * m, h = ch - 2 * m, rr = 10;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const sd = sdRound(px - m, py - m, w, h, rr), e = -sd;
      if (sd > 0) { const sh = 0.5 * clamp01((2 - sdRound(px - m - 1, py - m - 2, w, h, rr)) / 3.5); d[i] = 10; d[i + 1] = 6; d[i + 2] = 2; d[i + 3] = 255 * sh; continue; }
      const gx = sdRound(px - m + 0.5, py - m, w, h, rr) - sdRound(px - m - 0.5, py - m, w, h, rr), gy = sdRound(px - m, py - m + 0.5, w, h, rr) - sdRound(px - m, py - m - 0.5, w, h, rr);
      let col = mix([74, 44, 24], [100, 62, 34], tone(u, v)).map(q => q * (0.9 + (fib(u, v) - 0.5) * 0.3));
      const rim = 1 - sstep(0, 6, e); col = col.map(q => q * (1 - (gx * 0.6 + gy * 0.8) * rim * 0.5));
      col = mix(col, [230, 190, 150], Math.exp(-(((v - 0.3) / 0.2) ** 2)) * 0.14);
      const n = pxNoise(X, Y, seed) * 2.5; d[i] = col[0] + n; d[i + 1] = col[1] + n; d[i + 2] = col[2] + n; d[i + 3] = 255 * clamp01(e * sc + 0.5);
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 5. CLAM-SHELL LAMP (status marks, 30 x 32). Half a ribbed clam shell
  //    holding fish oil, a fibre wick at the front. On: a small flame with a
  //    soft halo. Off: a dark wick.
  // ---------------------------------------------------------------------
  function shell(w, h, seed, opt) {
    opt = Object.assign({ scale: 1, on: false }, opt || {});
    const sc = opt.scale, W = Math.round(w * sc), H = Math.round(h * sc), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cx = 14, cy = 25, sx = 21, sy = 18;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, x = (X + 0.5) / sc, y = (Y + 0.5) / sc, dx = x - cx, dy = y - cy, a = Math.atan2(dy, dx), rr = Math.hypot(dx, dy);
      const Re = 12 * (1 + 0.03 * Math.cos(a * 18)), inside = rr < Re && dy < 1.5;
      const fx = x - sx, fy = y - (sy - 4.8), fl = Math.hypot(fx / 2.4, fy > 0 ? fy / 3 : fy / 6.5);
      if (opt.on && fl < 1) { const col = mix([255, 252, 236], [255, 140, 30], sstep(0.2, 1, fl)); d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * clamp01((1 - fl) * 5); continue; }
      if (!inside) {
        const halo = opt.on ? clamp01(1 - Math.hypot(fx, fy) / 13) * 0.6 : 0, sh = (dy < 3 && rr < Re + 2) ? 0.35 : 0;
        if (halo > sh * 0.4) { d[i] = 255; d[i + 1] = 176; d[i + 2] = 80; d[i + 3] = 255 * halo * halo; } else { d[i] = 10; d[i + 1] = 6; d[i + 2] = 2; d[i + 3] = 255 * sh; }
        continue;
      }
      const t = rr / Re, rib = 0.9 + 0.1 * Math.cos(a * 18);
      let col = t > 0.82 || dy > -1 ? [226, 214, 196].map(q => q * rib * (dy > -1 ? 0.85 : 1)) : mix([170, 150, 90], [130, 110, 60], t);
      if (Math.hypot(x - sx, y - sy) < 1.2) col = opt.on ? [255, 210, 130] : [30, 20, 12];
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * clamp01((Re - rr) * sc + 0.5);
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  global.TFCoast = { lava, driftwood, pandanus, mat, coconut, shell };
})(window);
