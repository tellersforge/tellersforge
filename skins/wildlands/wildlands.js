/* Teller's Forge skin textures: "Wildlands" (post-apocalyptic era, salvage style).
 * Uses the shared helpers in ../lib/textures.js (seeded random, value noise,
 * fBm, cellular noise, the plank table). See SOURCES.md for what came from where.
 */
(function (global) {
  'use strict';
  const T = global.TFTex;
  const { mulberry32, Grid, Fbm, Cells } = T;
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const sstep = (e0, e1, x) => { const t = clamp01((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  // =====================================================================
  // 1. SUN-BLEACHED BARN BOARDS
  //    The shared plank table with a grey, dried-out palette, stronger
  //    fibres, drying cracks along the grain and nail heads at the ends.
  // =====================================================================
  function barnBoards(W, H, seed) {
    return T.oakTable(W, H, seed, { light: [150, 138, 120], dark: [58, 50, 42], ringDepth: 0.38, fibre: 0.85, cracks: 1, nails: 1 });
  }

  // =====================================================================
  // 2. MANILA CARD (tileable)
  //    Soft fBm blotches for uneven colour, then thousands of short paper
  //    fibres: tiny strokes at random angles, some lighter, some darker,
  //    each very faint. Fibres wrap at the edges so the tile is seamless.
  // =====================================================================
  function manila(size, seed, opt) {
    opt = Object.assign({ base: '#d5c196', fibres: 14000 }, opt || {});
    const r = mulberry32(seed), c = canvas(size, size), g = c.getContext('2d'), im = g.createImageData(size, size), d = im.data;
    const tone = Fbm(3, 3, 5, r), fine = Fbm(24, 24, 2, r), B = hex(opt.base);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const u = x / size, v = y / size, i = (y * size + x) * 4;
      const k = 1 + (tone(u, v) - 0.5) * 0.24 + (fine(u, v) - 0.5) * 0.06;
      d[i] = B[0] * k; d[i + 1] = B[1] * k; d[i + 2] = B[2] * k * 0.98; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    g.lineCap = 'round';
    for (let n = 0; n < opt.fibres; n++) {
      const x = r() * size, y = r() * size, a = r() * Math.PI, L = lerp(2, 9, r()), dark = r() < 0.6;
      g.strokeStyle = dark ? `rgba(90,62,30,${lerp(0.08, 0.22, r())})` : `rgba(255,246,220,${lerp(0.12, 0.3, r())})`;
      g.lineWidth = lerp(0.4, 1.0, r());
      for (const ox of [-size, 0, size]) for (const oy of [-size, 0, size]) {
        const X = x + ox, Y = y + oy; if (X < -10 || X > size + 10 || Y < -10 || Y > size + 10) continue;
        g.beginPath(); g.moveTo(X, Y); g.lineTo(X + Math.cos(a) * L, Y + Math.sin(a) * L); g.stroke();
      }
    }
    return c;
  }

  // =====================================================================
  // 3. RUSTED CORRUGATED STEEL (tiles sideways and down)
  //    Galvanised base with "spangle" (big cellular crystals, each a slightly
  //    different grey). Rust appears wherever a noise value passes a
  //    threshold (the classic rusted-metal shader rule), helped by rust
  //    streaks that run down the sheet and collect in the valleys. Pits come
  //    from small cells. The ridges are lit from the left.
  // =====================================================================
  function corrugated(W, H, seed, opt) {
    opt = Object.assign({ pitch: 22, rust: 0.52, metal: '#8e918c', rustLight: '#a5531f', rustDark: '#4a2614' }, opt || {});
    const r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const blotch = Fbm(4, 2, 5, r), streak = Grid(Math.round(W / 6), 3, r), spangle = Cells(Math.round(W / 34), Math.round(H / 34), 1, r);
    const pits = Cells(Math.round(W / 7), Math.round(H / 7), 1, r), rtone = Fbm(8, 4, 4, r), dirt = Fbm(6, 3, 3, r);
    const M = hex(opt.metal), RL = hex(opt.rustLight), RD = hex(opt.rustDark);
    const per = W / Math.round(W / opt.pitch); // whole number of ridges per tile
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const u = x / W, v = y / H, i = (y * W + x) * 4;
      const ph = 2 * Math.PI * x / per, valley = 0.5 - 0.5 * Math.sin(ph); // 1 in the valley
      const light = 1 + 0.32 * Math.cos(ph);                                   // slope facing left is lit
      // galvanised steel with spangle
      const sp = spangle(u, v);
      let col = M.map(ch => ch * (0.92 + sp.id * 0.14) * (0.97 + (dirt(u, v) - 0.5) * 0.12));
      // rust mask: noise + downward streaks + valleys, past a threshold
      const m = blotch(u, v) * 0.75 + (streak(u, v) - 0.5) * 0.5 + valley * 0.12 + sstep(0.7, 1, v) * 0.08;
      const rust = sstep(opt.rust, opt.rust + 0.08, m);
      if (rust > 0) {
        let rc = mix3(RD, RL, clamp01(rtone(u, v) * 1.4 - 0.2));
        const p = pits(u, v); if (p.f1 < 0.12) rc = mix3(rc, [30, 14, 6], (1 - p.f1 / 0.12) * 0.7);
        col = mix3(col, rc, rust);
      }
      // the rim of each rust patch is darker (wet edge)
      const rim = sstep(opt.rust - 0.03, opt.rust, m) * (1 - sstep(opt.rust, opt.rust + 0.03, m));
      col = col.map(ch => ch * (1 - rim * 0.25));
      const n = (r() - 0.5) * 6;
      d[i] = col[0] * light + n; d[i + 1] = col[1] * light + n; d[i + 2] = col[2] * light + n; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0); return c;
  }

  // =====================================================================
  // 4. CHIPPED ENAMEL PLATE (tileable)
  //    Layers in order, as in procedural wear guides: bare steel with rust
  //    at the bottom, a primer layer, then the enamel on top. One shared
  //    wear noise decides how deep each spot is worn, so wear always goes
  //    paint -> primer -> steel -> rust. Chip rims get a thin dark line
  //    (the paint's own thickness).
  // =====================================================================
  function enamel(W, H, seed, opt) {
    opt = Object.assign({ paint: '#ddd2b3', primer: '#8b3a24', steel: '#4a4a47', rust: '#7a3d1a', wear: 0.66 }, opt || {});
    const r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const wearN = Fbm(16, 8, 5, r, 0.55), grime = Fbm(4, 2, 4, r), rtone = Fbm(12, 6, 3, r);
    const P = hex(opt.paint), PR = hex(opt.primer), S = hex(opt.steel), R = hex(opt.rust);
    const t0 = opt.wear, t1 = t0 + 0.04, t2 = t0 + 0.09;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const u = x / W, v = y / H, i = (y * W + x) * 4, w = wearN(u, v);
      let col;
      if (w < t0) col = P.map(ch => ch * (0.94 + (grime(u, v) - 0.5) * 0.14));
      else if (w < t1) col = PR;
      else if (w < t2) col = S;
      else col = mix3(S, R, clamp01(rtone(u, v) * 1.5 - 0.1));
      // chip rim: thin dark edge where the paint stops
      const rim = sstep(t0 - 0.012, t0, w) * (1 - sstep(t0, t0 + 0.006, w));
      col = col.map(ch => ch * (1 - rim * 0.45));
      const n = (r() - 0.5) * 5;
      d[i] = col[0] + n; d[i + 1] = col[1] + n; d[i + 2] = col[2] + n; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0); return c;
  }

  // Masking tape strip as a CSS clip-path: torn, ragged short ends.
  function tapeEdge(seed) {
    const r = mulberry32(seed), L = [], R = [], n = 9;
    for (let k = 0; k <= n; k++) { L.push(`${(r() * 6).toFixed(1)}px ${(k / n * 100).toFixed(1)}%`); R.push(`calc(100% - ${(r() * 6).toFixed(1)}px) ${((n - k) / n * 100).toFixed(1)}%`); }
    return `polygon(${L.join(',')},${R.join(',')})`;
  }

  global.TFWild = { barnBoards, manila, corrugated, enamel, tapeEdge };
})(window);
