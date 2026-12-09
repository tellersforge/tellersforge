/* Teller's Forge skin: "Rainforest Shelter" (stone-age rainforest hunter-gatherers; no particular people).
 * A shelter walled with upright bamboo tied with rattan; an eave of palm thatch; pages of beaten barkcloth; buttons
 * of dark river stone; a hero card of fresh banana leaf; a glowing ember for status. Materials and crafts only.
 */
(function (global) {
  'use strict';
  const T = global.TFTex;
  const { mulberry32, Fbm } = T;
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
  // 1. SPLIT-BAMBOO WALL (whole screen). Whole bamboo culms set upright side by
  //    side, each its own width and shade of straw-green to honey, with raised
  //    nodes at uneven heights, tied across with bands of split rattan. Round
  //    in section from a height map lit from the top left; dark gaps between.
  // ---------------------------------------------------------------------
  function bamboo(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const culms = []; for (let x = -10; x < cw + 40;) { const w = 34 + r() * 22; culms.push({ x, w, t: r(), n0: r() * 200, ns: 150 + r() * 90, tilt: (r() - 0.5) * 0.01 }); x += w + 1.5 + r() * 2; }
    const bands = []; for (let y = 80 + r() * 60; y < ch; y += 300 + r() * 160) bands.push(y);
    const tone = Fbm(Math.max(4, Math.round(cw / 80)), Math.max(4, Math.round(ch / 200)), 4, r), streak = Fbm(Math.max(40, Math.round(cw / 2)), 6, 2, r);
    for (let Y = 0; Y < H; Y++) { const py = (Y + 0.5) / sc; let ci = 0;
      for (let X = 0; X < W; X++) {
        const i = (Y * W + X) * 4, px = (X + 0.5) / sc, u = px / cw, v = py / ch;
        while (ci < culms.length - 1 && px > culms[ci].x + culms[ci].w + py * culms[ci].tilt + 2) ci++;
        const cu = culms[ci], lx = px - cu.x - py * cu.tilt, q = (lx / cu.w) * 2 - 1;
        let col;
        if (lx < 0 || q > 1) col = [26, 20, 12];
        else {
          const nz = cyl(q), side = -q;                      // round culm: lit on the left
          col = mix([196, 184, 120], [214, 170, 96], cu.t).map(z => z * (0.9 + (tone(u, v) - 0.5) * 0.2) * (0.94 + (streak(u, v) - 0.5) * 0.12));
          const ny = ((py + cu.n0) % cu.ns), node = Math.exp(-(((ny - 4) / 2.2) ** 2));
          col = col.map(z => z * (0.55 + 0.45 * nz + side * 0.18) * (1 + node * 0.18) * (ny > 5 && ny < 9 ? 0.82 : 1));
          col = mix(col, [255, 248, 220], Math.exp(-(((q + 0.45) / 0.14) ** 2)) * 0.18);
        }
        for (const by of bands) { const dy = py - by; if (Math.abs(dy) < 9) { const rib = Math.abs(dy) < 4 ? 0 : 1, wrap = Math.sin((px + dy * 0.8) * 0.9); col = [150, 108, 60].map(z => z * (0.75 + 0.25 * cyl(((Math.abs(dy) % 5) - 2.5) / 2.6)) * (rib ? 0.95 : 1) * (0.9 + wrap * 0.08)); if (Math.abs(Math.abs(dy) - 4.5) < 0.7) col = col.map(z => z * 0.55); } }
        col = col.map(z => z * (1 + pxNoise(X, Y, seed) * 0.03));
        d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
      } }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 2. PALM THATCH EAVE (header, its own size). Dried palm-leaf thatch in
  //    overlapping rows: each leaf strip a long narrow blade with a lit ridge,
  //    hanging a little crooked, the lower edge ragged; straw-tan, sun-bleached.
  // ---------------------------------------------------------------------
  function thatch(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const tone = Fbm(Math.max(4, Math.round(cw / 100)), 3, 4, r), rows = 3, rh = ch / rows;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      let col = null;
      for (let k = rows - 1; k >= 0 && !col; k--) {
        const top = k * rh - rh * 0.5, sx = px + py * 0.05 * (k & 1 ? 1 : -1), s = Math.floor(sx / 7 + k * 0.37), f = sx / 7 + k * 0.37 - s, len = rh * 1.5 * (0.85 + hash(s, k + 11) * 0.3), y = py - top;
        if (y < 0 || y > len) continue;
        const q = Math.abs(f - 0.5) * 2, w = 1 - (y / len) ** 3 * 0.6; if (q > w) continue;
        const ridge = cyl(q / w), t = hash(s, k + 3);
        col = mix([182, 158, 104], [214, 196, 146], t).map(z => z * (0.82 + ridge * 0.22) * (0.92 + (tone(u, v) - 0.5) * 0.18) * (1 - (y / len) * 0.18));
        if (y < 6) col = col.map(z => z * (0.7 + y * 0.05));           // shade under the row above
      }
      if (!col) col = [54, 42, 24];
      if (py > ch - 3) col = col.map(z => z * 0.7);
      col = col.map(z => z * (1 + pxNoise(X, Y, seed) * 0.04));
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 3. BARKCLOTH (pages, each its own size). Inner bark beaten thin with a
  //    grooved wooden mallet: warm cream, a felted mesh of fibres, faint
  //    parallel mallet grooves, thinner translucent patches, a soft ragged edge.
  // ---------------------------------------------------------------------
  function barkcloth(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const tone = Fbm(Math.max(3, Math.round(cw / 120)), Math.max(3, Math.round(ch / 120)), 4, r), fibA = Fbm(Math.max(20, Math.round(cw / 4)), Math.max(6, Math.round(ch / 14)), 2, r), fibB = Fbm(Math.max(6, Math.round(cw / 14)), Math.max(20, Math.round(ch / 4)), 2, r), edge = Fbm(Math.max(6, Math.round((cw + ch) / 26)), 2, 3, r);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const per = (px + py) / (cw + ch), e = Math.min(px, py, cw - px, ch - py) - (edge(per * 4, 0.3) - 0.3) * 5;
      if (e < 0) { d[i + 3] = 0; continue; }
      let col = mix([232, 220, 196], [216, 196, 160], sstep(0.35, 0.75, tone(u, v)));
      const fib = Math.max(fibA(u, v), fibB(u, v)); col = col.map(z => z * (0.96 + (fib - 0.5) * 0.1));
      const groove = Math.sin(py * 1.1 + (tone(u * 2, v) - 0.5) * 4); col = col.map(z => z * (1 - Math.max(0, groove - 0.9) * 0.4));
      if (e < 3) col = col.map(z => z * (0.88 + e * 0.04));
      col = col.map(z => z * (1 + pxNoise(X, Y, seed) * 0.025));
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * clamp01(e * sc);
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 4. RIVER STONE (buttons, each its own size). A flat river pebble of dark
  //    green-grey stone, water-worn smooth, with a few paler mineral veins and
  //    a soft broad sheen; pillowed edge, soft cast shadow; no outline.
  // ---------------------------------------------------------------------
  function river(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, textW: 60 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const tone = Fbm(Math.max(3, Math.round(cw / 30)), 3, 4, r), vein = Fbm(Math.max(3, Math.round(cw / 50)), 3, 3, r), m = 3, w = cw - 2 * m, h = ch - 2 * m, rr = Math.min(h / 2, 16);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const sd = sdRound(px - m, py - m, w, h, rr), e = -sd;
      if (sd > 0) { const sh = 0.5 * clamp01((2 - sdRound(px - m - 1, py - m - 2, w, h, rr)) / 3.5); d[i] = 8; d[i + 1] = 8; d[i + 2] = 6; d[i + 3] = 255 * sh; continue; }
      const gx = sdRound(px - m + 0.5, py - m, w, h, rr) - sdRound(px - m - 0.5, py - m, w, h, rr), gy = sdRound(px - m, py - m + 0.5, w, h, rr) - sdRound(px - m, py - m - 0.5, w, h, rr);
      let col = mix([58, 64, 58], [80, 86, 76], tone(u, v));
      const vl = Math.abs(vein(u, v * 0.6) - 0.5); if (vl < 0.012) col = mix(col, [170, 172, 160], (1 - vl / 0.012) * 0.5);
      const rim = 1 - sstep(0, 7, e); col = col.map(z => z * (1 - (gx * 0.6 + gy * 0.8) * rim * 0.5));
      col = mix(col, [220, 226, 216], Math.exp(-(((v - 0.3) / 0.2) ** 2)) * Math.exp(-(((u - 0.35) / 0.4) ** 2)) * 0.16);
      const n = pxNoise(X, Y, seed) * 2.5; d[i] = col[0] + n; d[i + 1] = col[1] + n; d[i + 2] = col[2] + n; d[i + 3] = 255 * clamp01(e * sc + 0.5);
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 5. BANANA LEAF (hero card, its own size). A fresh, deep green leaf: a pale
  //    midrib along the top, fine parallel veins running down from it at a
  //    slant, a waxy soft sheen, a few natural splits between veins.
  // ---------------------------------------------------------------------
  function leaf(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const tone = Fbm(Math.max(3, Math.round(cw / 90)), Math.max(3, Math.round(ch / 90)), 4, r), splits = []; for (let k = 0; k < 3; k++) splits.push({ x: r() * cw, l: 30 + r() * 60 });
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const mid = Math.abs(py - 7);
      let col = mix([34, 76, 36], [44, 90, 42], sstep(0.3, 0.75, tone(u, v)));
      const slant = px - py * 0.35, sp = 4.5 + hash(Math.floor((px - py * 0.35) / 4.5), 5) * 0, vein = Math.abs(((slant % sp) + sp) % sp - sp / 2) / (sp / 2);
      col = col.map(z => z * (0.9 + 0.2 * Math.pow(vein, 0.5)) * (vein > 0.86 ? 1.12 : 1));
      if (mid < 4) col = mix(col, [150, 170, 96], cyl(mid / 4) * 0.8);
      for (const s of splits) { const sx = s.x + (py - ch + s.l) * 0.35; if (py > ch - s.l && Math.abs(px - sx) < 0.7) col = [14, 20, 12]; }
      col = mix(col, [210, 236, 200], Math.exp(-(((v - 0.35) / 0.25) ** 2)) * 0.08);
      col = col.map(z => z * (1 + pxNoise(X, Y, seed) * 0.03));
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 6. EMBER (status marks, 30 x 32). A lump of charcoal on a flat stone.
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

  global.TFJungle = { bamboo, thatch, barkcloth, river, leaf, ember };
})(window);
