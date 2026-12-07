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
  // 1. BLACK MARBLE WALL (whole screen). Danny: smooth sine veins read as
  //    CG lightning. Real Nero Marquina veins are healed fractures: a network
  //    of cracks filled with white calcite, sharp-edged, varying in width,
  //    branching and meeting at angles, broken off, and gathered in bands
  //    that cross the slab, with bare black stone between. So the veins here
  //    are cell borders (Worley F2 - F1, Book of Shaders ch. 12) of a
  //    stretched, domain-warped cell field (Inigo Quilez, domain warping),
  //    drawn with a hard one-pixel edge and no glow: a coarse field for the
  //    main fractures (0.5 to 3.5 px wide), a fine one for hairlines, both
  //    only inside wandering bands. Slabs in half bond, each cut from a
  //    different part of the block (own angle and offset), hairline joints.
  // ---------------------------------------------------------------------
  function marble(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, slabW: 620, slabH: 420 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc, span = Math.max(cw, ch) * 2.2;
    const CP = 150, cp = 34;                                                     // cell sizes in page px: main fractures, hairlines
    const big = T.Cells(Math.ceil(span / CP), Math.ceil(span / CP), 0.9, r), fine = T.Cells(Math.ceil(span / cp), Math.ceil(span / cp), 1, r);
    const wx = Fbm(Math.max(4, Math.round(span / 300)), Math.max(4, Math.round(span / 300)), 4, r), wy = Fbm(Math.max(4, Math.round(span / 300)), Math.max(4, Math.round(span / 300)), 4, r);
    const band = Fbm(Math.max(4, Math.round(span / 500)), Math.max(4, Math.round(span / 500)), 4, r), width = Fbm(Math.max(6, Math.round(span / 120)), Math.max(6, Math.round(span / 120)), 3, r);
    const rx = Fbm(Math.max(8, Math.round(span / 50)), Math.max(8, Math.round(span / 50)), 3, r), ry = Fbm(Math.max(8, Math.round(span / 50)), Math.max(8, Math.round(span / 50)), 3, r);   // small wander: no straight cell edges
    const cloud = Fbm(Math.max(4, Math.round(cw / 200)), Math.max(4, Math.round(ch / 200)), 5, r);
    const slabs = new Map(), slab = (ix, iy) => { const k = ix * 1000 + iy; if (!slabs.has(k)) { const q = mulberry32(seed * 31 + k * 7 + 3); slabs.set(k, { a: 0.5 + (q() - 0.5) * 0.9, ox: q() * span * 0.3, oy: q() * span * 0.3, tone: (q() - 0.5) * 0.08, rx: (q() - 0.5) * 26, ry: (q() - 0.5) * 18, rk: 0.8 + q() * 0.4 }); } return slabs.get(k); };
    // polished: the room is mirrored softly in the stone (Danny). One window, blurred, and a broad glare; each slab sits at a hair's
    // different tilt, so the reflection jumps a little at every joint, as on real laid stone. Veins stay on top: the reflection is in the polish.
    const win = { x: cw * (0.22 + r() * 0.2), y: ch * (0.12 + r() * 0.12), w: 240 + r() * 80, h: 330 + r() * 90 }, soft = 26;
    const windowRefl = (x, y) => {
      const ex = Math.min(x - (win.x - win.w / 2), win.x + win.w / 2 - x), ey = Math.min(y - (win.y - win.h / 2), win.y + win.h / 2 - y);
      let a = sstep(-soft, soft, Math.min(ex, ey));
      const bar = Math.min(Math.abs(x - win.x), Math.abs(y - (win.y - win.h * 0.12)));            // the window's cross bars
      a *= 0.55 + 0.45 * sstep(4, 20, bar);
      return a;
    };
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc;
      const row = Math.floor(py / opt.slabH), off = (row % 2) * opt.slabW * 0.5, ix = Math.floor((px + off) / opt.slabW);
      const sl = slab(ix, row), lx = (px + off) - ix * opt.slabW, ly = py - row * opt.slabH;
      // stone coordinates: rotate to the slab's vein direction, stretch along it, warp
      const ca = Math.cos(sl.a), sa = Math.sin(sl.a);
      let qx = (lx * ca + ly * sa) * 0.45 + sl.ox, qy = (-lx * sa + ly * ca) + sl.oy;
      const nu = qx / span, nv = qy / span;
      qx += (wx(nu, nv) - 0.5) * 110 + (rx(nu, nv) - 0.5) * 22; qy += (wy(nu, nv) - 0.5) * 110 + (ry(nu, nv) - 0.5) * 22;
      const u = qx / span, v = qy / span;
      const inBand = sstep(0.4, 0.56, band(u * 1.3, v * 1.3));                  // fractures gather in bands
      const B = big(u, v), eB = (B.f2 - B.f1) * 0.5 * CP;                        // ~px to the nearest main fracture
      const wMain = (0.6 + 4 * Math.pow(width(u * 2, v * 2), 2)) * inBand * (B.id > 0.2 ? 1 : 0.3);   // width wanders; some segments nearly vanish
      const aMain = clamp01((wMain - eB) * sc + 0.5);
      const F = fine(u, v), eF = (F.f2 - F.f1) * 0.5 * cp;
      const aFine = clamp01((0.42 * sstep(0.56, 0.66, band(u * 2.1 + 3, v * 2.1)) - eF) * sc + 0.5) * 0.4 * (F.id > 0.6 ? 1 : 0);
      let base = 17 + 9 * cloud(px / cw * 2.5, py / ch * 2.5) + pxNoise(X, Y, seed) * 2.5;
      let col = [base, base, base * 1.03];
      const vc = 168 + 40 * width(u * 5 + 1, v * 5) + pxNoise(X, Y, seed + 2) * 14;   // calcite: not one flat white
      col = mix(col, [vc * 0.62, vc * 0.62, vc * 0.6], aFine);
      col = mix(col, [vc, vc * 0.985, vc * 0.95], aMain);
      const rpx = px + sl.rx, rpy = py + sl.ry;
      const glare = Math.exp(-Math.pow((rpx / cw * 0.6 + rpy / ch * 0.4 - 0.35) / 0.28, 2));      // broad soft glare across the room
      const refl = (windowRefl(rpx, rpy) * 68 + glare * 24) * sl.rk;          // doubled (Danny: stronger)
      col = [col[0] + refl * 0.92 * (1 - aMain * 0.7), col[1] + refl * 0.95 * (1 - aMain * 0.7), col[2] + refl * (1 - aMain * 0.7)];
      let k = 1 + sl.tone;
      if (Math.min(lx, ly) < 0.7 || Math.min(opt.slabW - lx, opt.slabH - ly) < 0.5) k *= 0.45;   // hairline joint
      else if (Math.min(lx, ly) < 1.6) k *= 1.12;                                                // polished arris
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
