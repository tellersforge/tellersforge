/* Teller's Forge skin: "Scribe's Hall" (ancient Egypt, New Kingdom).
 * A scribe's hall in a temple workshop at Thebes: a wall of fine white
 * limestone blocks with painted bands (a block border near the top, a dado
 * of coloured stripes below), a cavetto (gorge) cornice over a plain stone
 * band for the header, papyrus pages (the same painter as Roman Villa),
 * glazed faience tiles for buttons, an ebony panel with an ivory inlay for
 * the hero, and carnelian beads for status.
 * Uses ../lib/textures.js and ../roman/roman.js. See SOURCES.md.
 * Every painter takes real screen pixels (W, H) plus opt.scale
 * (devicePixelRatio); light from the top left; nothing repeats.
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
  const sdRound = (px, py, w, h, rr) => { const qx = Math.abs(px - w / 2) - (w / 2 - rr), qy = Math.abs(py - h / 2) - (h / 2 - rr); return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - rr; };

  // Egyptian painters' colours (mineral pigments)
  const P = { blue: [38, 92, 150], green: [64, 130, 96], red: [164, 58, 34], yellow: [212, 160, 58], white: [234, 226, 206], black: [30, 26, 22] };
  // block border: rectangles of colour, each pair parted by a white bar
  const BLOCKS = [P.blue, P.red, P.green, P.yellow, P.red, P.blue, P.yellow, P.green];

  // ---------------------------------------------------------------------
  // 1. LIMESTONE WALL (whole screen). Large dressed blocks of fine white
  //    limestone in courses, each block its own length and tone, with hair
  //    joints and softly worn arrises. Relief from a height map, lit from
  //    the top left (a block's upper-left arris is bright, so it reads
  //    raised). A painted block border runs along the top, and a dado of
  //    coloured stripes runs low on the wall; the paint lies in a thin
  //    wash, faded and lost in places to the bare stone.
  // ---------------------------------------------------------------------
  function limestone(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const tone = Fbm(Math.max(4, Math.round(cw / 70)), Math.max(4, Math.round(ch / 70)), 5, r), grain = Fbm(Math.max(20, Math.round(cw / 6)), Math.max(20, Math.round(ch / 6)), 3, r);
    const wear = Fbm(Math.max(6, Math.round(cw / 30)), Math.max(6, Math.round(ch / 30)), 4, r), loss = Fbm(Math.max(6, Math.round(cw / 50)), Math.max(6, Math.round(ch / 50)), 5, r);
    // courses and blocks
    const courses = []; let y = -r() * 30; while (y < ch + 80) { const h = 58 + r() * 46; courses.push({ y, h, blocks: [] }); y += h; }
    // vertical joints are often oblique in Egyptian masonry: each joint has its own lean
    for (const co of courses) { let x = -r() * 160; while (x < cw + 10) { const w = 130 + r() * 170; co.blocks.push({ x, w, lean: (r() - 0.5) * (r() < 0.5 ? 0.5 : 0.08), t: 0.9 + r() * 0.14, hue: r() }); x += w; } }
    const bandTop = 118 + r() * 10, bandH = 22, dadoY = ch * (0.86 + r() * 0.03);
    // height map at page px resolution x sc (screen px)
    const hm = new Float32Array(W * H), blk = new Int32Array(W * H);
    for (let Y = 0; Y < H; Y++) {
      const py = (Y + 0.5) / sc; let ci = 0; while (ci < courses.length - 1 && py >= courses[ci + 1].y) ci++;
      const co = courses[ci], ly = py - co.y;
      for (let X = 0; X < W; X++) {
        const px = (X + 0.5) / sc, jx = (bb, yy) => bb.x + bb.lean * (yy - co.h / 2);
        let bi = 0; while (bi < co.blocks.length - 1 && px >= jx(co.blocks[bi + 1], ly)) bi++;
        const b = co.blocks[bi], nb = co.blocks[bi + 1], lx = px - jx(b, ly), rx = nb ? jx(nb, ly) - px : 999;
        const e = Math.min(lx, rx, ly, co.h - ly), u = px / cw, v = py / ch;
        const arris = 1.5 + wear(u, v) * 3;                                   // worn edge, wider in places
        let h = 0.72 + 0.28 * Math.sqrt(clamp01((e - 0.3) / arris));         // hair joint, barely sunk: no outline
        h += (grain(u, v) - 0.5) * 0.06 + pxNoise(X >> 1, Y >> 1, seed + 3) * 0.03;
        hm[Y * W + X] = h; blk[Y * W + X] = ci * 97 + bi;
      }
    }
    const blocksFlat = []; courses.forEach((co, ci) => co.blocks.forEach((b, bi) => { blocksFlat[ci * 97 + bi] = b; }));
    const k = Math.max(1, Math.round(sc));
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, j = Y * W + X, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const b = blocksFlat[blk[j]];
      let col = [222, 210, 186].map((q, n) => q * b.t * (0.95 + (tone(u, v) - 0.5) * 0.18) + (n === 2 ? -6 : 4) * b.hue);
      col = col.map(q => q * (0.97 + (grain(u, v) - 0.5) * 0.08) + pxNoise(X, Y, seed) * 3);
      // painted bands: thin wash, faded, lost where the stone surface flaked
      let paint = null;
      if (py >= bandTop && py < bandTop + bandH) {
        const ly = py - bandTop;
        if (ly < 2 || ly > bandH - 2) paint = P.black;
        else { const cell = 13, n = Math.floor((px + 3) / cell), lx = (px + 3) - n * cell; paint = lx < 3 ? P.white : BLOCKS[((n % 8) + 8) % 8]; }
      } else if (py > dadoY) {
        const ly = py - dadoY;
        paint = ly < 3 ? P.black : ly < 9 ? P.yellow : ly < 11 ? P.black : ly < 19 ? P.red : ly < 21 ? P.black : ly < 29 ? P.yellow : P.black;
        if (ly >= 29) paint = mix(P.black, P.red, 0.18);
      }
      if (paint) {
        const lost = sstep(0.66, 0.7, loss(u, v) + (wear(u, v) - 0.5) * 0.15);
        const amt = (0.78 - sstep(0.45, 0.8, wear(u, v)) * 0.3) * (1 - lost);
        col = mix(col, paint.map(q => q * (0.95 + (grain(u, v) - 0.5) * 0.2)), amt);
      }
      // relief: light from the top left
      const h0 = hm[j], hA = hm[Math.max(0, Y - k) * W + Math.max(0, X - k)], hB = hm[Math.min(H - 1, Y + k) * W + Math.min(W - 1, X + k)];
      const lit = (hB - hA) * 0.9;                                            // >0 on upper-left facing slopes: bright (raised)
      col = col.map(q => q * (0.8 + 0.2 * h0) * (1 + Math.max(-0.2, Math.min(0.22, lit))));
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 2. GORGE CORNICE (header, its own size). The Egyptian cavetto cornice:
  //    a flat fillet on top, a deep cove that flares outward, painted with
  //    upright leaf-stripes of blue, green and red parted by thin yellow
  //    bars, then a torus roll bound with a painted spiral band, and under
  //    it a plain band of limestone that carries the title. The upper cove
  //    faces down and sits in shadow; the lower cove and the top of the
  //    roll face the light.
  // ---------------------------------------------------------------------
  function gorge(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const tone = Fbm(Math.max(4, Math.round(cw / 70)), 3, 4, r), grain = Fbm(Math.max(20, Math.round(cw / 6)), Math.max(6, Math.round(ch / 6)), 3, r), wear = Fbm(Math.max(6, Math.round(cw / 30)), 4, 4, r);
    const fil = 5, cove = 26, torus = 9, base = fil + cove + torus;
    const stripeCols = [P.blue, P.green, P.red, P.green];
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      let col = [224, 212, 188].map(q => q * (0.95 + (tone(u, v) - 0.5) * 0.1) * (0.97 + (grain(u, v) - 0.5) * 0.08) + pxNoise(X, Y, seed) * 3);
      let k = 1, paint = null;
      if (py < fil) { k = 1.08; }
      else if (py < fil + cove) {
        const t = (py - fil) / cove;                                          // 0 at top (faces down) .. 1 at foot (faces out and up)
        k = 0.62 + 0.5 * t * t;
        // leaf-stripes: each tongue rounds off at the top, narrowing to the yellow bar
        const cell = 11, n = Math.floor(px / cell), lx = px - n * cell;
        if (lx < 2) paint = P.yellow;
        else { const half = (cell - 2) / 2, dx = Math.abs(lx - 2 - half), top = 4 + dx * dx / half * 0.6; paint = (py - fil) < top ? P.white : stripeCols[((n % 4) + 4) % 4]; }
      } else if (py < base) {
        const t = (py - fil - cove) / torus, a = (t - 0.5) * Math.PI;         // roll: lit on top, dark below (raised)
        k = 0.85 - Math.sin(a) * 0.32;
        paint = Math.floor((px + (py - fil - cove) * 1.4) / 6) % 2 === 0 ? P.red : P.white;   // spiral binding
        if (Math.floor((px + (py - fil - cove) * 1.4) / 6) % 4 === 1) paint = P.blue;
      } else if (py < base + 2) k = 0.66;                                     // shadow under the roll
      else { k = 0.98 - sstep(ch - 6, ch, py) * 0.2; }
      if (paint) col = mix(col, paint, 0.82 - sstep(0.5, 0.85, wear(u, v)) * 0.35);
      col = col.map(q => q * k);
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 3. FAIENCE TILE (each button, its own size). Glazed quartz paste in the
  //    Egyptian blue-green: glossy, the glaze pooling deeper where it is
  //    thick and thinning paler at the edges, a hand-painted black line just
  //    inside the edge, a soft gloss band near the top, fine crazing, and a
  //    few tiny glaze chips near the rim showing the white body (never under
  //    the text). The tile is raised: lit on top, dark below.
  // ---------------------------------------------------------------------
  function faience(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, textW: 60 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const tone = Fbm(Math.max(3, Math.round(cw / 30)), 3, 4, r), line = Fbm(Math.max(6, Math.round(cw / 6)), 4, 2, r), craze = T.Cells(Math.max(4, Math.round(cw / 14)), Math.max(2, Math.round(ch / 14)), 0.9, r);
    const m = 3, rr = 5, tw = opt.textW;
    const chips = []; for (let n = 0; n < 1 + Math.floor(r() * 3); n++) { const side = r(); chips.push(side < 0.5 ? { x: m + 3 + r() * (cw - 2 * m - 6), y: side < 0.25 ? m + 1.2 : ch - m - 1.2, s: 0.8 + r() * 1.2 } : { x: side < 0.75 ? m + 1.2 : cw - m - 1.2, y: m + 3 + r() * (ch - 2 * m - 6), s: 0.8 + r() * 1.2 }); }
    const glaze = [30, 140, 150], deep = [16, 84, 112], thin = [150, 196, 176];
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const sd = sdRound(px - m, py - m, cw - 2 * m, ch - 2 * m, rr), e = -sd;
      if (sd > 0) { const sh = 0.5 * clamp01((rr + 2 - sdRound(px - m - 1, py - m - 2, cw - 2 * m, ch - 2 * m, rr) - rr) / 3.5); d[i] = 8; d[i + 1] = 10; d[i + 2] = 10; d[i + 3] = 255 * sh; continue; }
      const a = clamp01(e * sc + 0.5);
      let col = mix(glaze, deep, clamp01((tone(u, v) - 0.35) * 1.2));
      col = mix(col, thin, (1 - sstep(0, 3, e)) * 0.55);                     // glaze thins at the edge
      // hand-painted manganese line
      const lw = 1.2 + (line(u, v) - 0.5) * 1.1, lc = 5.2 + (line(v, u) - 0.5) * 0.8;
      if (Math.abs(e - lc) < lw) col = mix(col, P.black, clamp01((lw - Math.abs(e - lc)) * sc) * 0.88);
      // crazing (fine, faint)
      const cc = craze(u, v), cr = (cc.f2 - cc.f1) * 14 * sc; if (cr < 0.7) col = col.map(q => q * (0.9 + 0.1 * cr / 0.7));
      // raised edge: bright facing top-left, dark facing bottom-right
      const gx = sdRound(px - m + 0.5, py - m, cw - 2 * m, ch - 2 * m, rr) - sdRound(px - m - 0.5, py - m, cw - 2 * m, ch - 2 * m, rr);
      const gy = sdRound(px - m, py - m + 0.5, cw - 2 * m, ch - 2 * m, rr) - sdRound(px - m, py - m - 0.5, cw - 2 * m, ch - 2 * m, rr);
      const face = (gx + gy) * (1 - sstep(0, 2.5, e));                         // outward normal; >0 toward bottom-right
      col = col.map(q => q * (1 - face * 0.38));
      // gloss: soft band near the top, brightest at the upper-left
      const gl = sstep(0.42, 0.12, v) * sstep(0, 0.3, v) * (0.55 + 0.45 * (1 - u));
      col = col.map(q => q + gl * 46);
      // tiny chips near the rim (never under the text): white body, dark lip on the upper-left of each (it is a pit)
      for (const ch2 of chips) { if (Math.abs(ch2.x - cw / 2) < tw / 2 + 6 && ch2.y > m + 2 && ch2.y < ch - m - 2) continue; const dd = Math.hypot(px - ch2.x, py - ch2.y); if (dd < ch2.s) { col = [228, 222, 204]; if (dd > ch2.s - 0.7) col = col.map(q => q * ((px - ch2.x) + (py - ch2.y) < 0 ? 0.6 : 1.05)); } }
      col = col.map(q => q + pxNoise(X, Y, seed) * 3);
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * a;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 4. EBONY PANEL (hero card, its own size). A panel of black ebony, fine
  //    close grain with a faint oiled sheen, inlaid near its edge with a
  //    strip of ivory (cream, fine lengthwise grain), set flush, with hair
  //    gaps either side. The panel's outer edge is rounded and lit on its
  //    upper-left (raised).
  // ---------------------------------------------------------------------
  function ebony(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const wood = T.oakTable(W, H, seed + 4, { scale: sc, oneBoard: true, light: [56, 40, 32], dark: [20, 14, 11], ringDepth: 0.3, fibre: 0.45, size: 0.5 });
    const wd = wood.getContext('2d').getImageData(0, 0, W, H).data, c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const ivG = Fbm(Math.max(20, Math.round(cw / 3)), Math.max(20, Math.round(ch / 3)), 2, r), ivT = Fbm(Math.max(4, Math.round(cw / 40)), Math.max(4, Math.round(ch / 40)), 3, r);
    const s0 = 8, s1 = 12;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const e = Math.min(px, py, cw - px, ch - py), a = clamp01(e * sc + 0.5);
      const upperLeft = Math.min(px, py) < Math.min(cw - px, ch - py);
      let col = [wd[i], wd[i + 1], wd[i + 2]];
      col = col.map(q => q + sstep(0.5, 0.0, v) * 10);                         // faint oiled sheen toward the top
      if (e >= s0 && e < s1) {
        const along = (Math.min(px, cw - px) < Math.min(py, ch - py)) ? ivG(u * 0.2, v) : ivG(u, v * 0.2);
        col = [226, 214, 186].map(q => q * (0.93 + (ivT(u, v) - 0.5) * 0.12 + (along - 0.5) * 0.08) + pxNoise(X, Y, seed) * 3);
        if (e - s0 < 0.6 || s1 - e < 0.6) col = col.map(q => q * 0.55);       // hair gap, flush inlay
      }
      if (e < 2.5) col = col.map(q => q * (upperLeft ? 1.45 - e * 0.1 : 0.6));
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * a;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 5. CARNELIAN BEAD (status marks, 30 x 32). A polished round bead seen
  //    from above, on its thread. On: clear red-orange carnelian, light
  //    passing through glows on the side away from the light, a sharp
  //    highlight on the upper-left. Off: a dull, dark bead with no glow
  //    (still there, just unlit).
  // ---------------------------------------------------------------------
  function bead(w, h, seed, opt) {
    opt = Object.assign({ scale: 1, on: false }, opt || {});
    const sc = opt.scale, W = Math.round(w * sc), H = Math.round(h * sc), r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cx = w / 2 - 0.5, cy = h / 2 - 0.5, R = 9 + r() * 0.6, band = Fbm(3, 3, 3, r);
    const rim = opt.on ? [120, 22, 10] : [52, 26, 18], body = opt.on ? [206, 70, 28] : [86, 46, 32], glow = opt.on ? [255, 168, 90] : [96, 56, 40];
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, x = (X + 0.5) / sc, y = (Y + 0.5) / sc, dx = x - cx, dy = y - cy, rr = Math.hypot(dx, dy);
      // thread through the bead, left to right
      if (rr > R - 0.3) {
        const sh = 0.5 * clamp01((R + 2 - Math.hypot(dx - 1.2, dy - 1.8)) / 3);
        if (Math.abs(dy) < 0.9 && rr < R + 5) { const t = (dy + 0.9) / 1.8; const tc = [150, 130, 96].map(q => q * (1.1 - t * 0.5)); d[i] = tc[0]; d[i + 1] = tc[1]; d[i + 2] = tc[2]; d[i + 3] = 255; continue; }
        d[i] = 10; d[i + 1] = 4; d[i + 2] = 2; d[i + 3] = 255 * sh; if (rr > R + 0.5) continue;
      }
      const a = clamp01((R - rr) * sc + 0.5), t = rr / R;
      let col = mix(body, rim, sstep(0.55, 1, t));
      col = mix(col, glow, clamp01(1 - Math.hypot(dx - R * 0.35, dy - R * 0.4) / (R * 0.75)) * (opt.on ? 0.75 : 0.25));   // light through the stone
      col = col.map(q => q * (0.94 + (band((dx / R + 1) / 2, (dy / R + 1) / 2) - 0.5) * 0.2));
      const hl = Math.hypot(dx + R * 0.38, dy + R * 0.42); col = col.map(q => q + clamp01(1 - hl / (R * 0.28)) * (opt.on ? 150 : 70));   // highlight
      col = col.map(q => q * (1 - clamp01((dx + dy) / (R * 1.4)) * 0.25));
      const k = d[i + 3] / 255, al = a + k * (1 - a);
      d[i] = col[0] * a + d[i] * (1 - a); d[i + 1] = col[1] * a + d[i + 1] * (1 - a); d[i + 2] = col[2] * a + d[i + 2] * (1 - a); d[i + 3] = 255 * al;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // THINGS LEFT ON THE PAGES. A few small everyday things lie on the papyrus
  // where the page is empty, never over text, buttons or pictures: a sprig
  // of papyrus or a kitchen herb (mint, coriander or dill), garlic cloves, leek slices, an ear of emmer wheat, a reed pen, a kohl tube, a bronze hand mirror, an ivory comb, a
  // scribe's palette (wooden slat, wells of black and red ink, pens in its
  // slot) and a few loose beads. Each lies flat at its own angle with a
  // small soft shadow (it rests on the sheet). Plants and household things
  // only; no amulets or sacred signs. strew() draws one item centred at
  // (0,0) along +x; dressPages() finds the empty spots and repaints pages.
  // ---------------------------------------------------------------------
  const ITEMS = {
    papyrus: { L: 70, T: 34 }, mint: { L: 58, T: 26 }, coriander: { L: 56, T: 30 }, dill: { L: 62, T: 30 }, garlic: { L: 34, T: 22 }, wheat: { L: 74, T: 20 }, grain: { L: 50, T: 38 }, leek: { L: 40, T: 22 }, leekStalk: { L: 104, T: 22 }, pen: { L: 84, T: 8 }, kohl: { L: 54, T: 16 }, mirror: { L: 70, T: 34 }, comb: { L: 40, T: 30 }, beads: { L: 40, T: 22 }
  };
  function strew(g, kind, r) {
    const sh = () => { g.shadowColor = 'rgba(40,24,8,0.45)'; g.shadowOffsetX = 1.4 * g.__sc; g.shadowOffsetY = 1.8 * g.__sc; g.shadowBlur = 2.2 * g.__sc; };
    const nosh = () => { g.shadowColor = 'rgba(0,0,0,0)'; };
    g.lineCap = 'round'; g.lineJoin = 'round';
    const L = ITEMS[kind].L;
    const stem = (x0, x1, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x0, 0.6); g.quadraticCurveTo((x0 + x1) / 2, -1.2, x1, 0); g.stroke(); };
    const tone = (a, b2, c2) => `rgb(${a + (r() - 0.5) * 16 | 0},${b2 + (r() - 0.5) * 16 | 0},${c2 + (r() - 0.5) * 10 | 0})`;
    if (kind === 'papyrus') {
      // a small papyrus head: a three-sided green stem ending in a burst of fine thread-like rays, the tips a little brown
      sh(); stem(-L / 2, L / 2 - 20, 1.6, '#6a7c38'); nosh();
      const ex = L / 2 - 20;
      for (let q = 0; q < 30; q++) { const b = (r() - 0.5) * 1.9, l = 11 + r() * 10; g.strokeStyle = `rgba(${110 + r() * 40 | 0},${124 + r() * 24 | 0},${56 + r() * 20 | 0},0.95)`; g.lineWidth = 0.5; g.beginPath(); g.moveTo(ex, 0); g.quadraticCurveTo(ex + Math.cos(b) * l * 0.6, Math.sin(b) * l * 0.6, ex + Math.cos(b) * l, Math.sin(b) * l + (r() - 0.5) * 2); g.stroke(); g.fillStyle = 'rgba(150,120,60,0.8)'; g.beginPath(); g.arc(ex + Math.cos(b) * l, Math.sin(b) * l, 0.5, 0, 7); g.fill(); }
    } else if (kind === 'garlic') {
      // two or three loose garlic cloves (Numbers 11:5): curved teardrops in papery skin, cream with a faint pink cast
      const n = 2 + Math.floor(r() * 2);
      for (let q = 0; q < n; q++) {
        g.save(); g.translate((q - (n - 1) / 2) * 11 + (r() - 0.5) * 3, (r() - 0.5) * 6); g.rotate((r() - 0.5) * 1.4);
        sh(); const cg = g.createLinearGradient(0, -5, 0, 5); cg.addColorStop(0, '#f4ead6'); cg.addColorStop(0.6, '#e2d0b4'); cg.addColorStop(1, '#b89c7a'); g.fillStyle = cg;
        g.beginPath(); g.moveTo(-6, 3); g.quadraticCurveTo(-6, -5, 0, -5); g.quadraticCurveTo(5, -4, 7, -1); g.lineTo(8.5, -1.5); g.lineTo(7.5, 0.5); g.quadraticCurveTo(4, 5, -6, 3); g.fill(); nosh();
        g.strokeStyle = 'rgba(190,140,130,0.45)'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(-4, 0); g.quadraticCurveTo(1, -3, 6.5, -0.8); g.stroke();
        g.restore();
      }
    } else if (kind === 'wheat') {
      // an ear of emmer wheat on a short straw: grains set in pairs along the ear, each with a long fine awn
      sh(); stem(-L / 2, 2, 1.3, '#c8a862');
      const n = 8;
      for (let q = 0; q < n; q++) for (const side of [-1, 1]) {
        const x = 4 + q * 3.6, y = side * 1.8;
        g.save(); g.translate(x, y); g.rotate(side * 0.45);
        const kg = g.createLinearGradient(0, -2, 0, 2); kg.addColorStop(0, '#e6c886'); kg.addColorStop(1, '#a8823e'); g.fillStyle = kg;
        g.beginPath(); g.ellipse(2.4, 0, 3, 1.6, 0, 0, 7); g.fill(); g.restore();
      }
      nosh();
      for (let q = 0; q < n; q++) for (const side of [-1, 1]) {   // awns, thin, drawn after so the shadow stays soft
        const x = 4 + q * 3.6, y = side * 1.8; g.strokeStyle = 'rgba(200,172,110,0.85)'; g.lineWidth = 0.4; g.beginPath(); g.moveTo(x + 4, y + side * 1.5); g.lineTo(x + 18 + r() * 4, y + side * (7 + r() * 3)); g.stroke();
      }
    } else if (kind === 'grain') {
      // a small heap of threshed wheat grains with a little chaff mixed in: plump ovals with a crease, piled up in the middle (outer grains drawn
      // first, centre grains last, so the middle reads as the top of the mound), a few strays rolled away
      const gs = [];
      for (let q = 0; q < 120; q++) { const a = r() * 6.283, d = Math.pow(r(), 0.55); gs.push({ x: Math.cos(a) * d * 17, y: Math.sin(a) * d * 12, d }); }
      for (let q = 0; q < 6; q++) { const a = r() * 6.283, d = 1.15 + r() * 0.5; gs.push({ x: Math.cos(a) * d * 19, y: Math.sin(a) * d * 14, d }); }
      { const hg = g.createRadialGradient(1.5, 2, 2, 1.5, 2, 18); hg.addColorStop(0, 'rgba(40,24,8,0.3)'); hg.addColorStop(1, 'rgba(40,24,8,0)'); g.fillStyle = hg; g.beginPath(); g.ellipse(1.5, 2, 18, 13, 0, 0, 7); g.fill(); }   // the heap's own soft shade on the page
      for (let q = 0; q < 14; q++) { const a = r() * 6.283, d = Math.pow(r(), 0.6) * 1.3; gs.push({ x: Math.cos(a) * d * 17, y: Math.sin(a) * d * 12, d, chaff: 1 }); }
      gs.sort((a, b) => b.d - a.d);
      for (const k of gs) {
        if (k.chaff) {   // chaff: thin pale papery husk flakes and short straw bits, tucked in among the grains
          g.save(); g.translate(k.x, k.y - (1 - Math.min(1, k.d)) * 3); g.rotate(r() * 6.283);
          if (r() < 0.6) { const l = 2.5 + r() * 2.5; g.fillStyle = `rgba(${226 + r() * 18 | 0},${208 + r() * 16 | 0},${160 + r() * 20 | 0},0.8)`; g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(0, -1.6, l, 0.2); g.quadraticCurveTo(0, 0.9, -l, 0); g.fill(); g.strokeStyle = 'rgba(150,120,70,0.35)'; g.lineWidth = 0.25; g.beginPath(); g.moveTo(-l * 0.8, -0.1); g.lineTo(l * 0.8, 0); g.stroke(); }
          else { const l = 3 + r() * 4; g.strokeStyle = 'rgba(200,170,104,0.9)'; g.lineWidth = 0.55; g.beginPath(); g.moveTo(-l, 0); g.lineTo(l, (r() - 0.5) * 0.8); g.stroke(); }
          g.restore(); continue;
        }
        g.save(); g.translate(k.x, k.y - (1 - Math.min(1, k.d)) * 3); g.rotate(r() * 6.283);
        const lift = 1 - Math.min(1, k.d), base = 0.82 + lift * 0.22 + (r() - 0.5) * 0.12;
        sh(); g.shadowBlur = 1 * g.__sc; g.shadowOffsetX = 0.6 * g.__sc; g.shadowOffsetY = 0.8 * g.__sc;
        const kg = g.createLinearGradient(-1.5, -1.5, 1.5, 1.5);
        kg.addColorStop(0, `rgb(${236 * base | 0},${196 * base | 0},${128 * base | 0})`); kg.addColorStop(1, `rgb(${168 * base | 0},${116 * base | 0},${58 * base | 0})`);
        g.fillStyle = kg; g.beginPath(); g.ellipse(0, 0, 2.6, 1.5, 0, 0, 7); g.fill(); nosh();
        g.strokeStyle = 'rgba(110,70,30,0.55)'; g.lineWidth = 0.35; g.beginPath(); g.moveTo(-1.9, 0.1); g.lineTo(1.9, 0.1); g.stroke();
        g.restore();
      }
    } else if (kind === 'leekStalk') {
      // a whole small leek, the same scale as the slices. The shank is a soft cylinder (lit along its upper
      // side, shaded below) with faint lengthwise lines; the pale part blends slowly into green where the
      // leaves part. The leaves are flat, tapering blades that curve and droop, each lit along one edge,
      // with fine veins. A tuft of thin, crinkled roots at the base.
      const x0 = -L / 2 + 6, xw = x0 + 44, x1 = L / 2;
      const cyl = (y0, y1, c0, c1, c2) => { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, c0); gr.addColorStop(0.35, c1); gr.addColorStop(1, c2); return gr; };
      sh();
      g.fillStyle = cyl(-5, 5, '#fbfaf0', '#ecebd6', '#b8b89a');
      g.beginPath(); g.moveTo(x0, -4.6); g.bezierCurveTo(x0 + 20, -5.0, xw - 6, -5.3, xw + 10, -5.4); g.lineTo(xw + 10, 5.4); g.bezierCurveTo(xw - 6, 5.3, x0 + 20, 5.0, x0, 4.6); g.quadraticCurveTo(x0 - 2.5, 0, x0, -4.6); g.fill();
      nosh();
      // green creeping in along the shank toward the leaves
      const gg = g.createLinearGradient(x0 + 18, 0, xw + 10, 0); gg.addColorStop(0, 'rgba(160,184,110,0)'); gg.addColorStop(1, 'rgba(120,156,92,0.75)'); g.fillStyle = gg; g.fillRect(x0 + 18, -5.4, xw - x0 - 8, 10.8);
      for (let q = -3; q <= 3; q++) { g.strokeStyle = `rgba(150,150,120,${0.18 + r() * 0.12})`; g.lineWidth = 0.35; g.beginPath(); g.moveTo(x0 + 3, q * 1.3); g.lineTo(xw + 10, q * 1.45); g.stroke(); }
      // leaves: tapering blades that part and droop a little
      const blades = [[-2.6, -0.2, 1.0, -1], [0.4, 0.05, 0.86, 1], [2.8, 0.26, 0.78, 1]];
      for (const [dy, ang, len, curl] of blades) {
        const bx = xw + 8, Lb = (x1 - bx) * len, ex = bx + Math.cos(ang) * Lb, ey = dy + Math.sin(ang) * Lb + curl * 3, mx = bx + Math.cos(ang) * Lb * 0.5, my = dy + Math.sin(ang) * Lb * 0.5 - curl * 1.5;
        sh(); g.fillStyle = cyl(dy - 3, dy + 3, '#8fb07a', '#5f8a5a', '#3e6448');
        g.beginPath(); g.moveTo(bx, dy - 2.8); g.quadraticCurveTo(mx, my - 2.4, ex, ey); g.quadraticCurveTo(mx, my + 2.4, bx, dy + 2.8); g.fill(); nosh();
        g.strokeStyle = 'rgba(220,240,200,0.4)'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(bx, dy - 2.2); g.quadraticCurveTo(mx, my - 2, ex - 2, ey - 0.3); g.stroke();   // lit edge
        for (let v2 = -1; v2 <= 1; v2++) { g.strokeStyle = 'rgba(40,70,40,0.25)'; g.lineWidth = 0.3; g.beginPath(); g.moveTo(bx, dy + v2 * 1.2); g.quadraticCurveTo(mx, my + v2 * 1, ex - 3, ey + v2 * 0.3); g.stroke(); }
      }
      // roots: thin, crinkled, pale
      for (let q = 0; q < 16; q++) { let x = x0 - 1, y = (r() - 0.5) * 5, a2 = Math.PI + (r() - 0.5) * 1.4; g.strokeStyle = `rgba(${196 + r() * 30 | 0},${182 + r() * 24 | 0},${150 + r() * 20 | 0},0.85)`; g.lineWidth = 0.35; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { a2 += (r() - 0.5) * 0.8; x += Math.cos(a2) * 2; y += Math.sin(a2) * 2; g.lineTo(x, y); } g.stroke(); }
    } else if (kind === 'leek') {
      // a few thin leek slices: each a set of nested, slightly uneven rings, translucent white with a green
      // tinge growing toward the outside; one slice has its outer ring slipped loose
      const n = 3 + Math.floor(r() * 2);
      for (let q = 0; q < n; q++) {
        const cx = (q - (n - 1) / 2) * 10.5 + (r() - 0.5) * 3, cy = (r() - 0.5) * 8, R0 = 5 + r() * 1.4, loose = q === 1;
        sh(); const fg = g.createRadialGradient(cx - 1, cy - 1, 0.5, cx, cy, R0); fg.addColorStop(0, 'rgba(246,248,232,0.95)'); fg.addColorStop(0.7, 'rgba(226,234,200,0.95)'); fg.addColorStop(1, 'rgba(168,196,130,0.95)'); g.fillStyle = fg;
        g.beginPath(); g.ellipse(cx, cy, R0, R0 * (0.9 + r() * 0.1), r() * 3, 0, 7); g.fill(); nosh();
        for (let k = 1; k < 6; k++) { const rr = R0 * (1 - k * 0.16) + (r() - 0.5) * 0.3; g.strokeStyle = `rgba(${150 + k * 10},${170 + k * 8},${120 + k * 12},${0.35 + 0.05 * k})`; g.lineWidth = 0.35; g.beginPath(); g.ellipse(cx + (r() - 0.5) * 0.8, cy + (r() - 0.5) * 0.8, rr, rr * (0.88 + r() * 0.12), r() * 3, 0, 7); g.stroke(); }
        g.strokeStyle = 'rgba(110,150,80,0.7)'; g.lineWidth = 0.6; g.beginPath(); g.ellipse(cx, cy, R0 - 0.3, (R0 - 0.3) * 0.95, 0, 0, 7); g.stroke();
        if (loose) { g.strokeStyle = 'rgba(150,180,110,0.75)'; g.lineWidth = 0.8; g.beginPath(); g.ellipse(cx + 2.2, cy + 1.6, R0 + 1.4, R0 + 0.8, 0.4, 0.3, 5.4); g.stroke(); }
        g.fillStyle = 'rgba(255,255,255,0.22)'; g.beginPath(); g.ellipse(cx - R0 * 0.3, cy - R0 * 0.35, R0 * 0.4, R0 * 0.2, -0.6, 0, 7); g.fill();   // wet sheen
      }
    } else if (kind === 'mint') {
      // a mint sprig: a square stem with pairs of oval, toothed leaves, smaller toward the tip, a little wilted
      sh(); stem(-L / 2, L / 2 - 4, 1.4, '#5e6e34');
      for (let q = 0; q < 4; q++) {
        const x = -L / 2 + 12 + q * 11, sz = 1 - q * 0.17;
        for (const side of [-1, 1]) {
          g.save(); g.translate(x, 0); g.rotate(side * (0.9 + (r() - 0.5) * 0.3)); g.fillStyle = tone(84, 110, 52);
          g.beginPath(); g.ellipse(7 * sz, 0, 7.5 * sz, 3.8 * sz, 0, 0, 7); g.fill(); g.restore();
        }
      }
      nosh();
      for (let q = 0; q < 4; q++) { const x = -L / 2 + 12 + q * 11, sz = 1 - q * 0.17; for (const side of [-1, 1]) { g.save(); g.translate(x, 0); g.rotate(side * 0.9); g.strokeStyle = 'rgba(40,60,20,0.5)'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(0.5, 0); g.lineTo(13 * sz, 0); g.stroke(); g.restore(); } }
      g.fillStyle = tone(96, 120, 60); g.beginPath(); g.ellipse(L / 2 - 4, 0, 4, 2.6, 0, 0, 7); g.fill();   // the bud at the tip
    } else if (kind === 'coriander') {
      // coriander: thin branching stems with small rounded, lobed leaves
      sh(); stem(-L / 2, L / 2 - 6, 1, '#6a7a3a');
      for (let q = 0; q < 6; q++) {
        const x = -L / 2 + 10 + q * 7.5, side = q % 2 ? 1 : -1, ex = x + 6, ey = side * (7 + r() * 4);
        g.strokeStyle = '#6a7a3a'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(x, 0); g.lineTo(ex, ey); g.stroke();
        for (let l = 0; l < 3; l++) { g.fillStyle = tone(92, 122, 56); g.beginPath(); g.arc(ex + (l - 1) * 2.6, ey + side * (l === 1 ? 2.2 : 0.6), 2.4, 0, 7); g.fill(); }
      }
      nosh();
    } else if (kind === 'dill') {
      // dill: a hollow stem, thread-fine feathery leaves and a small flat head of yellow flowers
      sh(); stem(-L / 2, L / 2 - 14, 1.2, '#6a7e40'); nosh();
      for (let q = 0; q < 5; q++) {
        const x = -L / 2 + 8 + q * 7, side = q % 2 ? 1 : -1;
        for (let f2 = 0; f2 < 7; f2++) { const b = side * (0.4 + f2 * 0.16), l = 8 + r() * 5; g.strokeStyle = 'rgba(96,126,64,0.9)'; g.lineWidth = 0.45; g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + Math.cos(b) * l * 0.5, Math.sin(b) * l * 0.5, x + Math.cos(b) * l, Math.sin(b) * l); g.stroke(); }
      }
      const hx = L / 2 - 14;
      for (let q = 0; q < 9; q++) { const b = (q - 4) * 0.2, l = 10; g.strokeStyle = '#7a8a40'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(hx, 0); g.lineTo(hx + Math.cos(b) * l, Math.sin(b) * l); g.stroke(); g.fillStyle = tone(206, 176, 60); g.beginPath(); g.arc(hx + Math.cos(b) * l, Math.sin(b) * l, 1.3, 0, 7); g.fill(); }
    } else if (kind === 'kohl') {
      // a kohl tube (eye paint): a slim blue faience tube with a dark rim, and its wooden applicator stick beside it
      sh(); const kg = g.createLinearGradient(0, -5, 0, 5); kg.addColorStop(0, '#7cc4cc'); kg.addColorStop(0.4, '#2a8ca0'); kg.addColorStop(1, '#14505e'); g.fillStyle = kg;
      g.beginPath(); g.moveTo(-L / 2, -4); g.lineTo(-L / 2 + 30, -4.6); g.quadraticCurveTo(-L / 2 + 33, 0, -L / 2 + 30, 4.6); g.lineTo(-L / 2, 4); g.quadraticCurveTo(-L / 2 - 2, 0, -L / 2, -4); g.fill(); nosh();
      g.fillStyle = '#1a1814'; g.beginPath(); g.ellipse(-L / 2 + 30.5, 0, 1.8, 4.4, 0, 0, 7); g.fill();       // the dark open mouth
      for (const x of [-L / 2 + 6, -L / 2 + 24]) { g.strokeStyle = 'rgba(20,24,30,0.7)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x, -4.3); g.lineTo(x, 4.3); g.stroke(); }   // painted bands
      sh(); g.strokeStyle = '#8a6438'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-L / 2 + 4, 8); g.lineTo(L / 2, 6); g.stroke(); nosh();
      g.fillStyle = '#2a2420'; g.beginPath(); g.ellipse(L / 2 - 1, 6.1, 2.2, 1.1, -0.05, 0, 7); g.fill();     // its blackened tip
    } else if (kind === 'mirror') {
      // a polished bronze hand mirror: a plain slightly flattened disc on a wooden handle shaped like a papyrus stalk
      const cx = L / 2 - 17, R = 15;
      sh(); g.fillStyle = '#6a4a28'; g.beginPath(); g.moveTo(-L / 2, -2.4); g.lineTo(cx - R + 2, -3.2); g.lineTo(cx - R + 2, 3.2); g.lineTo(-L / 2, 2.4); g.fill();
      const mg = g.createRadialGradient(cx - 5, -5, 1, cx, 0, R); mg.addColorStop(0, '#f0d090'); mg.addColorStop(0.5, '#b88a44'); mg.addColorStop(1, '#6a4a22'); g.fillStyle = mg;
      g.beginPath(); g.ellipse(cx, 0, R, R * 0.92, 0, 0, 7); g.fill(); nosh();
      g.fillStyle = 'rgba(60,90,70,0.25)'; g.beginPath(); g.ellipse(cx + 6, 6, 5, 3, 0.4, 0, 7); g.fill();     // a little tarnish
      g.strokeStyle = 'rgba(255,240,200,0.4)'; g.lineWidth = 0.8; g.beginPath(); g.arc(cx, 0, R - 1, 3.4, 4.6); g.stroke();
      g.fillStyle = '#8a6438'; g.beginPath(); g.moveTo(cx - R + 2, -3.2); g.lineTo(cx - R - 4, -5.5); g.lineTo(cx - R - 4, 5.5); g.lineTo(cx - R + 2, 3.2); g.fill();   // the flared umbel top of the handle
      for (const x of [-L / 2 + 8, -L / 2 + 13]) { g.strokeStyle = 'rgba(40,24,10,0.6)'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(x, -2.4); g.lineTo(x, 2.4); g.stroke(); }
    } else if (kind === 'comb') {
      // an ivory comb, fine teeth on one side and coarse on the other, a little yellowed
      const w = 34, h = 26;
      sh(); const cg = g.createLinearGradient(0, -h / 2, 0, h / 2); cg.addColorStop(0, '#f2e8cc'); cg.addColorStop(1, '#d4c49c'); g.fillStyle = cg;
      g.fillRect(-w / 2, -4, w, 8); nosh();
      for (let q = 0; q < 16; q++) { const x = -w / 2 + 1 + q * (w - 2) / 15; g.strokeStyle = '#e4d6b4'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(x, -4); g.lineTo(x, -h / 2); g.stroke(); }
      for (let q = 0; q < 9; q++) { const x = -w / 2 + 1.5 + q * (w - 3) / 8; g.strokeStyle = '#ddd0ac'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(x, 4); g.lineTo(x, h / 2); g.stroke(); }
      g.strokeStyle = 'rgba(150,130,90,0.5)'; g.lineWidth = 0.5; g.strokeRect(-w / 2 + 3, -2.2, w - 6, 4.4);   // an incised line along the back
    } else if (kind === 'pen') {
      sh(); const pg = g.createLinearGradient(0, -3, 0, 3); pg.addColorStop(0, '#e0cc90'); pg.addColorStop(1, '#8a7440'); g.fillStyle = pg; g.beginPath(); g.moveTo(-L / 2, -2.4); g.lineTo(L / 2 - 10, -2.4); g.lineTo(L / 2, 0); g.lineTo(L / 2 - 10, 2.4); g.lineTo(-L / 2, 2.4); g.closePath(); g.fill(); nosh();
      g.fillStyle = '#1a1410'; g.beginPath(); g.moveTo(L / 2 - 6, -1.2); g.lineTo(L / 2, 0); g.lineTo(L / 2 - 6, 1.2); g.fill();   // the inked tip
      for (const x of [-L / 4, L / 8]) { g.strokeStyle = 'rgba(100,80,40,0.6)'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(x, -2.4); g.lineTo(x, 2.4); g.stroke(); }   // nodes of the reed
    } else if (kind === 'palette') {
      sh(); const wg = g.createLinearGradient(0, -10, 0, 10); wg.addColorStop(0, '#d0a878'); wg.addColorStop(0.5, '#b88e5c'); wg.addColorStop(1, '#8a6438'); g.fillStyle = wg; g.fillRect(-L / 2, -8, L, 16); nosh();
      for (let q = 0; q < 5; q++) { g.strokeStyle = 'rgba(90,60,30,0.22)'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(-L / 2, -6 + q * 3); g.lineTo(L / 2, -6 + q * 3 + (r() - 0.5)); g.stroke(); }
      for (const [cx, colr] of [[-L / 2 + 9, '#141010'], [-L / 2 + 20, '#9a2a1a']]) { g.fillStyle = '#5a3a1c'; g.beginPath(); g.arc(cx, 0, 4.2, 0, 7); g.fill(); g.fillStyle = colr; g.beginPath(); g.arc(cx + 0.4, 0.4, 3.2, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.2)'; g.beginPath(); g.arc(cx - 1, -1, 0.9, 0, 7); g.fill(); }
      g.fillStyle = '#4a3018'; g.fillRect(-L / 2 + 30, -2.2, L - 36, 4.4);                  // the slot, sunk: dark
      g.fillStyle = 'rgba(255,230,190,0.35)'; g.fillRect(-L / 2 + 30, 1.6, L - 36, 0.6);   // its lit lower lip
      for (let q = 0; q < 2; q++) { g.strokeStyle = '#c8b47a'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-L / 2 + 32, -0.8 + q * 1.6); g.lineTo(L / 2 - 8 - q * 8, -0.8 + q * 1.6); g.stroke(); }
    } else {
      const cols = ['#2a8ca0', '#1e6a8a', '#b04020', '#d8a040'];
      for (let q = 0; q < 4 + Math.floor(r() * 3); q++) {
        const bx = (r() - 0.5) * (L - 8), by = (r() - 0.5) * 12, c2 = cols[Math.floor(r() * cols.length)], rad = c2 === '#d8a040' ? 2.2 : 2.8;
        sh(); const bg = g.createRadialGradient(bx - 0.9, by - 0.9, 0.2, bx, by, rad); bg.addColorStop(0, '#ffffff'); bg.addColorStop(0.25, c2); bg.addColorStop(1, '#1a1410'); g.fillStyle = bg; g.beginPath(); g.arc(bx, by, rad, 0, 7); g.fill(); nosh();
      }
    }
  }

  // Repaint the pages with things left on them, in spots where nothing is drawn. Every kind of item is used
  // once across all the pages (shuffled, each landing on a random page where it fits; implements only ~25% of the time); beads turn up several
  // times. faces: the page elements (null to skip); paint(i) repaints page i's papyrus exactly as before.
  function dressPages(faces, seed, dpr, paint, set) {
    const r = mulberry32(seed * 13 + 977), pages = [];
    faces.forEach((f, i) => {
      if (!f) return;
      const fr = f.getBoundingClientRect(), cw = fr.width, ch = fr.height, G = 6, nx = Math.ceil(cw / G), ny = Math.ceil(ch / G), occ = new Uint8Array(nx * ny);
      const mark = (x0, y0, x1, y1, pad) => { for (let y = Math.max(0, Math.floor((y0 - pad) / G)); y < Math.min(ny, Math.ceil((y1 + pad) / G)); y++) for (let x = Math.max(0, Math.floor((x0 - pad) / G)); x < Math.min(nx, Math.ceil((x1 + pad) / G)); x++) occ[y * nx + x] = 1; };
      mark(0, 0, cw, 26, 0); mark(0, ch - 22, cw, ch, 0); mark(0, 0, 26, ch, 0); mark(cw - 26, 0, cw, ch, 0);   // keep off the ragged edges
      const tw = document.createTreeWalker(f, NodeFilter.SHOW_TEXT); let n;
      while ((n = tw.nextNode())) { if (!n.nodeValue.trim()) continue; const rg = document.createRange(); rg.selectNodeContents(n); for (const rc of rg.getClientRects()) mark(rc.left - fr.left, rc.top - fr.top, rc.right - fr.left, rc.bottom - fr.top, 10); }
      f.querySelectorAll('button,canvas,img,input,.display,.led,.rule,.turn').forEach(el => { const rc = el.getBoundingClientRect(); mark(rc.left - fr.left, rc.top - fr.top, rc.right - fr.left, rc.bottom - fr.top, 10); });
      const free = (x0, y0, x1, y1) => { for (let y = Math.floor(y0 / G); y <= Math.floor(y1 / G); y++) for (let x = Math.floor(x0 / G); x <= Math.floor(x1 / G); x++) { if (x < 0 || y < 0 || x >= nx || y >= ny || occ[y * nx + x]) return false; } return true; };
      pages.push({ f, i, cw, ch, mark, free, placed: [] });
    });
    if (!pages.length) return;
    const IMPL = ['pen', 'kohl', 'mirror', 'comb'];   // implements turn up only about a quarter of the time each
    const IMPL_P = 1;   // review: show every implement (0.25 once approved)
    const list = Object.keys(ITEMS).filter(k => k !== 'beads' && (!IMPL.includes(k) || r() < IMPL_P));
    for (let k = list.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [list[k], list[j]] = [list[j], list[k]]; }
    const beadCount = 4 + Math.floor(r() * 3);
    for (let k = 0; k < beadCount; k++) list.splice(Math.floor(r() * (list.length + 1)), 0, 'beads');
    for (const kind of list) {
      const it = ITEMS[kind];
      for (let t = 0; t < 120; t++) {
        const p = pages[Math.floor(r() * pages.length)];
        const ang = (r() - 0.5) * 0.9, bw = Math.abs(Math.cos(ang)) * it.L + Math.abs(Math.sin(ang)) * it.T, bh = Math.abs(Math.sin(ang)) * it.L + Math.abs(Math.cos(ang)) * it.T;
        if (bw > p.cw || bh > p.ch) continue;
        const x = bw / 2 + r() * (p.cw - bw), y = bh / 2 + r() * (p.ch - bh);
        if (p.free(x - bw / 2, y - bh / 2, x + bw / 2, y + bh / 2)) { p.placed.push({ kind, x, y, ang }); p.mark(x - bw / 2, y - bh / 2, x + bw / 2, y + bh / 2, 12); break; }
      }
    }
    for (const p of pages) {
      if (!p.placed.length) continue;
      const c = paint(p.i), g = c.getContext('2d'); g.__sc = dpr;
      for (const q of p.placed) { g.save(); g.scale(dpr, dpr); g.translate(q.x, q.y); g.rotate(q.ang); strew(g, q.kind, r); g.restore(); }
      set(p.f, c);
    }
  }

  global.TFEgypt = { dressPages, strew, limestone, gorge, papyrus: global.TFRoman.papyrus, faience, ebony, bead, PIGMENT: P };
})(window);
