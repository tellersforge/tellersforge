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
    if (opt.decor !== false) decor(g, cw, ch, sc, mulberry32(seed + 77), bandTop + bandH + 30, dadoY - 20);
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
  // WALL DECOR. A few everyday things hung from wooden pegs at random spots
  // (never the same twice): a tied bundle of papyrus stalks with their
  // feathery heads, a dried palm frond, a scribe's palette (a wooden slat
  // with wells of black and red ink and reed pens in its slot) and a string
  // of faience and carnelian beads. Each casts a soft shadow down and to the
  // right. Plants and household things only; no amulets or sacred signs.
  // ---------------------------------------------------------------------
  function decor(g, cw, ch, sc, r, yMin, yMax) {
    g.save(); g.scale(sc, sc); g.lineCap = 'round'; g.lineJoin = 'round';
    const Z = 1.5;   // things are drawn at their real size on a wall: about half again larger than first drafted
    const shadowOn = () => { g.shadowColor = 'rgba(30,20,10,0.45)'; g.shadowOffsetX = 3 * sc; g.shadowOffsetY = 4 * sc; g.shadowBlur = 4 * sc; };
    const shadowOff = () => { g.shadowColor = 'rgba(0,0,0,0)'; };
    const peg = (x, y) => { shadowOn(); const pg = g.createRadialGradient(x - 1.2, y - 1.2, 0.5, x, y, 4); pg.addColorStop(0, '#a87a4a'); pg.addColorStop(1, '#4a3018'); g.fillStyle = pg; g.beginPath(); g.arc(x, y, 3.6, 0, 7); g.fill(); shadowOff(); };
    const items = ['papyrus', 'palm', 'palette', 'beads', 'papyrus', 'beads'];
    for (let k = items.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [items[k], items[j]] = [items[j], items[k]]; }
    const n = 3 + Math.floor(r() * 2), used = [];
    for (let m = 0; m < n; m++) {
      let x, y, tries = 0;
      do { x = 40 + r() * (cw - 80); y = yMin + r() * Math.max(10, yMax - yMin - 160); tries++; } while (tries < 30 && used.some(([a, b]) => Math.abs(a - x) < 160 && Math.abs(b - y) < 200));
      used.push([x, y]);
      const kind = items[m];
      g.save(); g.translate(x, y); g.scale(Z, Z); g.translate(-x, -y);
      if (kind === 'papyrus') {
        // stalks tied at the foot, heads fanning upward; the bundle hangs head-down from its tie on the peg
        const stalks = 4 + Math.floor(r() * 3);
        shadowOn();
        for (let s2 = 0; s2 < stalks; s2++) {
          const a = Math.PI / 2 + (s2 - (stalks - 1) / 2) * 0.12 + (r() - 0.5) * 0.06, L = 95 + r() * 40;
          const ex = x + Math.cos(a) * L, ey = y + Math.sin(a) * L;
          g.strokeStyle = `rgb(${96 + r() * 20 | 0},${112 + r() * 20 | 0},${58 + r() * 12 | 0})`; g.lineWidth = 2.2; g.beginPath(); g.moveTo(x, y); g.lineTo(ex, ey); g.stroke();
          // the head: a burst of thin rays, drooping under their weight
          for (let q = 0; q < 26; q++) { const b = a + (r() - 0.5) * 1.6, l = 14 + r() * 12; g.strokeStyle = `rgba(${120 + r() * 40 | 0},${126 + r() * 30 | 0},${62 + r() * 20 | 0},0.9)`; g.lineWidth = 0.7; g.beginPath(); g.moveTo(ex, ey); g.quadraticCurveTo(ex + Math.cos(b) * l * 0.6, ey + Math.sin(b) * l * 0.6, ex + Math.cos(b) * l + 2, ey + Math.sin(b) * l + 3); g.stroke(); }
        }
        g.strokeStyle = '#c2a070'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 4, y + 6); g.lineTo(x + 4, y + 8); g.stroke();   // the tie
        shadowOff(); peg(x, y);
      } else if (kind === 'palm') {
        // a dried date-palm frond: a curving midrib, leaflets folded along both sides, straw-tan
        const L = 150 + r() * 50, dir = r() < 0.5 ? -1 : 1;
        shadowOn();
        const pt = t => [x + dir * Math.sin(t * 1.1) * L * 0.35, y + t * L];
        for (let t = 0.08; t < 1; t += 0.035) {
          const [px, py] = pt(t), l = 30 * Math.sin(Math.PI * Math.min(1, t * 1.15)) + 6;
          for (const side of [-1, 1]) { g.strokeStyle = `rgb(${176 + r() * 30 | 0},${150 + r() * 24 | 0},${92 + r() * 20 | 0})`; g.lineWidth = 1.6; g.beginPath(); g.moveTo(px, py); g.lineTo(px + side * l * 0.9, py + l * 0.55); g.stroke(); }
        }
        g.strokeStyle = '#9a7a4a'; g.lineWidth = 3; g.beginPath(); for (let t = 0; t <= 1; t += 0.05) { const [px, py] = pt(t); t ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke();
        shadowOff(); peg(x, y);
      } else if (kind === 'palette') {
        // a scribe's palette on a cord: wooden slat, two ink wells, reed pens in the slot
        const w = 16, h = 78, tx = x - w / 2, ty = y + 18;
        shadowOn();
        g.strokeStyle = '#6a4a28'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 5, ty); g.moveTo(x, y); g.lineTo(x + 5, ty); g.stroke();
        const wg = g.createLinearGradient(tx, 0, tx + w, 0); wg.addColorStop(0, '#caa274'); wg.addColorStop(0.5, '#b88e5c'); wg.addColorStop(1, '#8a6438'); g.fillStyle = wg; g.fillRect(tx, ty, w, h);
        shadowOff();
        for (let q = 0; q < 6; q++) { g.strokeStyle = 'rgba(90,60,30,0.25)'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(tx + 2 + q * 2.3, ty); g.lineTo(tx + 2 + q * 2.3 + (r() - 0.5), ty + h); g.stroke(); }
        for (const [cy, colr] of [[ty + 9, '#141010'], [ty + 21, '#9a2a1a']]) { g.fillStyle = '#5a3a1c'; g.beginPath(); g.arc(x, cy, 4.4, 0, 7); g.fill(); g.fillStyle = colr; g.beginPath(); g.arc(x + 0.4, cy + 0.4, 3.4, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.18)'; g.beginPath(); g.arc(x - 1, cy - 1, 1, 0, 7); g.fill(); }
        g.fillStyle = '#4a3018'; g.fillRect(x - 2.2, ty + 30, 4.4, h - 36);    // the slot (sunk: dark)
        g.fillStyle = 'rgba(255,230,190,0.35)'; g.fillRect(x + 1.6, ty + 30, 0.6, h - 36);   // its lit lower-right lip
        for (let q = 0; q < 3; q++) { g.strokeStyle = '#c8b47a'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x - 1.2 + q * 1.2, ty + 32); g.lineTo(x - 1.2 + q * 1.2, ty + h - 8 - q * 6); g.stroke(); }
        peg(x, y);
      } else {
        // a loop of beads on a cord, hanging from one peg
        const drop = 70 + r() * 40, span2 = 46 + r() * 20, cols = ['#2a8ca0', '#1e6a8a', '#b04020', '#d8a040', '#2a8ca0'];
        shadowOn();
        for (let t = 0; t <= 1.0001; t += 1 / 26) {
          const bx = x + Math.sin(t * Math.PI * 2) * span2 / 2 * (0.4 + 0.6 * Math.sin(t * Math.PI)), by = y + 3 + Math.sin(t * Math.PI) * drop;   // both ends on the peg: it hangs as a teardrop
          const c2 = cols[Math.floor(r() * cols.length)], rad = c2 === '#d8a040' ? 2.2 : 2.8;
          const bg = g.createRadialGradient(bx - 0.9, by - 0.9, 0.2, bx, by, rad); bg.addColorStop(0, '#ffffff'); bg.addColorStop(0.25, c2); bg.addColorStop(1, '#1a1410');
          g.fillStyle = bg; g.beginPath(); g.arc(bx, by, rad, 0, 7); g.fill();
        }
        shadowOff(); peg(x, y);
      }
      g.restore();
    }
    g.restore();
  }

  global.TFEgypt = { limestone, gorge, papyrus: global.TFRoman.papyrus, faience, ebony, bead, PIGMENT: P };
})(window);
