/* Teller's Forge skin textures: "Roman Villa" (ancient Rome).
 * The dining room of a Roman town house in the early Empire: a fresco wall in
 * the Pompeian manner (cinnabar red panels in painted ochre and black frames
 * over a black dado, aged, crazed and flaking), a white marble cornice with
 * the title cut in square capitals, papyrus sheets for pages, black-and-white
 * mosaic panels for buttons, a wax tablet in a wooden frame for the hero, and
 * coins for status (a gold coin for On, a worn bronze one for Off).
 * Uses ../lib/textures.js. See SOURCES.md.
 * Every painter takes real screen pixels (W, H) plus opt.scale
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
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  // ---------------------------------------------------------------------
  // 1. FRESCO WALL (whole screen). Pigment laid into wet lime plaster:
  //    tall panels of cinnabar red, each its own width, framed by painted
  //    bands (a black line, an ochre band) with narrow black uprights
  //    between panels, over a black dado and under a narrow ochre frieze.
  //    The paint is uneven where the brush went, faded in patches, crazed
  //    with fine cracks, and in places flaked off to the pale plaster.
  // ---------------------------------------------------------------------
  function fresco(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc;
    const tone = Fbm(Math.max(4, Math.round(cw / 90)), Math.max(4, Math.round(ch / 90)), 4, r), fade = Fbm(Math.max(3, Math.round(cw / 220)), Math.max(3, Math.round(ch / 220)), 4, r);
    const brush = Fbm(Math.max(10, Math.round(cw / 12)), Math.max(10, Math.round(ch / 30)), 3, r), flake = Fbm(Math.max(4, Math.round(cw / 120)), Math.max(4, Math.round(ch / 120)), 5, r), crumb = Fbm(Math.max(10, Math.round(cw / 8)), Math.max(10, Math.round(ch / 8)), 2, r);
    const craze = Cells(Math.max(6, Math.round(cw / 26)), Math.max(6, Math.round(ch / 26)), 0.95, r), cwarp = Fbm(Math.max(6, Math.round(cw / 40)), Math.max(6, Math.round(ch / 40)), 2, r);
    const dado = ch * (0.8 + r() * 0.05), frieze = ch * 0.06;
    const panels = []; let x = -r() * 120; while (x < cw) { const w = 240 + r() * 120; panels.push({ x, w }); x += w + 34; }
    const red = [150, 36, 26], ochre = [196, 146, 60], black = [26, 22, 20], plaster = [214, 200, 176], green = [70, 92, 66];
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      let col;
      if (py > dado) col = black;
      else if (py < frieze) col = ochre;
      else if (py < frieze + 3) col = black;
      else {
        let pi = -1; for (let k = 0; k < panels.length; k++) if (px >= panels[k].x && px < panels[k].x + panels[k].w) { pi = k; break; }
        if (pi < 0) col = black;                                                 // narrow black uprights between panels
        else {
          const p = panels[pi], e = Math.min(px - p.x, p.x + p.w - px, py - frieze - 3, dado - py);
          col = red;
          if (e < 5) col = ochre; else if (e < 7) col = black; else if (e > 18 && e < 19.6) col = mix(red, ochre, 0.7);   // painted frame lines
          if (pi % 2 === 1 && e > 40 && e < 41.5) col = green;                  // a thin green inner line on alternate panels
        }
      }
      if (py > dado - 2 && py < dado) col = ochre;
      // the brush: uneven pigment, slightly streaky
      col = col.map(q => q * (0.9 + (tone(u, v) - 0.5) * 0.25 + (brush(u, v) - 0.5) * 0.12) + pxNoise(X, Y, seed) * 4);
      // fading: the pigment wears thin in small soft patches (no big clouds)
      col = mix(col, plaster, sstep(0.55, 0.85, fade(u, v)) * 0.16 * (0.6 + crumb(u, v) * 0.8));
      // crazing: fine warped cracks
      const cc = craze(u + (cwarp(u, v) - 0.5) * 0.02, v + (cwarp(v, u) - 0.5) * 0.02), cr = (cc.f2 - cc.f1) * 26 * sc;
      if (cr < 0.8) col = col.map(q => q * (0.72 + 0.28 * cr / 0.8));
      // flaked losses (more of them low on the wall, where damp rises). A loss is a shallow recess:
      // inside it, the rim on its upper-left is in shadow, the rim on its lower-right catches light.
      // The paint layer comes off first to the smooth white finishing coat (intonaco); in the deepest
      // part that coat is gone too, down to the coarse sandy brown base coat (arriccio).
      const low = sstep(0.35, 1.0, v) * 0.05;
      const flAt = (uu, vv) => flake(uu, vv) + (crumb(uu, vv) - 0.5) * 0.12 + low;
      const fl = flAt(u, v);
      if (fl > 0.765) {
        const dd = 0.9 / cw;
        const slope = (flAt(u - dd, v - dd * cw / ch) - flAt(u + dd, v + dd * cw / ch)) * 60;   // >0: pixel lies near the loss's upper-left rim
        const depth = fl - 0.765;
        let pl = plaster.map(q => q * (0.94 + (tone(v, u) - 0.5) * 0.1 + pxNoise(X, Y, seed + 4) * 0.08));
        if (depth > 0.035) { const s2 = pxNoise(X >> 1, Y >> 1, seed + 9); pl = [168, 146, 118].map(q => q * (0.9 + s2 * 0.35)); }
        const rim = 1 - sstep(0, 0.012, depth);
        col = pl.map(q => q * (1 - rim * Math.max(-0.25, Math.min(0.45, slope)) * 0.9));
      }
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 2. MARBLE CORNICE (header, its own size). White marble with soft grey
  //    veins (warped, stretched, faint) and a warm patina, carved as a
  //    cornice: a lit ovolo along the top, a shaded cove, a dentil course of
  //    small blocks (each its own width, lit on top, shadowed underneath).
  //    The title is cut in square capitals in CSS (dark on top, light below:
  //    it reads cut in).
  // ---------------------------------------------------------------------
  function cornice(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc, vein = Fbm(Math.max(3, Math.round(cw / 120)), Math.max(3, Math.round(ch / 40)), 5, r), tone = Fbm(4, 2, 4, r);
    const dent = []; let x = 0; while (x < cw) { const w = 13 + r() * 3; dent.push(x); x += w + 7 + r() * 2; } dent.push(cw + 30);
    const dTop = ch - 18, dBot = ch - 7;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const vv = vein(u, v), vl = Math.abs(vv - 0.5);
      let col = [228, 222, 210].map(q => q * (0.95 + (tone(u, v) - 0.5) * 0.08) + pxNoise(X, Y, seed) * 3);
      if (vl < 0.02) col = mix(col, [150, 150, 154], (1 - vl / 0.02) * 0.4);
      let k = 1;
      const t = py / ch;
      if (py < 6) k = 1.15 - py * 0.02; else if (py < 8) k = 0.7;
      else if (py < dTop - 4) k = 0.86 + 0.18 * Math.sin((py - 8) / (dTop - 12) * Math.PI);
      else if (py < dTop) k = 0.6;
      else if (py < dBot) {
        // dentils: blocks proud of the face; the face between them is in shadow
        let inBlock = false, bx = 0; for (let j = 0; j < dent.length - 1; j++) { if (px >= dent[j] && px < dent[j] + 14) { inBlock = true; bx = px - dent[j]; break; } }
        if (inBlock) k = py < dTop + 1.5 ? 1.18 : bx < 1.5 ? 1.08 : bx > 12.5 ? 0.72 : 0.98; else k = 0.52;
      } else if (py < dBot + 2) k = 0.55; else k = 0.92;
      col = col.map(q => q * k);
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 3. PAPYRUS (each page, its own size). Two layers of pith strips pressed
  //    across each other: the top layer's horizontal strips show clearly,
  //    each its own width with a darker overlap at its edge, long fibres
  //    running along them; the lower layer's vertical strips show faintly
  //    through. Warm straw colour, darker toward the ragged edges.
  // ---------------------------------------------------------------------
  function papyrus(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc;
    const fibre = Fbm(Math.max(3, Math.round(cw / 120)), Math.max(30, Math.round(ch / 1.3)), 3, r, 0.6), fibreV = Fbm(Math.max(30, Math.round(cw / 1.3)), Math.max(3, Math.round(ch / 120)), 2, r), tone = Fbm(4, 4, 4, r), edgeN = Fbm(Math.max(8, Math.round(cw / 6)), Math.max(8, Math.round(ch / 6)), 3, r);
    const hs = [0]; while (hs[hs.length - 1] < ch) hs.push(hs[hs.length - 1] + 18 + r() * 16);
    const vs = [0]; while (vs[vs.length - 1] < cw) vs.push(vs[vs.length - 1] + 22 + r() * 18);
    const near = (arr, p) => { let m = 99; for (const q of arr) { const dd = p - q; if (dd >= 0 && dd < m) m = dd; } return m; };
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const e = Math.min(px, py, cw - px, ch - py), a = clamp01((e - 1 - (edgeN(u, v) - 0.5) * 3) * sc + 0.5);
      if (a <= 0) { d[i + 3] = 0; continue; }
      let col = [222, 198, 146].map(q => q * (0.94 + (tone(u, v) - 0.5) * 0.12));
      col = col.map(q => q * (0.93 + (fibre(u, v) - 0.5) * 0.22 + (fibreV(u, v) - 0.5) * 0.06) + pxNoise(X, Y, seed) * 4);
      const hy = near(hs, py); if (hy < 2.5) col = col.map(q => q * (0.86 + 0.14 * hy / 2.5));                // overlap of the horizontal strips
      const vx = near(vs, px); if (vx < 2) col = col.map(q => q * (0.95 + 0.05 * vx / 2));                    // lower strips, faint
      col = mix(col, [150, 112, 66], (1 - sstep(0, 26, e)) * 0.4);
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * a;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 4. MOSAIC PANEL (each button, its own size). Small cut stones (tesserae)
  //    set in rows in pale grout (opus tessellatum): a field of white
  //    limestone, each stone its own size and tone, inside a border of black
  //    stones. Each tessera's edge is lit on its upper-left side and a touch
  //    darker on its lower-right (set a little proud of the grout).
  // ---------------------------------------------------------------------
  function mosaic(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc, m = 3, ts = 6.2, gr = 0.9;
    const rows = Math.max(3, Math.round((ch - 2 * m) / ts)), rh = (ch - 2 * m) / rows, rowOff = []; for (let k = 0; k < rows; k++) rowOff.push(r() * ts);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc;
      const ex = Math.min(px - m, cw - m - px), ey = Math.min(py - m, ch - m - py);
      const shA = 0.45 * clamp01((Math.min(px - m - 1.4, cw - m - px + 1.4, py - m - 2.2, ch - m - py + 2.2) + 2.5) / 3);
      if (ex < 0 || ey < 0) { d[i] = 12; d[i + 1] = 8; d[i + 2] = 4; d[i + 3] = 255 * clamp01(shA); continue; }
      const row = Math.min(rows - 1, Math.floor((py - m) / rh)), ly = (py - m) - row * rh;
      const border = row === 0 || row === rows - 1 || ex < rh;
      const cx = Math.floor((px - m + rowOff[row]) / ts), lx = (px - m + rowOff[row]) - cx * ts;
      const id = pxNoise(cx, row, seed + 7), wj = ts - 0.6 - (pxNoise(cx, row, seed + 9) + 0.5) * 0.6;
      let col;
      if (lx > wj || ly > rh - gr || lx < 0.2) col = [196, 186, 168].map(q => q * 0.82);            // grout
      else {
        col = border ? [36, 32, 30].map(q => q * (0.9 + id * 0.4)) : [232, 226, 212].map(q => q * (0.94 + id * 0.12));
        if (lx < 1 || ly < 1) col = col.map(q => q * 1.08 + 6); else if (wj - lx < 1 || rh - gr - ly < 1) col = col.map(q => q * 0.85);
        col = col.map(q => q + pxNoise(X, Y, seed) * 3);
      }
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 5. WAX TABLET (hero card, its own size). A wooden tablet (tabula
  //    cerata): a pale beech frame with a rounded, lit top-left edge, and a
  //    recessed bed of dark beeswax, smoothed with the flat end of the
  //    stylus (soft sheen strokes) and faint traces of old writing that
  //    were rubbed out. The frame's inner lip is dark above and light
  //    below (the wax bed is sunk).
  // ---------------------------------------------------------------------
  function waxTablet(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, fr: 14 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc, fr = opt.fr;
    const wood = T.oakTable(W, H, seed + 4, { scale: sc, oneBoard: true, light: [206, 170, 120], dark: [158, 120, 76], ringDepth: 0.35, fibre: 0.4, size: 0.6 });
    const wd = wood.getContext('2d').getImageData(0, 0, W, H).data, c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const und = Fbm(Math.max(2, Math.round(cw / 150)), Math.max(2, Math.round(ch / 150)), 2, r), tone = Fbm(3, 3, 4, r);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const e = Math.min(px, py, cw - px, ch - py), a = clamp01(e * sc + 0.5), inner = e - fr;
      // a smooth (soft-min) distance to the edge gives a normal that turns round each corner instead of flipping
      // at a hard mitre; facing = how much a slope there faces the light (top left): >0 lit, <0 in shade
      const kk = 1.6, v0 = Math.exp(-px / kk), v1 = Math.exp(-py / kk), v2 = Math.exp(-(cw - px) / kk), v3 = Math.exp(-(ch - py) / kk), vs = v0 + v1 + v2 + v3 || 1;
      const gx = (v0 - v2) / vs, gy = (v1 - v3) / vs, gl = Math.hypot(gx, gy) || 1, facing = (gx * 0.6 + gy * 0.8) / gl;   // outward normal = -(gx, gy)... lit when it points up-left
      const upperLeft = facing > 0;
      let col;
      if (inner < 0) {
        col = [wd[i], wd[i + 1], wd[i + 2]];
        if (e < 3.5) { const pr = Math.pow(1 - e / 3.5, 1.3); col = col.map(q => q * (1 + pr * (facing > 0 ? 0.2 : 0.34) * facing)); }   // rounded outer edge: lit top left, reads raised
        if (inner > -2.5) { const pr = Math.sin(Math.PI * (inner + 2.5) / 2.5 * 0.5 + Math.PI * 0.25); col = col.map(q => q * (1 - pr * (facing > 0 ? 0.42 : 0.14) * facing)); }   // inner lip into the sunk bed: dark on top
      } else {
        // dark beeswax, smoothed flat with the stylus's spatula end: a gently uneven surface (large, soft
        // undulations) whose slopes facing the light pick up a broad, soft sheen; no streaks, no residue
        col = [46, 34, 22].map(q => q * (0.94 + (tone(u, v) - 0.5) * 0.12));
        const dd = 3 / Math.max(cw, ch), slope = (und(u + dd, v + dd) - und(u - dd, v - dd)) * 5;   // >0 facing the top left
        const lobe = Math.exp(-((u - 0.3) * (u - 0.3) * 3 + (v - 0.25) * (v - 0.25) * 5));             // the window's reflection, broad
        const sh = clamp01(0.25 + slope) * lobe;
        col = mix(col, [118, 98, 74], sh * 0.55);
        col = col.map(q => q * (1 + slope * 0.06) + pxNoise(X >> 1, Y >> 1, seed + 2) * 2.5);   // fine tooth of the wax
        if (inner < 5) { const sh = Math.max(0, facing) * Math.pow(1 - inner / 5, 1.5); col = col.map(q => q * (1 - 0.45 * sh)); }
        col = col.map(q => q + pxNoise(X, Y, seed) * 3);
      }
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * a;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 6. COIN (status marks, 30 x 32). A struck coin seen from above: a
  //    raised rim (lit top-left), a worn field, a beaded ring and a low
  //    worn relief in the middle (no portrait or legend is drawn). On: a
  //    bright gold coin. Off: a dull, darkened bronze coin.
  // ---------------------------------------------------------------------
  function coin(w, h, seed, opt) {
    opt = Object.assign({ scale: 1, on: false }, opt || {});
    const sc = opt.scale, W = Math.round(w * sc), H = Math.round(h * sc), r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cx = w / 2 - 0.5, cy = h / 2 - 0.8, R = 10.5 + r() * 0.6, relief = Fbm(3, 3, 3, r);
    const hi = opt.on ? [252, 222, 120] : [140, 104, 64], lo = opt.on ? [150, 104, 26] : [58, 42, 26];
    // the portrait: a lean laureate head in profile facing right, as on Roman coins of the late Republic.
    // Drawn as a silhouette, softened into a low relief height map, then lit from the top left.
    const hm = canvas(W, H), hg = hm.getContext('2d'), F = (R - 4.4) * sc, ox = cx * sc - F * 0.05, oy = cy * sc + F * 0.02;
    const P = (x, y) => [ox + x * F, oy + y * F];
    hg.filter = `blur(${Math.max(0.5, 0.5 * sc)}px)`;
    hg.fillStyle = '#808080';
    hg.beginPath();
    [[-0.3, 1.0], [-0.42, 0.5], [-0.56, 0.05], [-0.52, -0.32], [-0.32, -0.62], [-0.05, -0.74], [0.22, -0.66], [0.38, -0.45], [0.44, -0.22], [0.5, -0.1], [0.6, 0.06], [0.48, 0.14], [0.53, 0.25], [0.45, 0.31], [0.5, 0.43], [0.4, 0.55], [0.2, 0.6], [0.16, 1.0]].forEach(([x, y], k) => { const [X, Y] = P(x, y); k ? hg.lineTo(X, Y) : hg.moveTo(X, Y); });
    hg.closePath(); hg.fill();
    hg.fillStyle = '#c0c0c0';                                                // the laurel wreath, higher relief: leaves along a band
    for (let k = 0; k <= 7; k++) { const t = k / 7, [X, Y] = P(lerp(-0.5, 0.26, t), lerp(-0.02, -0.58, t) - Math.sin(t * Math.PI) * 0.12); hg.beginPath(); hg.ellipse(X, Y, F * 0.11, F * 0.055, -0.6 - t * 0.4, 0, 7); hg.fill(); }
    { const [X, Y] = P(-0.56, 0.05); hg.fillRect(X - F * 0.2, Y, F * 0.18, F * 0.06); hg.fillRect(X - F * 0.18, Y + F * 0.1, F * 0.14, F * 0.05); }   // the wreath ties
    hg.fillStyle = '#a8a8a8'; { const [X, Y] = P(0.02, 0.12); hg.beginPath(); hg.ellipse(X, Y, F * 0.08, F * 0.12, 0, 0, 7); hg.fill(); }   // ear
    const hd = hg.getImageData(0, 0, W, H).data, hAt = (X, Y) => hd[(Math.min(H - 1, Math.max(0, Y)) * W + Math.min(W - 1, Math.max(0, X))) * 4] / 255;
    const k1 = Math.max(1, Math.round(sc * 0.7));
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, dx = (X + 0.5) / sc - cx, dy = (Y + 0.5) / sc - cy, rr = Math.hypot(dx, dy);
      const sh = 0.5 * clamp01((R + 2 - Math.hypot(dx - 1, dy - 1.6)) / 3);
      if (rr > R + 0.5) { d[i] = 10; d[i + 1] = 6; d[i + 2] = 2; d[i + 3] = 255 * sh; continue; }
      const a = clamp01((R - rr) * sc + 0.5), lit = clamp01(0.5 - (dx + dy) / (R * 2.6));
      let t = 0.35 + lit * 0.5;
      if (rr > R - 1.6) t = 0.55 - (dx + dy) / rr * 0.42;                                // raised rim: bright toward the top left, fading round to dark
      else if (Math.abs(rr - (R - 3)) < 0.7 && Math.sin(Math.atan2(dy, dx) * 22) > 0) t += 0.25;   // beaded ring
      else if (rr < R - 3.7) {
        const hgt = relief((dx / R + 1) / 2, (dy / R + 1) / 2); t += (hgt - 0.5) * 0.15 - 0.08;   // the field sits a little darker (toned) than the rubbed relief
        const h0 = hAt(X, Y), slope = (hAt(X + k1, Y + k1) - hAt(X - k1, Y - k1)) * 2.0 / (k1 / sc);   // >0 on slopes facing the top left: bright (raised)
        t += h0 * 0.3 + Math.max(-0.45, Math.min(0.5, slope)) * 0.9;
        t -= (hgt - 0.5) * 0.25 * h0;                                         // wear on the high spots of the portrait
      }
      let col = mix(lo, hi, clamp01(t)).map(q => q + pxNoise(X, Y, seed) * 6);
      if (!opt.on) col = mix(col, [60, 80, 60], 0.12);                                   // a little green patina on the bronze
      const oa = a + sh * (1 - a), f = a / oa;
      d[i] = lerp(10, col[0], f); d[i + 1] = lerp(6, col[1], f); d[i + 2] = lerp(2, col[2], f); d[i + 3] = 255 * oa;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  global.TFRoman = { fresco, cornice, papyrus, mosaic, waxTablet, coin };
})(window);
