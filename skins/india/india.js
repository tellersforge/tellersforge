/* Teller's Forge skin: "Haveli Court" (Mughal-era Rajasthan, 17th c.).
 * A room off the courtyard of a merchant's haveli: a wall of red sandstone ashlar with carved stone lattice windows
 * (jali) letting through bright sun; a white marble band inlaid with small flowers of coloured stone; pages of cream
 * cotton block-printed with tiny faded sprigs; buttons of blackened bidri metal inlaid with silver; a hero card of
 * maroon silk brocade woven with gold; small set jewels for status. Materials and crafts only: no religious images.
 * Uses ../lib/textures.js. Every painter takes real screen pixels (W, H) plus opt.scale (devicePixelRatio);
 * light from the top left; nothing repeats.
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
  const hash = (a, b) => { let n = Math.imul(a, 0x27d4eb2d) ^ Math.imul(b + 0x51ed, 0x165667b1); n ^= n >>> 15; n = Math.imul(n, 0x85ebca6b); n ^= n >>> 13; return (n >>> 0) / 4294967296; };
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  const sdRound = (px, py, w, h, rr) => { const qx = Math.abs(px - w / 2) - (w / 2 - rr), qy = Math.abs(py - h / 2) - (h / 2 - rr); return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - rr; };
  const slopeLit = (hm, W, H, X, Y, k) => hm[Math.min(H - 1, Y + k) * W + Math.min(W - 1, X + k)] - hm[Math.max(0, Y - k) * W + Math.max(0, X - k)];
  const GOLD = [212, 170, 84], SILVER = [214, 216, 214];

  // jali lattice: true where the stone is pierced. Hexagonal grid of six-point stars, bars between them.
  function jaliHole(x, y) {
    const s = 14, hx = x / s, hy = y / (s * 0.866);
    const row = Math.floor(hy), ox = (row & 1) * 0.5, col = Math.floor(hx - ox);
    let best = 9; for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { const rr = row + dr, cc = col + dc, cx = (cc + 0.5 + (rr & 1) * 0.5) * s, cy = (rr + 0.5) * s * 0.866; const dd = Math.hypot(x - cx, y - cy); if (dd < best) best = dd; }
    // star: compare radius against a 6-lobed outline
    let ax = 0, ay = 0; { const row2 = Math.round(hy - 0.5), cc2 = Math.round(hx - ((row2 & 1) * 0.5) - 0.5); ax = x - (cc2 + 0.5 + (row2 & 1) * 0.5) * s; ay = y - (row2 + 0.5) * s * 0.866; }
    const a = Math.atan2(ay, ax), star = 3.2 + 1.9 * Math.pow(Math.abs(Math.cos(a * 3)), 3);
    return Math.hypot(ax, ay) < star || best > s * 0.47;
  }

  // ---------------------------------------------------------------------
  // 1. RED SANDSTONE WITH JALI (whole screen). Red sandstone ashlar in tall
  //    courses, fine hairline joints, faint pale bedding streaks; and two or
  //    three arched windows filled with a carved stone lattice of six-point
  //    stars, the sunlit courtyard glowing through the piercings (returned as
  //    c.glow so it stays bright above the room shade). Height map, top-left light.
  // ---------------------------------------------------------------------
  function sandstone(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const gc = canvas(W, H), gg = gc.getContext('2d'), gim = gg.createImageData(W, H), gd = gim.data;
    const tone = Fbm(Math.max(4, Math.round(cw / 70)), Math.max(4, Math.round(ch / 70)), 4, r), bed = Fbm(3, Math.max(20, Math.round(ch / 6)), 3, r), grit = Fbm(Math.max(20, Math.round(cw / 3)), Math.max(20, Math.round(ch / 3)), 2, r);
    const CH = 64, offs = []; for (let k = 0; k < Math.ceil(ch / CH) + 2; k++) offs.push(r() * 300);
    const wins = [], nW = Math.max(2, Math.round(cw / 560)); for (let k = 0; k < nW; k++) wins.push({ x: (k + 0.25 + r() * 0.5) * cw / nW, y: ch * (0.2 + r() * 0.3), w: 120, h: 190 });
    const hm = new Float32Array(W * H), cb = new Float32Array(W * H * 3);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch, j = Y * W + X;
      let col, h = 0, win = null;
      for (const Wn of wins) { const lx = px - (Wn.x - Wn.w / 2), ly = py - Wn.y; if (lx < -10 || lx > Wn.w + 10 || ly < -10 || ly > Wn.h + 10) continue;
        // pointed (cusped) arch top: inside if below the arch curve
        const archTop = (lx2, w) => { const t = Math.abs(lx2 / w - 0.5) * 2; return 50 * (1 - Math.sqrt(Math.max(0, 1 - (1 - t) ** 2))) ; };
        const inside = lx >= 0 && lx <= Wn.w && ly <= Wn.h && ly >= archTop(lx, Wn.w), frame = !inside && lx >= -10 && lx <= Wn.w + 10 && ly <= Wn.h + 10 && ly >= archTop(Math.min(Wn.w, Math.max(0, lx)), Wn.w) - 10;
        if (inside) win = { lx, ly, Wn }; else if (frame) win = { frame: true }; break; }
      if (win && !win.frame) {
        const hole = jaliHole(win.lx + 300, win.ly + 300);
        if (hole) { const glow = mix([255, 236, 190], [250, 210, 140], v); gd[j * 4] = glow[0]; gd[j * 4 + 1] = glow[1]; gd[j * 4 + 2] = glow[2]; gd[j * 4 + 3] = 255; col = [0, 0, 0]; h = -1; }
        else { col = [176, 86, 58].map(q => q * (0.95 + (tone(u, v) - 0.5) * 0.15)); h = 0.3; }
      } else {
        const row = Math.floor(py / CH), fy = py - row * CH; let x0 = -offs[row], bi = 0, L = 110 + hash(0, row) * 90; while (x0 + L <= px) { x0 += L; bi++; L = 110 + hash(bi, row) * 90; }
        const fx = px - x0, e = Math.min(fx, L - fx, fy, CH - fy), id = hash(bi * 3 + 7, row);
        col = mix([170, 78, 52], [196, 104, 72], id).map(q => q * (0.93 + (tone(u, v) - 0.5) * 0.16) * (0.96 + (grit(u, v) - 0.5) * 0.12));
        col = mix(col, [220, 160, 120], Math.max(0, Math.abs(bed(u, v) - 0.5) < 0.02 ? 0.25 : 0));   // pale bedding streak
        h = (grit(u * 2, v * 2) - 0.5) * 0.12 - (1 - sstep(0, 1.3, e)) * 0.3;
        if (win && win.frame) { col = col.map(q => q * 1.05); h += 0.35; }
      }
      hm[j] = h; cb[j * 3] = col[0]; cb[j * 3 + 1] = col[1]; cb[j * 3 + 2] = col[2];
    }
    const k = Math.max(1, Math.round(sc));
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, j = Y * W + X, lit = slopeLit(hm, W, H, X, Y, k) * 2.2, m = 1 + Math.max(-0.35, Math.min(0.35, lit)), n = 1 + pxNoise(X, Y, seed) * 0.05;
      d[i] = cb[j * 3] * m * n; d[i + 1] = cb[j * 3 + 1] * m * n; d[i + 2] = cb[j * 3 + 2] * m * n; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0); gg.putImageData(gim, 0, 0);
    c.glow = gc;
    return c;
  }

  // ---------------------------------------------------------------------
  // 2. INLAID MARBLE (header, its own size). A band of white marble, faintly
  //    clouded, and along its lower part a running line of small flowers inlaid
  //    flush in coloured stone: five petals of carnelian or lapis, a jade leaf
  //    each side, a gold-yellow centre; the stone pieces polished flat with the
  //    marble, each a little different, with a fine dark seam round each piece.
  // ---------------------------------------------------------------------
  function inlay(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cloud = Fbm(Math.max(4, Math.round(cw / 80)), 4, 5, r), tone = Fbm(Math.max(10, Math.round(cw / 10)), 4, 3, r);
    const fy0 = ch - 16, P = 40;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      let col = [238, 236, 228].map(q => q * (0.96 + (cloud(u, v) - 0.5) * 0.08));
      const k = Math.floor(px / P), fx = px - k * P - P / 2, fy = py - fy0, dd = Math.hypot(fx, fy), a = Math.atan2(fy, fx);
      const pet = 4 + 2.6 * Math.pow(Math.abs(Math.cos(a * 2.5 + k)), 0.8), stone = k % 2 ? [56, 84, 160] : [186, 70, 44];
      const lf = (s) => { const lx = fx - s * 10, ly = fy, ang = s * 0.4, ca = Math.cos(ang), sa = Math.sin(ang), qx = lx * ca + ly * sa, qy = -lx * sa + ly * ca; return Math.hypot(qx / 5, qy / 2) - 1; };
      let piece = null, edgeD = 9;
      if (dd < 1.8) { piece = [220, 180, 60]; edgeD = 1.8 - dd; }
      else if (dd < pet) { piece = stone; edgeD = Math.min(pet - dd, dd - 1.8); }
      else { for (const s of [-1, 1]) { const l = lf(s); if (l < 0) { piece = [60, 120, 80]; edgeD = -l * 2; } } }
      if (Math.abs(fy) < 0.5 && !piece && Math.abs(fx) > 14) { piece = [60, 120, 80]; edgeD = 0.5 - Math.abs(fy); }   // vine stem between flowers
      if (piece) { col = piece.map(q => q * (0.88 + (tone(u * 3, v * 3) - 0.5) * 0.25)); if (edgeD < 0.45) col = col.map(q => q * 0.55); }
      col = mix(col, [255, 255, 255], Math.exp(-(((v - 0.28) / 0.2) ** 2)) * 0.06);
      if (py < 2) col = col.map(q => q * 1.04); if (py > ch - 3) col = col.map(q => q * 0.7);
      col = col.map(q => q * (1 + pxNoise(X, Y, seed) * 0.025));
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 3. BLOCK-PRINTED COTTON (pages, each its own size). Cream hand-woven cotton
  //    printed by hand with a carved wooden block: small sprigs (a flower and
  //    two leaves) in faded madder red and indigo, set in staggered rows, each
  //    impression a little off in place and strength as a hand print is; a
  //    narrow printed border stripe; the weave at screen pixels.
  // ---------------------------------------------------------------------
  function chintz(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const tone = Fbm(Math.max(3, Math.round(cw / 100)), Math.max(3, Math.round(ch / 100)), 4, r), ink = Fbm(Math.max(8, Math.round(cw / 10)), Math.max(8, Math.round(ch / 10)), 3, r);
    const S = 60, B = 9;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const e = Math.min(px, py, cw - px, ch - py);
      let col = [238, 226, 200].map(q => q * (0.97 + (tone(u, v) - 0.5) * 0.06) * ((X + Y) & 1 ? 1.012 : 0.988));
      let pr = 0, pc = [168, 64, 46];
      if (e < B) { if (e > 2 && e < 4.5) pr = 0.55; else if (e > 5.5 && e < 7) { pr = 0.4; pc = [52, 70, 130]; } }
      else {
        const row = Math.floor(py / S), cx0 = (row & 1) * S / 2, col_ = Math.floor((px - cx0) / S), jx = (hash(col_, row) - 0.5) * 3, jy = (hash(row, col_ + 5) - 0.5) * 3;
        const fx = px - cx0 - col_ * S - S / 2 - jx, fy = py - row * S - S / 2 - jy, dd = Math.hypot(fx, fy + 2), a = Math.atan2(fy + 2, fx), strength = 0.7 + hash(col_ + 9, row) * 0.3;
        const petal = 2.2 + 1.4 * Math.pow(Math.abs(Math.cos(a * 2.5)), 0.8);
        if (dd < 1) { pr = 0.6 * strength; pc = [52, 70, 130]; }
        else if (dd < petal) pr = 0.5 * strength;
        else { for (const s of [-1, 1]) { const lx = fx - s * 3, ly = fy - 3.5, qx = lx * 0.8 + ly * 0.6 * s, qy = -lx * 0.6 * s + ly * 0.8; if (Math.hypot(qx / 3, qy / 1.3) < 1) { pr = 0.45 * strength; pc = [52, 96, 90]; } }
          const [ax, ay] = [fx, fy]; if (Math.abs(ax) < 0.45 && ay > 2 && ay < 7) { pr = 0.4 * strength; pc = [52, 96, 90]; } }
        pr *= 0.3;                                                                       // faded, so text reads over it
      }
      if (pr > 0) col = mix(col, pc, pr * (0.75 + ink(u, v) * 0.5));
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * clamp01(e * sc);
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 4. BIDRI (buttons, each its own size). Cast zinc alloy blackened with a soil
  //    paste so it is a deep matte black, inlaid with silver: a fine silver line
  //    round the edge and, at each end clear of the text, a small silver poppy
  //    flower; the silver is bright, the black soft. Raised, soft shadow.
  // ---------------------------------------------------------------------
  function bidri(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, textW: 60 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const tone = Fbm(Math.max(3, Math.round(cw / 20)), 3, 3, r);
    const m = 3, rr = 6, w = cw - 2 * m, h = ch - 2 * m, tw = opt.textW / 2 + 4, fxs = [cw / 2 - tw - 9, cw / 2 + tw + 9];
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const sd = sdRound(px - m, py - m, w, h, rr), e = -sd;
      if (sd > 0) { const sh = 0.5 * clamp01((rr + 2 - sdRound(px - m - 1, py - m - 2, w, h, rr) - rr) / 3.5); d[i] = 8; d[i + 1] = 6; d[i + 2] = 4; d[i + 3] = 255 * sh; continue; }
      const gx = sdRound(px - m + 0.5, py - m, w, h, rr) - sdRound(px - m - 0.5, py - m, w, h, rr), gy = sdRound(px - m, py - m + 0.5, w, h, rr) - sdRound(px - m, py - m - 0.5, w, h, rr);
      let col = [34, 32, 30].map(q => q * (0.92 + (tone(u, v) - 0.5) * 0.2));
      const rim = 1 - sstep(0, 3, e); col = col.map(q => q * (1 - (gx * 0.6 + gy * 0.8) * rim * 0.6));
      let silver = Math.abs(e - 4) < 0.6;
      for (const fx of fxs) { if (fx < m + 9 || fx > cw - m - 9) continue; const dx = px - fx, dy = py - ch / 2, dd = Math.hypot(dx, dy), a = Math.atan2(dy, dx), pet = 4.8 * Math.pow(Math.abs(Math.cos(a * 2.5 + 0.3)), 0.7) + 1.4;
        if (dd < pet && dd > 1.3) silver = true; }
      if (silver) col = SILVER.map(q => q * (0.92 - (v - 0.5) * 0.25));
      col = mix(col, [200, 200, 196], Math.exp(-(((v - 0.25) / 0.2) ** 2)) * 0.06);
      d[i] = col[0] + pxNoise(X, Y, seed) * 3; d[i + 1] = col[1] + pxNoise(X, Y, seed) * 3; d[i + 2] = col[2] + pxNoise(X, Y, seed) * 3; d[i + 3] = 255 * clamp01(e * sc + 0.5);
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 5. BROCADE (hero card, its own size). Maroon silk brocade with small gold
  //    thread motifs (a tiny paisley-leaf buti) woven in staggered rows, each
  //    gold float catching light along its length, the silk ground in fine
  //    twill; a broad gold border woven in a stepped band.
  // ---------------------------------------------------------------------
  function brocade(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const tone = Fbm(4, 4, 3, r), B = 13, S = 36;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const e = Math.min(px, py, cw - px, ch - py), tw = ((X + Y * 2) % 4) < 2 ? 1.03 : 0.97;
      let col;
      if (e < B) { const st = (Math.floor((px + py) / 5) & 1) && e > 3 && e < B - 3; col = (st ? [100, 20, 34] : GOLD).map(q => q * tw * (e < 1.2 || e > B - 1.2 ? 0.7 : 1)); }
      else {
        col = [96, 18, 34].map(q => q * (0.9 + (tone(u, v) - 0.5) * 0.18) * tw);
        const row = Math.floor(py / S), ox = (row & 1) * S / 2, k = Math.floor((px - ox) / S), fx = px - ox - k * S - S / 2, fy = py - row * S - S / 2;
        // tiny paisley: a teardrop with its tip curled
        const dd = Math.hypot(fx / 2.6, (fy - 1) / 3.6), tip = Math.hypot(fx - 1.8, fy + 3.6) < 1.2;
        if (dd < 1 || tip) col = GOLD.map(q => q * (0.75 + 0.35 * Math.abs(Math.sin(px * 1.6))));
      }
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 6. SET JEWEL (status marks, 30 x 32). A cabochon stone set in a gold kundan
  //    mount with a beaded rim. On: a ruby lit from within, rose-red, hot at
  //    the centre, soft halo. Off: a dark garnet with one highlight.
  // ---------------------------------------------------------------------
  function jewel(w, h, seed, opt) {
    opt = Object.assign({ scale: 1, on: false }, opt || {});
    const sc = opt.scale, W = Math.round(w * sc), H = Math.round(h * sc), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cx = w / 2 - 0.5, cy = h / 2 - 0.5, R = 10.5, Rg = 7.4;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, x = (X + 0.5) / sc, y = (Y + 0.5) / sc, dx = x - cx, dy = y - cy, rr = Math.hypot(dx, dy);
      const bead = rr > R - 1.6 && rr <= R + 0.3 ? Math.cos(Math.atan2(dy, dx) * 14) : 0, Re = R + (rr > R - 1.6 ? bead * 0.4 : 0);
      if (rr > Re) {
        const sh = 0.5 * clamp01((R + 2 - Math.hypot(dx - 1, dy - 1.6)) / 3), halo = opt.on ? clamp01(1 - rr / 15) * 0.5 : 0;
        if (halo > sh * 0.3) { d[i] = 255; d[i + 1] = 90; d[i + 2] = 110; d[i + 3] = 255 * halo * halo; } else { d[i] = 6; d[i + 1] = 4; d[i + 2] = 2; d[i + 3] = 255 * sh; }
        continue;
      }
      let col;
      if (rr > Rg) { const n = (dx * -0.6 + dy * -0.8) / rr; col = GOLD.map(q => q * (1 + n * 0.4 * Math.sin((rr - Rg) / (R - Rg) * Math.PI) + bead * 0.12)); }
      else { const t = rr / Rg; col = opt.on ? mix([255, 220, 226], [200, 20, 60], Math.pow(t, 0.7)) : mix([96, 20, 30], [40, 6, 12], t);
        col = mix(col, [255, 255, 255], Math.exp(-(((dx + 2.4) ** 2) + ((dy + 2.6) ** 2)) / 1.4) * 0.85); if (t > 0.88) col = col.map(q => q * 0.7); }
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * clamp01((Re - rr) * sc + 0.5);
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  global.TFIndia = { sandstone, inlay, chintz, bidri, brocade, jewel };
})(window);
