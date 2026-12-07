/* Teller's Forge skin textures: "Medieval Hall" (high and late Middle Ages).
 * A great hall or scriptorium: coursed rubble-stone walls, an oak beam
 * bound with forged iron straps, vellum sheets, forged iron buttons, a wool
 * tapestry hero panel and wax seals. Reuses ../lib/textures.js (TFTex) and the
 * Georgian Study's laid paper, deckle and wax seals (../imperial/imperial.js).
 * Every painter takes real screen pixels (W, H) plus opt.scale (devicePixelRatio).
 */
(function (global) {
  'use strict';
  const T = global.TFTex, I = global.TFImp;
  const { mulberry32, Fbm, Cells } = T;
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const sstep = (e0, e1, x) => { const t = clamp01((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const pxNoise = (X, Y, s) => { let n = Math.imul(X, 0x27d4eb2d) ^ Math.imul(Y + 0x9e37, 0x165667b1) ^ s; n ^= n >>> 15; n = Math.imul(n, 0x85ebca6b); n ^= n >>> 13; n = Math.imul(n, 0xc2b2ae35); n ^= n >>> 16; return (n >>> 0) / 4294967296 - 0.5; };
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  // 1. COURSED RUBBLE WALL (whole screen): roughly squared field stones laid
  //    in rough courses with thick lime mortar, as in castle and church walls.
  //    Each stone is a Worley cell, wider than tall; a height map makes it
  //    dome up from the mortar with a rough, split face, lit from the top
  //    left. Per-stone tone (limestone greys and buffs, the odd darker one).
  function rubble(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, stones: ['#a39a88', '#8f8572', '#b0a58c', '#7d776c'], mortar: '#b9ad94' }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc, ST = opt.stones.map(hex), MO = hex(opt.mortar);
    const nx = Math.max(4, Math.round(cw / 95)), ny = Math.max(3, Math.round(ch / 48));
    const cells = Cells(nx, ny, 0.7, r), rough = Fbm(Math.max(8, Math.round(cw / 22)), Math.max(8, Math.round(ch / 22)), 5, r), tone = Fbm(Math.max(3, Math.round(cw / 150)), Math.max(3, Math.round(ch / 150)), 4, r);
    const Hm = new Float32Array(W * H), Id = new Float32Array(W * H);
    const cellW = cw / nx;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = Y * W + X, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const q = cells(u, v), edge = (q.f2 - q.f1) * cellW;                    // distance to the stone's edge, roughly in page px
      const rr = rough(u, v);
      const e = edge - 2.5 + (rr - 0.5) * 3;
      if (e < 0) { Hm[i] = -2 + rr * 1.5; Id[i] = -1; continue; }
      const dome = sstep(0, 10, e);
      Hm[i] = dome * 6 + (rr - 0.5) * 12 * dome; Id[i] = q.id;
    }
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = Y * W + X, o = i * 4, id = Id[i];
      const hx = (Hm[i] - Hm[Y * W + Math.max(0, X - 1)]) * sc, hy = (Hm[i] - Hm[Math.max(0, Y - 1) * W + X]) * sc;
      const lit = clamp01(0.75 + (hx + hy) * 0.5);                            // slopes rising right or down face the top-left light
      let col;
      if (id < 0) col = MO.map(x => x * (0.72 + pxNoise(X, Y, seed) * 0.1));
      else {
        const a = ST[Math.floor(id * ST.length) % ST.length], b = ST[Math.floor(id * 7 * ST.length) % ST.length];
        const t = clamp01(tone((X / sc) / cw, (Y / sc) / ch) * 1.2 - 0.1);
        col = [lerp(a[0], b[0], t * 0.4), lerp(a[1], b[1], t * 0.4), lerp(a[2], b[2], t * 0.4)];
        const k0 = 1 + pxNoise(X, Y, seed + 1) * 0.1; col = col.map(x => x * k0);
      }
      const k = 0.5 + 0.7 * lit;
      d[o] = col[0] * k; d[o + 1] = col[1] * k; d[o + 2] = col[2] * k; d[o + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // 2. OAK BEAM WITH IRON STRAPS (header, its own size): one adzed oak beam
  //    (oakTable opt.oneBoard, dark aged oak) bound every so often by forged
  //    iron straps: blackened bands with hammer marks, a lit top edge and two
  //    domed nail heads each.
  function beam(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, gap: 340 }, opt || {});
    const sc = opt.scale, cw = W / sc, ch = H / sc, r = mulberry32(seed + 5);
    const c = T.oakTable(W, H, seed, { scale: sc, oneBoard: true, light: [112, 82, 54], dark: [52, 36, 22], ringDepth: 0.5, fibre: 0.55, size: 0.8 });
    const g = c.getContext('2d'), im = g.getImageData(0, 0, W, H), d = im.data, dent = Cells(Math.max(4, Math.round(cw / 6)), Math.max(2, Math.round(ch / 6)), 1, r);
    const straps = []; for (let x = opt.gap * (0.6 + r() * 0.3); x < cw - 30; x += opt.gap * (0.85 + r() * 0.3)) straps.push(x);
    const SW = 22;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc;
      // the beam's own arrises
      const e = Math.min(py, ch - py); let k = 1;
      if (e < 3) k *= py < ch / 2 ? 1.2 : 0.6;
      for (const sx of straps) {
        const lx = px - (sx - SW / 2);
        if (lx >= 0 && lx < SW) {
          const q = dent(px / cw, py / ch); let ik = 0.9 + (q.f1 - 0.35) * 0.35 + pxNoise(X, Y, seed) * 0.08;
          if (lx < 1.5) ik *= 1.5; else if (lx > SW - 1.5) ik *= 0.55;
          for (const ny of [ch * 0.28, ch * 0.72]) { const dx = px - sx, dy = py - ny, rr = Math.sqrt(dx * dx + dy * dy); if (rr < 3.6) ik *= 1.25 - (dx + dy) / 3.6 * 0.45; }
          d[i] = 46 * ik; d[i + 1] = 44 * ik; d[i + 2] = 42 * ik; k = -1; break;
        }
        if (lx >= SW && lx < SW + 3) k *= 0.6;                                // shadow cast to the right
      }
      if (k > 0) { d[i] *= k; d[i + 1] *= k; d[i + 2] *= k; }
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // 3. FORGED IRON BUTTON (each button, its own size): a blackened iron plate
  //    beaten flat, with a scatter of hammer dents (Worley cells), a darker
  //    rolled rim, a lit top-left edge and a domed rivet at each end clear of
  //    the words (opt.textW). Lettering is pale tinned iron, in CSS.
  function ironPlate(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc, dent = Cells(Math.max(3, Math.round(cw / 7)), Math.max(2, Math.round(ch / 7)), 1, r), tone = Fbm(3, 2, 3, r);
    const free = opt.textW == null ? 0 : (cw - opt.textW) / 2 - 4, rivets = free >= 10 ? [4 + free * 0.5, cw - 4 - free * 0.5] : [];
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const q = dent(u, v);
      let k = 0.95 + (q.f1 - 0.35) * 0.3 + (tone(u, v) - 0.5) * 0.25 + pxNoise(X, Y, seed) * 0.08;
      const e = Math.min(px, py, cw - px, ch - py);
      if (e < 2.2) { const lit = (py === e && py < ch / 2) || (px === e && px < cw / 2); k *= lit ? 1.45 : 0.55; }
      for (const rx of rivets) { const dx = px - rx, dy = py - ch / 2, rr = Math.sqrt(dx * dx + dy * dy); if (rr < 3.4) k *= 1.3 - (dx + dy) / 3.4 * 0.5; else if (rr < 4.4) k *= 0.6; }
      d[i] = 52 * k; d[i + 1] = 50 * k; d[i + 2] = 48 * k; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // 4. WOOL TAPESTRY PANEL (hero card, its own size): a woven wool hanging.
  //    Tapestry is weft-faced, so the packed weft shows as fine ribs running
  //    along the warp (here vertical), with a fuzzy wool speckle and soft
  //    hatching where the weaver blended two colours. A deep woad blue field
  //    inside a madder red border with an ochre stripe.
  function tapestry(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, field: '#26365a', field2: '#1c2846', border: '#7a2a20', stripe: '#b08a3e' }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc, F = hex(opt.field), F2 = hex(opt.field2), B = hex(opt.border), S = hex(opt.stripe);
    const blend = Fbm(Math.max(3, Math.round(cw / 60)), Math.max(3, Math.round(ch / 60)), 4, r);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, e = Math.min(px, py, cw - px, ch - py);
      let col;
      if (e < 10) col = (e > 3.5 && e < 5.5) ? S : B;
      else { const b = blend(px / cw, py / ch), hatch = ((Math.floor(py / 1.6) + Math.floor(px / 3)) % 2) ? 0.08 : -0.08; col = (b + hatch > 0.55) ? F2 : F; }
      const rib = Math.sin(px * Math.PI * 2 / 2.2) * 0.07;                       // warp ribs, about 2 px apart
      const k = 1 + rib + pxNoise(X, Y, seed) * 0.12 + pxNoise(X >> 1, Y >> 2, seed + 9) * 0.06;
      d[i] = col[0] * k; d[i + 1] = col[1] * k; d[i + 2] = col[2] * k; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  global.TFMed = { rubble, beam, ironPlate, tapestry, paper: I.laidPaper, deckle: I.deckle, waxSeal: I.waxSeal };
})(window);
