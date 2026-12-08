/* Teller's Forge skin: "Desert Refuge" (desert-planet science fiction).
 * A hidden refuge cut into the rock of a sand-sea world, where every drop of water is counted and old
 * starship salvage is patched with desert craft: a wall cut into layered, cross-bedded sandstone with
 * the chisel marks still on it, a sand-scoured metal beam for the header, pages of undyed woven tent
 * cloth with a stitched hem, indigo-glazed clay tiles for buttons, a dark slate screen glowing amber in a
 * scoured metal bezel for the hero card, and sealed water lamps for status.
 * Mood reference only (desert-planet novels and films): no names, symbols or art from any work.
 * Uses ../lib/textures.js. Every painter takes real screen pixels (W, H) plus opt.scale
 * (devicePixelRatio); light from the top left; nothing repeats.
 */
(function (global) {
  'use strict';
  const T = global.TFTex;
  const { mulberry32, Fbm, Cells } = T;
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const sstep = (e0, e1, x) => { const t = clamp01((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const pxNoise = (X, Y, s) => { let n = Math.imul(X, 0x27d4eb2d) ^ Math.imul(Y + 0x9e37, 0x165667b1) ^ s; n ^= n >>> 15; n = Math.imul(n, 0x85ebca6b); n ^= n >>> 13; n = Math.imul(n, 0xc2b2ae35); n ^= n >>> 16; return (n >>> 0) / 4294967296 - 0.5; };
  const hash = (a, b) => { let n = Math.imul(a, 0x27d4eb2d) ^ Math.imul(b + 0x51ed, 0x165667b1); n ^= n >>> 15; n = Math.imul(n, 0x85ebca6b); n ^= n >>> 13; return (n >>> 0) / 4294967296; };
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  const sdRound = (px, py, w, h, rr) => { const qx = Math.abs(px - w / 2) - (w / 2 - rr), qy = Math.abs(py - h / 2) - (h / 2 - rr); return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - rr; };
  // shade a height map lit from the top left: >0 where a slope faces the light
  const slopeLit = (hm, W, H, X, Y, k) => hm[Math.min(H - 1, Y + k) * W + Math.min(W - 1, X + k)] - hm[Math.max(0, Y - k) * W + Math.max(0, X - k)];

  // ---------------------------------------------------------------------
  // 1. ROCK-CUT SANDSTONE (whole screen). A wall cut straight into a cliff of
  //    wind-laid sandstone: beds of rust, ochre and cream each their own
  //    thickness, and inside each bed fine laminae slanting at their own angle
  //    (cross-bedding, the frozen faces of old dunes). Softer beds have weathered
  //    back a little. The wall is dressed with a pick: short parallel grooves in
  //    rows, each row its own slant. Relief from a height map lit from the top left.
  // ---------------------------------------------------------------------
  function rock(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const warp = Fbm(Math.max(3, Math.round(cw / 260)), Math.max(3, Math.round(ch / 260)), 3, r), tone = Fbm(Math.max(4, Math.round(cw / 90)), Math.max(4, Math.round(ch / 90)), 4, r);
    const grain = Fbm(Math.max(20, Math.round(cw / 4)), Math.max(20, Math.round(ch / 4)), 3, r), stain = Fbm(Math.max(3, Math.round(cw / 200)), Math.max(3, Math.round(ch / 200)), 3, r);
    // beds: thickness 26..90 px
    const beds = []; for (let y = -40; y < ch + 120;) { const t = 26 + r() * 64; beds.push({ y0: y, t, hard: r(), ang: (0.22 + r() * 0.4) * (r() < 0.8 ? 1 : -1), per: 5 + r() * 5, col: r() }); y += t; }
    const PAL = [[178, 96, 56], [204, 132, 80], [222, 168, 112], [190, 112, 66], [232, 194, 140], [160, 84, 50]];
    const hm = new Float32Array(W * H), cb = new Float32Array(W * H * 3);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch, j = Y * W + X;
      const yy = py + (warp(u, v) - 0.5) * 18;                                   // beds wander gently
      let k = 0; while (k < beds.length - 1 && beds[k + 1].y0 <= yy) k++;
      const b = beds[k], f = (yy - b.y0) / b.t;
      // laminae: thin straight partings at the bed's own slant, each lamina its own tone
      const ph = (yy - b.y0 + px * b.ang) / b.per + (warp(v, u) - 0.5) * 1.2, li = Math.floor(ph), fr = ph - li;
      const lam = (hash(li, k * 31 + 5) - 0.5) * 0.9 - (1 - sstep(0, 0.12, fr)) * 0.8;
      const ci = Math.floor(b.col * PAL.length), c2 = PAL[(ci + 1) % PAL.length];
      let col = mix(PAL[ci], c2, sstep(0.2, 0.9, f) * 0.35).map(q => q * (0.93 + (tone(u, v) - 0.5) * 0.18) * (1 + lam * 0.11) * (0.94 + (grain(u, v) - 0.5) * 0.22));
      col = mix(col, [120, 64, 40], sstep(0.62, 0.8, stain(u, v)) * 0.3);         // iron staining run down from seeps
      // pick marks: scattered short grooves, all in one patch slanting the same way
      // (one stretch of work by one hand), lengths and spacing never even
      let mark = 0; const pc = Math.floor(px / 16), pr = Math.floor(py / 16);
      for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
        const qx = pc + ox, qy = pr + oy; if (hash(qx * 7 + 3, qy) > 0.42) continue;
        const gx = (qx + hash(qx, qy + 11)) * 16, gy = (qy + hash(qx + 5, qy)) * 16;
        const pa = Math.floor(gx / 170 + hash(Math.floor(gy / 120), 4)), an = 1.0 + (hash(pa, Math.floor(gy / 120)) - 0.5) * 0.9 + (hash(qx, qy + 77) - 0.5) * 0.18;
        const L = 5 + hash(qx + 9, qy + 9) * 9, ddx = Math.cos(an), ddy = Math.sin(an), rx = px - gx, ry = py - gy;
        const t = Math.max(-L, Math.min(L, rx * ddx + ry * ddy)), e = Math.hypot(rx - t * ddx, ry - t * ddy);
        if (e < 1.3) mark = Math.max(mark, (1 - e / 1.3) * (0.5 + 0.5 * hash(qx + 2, qy + 3)) * (1 - Math.abs(t) / L * 0.6));
      }
      const recess = (1 - b.hard) * 0.35 * Math.sin(f * Math.PI);                 // soft beds weathered back
      hm[j] = -recess - mark * 0.14 + lam * 0.015 + (grain(u, v) - 0.5) * 0.14 - sstep(0.94, 1, f) * 0.1 * (1 - b.hard);
      cb[j * 3] = col[0]; cb[j * 3 + 1] = col[1]; cb[j * 3 + 2] = col[2];
    }
    const k = Math.max(1, Math.round(sc * 1.2));
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, j = Y * W + X, lit = slopeLit(hm, W, H, X, Y, k) * 3.2;
      const m = (1 + Math.max(-0.4, Math.min(0.4, lit))) * (0.88 + hm[j] * 0.3);
      const sg = pxNoise(X, Y, seed) * 0.16 + pxNoise(X >> 1, Y >> 1, seed + 3) * 0.08; d[i] = cb[j * 3] * m * (1 + sg); d[i + 1] = cb[j * 3 + 1] * m * (1 + sg); d[i + 2] = cb[j * 3 + 2] * m * (1 + sg * 0.9); d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 2. SAND-SCOURED BEAM (header, its own size). A length of salvaged hull
  //    beam: warm grey metal frosted dull by blowing sand (fine pits, no shine),
  //    a few long scratches along it, the paint long gone but for a faded band of
  //    old orange in places, domed bolts at intervals, a rounded top edge lit and
  //    a shadowed underside; sand lodged along the lower lip.
  // ---------------------------------------------------------------------
  function beam(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const tone = Fbm(Math.max(4, Math.round(cw / 60)), 3, 4, r), paint = Fbm(Math.max(4, Math.round(cw / 40)), 4, 4, r), scr = Fbm(Math.max(6, Math.round(cw / 120)), Math.max(30, Math.round(ch * 1.2)), 2, r);
    const bolts = []; for (let x = 60 + r() * 60; x < cw - 30; x += 170 + r() * 90) bolts.push(x);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      let col = [150, 140, 126].map(q => q * (0.92 + (tone(u, v) - 0.5) * 0.2));
      const p = paint(u, v * 0.3); if (p > 0.72 && v > 0.3 && v < 0.7) col = mix(col, [160, 112, 80], sstep(0.72, 0.82, p) * 0.18);
      if (Math.abs(scr(u, v) - 0.5) < 0.004) col = col.map(q => q * 1.14);         // long faint scratches
      col = col.map(q => q * (1 + pxNoise(X, Y, seed) * 0.16));                     // frosted pits at screen pixels
      const vt = py / ch;                                                          // rounded edges: lit top, dark under
      col = col.map(q => q * (vt < 0.12 ? 1 + (0.12 - vt) * 2.2 : vt > 0.84 ? 1 - (vt - 0.84) * 3.2 : 1));
      if (vt > 0.86) col = mix(col, [196, 158, 108], sstep(0.45, 0.75, tone(u * 3, v)) * 0.4);   // sand on the lower lip
      for (const bx of bolts) for (const by of [11, ch - 15]) { const dx = px - bx, dy = py - by, dd = Math.hypot(dx, dy); if (dd < 6.5) { const n = (dx * -0.6 + dy * -0.8) / 6.5; col = [128, 120, 108].map(q => q * (1 + n * 0.45) * (dd > 5.4 ? 0.7 : 1)); } else if (dd < 9 && dx + dy > 0) col = col.map(q => q * (0.7 + 0.3 * (dd - 6.5) / 2.5)); }
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 3. TENT CLOTH (pages, each its own size). Undyed plain-weave cloth of
  //    coarse hair yarn: the weave drawn at screen pixels (over and under), each
  //    yarn its own thickness with slubs, the colour of dust and camel hair, a
  //    faint sun-fade, and a turned hem round the edge held by a running stitch.
  // ---------------------------------------------------------------------
  function cloth(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const tone = Fbm(Math.max(3, Math.round(cw / 120)), Math.max(3, Math.round(ch / 120)), 4, r), dust = Fbm(Math.max(3, Math.round(cw / 60)), Math.max(3, Math.round(ch / 60)), 3, r);
    const P = 2.4 * sc, hem = 9, raw = 2.5;
    const rowT = new Float32Array(Math.ceil(H / P) + 2).map((_, k) => 0.8 + hash(k, seed & 1023) * 0.4), colT = new Float32Array(Math.ceil(W / P) + 2).map((_, k) => 0.8 + hash(seed & 1023, k) * 0.4);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const e = Math.min(px, py, cw - px, ch - py) + (hash(Math.floor(px / 1.5), Math.floor(py / 1.5)) - 0.5) * 1.2;
      if (e < 0) { d[i + 3] = 0; continue; }
      const cx = Math.floor(X / P), cy = Math.floor(Y / P), fx = (X / P) - cx, fy = (Y / P) - cy, over = (cx + cy) & 1;
      const tw = over ? colT[cx] : rowT[cy], across = over ? fx : fy;              // the yarn on top here and how far across it
      const round = Math.sin(clamp01(across) * Math.PI) * tw, gap = round < 0.25 ? 0.93 : 1;
      let col = [212, 192, 156].map(q => q * (0.9 + (tone(u, v) - 0.5) * 0.18) * (0.95 + 0.07 * round) * gap * (0.985 + hash(over ? cx : cy, over ? 3 : 5) * 0.03));
      col = mix(col, [176, 150, 112], sstep(0.55, 0.85, dust(u, v)) * 0.35);
      col = mix(col, [214, 196, 162], sstep(0.4, 0, v) * 0.18);                    // sun-faded toward the top
      if (e < hem) { col = col.map(q => q * (e < raw ? 0.86 : 0.94)); if (Math.abs(e - hem) < 0.6) col = col.map(q => q * 0.8); }   // turned hem, its folded edge
      const sd = Math.abs(e - hem / 2 - 0.5);                                       // running stitch inside the hem
      if (sd < 0.6) { const along = (Math.abs(px - cw / 2) < Math.abs(py - ch / 2) * cw / ch ? py : px); if ((along % 8) < 4.5) col = mix([110, 82, 56], [150, 118, 84], sd < 0.3 ? 1 : 0.4); }
      if (e > ch / 2 - 1) col = col.map(q => q * 0.995);
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * clamp01(e * sc);
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 4. INDIGO TILE (buttons, each its own size). A fired clay tile dipped in a
  //    deep indigo glaze: the glaze pools darker in the middle and thins paler on
  //    the rounded rim, fine crackle in the glaze, a broad soft window gloss near
  //    the top, and at the corners the glaze has run thin enough to show the
  //    terracotta. Raised: lit on top, dark below; a soft cast shadow.
  // ---------------------------------------------------------------------
  function tile(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, textW: 60 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const crack = Cells(Math.max(3, Math.round(cw / 14)), Math.max(2, Math.round(ch / 14)), 0.9, r), tone = Fbm(Math.max(3, Math.round(cw / 30)), 3, 3, r);
    const m = 3, rr = 6;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const sd = sdRound(px - m, py - m, cw - 2 * m, ch - 2 * m, rr), e = -sd;
      if (sd > 0) { const sh = 0.5 * clamp01((rr + 2 - sdRound(px - m - 1, py - m - 2, cw - 2 * m, ch - 2 * m, rr) - rr) / 3.5); d[i] = 10; d[i + 1] = 8; d[i + 2] = 14; d[i + 3] = 255 * sh; continue; }
      const rim = 1 - sstep(0, 5, e);
      let col = mix([26, 40, 96], [78, 108, 176], rim * 0.75).map(q => q * (0.92 + (tone(u, v) - 0.5) * 0.2));
      const corner = Math.hypot(Math.max(0, Math.abs(px - cw / 2) - (cw / 2 - m - rr)), Math.max(0, Math.abs(py - ch / 2) - (ch / 2 - m - rr)));
      if (corner > rr - 2.2 && e < 2.2) col = mix(col, [170, 92, 56], 0.75);          // bare terracotta where the glaze ran thin
      const cc = crack(u, v); if ((cc.f2 - cc.f1) * 14 < 0.35 && e > 3) col = col.map(q => q * 1.25 + 8);   // crackle
      const gx = sdRound(px - m + 0.5, py - m, cw - 2 * m, ch - 2 * m, rr) - sdRound(px - m - 0.5, py - m, cw - 2 * m, ch - 2 * m, rr);
      const gy = sdRound(px - m, py - m + 0.5, cw - 2 * m, ch - 2 * m, rr) - sdRound(px - m, py - m - 0.5, cw - 2 * m, ch - 2 * m, rr);
      col = col.map(q => q * (1 - (gx * 0.6 + gy * 0.8) * rim * 0.55));
      const gloss = Math.exp(-(((v - 0.22) / 0.16) ** 2)) * sstep(0, 0.25, u) * sstep(1, 0.7, u) * 0.3;   // soft window gloss
      col = mix(col, [220, 230, 250], gloss);
      d[i] = col[0] + pxNoise(X, Y, seed) * 3; d[i + 1] = col[1] + pxNoise(X, Y, seed) * 3; d[i + 2] = col[2] + pxNoise(X, Y, seed) * 3; d[i + 3] = 255 * clamp01(e * sc + 0.5);
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 5. AMBER SLATE (hero card, its own size). A salvaged data slate: a near
  //    black screen warmed by an amber backlight that glows from its lower edge,
  //    no repeating texture, a faint curved reflection top left, set in a bezel
  //    of the same sand-scoured metal as the beam, with sand caught in its corners.
  // ---------------------------------------------------------------------
  function slate(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const tone = Fbm(4, 4, 3, r), bz = 11;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const e = Math.min(px, py, cw - px, ch - py);
      let col;
      if (e < bz) {
        col = [140, 130, 116].map(q => q * (0.92 + (tone(u, v) - 0.5) * 0.2) * (1 + pxNoise(X, Y, seed) * 0.16));
        const upperLeft = (px < py ? px : py) === e && (px < cw - px && py < ch - py ? true : px === e || py === e);
        const top = py === e || px === e;
        if (e < 2.5) col = col.map(q => q * (top ? 1.18 : 0.72));
        if (e > bz - 2.5) col = col.map(q => q * (top ? 0.55 : 1.12));             // inner lip down to the glass: dark on top
        const cornerDist = Math.min(Math.hypot(px - bz, py - bz), Math.hypot(cw - px - bz, py - bz), Math.hypot(px - bz, ch - py - bz), Math.hypot(cw - px - bz, ch - py - bz));
        if (cornerDist < 7 && e > 3) col = mix(col, [198, 160, 110], 0.6 * (1 - cornerDist / 7));
        void upperLeft;
      } else {
        const ip = (py - bz) / (ch - 2 * bz), glow = Math.pow(ip, 2.2) * 0.9 + 0.08;
        col = mix([12, 9, 7], [92, 52, 14], glow * (0.85 + (tone(u, v) - 0.5) * 0.2));
        const ref = Math.exp(-(((u - 0.18) ** 2) / 0.02 + ((v - 0.12) ** 2) / 0.008)) * 0.12; col = mix(col, [200, 190, 170], ref);
        const inner = e - bz; if (inner < 6) col = col.map(q => q * (0.6 + 0.4 * inner / 6));
        col = col.map(q => q + pxNoise(X, Y, seed) * 2);
      }
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 6. WATER LAMP (status marks, 30 x 32). A sealed glass bead of water in a
  //    scoured metal collar. On: lit from within, a clear blue glowing hot at the
  //    centre with a soft halo. Off: dark water, a single cold highlight.
  // ---------------------------------------------------------------------
  function drop(w, h, seed, opt) {
    opt = Object.assign({ scale: 1, on: false }, opt || {});
    const sc = opt.scale, W = Math.round(w * sc), H = Math.round(h * sc), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cx = w / 2 - 0.5, cy = h / 2 - 0.5, R = 10.5, Rg = 7.6;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, x = (X + 0.5) / sc, y = (Y + 0.5) / sc, dx = x - cx, dy = y - cy, rr = Math.hypot(dx, dy);
      if (rr > R) {
        const sh = 0.5 * clamp01((R + 2 - Math.hypot(dx - 1, dy - 1.6)) / 3), halo = opt.on ? clamp01(1 - rr / 15) * 0.5 : 0;
        if (halo > sh * 0.3) { d[i] = 120; d[i + 1] = 200; d[i + 2] = 255; d[i + 3] = 255 * halo * halo; } else { d[i] = 6; d[i + 1] = 4; d[i + 2] = 2; d[i + 3] = 255 * sh; }
        continue;
      }
      let col;
      if (rr > Rg) { const n = (dx * -0.6 + dy * -0.8) / rr; col = [140, 130, 116].map(q => q * (1 + n * 0.35 * Math.sin((rr - Rg) / (R - Rg) * Math.PI)) * (1 + pxNoise(X, Y, seed) * 0.15)); }
      else {
        const t = rr / Rg;
        col = opt.on ? mix([230, 248, 255], [40, 130, 220], Math.pow(t, 0.8)) : mix([40, 62, 84], [14, 22, 32], t);
        const hl = Math.exp(-(((dx + 2.6) ** 2) + ((dy + 2.8) ** 2)) / 1.6); col = mix(col, [255, 255, 255], hl * 0.85);
        if (t > 0.86) col = col.map(q => q * 0.75);
      }
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * clamp01((R - rr) * sc + 0.5);
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  global.TFDune = { rock, beam, cloth, tile, slate, drop };
})(window);
