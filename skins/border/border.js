/* Teller's Forge skin textures: "Border Town" (Western).
 * Mood only (the classic frontier Westerns); no look, names, lettering or art
 * is copied from them. A sun-baked frontier town on the southwest border in
 * the 1870s: adobe walls of mud plaster over sun-dried bricks, worn
 * whitewash, a sun-bleached false-front sign board with the name painted in
 * red, wanted-poster handbills nailed up with square cut nails, saddle
 * leather buttons with burnished edges, a chalk slate in a pine frame for
 * the hero, and clay poker chips for status.
 * Uses ../lib/textures.js (shared plank wood, Fbm, Cells) and
 * ../trading/trading.js (slate, stencilMask). See SOURCES.md.
 * Every painter takes real screen pixels (W, H) plus opt.scale
 * (devicePixelRatio); light from the top left; nothing repeats.
 */
(function (global) {
  'use strict';
  const T = global.TFTex, TR = global.TFTrade;
  const { mulberry32, Fbm, Cells } = T;
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const sstep = (e0, e1, x) => { const t = clamp01((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const pxNoise = (X, Y, s) => { let n = Math.imul(X, 0x27d4eb2d) ^ Math.imul(Y + 0x9e37, 0x165667b1) ^ s; n ^= n >>> 15; n = Math.imul(n, 0x85ebca6b); n ^= n >>> 13; n = Math.imul(n, 0xc2b2ae35); n ^= n >>> 16; return (n >>> 0) / 4294967296 - 0.5; };
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  const sdRound = (px, py, x0, y0, x1, y1, rad) => {
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, hx = (x1 - x0) / 2 - rad, hy = (y1 - y0) / 2 - rad;
    const qx = Math.abs(px - cx) - hx, qy = Math.abs(py - cy) - hy;
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - rad;
  };

  // ---------------------------------------------------------------------
  // 1. ADOBE WALL (whole screen). Mud plaster laid on by hand: a slow
  //    trowel relief lit from the top left, warm earth colour with paler
  //    and darker patches, chopped straw showing through as short pale
  //    flecks (one screen pixel wide), and fine shrinkage cracks. Most of
  //    it still carries old lime whitewash, worn off in ragged patches and
  //    thinnest low down where rain splashes. In a few places the plaster
  //    has fallen and the sun-dried mud bricks show, with their mud joints;
  //    the broken edge is dark on a hole's upper-left rim and lit on its
  //    lower-right rim (it is a recess).
  // ---------------------------------------------------------------------
  function adobe(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, holes: 0.22 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc;
    const relief = Fbm(Math.max(3, Math.round(cw / 180)), Math.max(3, Math.round(ch / 180)), 5, r);
    const tone = Fbm(Math.max(4, Math.round(cw / 120)), Math.max(4, Math.round(ch / 120)), 4, r);
    const wash = Fbm(Math.max(4, Math.round(cw / 150)), Math.max(4, Math.round(ch / 150)), 5, r);
    const big = Fbm(Math.max(3, Math.round(cw / 260)), Math.max(3, Math.round(ch / 260)), 5, r);
    const crumb = Fbm(Math.max(8, Math.round(cw / 10)), Math.max(8, Math.round(ch / 10)), 2, r);
    const crack = Cells(Math.max(4, Math.round(cw / 70)), Math.max(4, Math.round(ch / 70)), 0.9, r), crackOn = Fbm(Math.max(3, Math.round(cw / 200)), Math.max(3, Math.round(ch / 200)), 3, r);
    const cwarp = Fbm(Math.max(4, Math.round(cw / 60)), Math.max(4, Math.round(ch / 60)), 3, r), cbreak = Fbm(Math.max(8, Math.round(cw / 14)), Math.max(8, Math.round(ch / 14)), 2, r), brush = Fbm(Math.max(8, Math.round(cw / 25)), Math.max(8, Math.round(ch / 25)), 3, r), trowel = Fbm(Math.max(6, Math.round(cw / 50)), Math.max(6, Math.round(ch / 50)), 3, r);
    const hth = 0.8 - opt.holes * 0.5;
    // height map first (plaster relief, recessed where it has fallen), so lighting comes from its slope
    const hgt = new Float32Array(W * H), hole = new Float32Array(W * H);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const k = Y * W + X, u = (X + 0.5) / W, v = (Y + 0.5) / H;
      const hb = sstep(hth - 0.01, hth + 0.03, big(u, v) + (crumb(u, v) - 0.5) * 0.08);
      hole[k] = hb;
      hgt[k] = relief(u, v) * 9 + trowel(u, v) * 2.5 - hb * 6;
    }
    const plaster = [190, 150, 106], straw = [226, 200, 136], lime = [236, 228, 210], mud = [166, 124, 84], joint = [140, 104, 72];
    const BW = 92, BH = 30;                                                   // adobe brick about 18 x 4 in, mud joints
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const k = Y * W + X, i = k * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const X0 = Math.max(0, X - 1), X1 = Math.min(W - 1, X + 1), Y0 = Math.max(0, Y - 1), Y1 = Math.min(H - 1, Y + 1);
      const sx = (hgt[Y * W + X1] - hgt[Y * W + X0]) * sc, sy = (hgt[Y1 * W + X] - hgt[Y0 * W + X]) * sc;
      const lit = clamp01(1 - (sx + sy) * 0.35);                               // slopes facing the top left are lit
      const hb = hole[k];
      let col;
      if (hb > 0.5) {
        // fallen patch: sun-dried mud bricks in running bond, mud joints
        const row = Math.floor(py / BH), off = (row % 2) * BW / 2, bx = ((px + off) % BW + BW) % BW, by = py - row * BH;
        const jn = Math.min(bx, BW - bx, by, BH - by);
        const id = pxNoise(Math.floor((px + off) / BW), row, seed + 31);
        col = mix(mud, [168, 122, 82], id + 0.5).map(q => q * (0.92 + (tone(u, v) - 0.5) * 0.3));
        if (jn < 3 + (crumb(u, v) - 0.5) * 3) col = joint.map(q => q * (0.85 + (tone(u + 0.5, v) - 0.5) * 0.2)); else if (jn < 5.5) col = col.map(q => q * (by < BH / 2 && jn === by || bx < BW / 2 && jn === bx ? 1.1 : 0.85));
        if (pxNoise(X, Y, seed + 5) > 0.47) col = mix(col, straw, 0.5);
        col = col.map(q => q * 0.86);
      } else {
        col = plaster.map(q => q * (0.9 + (tone(u, v) - 0.5) * 0.35));
        // chopped straw: short pale flecks, one screen pixel wide
        if (pxNoise(X >> 2, Y, seed + 7) > 0.493 || pxNoise(X, Y >> 2, seed + 8) > 0.493) col = mix(col, straw, 0.55);
        // lime whitewash: worn off in ragged patches, thinner low down
        // a thin brushed coat: chalky where it holds, flaking off at crisp crumbly edges (no soft clouds)
        const wv = wash(u, v) + (crumb(u, v) - 0.5) * 0.22 + pxNoise(X >> 1, Y >> 1, seed + 12) * 0.03 - sstep(0.55, 1, v) * 0.22;
        const wa = sstep(0.37, 0.4, wv) * (0.62 + (brush(u, v) - 0.5) * 0.3);
        col = mix(col, lime, wa);
        // shrinkage cracks, fine, only in some areas
        // hairline shrinkage cracks: warped cell borders, broken into short runs, only in some areas
        const cc = crack(u + (cwarp(u, v) - 0.5) * 0.03, v + (cwarp(v + 0.3, u) - 0.5) * 0.03), cw2 = (cc.f2 - cc.f1) * 70 * sc;
        if (crackOn(u, v) > 0.6 && cbreak(u, v) > 0.5 && cw2 < 0.9) col = col.map(q => q * (0.6 + 0.4 * cw2 / 0.9));
        // the edge of a fallen patch: crumbled, dark where the rim faces down-right into the hole
        if (hb > 0.05) col = col.map(q => q * (1 - hb * 0.35));
      }
      col = col.map(q => q * (0.72 + 0.48 * lit) + pxNoise(X, Y, seed) * 5);
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 2. FALSE-FRONT SIGN BOARD (header, its own size). One long pine board,
  //    sun-bleached to silver grey with the grain standing up, a moulded
  //    edge (lit top and left, dark bottom and right). The town's name is
  //    painted on in red in the page's CSS, worn with TFTrade.stencilMask.
  // ---------------------------------------------------------------------
  function falseFront(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, cw = W / sc, ch = H / sc;
    const c = T.oakTable(W, H, seed, { scale: sc, oneBoard: true, light: [170, 156, 136], dark: [92, 82, 70], ringDepth: 0.55, fibre: 0.6, size: 0.8 });
    const g = c.getContext('2d'), im = g.getImageData(0, 0, W, H), d = im.data;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc;
      const top = py, bot = ch - py, lef = px, rig = cw - px, e = Math.min(top, bot, lef, rig);
      let k = 0.95;
      if (e < 4) { const t = 1 - e / 4; k *= (e === top || e === lef) ? 1 + t * 0.3 : 1 - t * 0.55; }
      d[i] *= k; d[i + 1] *= k; d[i + 2] *= k;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 3. HANDBILL (each page, its own size). Cheap machine-made wove paper,
  //    yellowed and darker toward its edges from sun and dust, a fine
  //    fibre speckle, brown foxing spots, one soft fold across it, edges
  //    slightly ragged. Nailed up with a square cut nail at each top corner,
  //    a little rust bled into the paper round each nail.
  // ---------------------------------------------------------------------
  function handbill(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc;
    const tone = Fbm(4, 4, 5, r), edgeN = Fbm(Math.max(8, Math.round(cw / 6)), Math.max(8, Math.round(ch / 6)), 3, r), fox = Fbm(Math.max(10, Math.round(cw / 9)), Math.max(10, Math.round(ch / 9)), 2, r), foxOn = Fbm(3, 3, 3, r);
    const fold = ch * (0.35 + r() * 0.3), foldTilt = (r() - 0.5) * 0.02;
    const nails = [[16 + r() * 6, 14 + r() * 4], [cw - 16 - r() * 6, 14 + r() * 4]].map(n => n.concat(r() * 0.6 - 0.3));
    const paper = [232, 218, 184];
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const e = Math.min(px, py, cw - px, ch - py), rag = 1.2 + (edgeN(u, v) - 0.5) * 3;
      const a = clamp01((e - rag) * sc + 0.5);
      if (a <= 0) { d[i + 3] = 0; continue; }
      let col = paper.map(q => q * (0.94 + (tone(u, v) - 0.5) * 0.12) + pxNoise(X, Y, seed) * 7);
      col = mix(col, [176, 142, 92], (1 - sstep(0, 34, e)) * 0.45 + (tone(u + 0.3, v) - 0.5) * 0.15);  // sun and dust at the edges
      const fx = fox(u, v), fo = sstep(0.55, 0.7, foxOn(u, v)); if (fo > 0 && fx > 0.72) col = mix(col, [170, 118, 70], sstep(0.72, 0.8, fx) * 0.3 * fo);  // small brown foxing specks, in drifts
      // one soft fold: lit on its upper side, shaded below
      const fd = py - fold - (px - cw / 2) * foldTilt;
      if (Math.abs(fd) < 3) col = col.map(q => q * (fd < 0 ? 1 + 0.05 * (1 + fd / 3) : 1 - 0.1 * (1 - fd / 3)));
      for (const [nx, ny, rot] of nails) {
        const dx = px - nx, dy = py - ny, rr = Math.hypot(dx, dy);
        col = mix(col, [140, 76, 34], Math.exp(-(rr * rr) / 60) * 0.55 * (dy > 0 ? 1 : 0.7));         // rust bled into the paper
        // square cut-nail head: rotated square, hammered, lit top left
        const cs = Math.cos(rot), sn = Math.sin(rot), qx = dx * cs + dy * sn, qy = -dx * sn + dy * cs, hd = Math.max(Math.abs(qx), Math.abs(qy));
        if (hd < 4.2) { const l = clamp01(0.5 - (qx + qy) / 8); col = mix([46, 36, 30], [128, 112, 100], l).map(q => q + pxNoise(X, Y, seed + 3) * 12); }
        else { const sd2 = Math.max(Math.abs(qx - 1.2), Math.abs(qy - 1.8)); if (sd2 < 5.5) col = col.map(q => q * 0.75); }
      }
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * a;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 4. SADDLE LEATHER STRIP (each button, its own size), Danny's idea: a
  //    flat strip of vegetable-tanned leather cut from the hide with a
  //    knife, not a raised button. Each edge is near straight but not
  //    quite: it leans a little, wanders slowly, and has a faint chatter
  //    from the blade, and no two edges match. The strip lies flat, so
  //    there is no dome or bevel: the raw cut edge shows as a thin pale
  //    fibrous line (the flesh side lighter than the grain), with a soft
  //    shadow where the strip's thickness lifts it off the paper. Warm tan,
  //    darker where hands rub the middle, a fine soft grain.
  // ---------------------------------------------------------------------
  function saddle(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, base: [168, 112, 62] }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc, m = 3, tone = Fbm(4, 2, 4, r), grain = Cells(Math.max(8, Math.round(cw / 2.6)), Math.max(4, Math.round(ch / 2.6)), 0.9, r);
    const base = opt.base.map(q => q * (0.94 + r() * 0.12));
    // one knife cut per side: a slight lean, a slow wander, a faint chatter
    const cut = (len, amp) => { const lean = (r() - 0.5) * 1.6, ph = r() * 6.3, f = 1 + r() * 1.5, ph2 = r() * 6.3; return t => lean * (t / len - 0.5) + Math.sin(t / len * f * 3.14 + ph) * amp + Math.sin(t * 0.9 + ph2) * 0.12 + Math.sin(t * 2.3 + ph) * 0.06; };
    const cT = cut(cw, 0.5), cB = cut(cw, 0.5), cL = cut(ch, 0.35), cR = cut(ch, 0.35);
    const inside = (px, py) => Math.min(px - (m + cL(py)), (cw - m + cR(py)) - px, py - (m - 1 + cT(px)), (ch - m - 1 + cB(px)) - py);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const e = inside(px, py), a = clamp01(e * sc + 0.5);
      const shA = 0.42 * clamp01((inside(px - 0.8, py - 1.4) + 1.6) / 2.2);
      if (a <= 0) { d[i] = 22; d[i + 1] = 13; d[i + 2] = 6; d[i + 3] = 255 * shA; continue; }
      const cxn = (u - 0.5) * 2, cyn = (v - 0.5) * 2, hand = Math.exp(-(cxn * cxn * 1.3 + cyn * cyn * 1.6));
      let col = base.map(q => q * (0.92 + (tone(u, v) - 0.5) * 0.25) * (1 - hand * 0.1));
      const gr = grain(u, v), pit = sstep(0.0, 0.12, gr.f2 - gr.f1);
      col = col.map(q => q * (0.965 + 0.035 * pit) + pxNoise(X, Y, seed) * 3);
      // raw knife-cut edge: a thin pale, fibrous line, a touch brighter where it faces the light
      if (e < 1.3) { const litSide = px - (m + cL(py)) === e || py - (m - 1 + cT(px)) === e; col = mix(col, [214, 170, 120].map(q => q * (litSide ? 1.04 : 0.9) + pxNoise(X, Y, seed + 4) * 16), 0.6 * (1 - e / 1.3)); }
      const oa = a + shA * (1 - a), f = a / oa;
      d[i] = lerp(22, col[0], f); d[i + 1] = lerp(13, col[1], f); d[i + 2] = lerp(6, col[2], f); d[i + 3] = 255 * oa;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 5. CHALK SLATE (hero card, its own size). A school-style writing slate
  //    (TFTrade.slate) in a plain pine frame with rounded corners, the slate
  //    clouded by old chalk wiped off with a sleeve: pale smears, ghosts of
  //    earlier writing as faint short strokes.
  // ---------------------------------------------------------------------
  function chalkSlate(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, fr: 13 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc, fr = opt.fr;
    const c = canvas(W, H), g = c.getContext('2d');
    const wood = T.oakTable(W, H, seed + 4, { scale: sc, oneBoard: true, light: [196, 160, 112], dark: [140, 104, 64], ringDepth: 0.4, fibre: 0.4, size: 0.6 });
    const sl = TR.slate(W, H, seed, { scale: sc, base: '#373d42', dark: '#262b30', rust: '#3e3a36' });
    const wd = wood.getContext('2d').getImageData(0, 0, W, H).data, sd2 = sl.getContext('2d').getImageData(0, 0, W, H).data;
    const im = g.createImageData(W, H), d = im.data, smear = Fbm(3, 3, 4, r), wipe = Fbm(Math.max(4, Math.round(cw / 30)), 3, 3, r);
    const sd = (px, py) => sdRound(px, py, 0, 0, cw, ch, 9);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const e = -sd(px, py), a = clamp01(e * sc + 0.5);
      if (a <= 0) { d[i + 3] = 0; continue; }
      const inner = Math.min(px, py, cw - px, ch - py) - fr;
      let col;
      if (inner < 0) {
        // pine frame, its rounded outer edge lit top-left; mitred look from which side is nearer
        col = [wd[i], wd[i + 1], wd[i + 2]];
        if (e < 3) { const hx = -sd(px + 0.5, py) + sd(px - 0.5, py), hy = -sd(px, py + 0.5) + sd(px, py - 0.5); col = col.map(q => q * (1 + (hx + hy) * 0.5 * (1 - e / 3))); }   // top-left rim lit: reads raised
        if (inner > -2.5) { const upperLeft = Math.min(px, py) < Math.min(cw - px, ch - py); col = col.map(q => q * (upperLeft ? 0.62 : 1.15)); }  // the frame's inner lip
      } else {
        col = [sd2[i], sd2[i + 1], sd2[i + 2]];
        const sm = sstep(0.45, 0.8, smear(u, v)) * 0.16 + sstep(0.55, 0.8, wipe(u, v)) * 0.08;
        col = mix(col, [168, 172, 172], sm);
        if (inner < 4) col = col.map(q => q * (0.55 + 0.45 * inner / 4));    // the frame's shadow on the slate
      }
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * a;
    }
    g.putImageData(im, 0, 0);
    // ghosts of earlier writing: short faint chalk strokes that were wiped
    g.save(); g.beginPath(); g.rect((fr + 3) * sc, (fr + 3) * sc, W - (fr + 3) * 2 * sc, H - (fr + 3) * 2 * sc); g.clip();
    for (let k = 0; k < Math.round(cw * ch / 900); k++) {
      const x = fr + r() * (cw - 2 * fr), y = fr + r() * (ch - 2 * fr), len = 4 + r() * 14, ang = (r() - 0.5) * 2.4;
      g.strokeStyle = `rgba(220,224,224,${0.04 + r() * 0.05})`; g.lineWidth = (1 + r() * 1.5) * sc; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x * sc, y * sc); g.lineTo((x + Math.cos(ang) * len) * sc, (y + Math.sin(ang) * len) * sc); g.stroke();
    }
    g.restore();
    return c;
  }

  // ---------------------------------------------------------------------
  // 6. CLAY POKER CHIP (status marks, 30 x 32). Seen from above: a clay
  //    chip with six pale edge inserts, a fine ring moulded near the rim,
  //    worn and a little grubby, lit from the top left with a soft shadow.
  //    On = a red chip; Off = a dark chip.
  // ---------------------------------------------------------------------
  function chip(w, h, seed, opt) {
    opt = Object.assign({ scale: 1, on: false }, opt || {});
    const sc = opt.scale, W = Math.round(w * sc), H = Math.round(h * sc), r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cx = w / 2 - 0.5, cy = h / 2 - 0.8, R = 11, rot = r() * Math.PI;
    const body = opt.on ? [176, 40, 34] : [40, 36, 34], ins = opt.on ? [232, 222, 200] : [150, 140, 126];
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, dx = (X + 0.5) / sc - cx, dy = (Y + 0.5) / sc - cy, rr = Math.hypot(dx, dy);
      const sh = 0.5 * clamp01((R + 2 - Math.hypot(dx - 1, dy - 1.6)) / 3);
      if (rr > R + 0.5) { d[i] = 10; d[i + 1] = 6; d[i + 2] = 4; d[i + 3] = 255 * sh; continue; }
      const a = clamp01((R - rr) * sc + 0.5);
      let col = body;
      const ang = Math.atan2(dy, dx) - rot, seg = ((ang / (Math.PI / 3)) % 1 + 1) % 1;
      if (rr > R * 0.68 && seg < 0.32) col = ins;                              // edge inserts
      if (Math.abs(rr - R * 0.62) < 0.45) col = col.map(q => q * 0.8);          // moulded ring
      const lit = clamp01(0.5 - (dx + dy) / (R * 3));
      col = col.map(q => q * (0.8 + lit * 0.5) + pxNoise(X, Y, seed) * 8);
      if (rr > R - 1.2) col = col.map(q => q * (dx + dy < 0 ? 1.15 : 0.7));
      const oa = a + sh * (1 - a), f = a / oa;
      d[i] = lerp(10, col[0], f); d[i + 1] = lerp(6, col[1], f); d[i + 2] = lerp(4, col[2], f); d[i + 3] = 255 * oa;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  global.TFBorder = { adobe, falseFront, handbill, saddle, chalkSlate, chip, stencilMask: TR.stencilMask };
})(window);
