/* Teller's Forge skin textures: "Captain's Cabin" (18th century, tropical pirates).
 * Derived from the Georgian Study (../imperial/imperial.js): same laid paper,
 * deckled edges, wax seals and gold tooling, moved to sea. New here:
 * salt-bleached teak deck planks caulked with black pitch, a painted name
 * board for the header with chipped sea-green paint, a three-strand tarred
 * rope under it, brass buttons gone green with verdigris at the rim, and a
 * salt-stained leather ship's log for the hero card.
 * Uses ../lib/textures.js (TFTex) and ../imperial/imperial.js (TFImp). See SOURCES.md.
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

  // 1. SALT-BLEACHED TEAK DECK (whole screen): the shared plank wood in the
  //    silver-gold of teak left in the sun and salt, with drying cracks; the
  //    gaps between boards read as black pitch caulking.
  function deck(W, H, seed, opt) {
    return T.oakTable(W, H, seed, Object.assign({ light: [178, 156, 120], dark: [96, 80, 58], ringDepth: 0.32, fibre: 0.42, cracks: 0.8, size: 0.7, pitch: 1, gap: 5 }, opt || {}));
  }

  // 2. PAINTED NAME BOARD (header, its own size): teak with sea-green paint
  //    brushed on along the board and worn away in patches (fBm threshold),
  //    a thin pale lip where the paint film is chipped, a soft streak of
  //    brush marks in the paint.
  function nameBoard(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, paint: '#2f5652' }, opt || {});
    const sc = opt.scale, c = deck(W, H, seed, { scale: sc, size: 0.9, cracks: 1.2 }), g = c.getContext('2d'), im = g.getImageData(0, 0, W, H), d = im.data;
    const r = mulberry32(seed + 5), cw = W / sc, ch = H / sc;
    const wear = Fbm(Math.max(4, Math.round(cw / 60)), Math.max(2, Math.round(ch / 30)), 5, r), P = hex(opt.paint);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, u = X / W, v = Y / H, px = X / sc, py = Y / sc;
      const edge = Math.min(px, py, cw - px, ch - py);
      const w = wear(u, v) - (1 - sstep(0, 14, edge)) * 0.12;     // paint goes first at the edges
      const cover = sstep(0.2, 0.225, w);
      if (cover <= 0) continue;
      const brush = pxNoise((X / (3 * sc)) | 0, Y, seed) * 0.08 + pxNoise(X, Y, seed + 1) * 0.04;
      const lip = cover < 0.98 ? 0.18 : 0;                       // chipped film edge catches light
      const k = 1 + brush + lip + (wear(u * 3, v * 3) - 0.5) * 0.12;
      for (let q = 0; q < 3; q++) d[i + q] = lerp(d[i + q], P[q] * k, cover);
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // 3. THREE-STRAND TARRED ROPE (a band under the header, its own size).
  //    Rope is laid from three strands twisted round each other, so along
  //    the rope you see slanted strands one after another. Each strand is
  //    rounded (lit on top, dark in the groove), with its own fibres running
  //    along the strand, and tar darkens it in patches.
  function rope(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, hemp: '#a2865a', tar: '#3d2f1f' }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const ch = H / sc, pitch = ch * 1.7, slant = 1.15, tarN = Fbm(Math.max(3, Math.round(W / sc / 90)), 1, 4, r);
    const Hm = hex(opt.hemp), Tr = hex(opt.tar);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = X / sc, py = Y / sc, yy = py / ch;          // 0..1 across the rope
      const round = Math.sqrt(Math.max(0, 1 - Math.pow(yy * 2 - 1, 2)));         // the whole rope is a cylinder
      const s = (px + py * slant) / (pitch / 3), f = s - Math.floor(s);         // position across one strand
      const bulge = Math.sin(f * Math.PI);                                       // strand is round
      const fib = pxNoise(Math.round((px * 0.6 - py * 0.5) * sc), Math.round((px + py * slant) * sc * 0.35), seed) * 0.22;
      let k = 0.25 + bulge * 0.75 * (0.55 + 0.45 * (1 - yy)) + fib;
      k *= 0.5 + 0.5 * bulge;
      k *= 0.35 + round * 0.75;
      const tar = sstep(0.45, 0.7, tarN(px / (W / sc), 0.5)) * 0.6 + 0.15;
      for (let q = 0; q < 3; q++) d[i + q] = lerp(Hm[q], Tr[q], tar) * k;
      // each twist stands out as its own round bump on both edges of the rope
      const fT = (px / (pitch / 3)) % 1, fB = ((px + ch * slant) / (pitch / 3)) % 1, dip = ch * 0.16;
      const top = dip * (1 - Math.sin(fT * Math.PI)), bot = ch - dip * (1 - Math.sin(fB * Math.PI));
      d[i + 3] = 255 * clamp01(Math.min(py - top, bot - py) * sc + 0.5);
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // 4. VERDIGRIS BRASS BUTTON (each button, its own size): the shared brass
  //    (speckle and short motion blur), with the green-blue copper salts that
  //    sea air grows on it, gathered near the rim and in small blooms
  //    (cellular noise), sparse, never under the lettering (opt.textW).
  function seaBrass(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, green: '#3f9a7e', pale: '#7cc4a6', textW: null }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = T.brass(W, H, seed, { stroke: Math.max(1, Math.round(14 * sc)), strength: 0.22, tarnishAmt: 0.25 }); // the Tavern Table brass (Danny: every flat brass surface)
    const g = c.getContext('2d'), im = g.getImageData(0, 0, W, H), d = im.data, cw = W / sc, ch = H / sc;
    const bloom = Cells(Math.max(4, Math.round(cw / 9)), Math.max(2, Math.round(ch / 9)), 1, r), patch = Fbm(5, 3, 4, r);
    const Gn = hex(opt.green), Pl = hex(opt.pale);
    const tx0 = opt.textW == null ? cw : (cw - opt.textW) / 2 - 4, tx1 = cw - tx0;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = X / sc, py = Y / sc, u = X / W, v = Y / H;
      const rim = Math.min(px, py, cw - px, ch - py);
      const underText = px > tx0 && px < tx1 && py > ch * 0.22 && py < ch * 0.78;
      let a = (1 - sstep(2, 7, rim)) * sstep(0.32, 0.45, patch(u, v));          // along the rim
      const b = bloom(u, v); a = Math.max(a, (1 - sstep(0.07, 0.12, b.f1)) * (b.id > 0.78 ? 1 : 0));
      if (underText) a = 0;
      if (a <= 0.01) continue;
      const tone = 0.85 + pxNoise(X, Y, seed) * 0.3, col = (b.id * 7) % 1 > 0.5 ? Pl : Gn;
      for (let q = 0; q < 3; q++) d[i + q] = lerp(d[i + q], col[q] * tone, a);
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // 5. SALT-STAINED LOG COVER (hero card, its own size): the shared leather
  //    in a sea-worn brown, with pale tide lines where sea water dried on it
  //    (thin bands where a slow noise crosses a few levels), and a single
  //    gold fillet.
  function logCover(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, base: '#4a3020', crease: '#36231a', gold: '#c7a04c' }, opt || {});
    const sc = opt.scale, S = Math.max(W, H), r = mulberry32(seed);
    const lt = T.leather(S, seed, { base: opt.base, crease: opt.crease, cells: Math.max(20, Math.round(S / sc / 9)), emboss: 0.12, spotty: 0.15, bigCrease: 0.1, saturation: 0.75, brightness: 1.1, feather: 1.5 });
    const c = canvas(W, H), g = c.getContext('2d'); g.drawImage(lt, 0, 0);
    const im = g.getImageData(0, 0, W, H), d = im.data, tide = Fbm(3, 3, 4, r), cw = W / sc, ch = H / sc;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, u = X / W * cw / 520, v = Y / H * ch / 520, t = tide(u, v);
      let a = 0;
      a = 1 - sstep(0, 0.005, Math.abs(t - 0.6));
      a = (a * 0.22 + sstep(0.6, 0.72, t) * 0.06) / 3;                   // tide line, and a faint salt bloom inside
      for (let q = 0; q < 3; q++) d[i + q] = lerp(d[i + q], 225, a);
    }
    g.putImageData(im, 0, 0);
    g.save(); g.scale(sc, sc);
    g.strokeStyle = 'rgba(25,4,1,.6)'; g.lineWidth = 1.1; g.strokeRect(8.6, 8.5, cw - 17, ch - 17);
    g.strokeStyle = opt.gold; g.strokeRect(9, 9, cw - 17, ch - 17);
    g.restore();
    return c;
  }

  global.TFCabin = { deck, nameBoard, rope, seaBrass, logCover, chart: I.laidPaper, deckle: I.deckle, waxSeal: I.waxSeal };
})(window);
