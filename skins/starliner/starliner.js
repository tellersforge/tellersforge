/* Teller's Forge skin textures: "Star Liner" (space opera).
 * Mood only (the big space-opera films and games); nothing is copied from
 * them. The private lounge of a noble house's star liner: clean, costly,
 * engineered. Carbon-fibre wall panels under clear coat, a heat-tinted
 * titanium header band, matte white ceramic panels, anodized cobalt keys
 * with diamond-cut edges, a smoked glass plate lit along its edge, and
 * glowing crystals for status.
 * Uses ../lib/textures.js. See SOURCES.md.
 * Every painter takes real screen pixels (W, H) plus opt.scale
 * (devicePixelRatio); light from the top left; no visible repeats beyond
 * what the material itself has (a weave is a repeat by nature, so tone,
 * resin and sheen vary across it).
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
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  // ---------------------------------------------------------------------
  // 1. CARBON-FIBRE WALL (whole screen). 2/2 twill: each tow (a flat
  //    bundle of fibres) passes over two and under two, so the visible tows
  //    step diagonally. Fibres are glossy along their length and dull
  //    across, so tows running one way catch the light and the crossing
  //    tows stay dark: the familiar shimmer. Each tow is slightly rounded,
  //    darker at its edges where it dives under; a fine streak runs along
  //    each fibre. Over it all a clear-coat with a broad soft glare.
  //    Panels are separated by thin recessed seams.
  // ---------------------------------------------------------------------
  function carbon(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, tow: 7, panelW: 560, panelH: 380 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc, P = opt.tow;
    const tone = Fbm(Math.max(4, Math.round(cw / 200)), Math.max(4, Math.round(ch / 200)), 4, r), resin = Fbm(Math.max(10, Math.round(cw / 40)), Math.max(10, Math.round(ch / 40)), 3, r);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const ti = Math.floor(px / P), tj = Math.floor(py / P), fx = px / P - ti, fy = py / P - tj;
      const ph = (((ti + tj) % 4) + 4) % 4, warpUp = ph < 2;              // 2/2 twill: which tow is on top here
      // a float spans two cells: 'along' runs 0..1 over the whole float, so the tow dives under only at its ends
      const across = warpUp ? fx : fy, along = warpUp ? (ph + fy) / 2 : (ph - 2 + fx) / 2;
      const round = Math.sin(Math.PI * across);                           // tow rounded, dark where it dives under
      const dive = sstep(0, 0.12, along) * sstep(1, 0.88, along);
      // anisotropic sheen: vertical tows (warp) lit by the light from the top left more than horizontal ones
      const sheen = warpUp ? 1 : 0.42;
      const fibre = pxNoise(warpUp ? X : 0, warpUp ? 0 : Y, seed + (warpUp ? 1 : 2)) * 0.12 + pxNoise(X, Y, seed + 3) * 0.04;
      let k = (0.35 + 0.65 * round * (0.6 + 0.4 * dive)) * sheen * (1 + fibre);
      k *= 0.85 + 0.3 * tone(u, v) + (resin(u, v) - 0.5) * 0.1;
      let val = 16 + 96 * k;
      // clear coat glare, broad and soft, from the top left
      const glare = Math.exp(-Math.pow((u * 0.65 + v * 0.35 - 0.3) / 0.3, 2)) * 26;
      val += glare;
      let col = [val, val * 1.01, val * 1.05];
      // panel seams: a recessed dark line with a lit lower-right lip
      const ox = ((px % opt.panelW) + opt.panelW) % opt.panelW, oy = ((py % opt.panelH) + opt.panelH) % opt.panelH;
      const sd = Math.min(ox, oy);
      if (sd < 1.2) col = col.map(x => x * 0.25); else if (sd < 2.2) col = col.map(x => x * 1.25);
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 2. HEAT-TINTED TITANIUM BAND (header, its own size). Brushed titanium
  //    whose surface oxide grew in the heat of a weld or an engine run: the
  //    oxide's thickness sets its colour by thin-film interference, running
  //    straw, gold, bronze, purple, blue, then pale again. The tint wanders
  //    along the band in soft patches. Fine horizontal brushing on top.
  // ---------------------------------------------------------------------
  const TEMPER = [[176, 178, 182], [196, 176, 120], [188, 140, 70], [150, 88, 72], [104, 70, 128], [58, 92, 168], [96, 150, 196], [176, 178, 182]];
  function temper(t) { t = clamp01(t) * (TEMPER.length - 1); const i = Math.min(TEMPER.length - 2, Math.floor(t)); return mix(TEMPER[i], TEMPER[i + 1], t - i); }
  function titanium(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc, heat = Fbm(Math.max(4, Math.round(cw / 180)), 3, 4, r), heat2 = Fbm(Math.max(8, Math.round(cw / 40)), 4, 2, r);
    // one or two hot spots (where a weld ran); the oxide bands lie round them in rough ellipses
    const spots = [[r() * 0.5 + 0.25, 0.4 + r() * 0.2, 0.09 + r() * 0.05]]; if (r() < 0.7) spots.push([spots[0][0] > 0.5 ? r() * 0.2 + 0.05 : r() * 0.2 + 0.75, 0.5, 0.05 + r() * 0.03]);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      let t = 0;                                                         // oxide thickness: thickest at the hot spot
      for (const [hx, hy, sp] of spots) { const dd = Math.hypot((u - hx) / sp, (v - hy) * ch / cw / sp * 6) + (heat(u, v) - 0.5) * 0.9 + (heat2(u, v) - 0.5) * 0.15; t = Math.max(t, clamp01(1 - dd * 0.32)); }
      let col = temper(t);
      const brush = pxNoise(0, Y, seed + 5) * 0.1 + pxNoise(Math.floor(X / (3 * sc)), Y, seed + 6) * 0.05;
      const shade = 0.82 + 0.25 * (1 - v) + brush;
      if (py < 1.5) col = col.map(x => x * 1.3); else if (py > ch - 2) col = col.map(x => x * 0.45);
      d[i] = col[0] * shade; d[i + 1] = col[1] * shade; d[i + 2] = col[2] * shade; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 3. MATTE CERAMIC PANEL (pages, each its own size). A white technical
  //    ceramic: dead-flat finish with a very fine grain and the odd darker
  //    speck, a little cooler toward the edges, and a recessed panel line
  //    set in from the edge (dark groove, lit lip below and right).
  // ---------------------------------------------------------------------
  function ceramic(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, base: [232, 233, 229], inset: 7 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc, tone = Fbm(4, 4, 4, r), Bc = opt.base, ins = opt.inset, rad = opt.radius || 14;
    const rsd = (px, py) => { const qx = Math.abs(px - cw / 2) - (cw / 2 - rad), qy = Math.abs(py - ch / 2) - (ch / 2 - rad); return rad - (Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0)); };
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      let k = 1 + (tone(u, v) - 0.5) * 0.04 + pxNoise(X, Y, seed) * 0.018;
      if (pxNoise(X, Y, seed + 1) > 0.4997) k *= 0.85;                      // odd speck
      const e = rsd(px, py);
      k *= 0.97 + 0.03 * sstep(0, 40, e);
      const gd = Math.abs(e - ins);                                       // panel line
      k *= 1 - 0.26 * clamp01(1 - gd / 0.7); if (e > ins + 0.5 && e < ins + 1.6) k *= 1.03;
      let col = [Bc[0] * k, Bc[1] * k, Bc[2] * k * 1.01];
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 4. ANODIZED COBALT KEYS (each button, its own size). Bead-blasted
  //    aluminium, anodized deep cobalt: a fine even sparkle-matte surface
  //    (dye takes slightly unevenly), a diamond-cut chamfer round the edge
  //    that shows bright bare metal on the lit top-left and dimmer on the
  //    bottom-right, and a soft shadow under the key.
  // ---------------------------------------------------------------------
  function anodized(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, base: [34, 62, 138] }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc, m = 1.6, rad = Math.min(7, ch / 2 - m), dye = Fbm(4, 2, 3, r), Bc = opt.base;
    const sdf = (px, py) => { const qx = Math.abs(px - cw / 2) - (cw / 2 - m - rad), qy = Math.abs(py - ch / 2) - (ch / 2 - m - rad); return rad - (Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0)); };
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const e = sdf(px, py), a = clamp01(e * sc + 0.5), sA = 0.45 * clamp01((sdf(px - 0.8, py - 1.6) + 1.5) / 2.5);
      if (a <= 0) { d[i] = 4; d[i + 1] = 6; d[i + 2] = 12; d[i + 3] = 255 * sA; continue; }
      let col;
      if (e < 1.4) {                                                      // diamond-cut chamfer: bare aluminium
        const lit = clamp01(0.5 - ((px - cw / 2) / cw + (py - ch / 2) / ch) * 0.9);
        const val = 120 + 120 * lit;
        col = [val, val * 1.01, val * 1.04];
      } else {
        const k = (0.85 + 0.25 * (1 - v) + (dye(u, v) - 0.5) * 0.08) * (1 + pxNoise(X, Y, seed) * 0.12);
        col = [Bc[0] * k, Bc[1] * k, Bc[2] * k];
      }
      const oa = a + sA * (1 - a), f = a / oa;
      d[i] = lerp(4, col[0], f); d[i + 1] = lerp(6, col[1], f); d[i + 2] = lerp(12, col[2], f); d[i + 3] = 255 * oa;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 5. SMOKED GLASS PLATE (hero card, its own size). A thick smoked glass
  //    plate lit along its top and bottom edges from inside the frame: the
  //    light travels in the glass and leaks out at fine etched lines (a
  //    star-chart grid) and at the polished edges. Faint reflection of the
  //    room across the upper left. Never a repeating texture.
  // ---------------------------------------------------------------------
  function glass(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, glow: [90, 200, 230], grid: 28 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc, Gc = opt.glow, cloud = Fbm(3, 3, 3, r);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const edgeGlow = Math.exp(-py / 30) + Math.exp(-(ch - py) / 30);    // light entering at top and bottom
      let col = [10 + 6 * cloud(u, v), 14 + 6 * cloud(u, v), 18 + 8 * cloud(u, v)];
      col = mix(col, Gc, edgeGlow * 0.25);
      const gx = Math.abs(((px - cw * 0.5) % opt.grid + opt.grid) % opt.grid - opt.grid / 2), gy = Math.abs(((py - ch * 0.5) % opt.grid + opt.grid) % opt.grid - opt.grid / 2);
      const line = Math.max(clamp01(1 - (opt.grid / 2 - gx) * sc / 1.2), clamp01(1 - (opt.grid / 2 - gy) * sc / 1.2)) * (0.1 + 0.45 * edgeGlow);
      col = mix(col, Gc, line);
      const refl = sstep(0.6, 0, u * 0.6 + v) * 10;
      col = col.map(x => x + refl);
      const e = Math.min(px, py, cw - px, ch - py);
      if (e < 1.2) col = mix(col, [200, 230, 240], 0.5);                 // polished edge
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 6. STATUS CRYSTAL (status mark, 30 x 32 area). A small faceted crystal
  //    set in a titanium collar. On: glowing cyan from within, facets lit
  //    unevenly, a halo. Off: dark clear crystal with one glint.
  // ---------------------------------------------------------------------
  function crystal(w, h, seed, opt) {
    opt = Object.assign({ scale: 1, on: false }, opt || {});
    const sc = opt.scale, W = Math.round(w * sc), H = Math.round(h * sc), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cx = w / 2, cy = h / 2, Rc = 8.5, Rg = 5.8;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, dx = px - cx, dy = py - cy, rr = Math.hypot(dx, dy);
      let col = [0, 0, 0], a = 0;
      if (opt.on && rr < 15) { a = Math.pow(1 - rr / 15, 2) * 0.55; col = [90, 210, 240]; }
      const hexR = Math.max(Math.abs(dx) * 0.866 + Math.abs(dy) * 0.5, Math.abs(dy));      // hexagonal collar and stone
      if (hexR < Rc + 0.5) {
        const ab = clamp01(Rc + 0.5 - hexR), lit = 0.55 + 0.45 * (-(dx + dy) / Rc);
        let cc = [150 * lit, 152 * lit, 158 * lit];
        if (hexR < Rg + 0.5) {
          const ag = clamp01(Rg + 0.5 - hexR), facet = Math.floor((Math.atan2(dy, dx) + Math.PI) / (Math.PI / 3)) % 6;
          const fk = [1.15, 0.8, 0.95, 0.7, 1.05, 0.88][facet] * (0.7 + 0.3 * (1 - hexR / Rg));
          const gc = opt.on ? [110 * fk + 40, 225 * fk, 245 * fk] : [26 * fk, 38 * fk, 46 * fk];
          if (Math.hypot(dx + 2, dy + 2.2) < 1.1) { gc[0] = 235; gc[1] = 250; gc[2] = 255; }
          cc = mix(cc, gc, ag);
        }
        col = mix(col, cc, ab); a = a + (1 - a) * ab;
      }
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * a;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  global.TFStar = { carbon, titanium, ceramic, anodized, glass, crystal };
})(window);
