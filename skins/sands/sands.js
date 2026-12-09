/* Teller's Forge skin: "Ochre Cliff Camp" (stone-age desert foragers under a sandstone overhang; no particular people).
 * A red sandstone cliff streaked with desert varnish; an acacia pole; pages of scraped antelope hide; buttons of
 * ground ostrich eggshell; a hero card of ochre-rubbed hide; embers for status. Materials only: no rock art.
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
  // 1. SANDSTONE CLIFF (whole screen). The back wall of a shallow overhang in
  //    red-orange sandstone: thin sloping cross-beds, rounded weathered lumps,
  //    and long dark streaks of desert varnish running down from the top where
  //    rain once ran. Height map lit from the top left. No rock art.
  // ---------------------------------------------------------------------
  function cliff(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const lump = Fbm(Math.max(4, Math.round(cw / 180)), Math.max(4, Math.round(ch / 140)), 5, r), bed = Fbm(Math.max(4, Math.round(cw / 200)), Math.max(4, Math.round(ch / 200)), 3, r);
    const vx = Fbm(Math.max(8, Math.round(cw / 40)), 3, 3, r), vlen = Fbm(Math.max(6, Math.round(cw / 60)), 3, 2, r), grit = Fbm(Math.max(20, Math.round(cw / 3)), Math.max(20, Math.round(ch / 3)), 2, r);
    const hm = new Float32Array(W * H), cb = new Float32Array(W * H * 3);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch, j = Y * W + X;
      const L = lump(u, v), b = Math.sin((py * 0.3 - px * 0.06 + bed(u, v) * 30)), band = b * 0.5 + 0.5;
      const thin = 0;
      let col = mix([200, 116, 70], [230, 160, 104], L * 0.85 + band * 0.15).map(q => q * (1 - thin * 0.06)).map(q => q * (0.94 + (grit(u, v) - 0.5) * 0.14));
      const streak = sstep(0.62, 0.7, vx(u * 1.3, 0.5)) * (0.5 + 0.5 * vx(u * 6, 0.3)) * sstep(vlen(u, 0.5) * 0.9 + 0.1, 0, v); col = mix(col, [92, 54, 38], streak * 0.5);
      hm[j] = L * 2.4 + (lump(u * 3, v * 3) - 0.5) * 0.25 + thin * 0.03 + (grit(u, v) - 0.5) * 0.08;
      cb[j * 3] = col[0]; cb[j * 3 + 1] = col[1]; cb[j * 3 + 2] = col[2];
    }
    const k = Math.max(1, Math.round(sc * 2));
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, j = Y * W + X, lit = slopeLit(hm, W, H, X, Y, k) * 3, m = 1 + Math.max(-0.3, Math.min(0.3, lit)), n = 1 + pxNoise(X, Y, seed) * 0.05;
      d[i] = cb[j * 3] * m * n; d[i + 1] = cb[j * 3 + 1] * m * n; d[i + 2] = cb[j * 3 + 2] * m * n; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 2. ACACIA POLE (header, its own size). A sun-dried acacia trunk, bark
  //    long gone: pale grey-brown, grain running in long lines that part round
  //    a few knots where branches broke off, round in section.
  // ---------------------------------------------------------------------
  function acacia(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const wa = Fbm(Math.max(4, Math.round(cw / 200)), 3, 4, r), tone = Fbm(Math.max(4, Math.round(cw / 90)), 3, 3, r), knots = []; for (let k = 0; k < Math.max(2, cw / 400); k++) knots.push([r() * cw, ch * (0.3 + r() * 0.4), 3 + r() * 3]);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch, n = (v - 0.5) * 2;
      let f = py * 0.7 + px * 0.04 + (wa(u, v) - 0.5) * 8;
      for (const [kx, ky, kr] of knots) { const dd = Math.hypot(px - kx, (py - ky) * 1.6); f += kr * 3 / (1 + dd * 0.4) * Math.sign(py - ky); }
      const line = Math.pow(Math.abs(Math.sin(f)), 0.5);
      let col = mix([124, 100, 76], [190, 172, 146], line * (0.6 + 0.4 * tone(u, v)));
      for (const [kx, ky, kr] of knots) { const dd = Math.hypot(px - kx, (py - ky) * 1.3); if (dd < kr) col = mix([70, 50, 34], [110, 82, 56], Math.abs(Math.sin(dd * 2.4))); }
      col = col.map(q => q * (1 - n * n * 0.3 - Math.max(0, n) * 0.25) * (1 + pxNoise(X, Y, seed) * 0.04));
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 3. SCRAPED HIDE (pages; hero with opt.ochre). Antelope skin scraped and
  //    softened: buff and suede-soft, faint scraper marks, an irregular natural
  //    edge. With opt.ochre: rubbed with red ochre and fat to a deep red-brown.
  // ---------------------------------------------------------------------
  function hide(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, ochre: false }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const tone = Fbm(Math.max(3, Math.round(cw / 120)), Math.max(3, Math.round(ch / 120)), 4, r), nap = Fbm(Math.max(20, Math.round(cw / 2.5)), Math.max(20, Math.round(ch / 2.5)), 2, r), scr = Fbm(Math.max(3, Math.round(cw / 80)), Math.max(10, Math.round(ch / 5)), 2, r), edge = Fbm(Math.max(6, Math.round((cw + ch) / 40)), 2, 3, r);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const per = (px + py) / (cw + ch), e = opt.ochre ? 99 : Math.min(px, py, cw - px, ch - py) - (edge(per * 3, 0.3) - 0.3) * 8;
      if (e < 0) { d[i + 3] = 0; continue; }
      let col = opt.ochre ? mix([96, 38, 24], [126, 56, 34], sstep(0.3, 0.75, tone(u, v))) : mix([222, 200, 160], [206, 180, 136], sstep(0.35, 0.75, tone(u, v)));
      col = col.map(q => q * (0.97 + (nap(u, v) - 0.5) * 0.08) * (1 + (scr(u, v) - 0.5) * 0.05));
      if (!opt.ochre && e < 6) col = col.map(q => q * (0.86 + e * 0.023));
      col = col.map(q => q * (1 + pxNoise(X, Y, seed) * 0.02));
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * clamp01(e * sc);
    }
    g.putImageData(im, 0, 0);
    return c;
  }
  const ochre = (W, H, seed, opt) => hide(W, H, seed, Object.assign({}, opt, { ochre: true }));

  // ---------------------------------------------------------------------
  // 4. OSTRICH EGGSHELL (buttons, each its own size). A plate of ostrich
  //    eggshell ground smooth: thick, cream-ivory, finely pitted with pores,
  //    a soft porcelain sheen, the edge ground round. Raised, soft shadow.
  // ---------------------------------------------------------------------
  function eggshell(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, textW: 60 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const tone = Fbm(Math.max(3, Math.round(cw / 30)), 3, 4, r), m = 3, w = cw - 2 * m, h = ch - 2 * m, rr = 12;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const sd = sdRound(px - m, py - m, w, h, rr), e = -sd;
      if (sd > 0) { const sh = 0.5 * clamp01((2 - sdRound(px - m - 1, py - m - 2, w, h, rr)) / 3.5); d[i] = 14; d[i + 1] = 10; d[i + 2] = 4; d[i + 3] = 255 * sh; continue; }
      const gx = sdRound(px - m + 0.5, py - m, w, h, rr) - sdRound(px - m - 0.5, py - m, w, h, rr), gy = sdRound(px - m, py - m + 0.5, w, h, rr) - sdRound(px - m, py - m - 0.5, w, h, rr);
      let col = mix([236, 224, 198], [222, 206, 176], tone(u, v));
      if (hash(Math.floor(px / 1.3), Math.floor(py / 1.3) + (seed & 255)) > 0.96) col = col.map(q => q * 0.86);
      const rim = 1 - sstep(0, 6, e); col = col.map(q => q * (1 - (gx * 0.6 + gy * 0.8) * rim * 0.4));
      col = mix(col, [255, 252, 244], Math.exp(-(((v - 0.3) / 0.2) ** 2)) * 0.3);
      const n = pxNoise(X, Y, seed) * 2; d[i] = col[0] + n; d[i + 1] = col[1] + n; d[i + 2] = col[2] + n; d[i + 3] = 255 * clamp01(e * sc + 0.5);
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 5. EMBER (status marks, 30 x 32). A lump of charcoal on a flat stone.
  //    On: glowing orange in its cracks, hot yellow at the heart, soft halo.
  //    Off: dead grey-black charcoal with pale ash.
  // ---------------------------------------------------------------------
  function ember(w, h, seed, opt) {
    opt = Object.assign({ scale: 1, on: false }, opt || {});
    const sc = opt.scale, W = Math.round(w * sc), H = Math.round(h * sc), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cx = 15, cy = 17, crk = Fbm(5, 5, 3, mulberry32(seed * 7 + 3));
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, x = (X + 0.5) / sc, y = (Y + 0.5) / sc, dx = x - cx, dy = y - cy, a = Math.atan2(dy, dx);
      const Re = 8.5 * (1 + 0.1 * Math.sin(a * 4 + seed) + 0.06 * Math.sin(a * 7)), rr = Math.hypot(dx, dy * 1.15);
      if (rr > Re) {
        const halo = opt.on ? clamp01(1 - rr / 15) * 0.55 : 0, sh = 0.45 * clamp01((Re + 2 - Math.hypot(dx - 1, (dy - 1.5) * 1.15)) / 3);
        if (halo > sh * 0.4) { d[i] = 255; d[i + 1] = 120; d[i + 2] = 40; d[i + 3] = 255 * halo * halo; } else { d[i] = 8; d[i + 1] = 6; d[i + 2] = 4; d[i + 3] = 255 * sh; }
        continue;
      }
      const t = rr / Re, nn = -(dx * 0.6 + dy * 0.8) / Math.max(1, rr), cell = Math.abs(crk(x / 30, y / 32) - 0.5) * 2.2;
      let col = [40, 36, 34].map(z => z * (1 + nn * 0.4 * t));
      if (opt.on) { const glow = (1 - sstep(0.0, 0.18, cell)) * (1 - t * 0.6); col = mix(col, mix([255, 90, 20], [255, 220, 120], 1 - t), glow); }
      else if (cell < 0.07) col = [104, 100, 96];
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * clamp01((Re - rr) * sc + 0.5);
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  global.TFSands = { cliff, acacia, hide, ochre, eggshell, ember };
})(window);
