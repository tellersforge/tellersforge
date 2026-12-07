/* Teller's Forge skin textures: "Baroque Court" (18th century, Central Europe).
 * Derived from the Georgian Study (../imperial/imperial.js): same laid paper,
 * deckled edges and wax seals, moved to a Central European court of the
 * 1700s. New here: walnut panelling, a cream stucco frieze with gilt
 * mouldings, Meissen-style porcelain buttons (white glaze, cobalt line, gilt
 * rim) and a crimson velvet hero panel edged in gold braid.
 * Uses ../lib/textures.js (TFTex) and ../imperial/imperial.js (TFImp). See SOURCES.md.
 * Every painter takes real screen pixels (W, H) plus opt.scale (devicePixelRatio).
 */
(function (global) {
  'use strict';
  const T = global.TFTex, I = global.TFImp;
  const { mulberry32, Fbm } = T;
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const sstep = (e0, e1, x) => { const t = clamp01((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const pxNoise = (X, Y, s) => { let n = Math.imul(X, 0x27d4eb2d) ^ Math.imul(Y + 0x9e37, 0x165667b1) ^ s; n ^= n >>> 15; n = Math.imul(n, 0x85ebca6b); n ^= n >>> 13; n = Math.imul(n, 0xc2b2ae35); n ^= n >>> 16; return (n >>> 0) / 4294967296 - 0.5; };
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  // polished gold across a band: bright, with a dark reflection band taking most of it
  const GOLD = [[0, '#fbe6a0'], [0.18, '#e9c46a'], [0.34, '#a87a2c'], [0.55, '#7d5a20'], [0.72, '#b88934'], [0.88, '#f2d47c'], [1, '#c9973e']];
  function goldGrad(g, x0, y0, x1, y1) { const lg = g.createLinearGradient(x0, y0, x1, y1); GOLD.forEach(([o, c]) => lg.addColorStop(o, c)); return lg; }

  // 1. WALNUT PANELLING (whole screen): the shared plank wood in European
  //    walnut, a warm grey-brown with darker streaks, close grain, oiled.
  function walnut(W, H, seed, opt) {
    return T.oakTable(W, H, seed, Object.assign({ light: [128, 92, 62], dark: [58, 38, 24], ringDepth: 0.5, fibre: 0.5, size: 0.8 }, opt || {}));
  }

  // 1b. SANDSTONE ASHLAR (whole screen): the cut Elbe sandstone of Dresden's
  //    Baroque buildings, laid in courses of large dressed blocks with thin
  //    lime joints (running bond, each course shifted). Each block has its own
  //    warm grey-buff tone, a one-pixel sand grain, faint diagonal tooling from
  //    the mason's chisel, now and then soft iron bands (Liesegang rings) in a
  //    rust-ochre, and a lit top-left arris with a shadowed lower-right one.
  function ashlar(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, stone: '#a99878', dark: '#857359', iron: '#8e6338', joint: '#c4b89e', relief: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc, S = hex(opt.stone), D = hex(opt.dark), Fe = hex(opt.iron), J = hex(opt.joint);
    const BH = 92, BL = 230, JW = 1, BEV = 5;           // ashlar is fitted tight: a hairline joint, the edges worked back in a bevel
    const tone = Fbm(Math.max(3, Math.round(cw / 160)), Math.max(3, Math.round(ch / 160)), 5, r), band = Fbm(Math.max(3, Math.round(cw / 90)), Math.max(3, Math.round(ch / 90)), 3, r);
    const rough = Fbm(Math.max(8, Math.round(cw / 26)), Math.max(8, Math.round(ch / 26)), 5, r);   // the tooled, rock-like face
    const rowOff = [], rowLen = []; for (let k = 0; k < Math.ceil(ch / BH) + 2; k++) { rowOff.push(r() * BL); rowLen.push(BL * (0.85 + r() * 0.35)); }
    // pass 1: height map (page px of relief) and block id per pixel
    const Hm = new Float32Array(W * H), Bid = new Float32Array(W * H);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = Y * W + X, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, row = Math.floor(py / BH), L = rowLen[row];
      const bx = px + rowOff[row], col = Math.floor(bx / L), lx = bx - col * L, ly = py - row * BH;
      const e = Math.min(lx, L - lx, ly, BH - ly) - JW / 2;
      if (e < 0) { Hm[i] = -1.5; Bid[i] = -1; continue; }
      const bid = mulberry32((row * 7919 + col * 104729 + seed) | 0)();
      const bevel = sstep(0, BEV, e + (rough(px / cw, py / ch) - 0.5) * 4);      // edges worked back, a little ragged
      Hm[i] = (bevel * 4 + (rough(px / cw, py / ch) - 0.5) * 14 * bevel) * opt.relief; Bid[i] = bid;
    }
    // pass 2: colour, lit by the height map's slope (light from the top left)
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = Y * W + X, o = i * 4, bid = Bid[i];
      const hx = (Hm[i] - Hm[Y * W + Math.max(0, X - 1)]) * sc, hy = (Hm[i] - Hm[Math.max(0, Y - 1) * W + X]) * sc;
      const lit = clamp01(0.75 + (hx + hy) * 0.55);          // a slope rising to the right or down faces the top-left light
      if (bid < 0) {                                                        // recessed lime joint, in shadow
        const k = 0.62 + pxNoise(X, Y, seed) * 0.06; d[o] = J[0] * k; d[o + 1] = J[1] * k; d[o + 2] = J[2] * k; d[o + 3] = 255; continue;
      }
      const px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const t = clamp01((tone(u, v) - 0.3) * 1.1 + (bid - 0.5) * 0.5);
      let col3 = [lerp(S[0], D[0], t), lerp(S[1], D[1], t), lerp(S[2], D[2], t)];
      if (bid > 0.8) { const b = Math.sin((band(u, v) * 9 + bid * 6) * Math.PI); const fe = sstep(0.8, 0.99, b) * 0.18; col3 = [lerp(col3[0], Fe[0], fe), lerp(col3[1], Fe[1], fe), lerp(col3[2], Fe[2], fe)]; }
      const k = (0.5 + 0.7 * lit) * (1 + pxNoise(X, Y, seed + 1) * 0.08);
      d[o] = col3[0] * k; d[o + 1] = col3[1] * k; d[o + 2] = col3[2] * k; d[o + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // 2. STUCCO FRIEZE (header, its own size): smooth cream lime stucco of a
  //    Baroque interior, polished almost to a sheen, soft tone and a fine
  //    tooth, between two gilt astragals (round gold mouldings) along the top
  //    and bottom. The title is gilt Fraktur in CSS.
  function stucco(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, base: '#efe6cf', shade: '#d9ccab' }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc, tone = Fbm(Math.max(3, Math.round(cw / 180)), 2, 5, r), B = hex(opt.base), S = hex(opt.shade);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc;
      const t = clamp01((tone(px / cw, py / ch) - 0.35) * 1.2 + (py / ch) * 0.35);
      const k = 1 + pxNoise(X, Y, seed) * 0.025;
      d[i] = lerp(B[0], S[0], t) * k; d[i + 1] = lerp(B[1], S[1], t) * k; d[i + 2] = lerp(B[2], S[2], t) * k; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    g.save(); g.scale(sc, sc);
    for (const y of [5, ch - 5]) {                                          // gilt astragals: round gold bars with a shadow below
      g.fillStyle = 'rgba(60,40,10,.35)'; g.fillRect(0, y - 1.2, cw, 4.4);
      g.fillStyle = goldGrad(g, 0, y - 2, 0, y + 2); g.fillRect(0, y - 2, cw, 4);
    }
    g.restore();
    return c;
  }

  // 3. PORCELAIN BUTTON (each button, its own size): a small plaque of hard
  //    paste porcelain in the Meissen manner: a white glaze with a faint cool
  //    tint, glossy, lit from the top left with a soft window reflection, a
  //    hand-painted cobalt blue line set in from the edge (it wanders a
  //    fraction, as a brush does), a gilt rim, and a small blue dot at each end
  //    clear of the words. A rare glaze pinhole. Lettering in cobalt, in CSS.
  function porcelain(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, glaze: '#f5f4ef', cobalt: '#22408f' }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc, G = hex(opt.glaze), tone = Fbm(3, 2, 3, r);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, v = py / ch;
      let k = 1.02 - v * 0.1 + (tone(px / cw, v) - 0.5) * 0.03 + pxNoise(X, Y, seed) * 0.01;
      const e = Math.min(px, py, cw - px, ch - py); k *= 1 - (1 - sstep(0, 4, e)) * 0.12;   // rounded edge falls away from the light
      if (pxNoise(X, Y, seed + 3) > 0.49995) k *= 0.8;                                // pinhole
      d[i] = G[0] * k; d[i + 1] = G[1] * k; d[i + 2] = G[2] * Math.min(1.06, k * 1.02); d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    g.save(); g.scale(sc, sc);
    // soft window reflection, top left
    const rg = g.createLinearGradient(0, 0, 0, ch * 0.45); rg.addColorStop(0, 'rgba(255,255,255,.55)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = rg; g.fillRect(3, 2.5, cw * 0.55, ch * 0.4);
    // hand-painted cobalt line
    const inset = ch < 36 ? 4 : 5.5, wob = () => (r() - 0.5) * 0.5;
    g.strokeStyle = opt.cobalt; g.globalAlpha = 0.85; g.lineWidth = 0.9; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(inset + wob(), inset + wob()); g.lineTo(cw - inset + wob(), inset + wob()); g.lineTo(cw - inset + wob(), ch - inset + wob()); g.lineTo(inset + wob(), ch - inset + wob()); g.closePath(); g.stroke();
    const free = opt.textW == null ? 0 : (cw - opt.textW) / 2 - inset;
    if (free >= 9) for (const x of [inset + free * 0.45, cw - inset - free * 0.45]) { g.fillStyle = opt.cobalt; g.beginPath(); g.arc(x, ch / 2, 1.3, 0, 7); g.fill(); }
    g.globalAlpha = 1;
    // gilt rim
    g.lineWidth = 1.4; g.strokeStyle = goldGrad(g, 0, 0, 0, ch); g.strokeRect(0.7, 0.7, cw - 1.4, ch - 1.4);
    g.restore();
    return c;
  }

  // 4. CRIMSON VELVET PANEL (hero card, its own size): silk velvet as hung
  //    in court rooms. The pile catches light by its direction, so the
  //    surface shows soft brighter and darker patches where it was brushed
  //    or crushed; a fine one-pixel pile speckle; edges darker where the
  //    pile turns away. Edged with gold galloon braid (diagonal twill strokes)
  //    pressed down onto it.
  function velvet(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, base: '#6e1420', deep: '#3a0710' }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc, crush = Fbm(Math.max(3, Math.round(cw / 70)), Math.max(3, Math.round(ch / 70)), 4, r), B = hex(opt.base), D = hex(opt.deep);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc;
      const s = crush(px / cw, py / ch), e = Math.min(px, py, cw - px, ch - py);
      let t = clamp01(0.55 + (s - 0.5) * 0.3) * (0.8 + 0.2 * sstep(0, 30, e));   // crush kept very faint (Danny: strong patches read as CG clouds)
      const k = 1 + pxNoise(X, Y, seed) * 0.09 + sstep(0.62, 0.75, s) * 0.025;    // pile speckle, sheen where brushed
      d[i] = lerp(D[0], B[0], t) * k; d[i + 1] = lerp(D[1], B[1], t) * k; d[i + 2] = lerp(D[2], B[2], t) * k; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    g.save(); g.scale(sc, sc);
    const bw = 6;                                                            // gold galloon braid round the edge
    g.fillStyle = 'rgba(20,2,4,.5)'; g.fillRect(bw, bw, cw - 2 * bw, 1.5); g.fillRect(bw, bw, 1.5, ch - 2 * bw);  // its shadow on the velvet
    g.beginPath(); g.rect(0, 0, cw, ch); g.rect(bw, bw, cw - 2 * bw, ch - 2 * bw); g.clip('evenodd');
    g.fillStyle = '#8a6424'; g.fillRect(0, 0, cw, ch);
    g.lineWidth = 1.1;
    for (let k = -ch; k < cw + ch; k += 2.2) { g.strokeStyle = goldGrad(g, k, 0, k + 3, 3); g.beginPath(); g.moveTo(k, 0); g.lineTo(k + ch, ch); g.stroke(); }
    g.strokeStyle = 'rgba(40,20,4,.6)'; g.lineWidth = 0.8; g.strokeRect(0.4, 0.4, cw - 0.8, ch - 0.8); g.strokeRect(bw - 0.4, bw - 0.4, cw - 2 * bw + 0.8, ch - 2 * bw + 0.8);
    g.restore();
    return c;
  }

  global.TFBar = { walnut, ashlar, stucco, porcelain, velvet, paper: I.laidPaper, deckle: I.deckle, waxSeal: I.waxSeal };
})(window);
