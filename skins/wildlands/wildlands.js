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
  function barnBoards(W, H, seed, opt) {
    return T.oakTable(W, H, seed, Object.assign({ light: [146, 142, 134], dark: [56, 54, 50], ringDepth: 0.38, fibre: 0.85, cracks: 1, nails: 1, fray: 1, size: 0.6 }, opt || {}));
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
    opt = Object.assign({ pitch: 22, rust: 0.52, scale: 1, metal: '#8e918c', rustLight: '#9c5a2e', rustDark: '#4e2f1d' }, opt || {});
    const r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const S = opt.scale, blotch = Fbm(4, 2, 5, r), streak = Grid(Math.round(W / 6 / S), 3, r), spangle = Cells(Math.round(W / 34 / S), Math.round(H / 34 / S), 1, r);
    const pits = Cells(Math.round(W / 7 / S), Math.round(H / 7 / S), 1, r), rtone = Fbm(8, 4, 4, r), dirt = Fbm(6, 3, 3, r), dens = Fbm(10, 5, 4, r);
    const M = hex(opt.metal), RL = hex(opt.rustLight), RD = hex(opt.rustDark);
    const per = W / Math.round(W / (opt.pitch * S)); // whole number of ridges per tile
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const u = x / W, v = y / H, i = (y * W + x) * 4;
      const ph = 2 * Math.PI * x / per, valley = 0.5 - 0.5 * Math.sin(ph); // 1 in the valley
      const light = 1 + 0.32 * Math.cos(ph);                                   // slope facing left is lit
      // galvanised steel with spangle
      const sp = spangle(u, v);
      let col = M.map(ch => ch * (0.92 + sp.id * 0.14) * (0.97 + (dirt(u, v) - 0.5) * 0.12));
      // rust mask: noise + downward streaks + valleys, past a threshold
      const m = blotch(u, v) * 0.75 + (streak(u, v) - 0.5) * 0.5 + valley * 0.12 + sstep(0.7, 1, v) * 0.08;
      // rust is a stain, not paint: its strength varies patch to patch, so
      // the metal shows through, and its colour is kept dull
      const rust = sstep(opt.rust, opt.rust + 0.1, m) * lerp(0.675, 0.925, dens(u, v));
      if (rust > 0) {
        // speckled, not painted: each screen pixel is either a grain of rust
        // or (mostly) metal, chosen at random with the rust amount as the odds;
        // a light even tint underneath ties the speckles together
        const grain = r() < rust ? 1 : 0;
        let rc = mix3(RD, RL, clamp01(rtone(u, v) * 1.4 - 0.2 + (r() - 0.5) * 0.5));
        const p = pits(u, v); if (p.f1 < 0.12) rc = mix3(rc, [40, 24, 14], (1 - p.f1 / 0.12) * 0.6);
        col = mix3(col, rc, rust * 0.35 + grain * 0.6);
      }
      // the rim of each rust patch is darker (wet edge)
      const rim = sstep(opt.rust - 0.03, opt.rust, m) * (1 - sstep(opt.rust, opt.rust + 0.03, m));
      col = col.map(ch => ch * (1 - rim * 0.18));
      const n = (r() - 0.5) * 6;
      d[i] = col[0] * light + n; d[i + 1] = col[1] * light + n; d[i + 2] = col[2] * light + n; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0); return c;
  }

  // =====================================================================
  // 4. CHIPPED PORCELAIN ENAMEL (tileable)
  //    Porcelain enamel is glass fused onto steel: a smooth, even, glossy
  //    colour coat over a near-black ground coat. When it chips, the glass
  //    breaks with a sharp edge: a thin dark ring of ground coat, then bare
  //    steel that has rusted. The broken edge has thickness, so the side of
  //    each chip facing the light catches a thin bright line and the far
  //    side a thin shadow. Chips are small and few. The gloss itself (a
  //    sharp window reflection) is added in CSS so it follows each button.
  //    Layer order follows the procedural wear guide: one shared wear noise.
  // =====================================================================
  function enamel(W, H, seed, opt) {
    opt = Object.assign({ paint: '#e8dfc6', ground: '#1d2226', steel: '#3d3b38', rust: '#6e3f22', wear: 0.7 }, opt || {});
    const r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const wearN = Fbm(20, 10, 5, r, 0.6), haze = Fbm(3, 2, 3, r), rtone = Fbm(16, 8, 3, r);
    const P = hex(opt.paint), GR = hex(opt.ground), S = hex(opt.steel), R = hex(opt.rust);
    const t0 = opt.wear, t1 = t0 + 0.018;
    const w = new Float32Array(W * H);
    // opt.edge (px): paint one button. Chips happen where a plate gets
    // knocked, at its rim, so wear is boosted near the edges and pushed far
    // down everywhere else, which keeps the middle (and the words) clean.
    const E = opt.edge ? opt.edge * (opt.scale || 1) : 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let k = wearN(x / W, y / H);
      if (E) { const de = Math.min(x, y, W - 1 - x, H - 1 - y); k += (1 - sstep(0, E, de)) * 0.05 - sstep(E * 0.6, E * 1.4, de) * 0.5; }
      w[y * W + x] = k;
    }
    const at = E ? (x, y) => w[Math.min(H - 1, Math.max(0, y)) * W + Math.min(W - 1, Math.max(0, x))] : (x, y) => w[((y + H) % H) * W + (x + W) % W];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const u = x / W, v = y / H, i = (y * W + x) * 4, k = at(x, y);
      let col;
      if (k < t0) {
        // glassy coat: very even, only a faint haze of tone
        col = P.map(ch => ch * (0.985 + (haze(u, v) - 0.5) * 0.04));
        // chip edge thickness: lit on the side facing the top-left light
        const o = Math.max(1, Math.round(2 * (opt.scale || 1)));
        if (at(x + o, y + o) >= t0) col = col.map(ch => ch * 0.62);        // far side: shadow
        else if (at(x - o, y - o) >= t0) col = col.map(ch => Math.min(255, ch * 1.12 + 18)); // near side: highlight
      } else if (k < t1) col = GR;
      else col = mix3(S, R, clamp01(rtone(u, v) * 1.6 - 0.2));
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0); return c;
  }

  // =====================================================================
  // 5. NOTEBOOK PAGE (painted for one card at its own size)
  //    Yellowed ruled paper: a pale base that ages to a deeper yellow-brown
  //    toward the edges and in soft blotches, a few foxing spots, faint
  //    fibres, faded blue rules placed exactly under each row of text, and a
  //    faded red margin line. Painted at screen resolution (opt.scale).
  // =====================================================================
  function notebook(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, lines: [], margin: 0, base: '#efe4c2', aged: '#c9ab6e', rule: 'rgba(92,128,168,', red: 'rgba(176,84,72,' }, opt || {});
    const S = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const blot = Fbm(3, 2, 5, r), fine = Fbm(30, 12, 2, r), B = hex(opt.base), A = hex(opt.aged);
    const fox = []; for (let k = 0; k < 6; k++) fox.push([r() * W, r() * H, lerp(1.5, 5, r()) * S]);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const u = x / W, v = y / H, i = (y * W + x) * 4;
      const de = Math.min(x, y, W - x, H - y) / S;                 // distance to edge, page px
      let age = (1 - sstep(0, 26, de)) * 0.55 + sstep(0.45, 0.8, blot(u, v)) * 0.35 + 0.12;
      for (const [fx, fy, fr] of fox) { const q = Math.hypot(x - fx, y - fy) / fr; if (q < 1) age += (1 - q) * 0.5; }
      const col = mix3(B, A, clamp01(age)), k = 1 + (fine(u, v) - 0.5) * 0.05 + (r() - 0.5) * 0.03;
      d[i] = col[0] * k; d[i + 1] = col[1] * k; d[i + 2] = col[2] * k; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    g.save(); g.scale(S, S);
    const w = W / S, h = H / S;
    // rules: faded, and fainter where the ink has worn
    for (const ly of opt.lines) {
      for (let x = 0; x < w; x += 6) {
        g.strokeStyle = opt.rule + lerp(0.28, 0.5, fine(x / w, ly / h)) + ')'; g.lineWidth = 1;
        g.beginPath(); g.moveTo(x, ly + 0.5); g.lineTo(x + 6.2, ly + 0.5); g.stroke();
      }
    }
    if (opt.margin) { g.strokeStyle = opt.red + '0.55)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(opt.margin + 0.5, 0); g.lineTo(opt.margin + 0.5, h); g.stroke(); }
    // a few fibres
    g.lineCap = 'round';
    for (let n = 0; n < w * h / 60; n++) {
      const x = r() * w, y = r() * h, a = r() * Math.PI, L = lerp(2, 6, r());
      g.strokeStyle = `rgba(120,90,45,${lerp(0.04, 0.1, r())})`; g.lineWidth = 0.5;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke();
    }
    g.restore();
    return c;
  }

  // Ripped-out edge: the side torn from the spiral is ragged and frayed
  // (deep uneven bites plus little hanging tabs where the paper tore around
  // the wire holes); the other three sides are clean cuts with tiny wear.
  function rippedEdge(seed) {
    const r = mulberry32(seed), pts = [], n = 60, small = () => (r() * 1.2).toFixed(1);
    pts.push(`14px ${small()}px`);
    for (let i = 1; i <= 30; i++) pts.push(`${(i / 30 * 100).toFixed(1)}% ${small()}px`);
    for (let i = 1; i <= 20; i++) pts.push(`calc(100% - ${small()}px) ${(i / 20 * 100).toFixed(1)}%`);
    for (let i = 29; i >= 1; i--) pts.push(`${(i / 30 * 100).toFixed(1)}% calc(100% - ${small()}px)`);
    for (let i = n; i >= 0; i--) {
      const y = (i / n * 100).toFixed(2);
      let b = lerp(3, 10, r());                              // ragged tear
      if (i % 6 === 3) b = lerp(0, 2, r());                 // a tab left by a wire hole
      if (r() < 0.12) b += lerp(2, 5, r());                 // a deeper rip
      pts.push(`${b.toFixed(1)}px ${y}%`);
    }
    return `polygon(${pts.join(',')})`;
  }

  // Masking tape strip as a CSS clip-path: torn, ragged short ends.
  function tapeEdge(seed) {
    const r = mulberry32(seed), L = [], R = [], n = 9;
    for (let k = 0; k <= n; k++) { L.push(`${(r() * 6).toFixed(1)}px ${(k / n * 100).toFixed(1)}%`); R.push(`calc(100% - ${(r() * 6).toFixed(1)}px) ${((n - k) / n * 100).toFixed(1)}%`); }
    return `polygon(${L.join(',')},${R.join(',')})`;
  }

  global.TFWild = { barnBoards, manila, corrugated, enamel, tapeEdge, notebook, rippedEdge };
})(window);
