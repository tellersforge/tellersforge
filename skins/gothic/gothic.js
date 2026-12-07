/* Teller's Forge skin textures: "Gothic Haven" (modern-day gothic horror).
 * Mood only (the modern night-world of vampire games); nothing is copied
 * from any game. An old city house kept by something that never sees the
 * sun: polished black marble walls veined in white and a little gold, a
 * black lacquer header band edged in silver, heavy ivory card with a black
 * mourning border, garnet cabochon buttons in silver bezels, a soft black
 * leather hero panel tooled in silver, and candles for status lights.
 * Uses ../lib/textures.js and the paper and leather painters from
 * ../imperial/imperial.js. See SOURCES.md.
 * Every painter takes real screen pixels (W, H) plus opt.scale
 * (devicePixelRatio); light comes from the top left; no visible repeats.
 */
(function (global) {
  'use strict';
  const T = global.TFTex, I = global.TFImp;
  const { mulberry32, Fbm } = T;
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const sstep = (e0, e1, x) => { const t = clamp01((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const pxNoise = (X, Y, s) => { let n = Math.imul(X, 0x27d4eb2d) ^ Math.imul(Y + 0x9e37, 0x165667b1) ^ s; n ^= n >>> 15; n = Math.imul(n, 0x85ebca6b); n ^= n >>> 13; n = Math.imul(n, 0xc2b2ae35); n ^= n >>> 16; return (n >>> 0) / 4294967296 - 0.5; };
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  // ---------------------------------------------------------------------
  // 1. BLACK MARBLE WALL (whole screen). Lode Vandevenne's marble recipe:
  //    a sine across the slab pushed sideways by turbulence, so the bands
  //    wander like real veins; a vein is where the sine is near zero, made
  //    thin and sharp with a high power. Nero Marquina style: near-black
  //    stone, white calcite veins (main ones and fine hairlines on a second
  //    turbulence), the odd thread of gold. Laid in large slabs with
  //    hairline joints, each slab cut from a different part of the block
  //    (own direction and offset), polished: a broad soft sheen.
  // ---------------------------------------------------------------------
  function marble(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, slabW: 620, slabH: 420 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc;
    const turb = Fbm(Math.max(3, Math.round(cw / 420)), Math.max(3, Math.round(ch / 420)), 6, r);
    const turb2 = Fbm(Math.max(5, Math.round(cw / 160)), Math.max(5, Math.round(ch / 160)), 5, r);
    const cloud = Fbm(Math.max(4, Math.round(cw / 220)), Math.max(4, Math.round(ch / 220)), 4, r);
    const slabs = new Map(), slab = (ix, iy) => { const k = ix * 1000 + iy; if (!slabs.has(k)) { const q = mulberry32(seed * 31 + k * 7 + 3); slabs.set(k, { a: (q() - 0.5) * 1.2 + 0.7, ox: q() * 9, oy: q() * 9, p: 0.9 + q() * 0.8, tone: (q() - 0.5) * 0.1 }); } return slabs.get(k); };
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc;
      const row = Math.floor(py / opt.slabH), off = (row % 2) * opt.slabW * 0.5, ix = Math.floor((px + off) / opt.slabW);
      const sl = slab(ix, row), lx = (px + off) - ix * opt.slabW, ly = py - row * opt.slabH;
      const u = (lx / opt.slabW) * 0.6 + sl.ox * 0.1, v = (ly / opt.slabH) * 0.4 + sl.oy * 0.1;
      const ca = Math.cos(sl.a), sa = Math.sin(sl.a);
      const along = (lx * ca + ly * sa) / 260 * sl.p;
      const t1 = turb(u, v), t2 = turb2(u * 1.3, v * 1.3);
      const s1 = Math.abs(Math.sin((along + t1 * 2.2) * Math.PI));
      const s2 = Math.abs(Math.sin((along * 3.1 + t2 * 2.4 + t1 * 2.2) * Math.PI));
      const wv = 14 + 30 * turb2(u * 3 + 5, v * 3);                                       // vein width wanders
      const vein = (Math.pow(1 - s1, wv) + Math.pow(1 - s1, 7) * 0.07) * sstep(0.3, 0.65, cloud(u * 2, v * 2) + 0.12);   // main veins come and go, with a soft milky halo
      const hair = Math.pow(1 - s2, 70) * 0.45 * sstep(0.4, 0.7, cloud(u * 3 + 2, v * 3));
      const gold = Math.pow(1 - Math.abs(Math.sin((along * 0.6 + t1 * 2 + 0.25) * Math.PI)), 90) * sstep(0.55, 0.75, cloud(u, v));
      let base = 18 + 8 * cloud(u * 3, v * 3) + pxNoise(X, Y, seed) * 2;
      let col = [base, base, base * 1.04];
      col = mix(col, [196, 192, 186], clamp01(vein * 0.9 + hair));
      col = mix(col, [176, 140, 70], gold * 0.8);
      let k = 1 + sl.tone;
      if (Math.min(lx, ly) < 0.7 || Math.min(opt.slabW - lx, opt.slabH - ly) < 0.5) k *= 0.45;   // hairline joint
      else if (Math.min(lx, ly) < 1.6) k *= 1.15;                                                // polished arris catches light
      d[i] = col[0] * k; d[i + 1] = col[1] * k; d[i + 2] = col[2] * k; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 2. BLACK LACQUER BAND (header, its own size). Deep piano-black lacquer:
  //    almost no texture (a faint orange-peel ripple), its depth carried by
  //    reflections, a soft window glow along the top and a darker body; a
  //    silver bead moulding along top and bottom, read from its reflection
  //    (bright above, dark middle band, bright below).
  // ---------------------------------------------------------------------
  function lacquer(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, bead: 4 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc, peel = Fbm(Math.max(10, Math.round(cw / 6)), Math.max(4, Math.round(ch / 6)), 2, r), glow = Fbm(4, 2, 3, r), B = opt.bead;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      let col;
      const eb = Math.min(py, ch - py);
      if (eb < B) {                                          // silver bead
        const t = eb / B, top = py < ch / 2, ny = top ? py / B : (py - (ch - B)) / B;
        const refl = ny < 0.45 ? lerp(1, 0.35, sstep(0.1, 0.45, ny)) : lerp(0.35, 0.8, sstep(0.55, 0.95, ny));
        const val = (0.3 + 0.7 * refl) * (0.6 + 0.4 * Math.sin(t * Math.PI));
        col = [205 * val, 208 * val, 214 * val];
        if (eb < 0.6) col = col.map(x => x * 0.5);
      } else {
        const iv = (py - B) / (ch - 2 * B);
        let val = 12 + 22 * Math.pow(1 - iv, 3) * (0.6 + 0.4 * glow(u, v)) + (peel(u, v) - 0.5) * 3 + pxNoise(X, Y, seed) * 1.2;
        val += 10 * Math.exp(-Math.pow((u - 0.25) / 0.18, 2)) * Math.pow(1 - iv, 2);   // a window's soft reflection
        col = [val, val * 0.97, val * 0.98];
        if (eb < B + 1) col = col.map(x => x * 0.6);
      }
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 3. GARNET CABOCHON BUTTONS (each button, its own size). A polished
  //    dark garnet in a silver bezel, stretched into a pill. A cabochon is a
  //    dome: light goes in, bounces off the back and comes out on the side
  //    away from the light, so the lower right glows red while the upper
  //    left holds a small white window reflection. Deep wine at the edges.
  // ---------------------------------------------------------------------
  function garnet(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc, m = 1.5, R = ch / 2 - m, bez = 2.4;
    const sdf = (px, py) => { const cx = Math.min(Math.max(px, m + R), cw - m - R); return R - Math.hypot(px - cx, py - ch / 2); };
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc;
      const e = sdf(px, py), a = clamp01(e * sc + 0.5), sA = 0.5 * clamp01((sdf(px - 1, py - 1.6) + 1.5) / 2.5);
      if (a <= 0) { d[i] = 6; d[i + 1] = 2; d[i + 2] = 2; d[i + 3] = 255 * sA; continue; }
      let col;
      if (e < bez) {                                          // silver bezel
        const ny = py / ch, t = e / bez;
        const refl = ny < 0.5 ? lerp(0.95, 0.35, sstep(0.15, 0.55, ny)) : lerp(0.35, 0.8, sstep(0.55, 0.95, ny));
        const val = (0.35 + 0.65 * refl) * (0.6 + 0.4 * Math.sin(t * Math.PI));
        col = [214 * val, 214 * val, 220 * val];
      } else {
        const inner = e - bez, Ri = R - bez;
        const cx = Math.min(Math.max(px, m + R), cw - m - R), nx = (px - cx) / Ri, ny = (py - ch / 2) / Ri;   // dome normal-ish
        const depth = sstep(0, Ri * 0.9, inner);
        // light goes in at the top left and comes back out low on the far side: dark wine above, glowing red below and toward the right
        const glowSide = clamp01(0.5 + ny * 0.55 + nx * 0.15);
        let rr = 46 + 120 * depth * glowSide * glowSide, gg = 5 + 18 * depth * glowSide * glowSide, bb = 14 + 18 * depth * glowSide * glowSide;
        // the window reflection: a thin soft crescent hugging the dome's top edge, over the left part of the stone
        const span = clamp01((px - (m + bez)) / (cw * 0.5));
        const cres = sstep(0.32, 0.08, Math.abs(ny + 0.62)) * sstep(0, 0.08, span) * sstep(1, 0.45, span);
        const win = cres * 0.6;
        if (inner < 1) { rr *= 0.55; gg *= 0.55; bb *= 0.55; }
        col = [rr, gg, bb];
      }
      const oa = a + sA * (1 - a), f = a / oa;
      d[i] = lerp(6, col[0], f); d[i + 1] = lerp(2, col[1], f); d[i + 2] = lerp(2, col[2], f); d[i + 3] = 255 * oa;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 4. CANDLE (status mark, 30 x 32 area). A short ivory candle stub with a
  //    drip down its side. On: a flame (blue at its root, white-yellow core,
  //    orange tip) with a warm halo. Off: a black snuffed wick and a thin
  //    wisp of smoke.
  // ---------------------------------------------------------------------
  function candle(w, h, seed, opt) {
    opt = Object.assign({ scale: 1, on: false }, opt || {});
    const sc = opt.scale, W = Math.round(w * sc), H = Math.round(h * sc), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const r = mulberry32(seed), cx = w / 2, top = h * 0.5, bw = 5, drip = (r() - 0.5) * 6;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, dx = px - cx;
      let col = [0, 0, 0], a = 0;
      if (opt.on) { const rr = Math.hypot(dx, (py - top + 6) * 0.8); if (rr < 14) { a = Math.pow(1 - rr / 14, 2) * 0.5; col = [255, 180, 90]; } }
      const ex = bw - Math.abs(dx), topY = top + Math.abs(dx) * 0.15;               // wax body, slightly cupped top
      const onDrip = Math.abs(dx - drip) < 1.2 && py < top + 7 + Math.abs(drip);
      if ((ex > -0.5 && py > topY && py < h - 1) || (onDrip && py > top)) {
        const ab = clamp01(ex + 0.5) || (onDrip ? 1 : 0);
        const lit = 0.75 + 0.3 * (-dx / bw) + (opt.on ? 0.15 * sstep(top + 8, top, py) : 0);
        const wc = [236 * lit, 226 * lit, 200 * lit];
        col = mix(col, wc, ab); a = a + (1 - a) * ab;
      }
      const wick = Math.abs(dx) < 0.55 && py > top - 3 && py < top + 0.5;
      if (wick) { col = [20, 16, 14]; a = 1; }
      if (opt.on) {                                                                  // the flame
        const fy = (py - (top - 3)) / 9, fx = dx / (2.4 * Math.max(0.15, Math.sin(Math.PI * Math.min(1, Math.max(0, -fy * 0.95 + 0.05)))));
        if (fy < 0.1 && fy > -1 && Math.abs(fx) < 1) {
          const q = 1 - Math.abs(fx), up = -fy;
          let fc = up < 0.15 ? [90, 120, 230] : mix([255, 250, 220], [255, 150, 40], sstep(0.35, 0.95, up));
          const fa = q * (up < 0.15 ? 0.6 : 0.95);
          col = mix(col, fc, fa); a = a + (1 - a) * fa;
        }
      } else {                                                                       // smoke wisp
        const sy = top - 3 - py; if (sy > 0 && sy < 14) { const sxp = cx + Math.sin(sy * 0.5 + seed) * (sy * 0.18); const dd = Math.abs(px - sxp); if (dd < 0.9) { const fa = (1 - dd / 0.9) * (1 - sy / 14) * 0.55; col = mix(col, [170, 170, 175], fa); a = a + (1 - a) * fa; } }
      }
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * a;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  global.TFGoth = { marble, lacquer, garnet, candle, paper: I.laidPaper, leather: I.morocco };
})(window);
