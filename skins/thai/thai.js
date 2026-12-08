/* Teller's Forge skin: "Teak House" (Ayutthaya-era Siam, 17th-18th c.).
 * The main room of a raised teak house on a river: walls of oiled teak frame-and-panel; an eave board of red
 * lacquer inlaid with small pieces of coloured mirror glass; pages of cream bark paper from folding books; buttons of
 * green enamelled porcelain with gold rims; a hero card of shot silk, deep magenta that turns green in the light;
 * small clay oil lamps for status. Materials and crafts only: no religious images or symbols.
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
  const GOLD = [214, 172, 84];

  // teak grain colour at a point: golden brown with darker growth lines running along `along`, each board its own
  function teak(along, across, id, tone, fine) {
    const ring = Math.sin(across * 0.9 + Math.sin(along * 0.012 + id * 9) * 3 + id * 20), line = Math.pow(Math.abs(ring), 6);
    return mix([150, 98, 52], [176, 122, 66], id).map(q => q * (0.92 + (tone - 0.5) * 0.18) * (1 - line * 0.16) * (0.97 + (fine - 0.5) * 0.08));
  }

  // ---------------------------------------------------------------------
  // 1. TEAK PANEL WALL (whole screen). Frame-and-panel walls of oiled teak as in
  //    a raised Thai house: tall panels set in a frame of stiles and rails; the
  //    grain runs along each member; the panels sit back from the frame (frame
  //    edge lit on its top-left face, shaded on the far side); a soft oil sheen.
  //    Panels are whole, never cut: a run of equal panels is centred and the
  //    leftover goes into wider end stiles (Danny's panel rule).
  // ---------------------------------------------------------------------
  function panels(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const tone = Fbm(Math.max(4, Math.round(cw / 90)), Math.max(4, Math.round(ch / 90)), 4, r), fine = Fbm(Math.max(20, Math.round(cw / 4)), Math.max(20, Math.round(ch / 4)), 2, r);
    const PW = 120, ST = 18, n = Math.max(1, Math.floor((cw - ST) / (PW + ST))), x0 = (cw - (n * (PW + ST) + ST)) / 2;
    const RH = 300, RT = 22, m = Math.max(1, Math.floor((ch - RT) / (RH + RT))), y0 = (ch - (m * (RH + RT) + RT)) / 2;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const lx = px - x0, ly = py - y0, ci = Math.floor(lx / (PW + ST)), ri = Math.floor(ly / (RH + RT));
      const fx = lx - ci * (PW + ST), fy = ly - ri * (RH + RT);
      const inPanel = ci >= 0 && ci < n && ri >= 0 && ri < m && fx >= ST && fy >= RT;
      let col;
      if (inPanel) {
        const id = hash(ci * 7 + 1, ri * 3), px2 = fx - ST, py2 = fy - RT, e = Math.min(px2, PW - px2, py2, RH - py2);
        col = teak(py, px * 1.6 + id * 50, id, tone(u, v), fine(u, v));
        if (e < 5) { const left = px2 < 5 || py2 < 5; col = col.map(q => q * (left ? 0.62 + e * 0.06 : 1)); }   // panel sits back: shadow under the top/left frame
        col = mix(col, [240, 200, 150], Math.exp(-(((py2 / RH) - 0.3) ** 2) / 0.05) * 0.06);
      } else {
        const vertical = !(fy < RT && fx >= ST) || ci < 0 || ci >= n, id = hash(ci + 40, ri + 9);
        col = vertical ? teak(py, px * 1.6, id, tone(u, v), fine(u, v)) : teak(px, py * 1.6, id * 0.7 + 0.2, tone(u, v), fine(u, v));
        // the frame's inner edges: bevel lit where it faces up-left, dark where it faces down-right
        const dxp = fx - ST, dyp = fy - RT;
        if (dxp > -3 && dxp < 0 && fy > RT) col = col.map(q => q * 0.78);              // stile edge facing right into the panel: in shade
        if (fx < 3 && fy > RT && ci > 0) col = col.map(q => q * 1.14);                   // the next stile's left edge catches light
        if (dyp > -3 && dyp < 0 && fx > ST) col = col.map(q => q * 0.8);
        if (fy < 3 && fx > ST && ri > 0) col = col.map(q => q * 1.12);
      }
      col = col.map(q => q * (1 + pxNoise(X, Y, seed) * 0.04));
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 2. GLASS-INLAID LACQUER BOARD (header, its own size). An eave board in red
  //    lacquer with a gilded moulding top and bottom and, along its lower part,
  //    a row of small diamond pieces of coloured mirror glass (green, blue,
  //    gold) set in the lacquer, each with its own bright glint.
  // ---------------------------------------------------------------------
  function eave(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const tone = Fbm(Math.max(4, Math.round(cw / 70)), 4, 4, r);
    const GLASS = [[40, 150, 90], [40, 90, 170], [220, 180, 70]], gy = ch - 15, P = 16;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      let col = [140, 26, 22].map(q => q * (0.92 + (tone(u, v) - 0.5) * 0.14));
      col = mix(col, [250, 210, 190], Math.exp(-(((v - 0.3) / 0.22) ** 2)) * 0.1);
      if (py < 5 || py > ch - 4) { const t = py < 5 ? py / 5 : (ch - py) / 4; col = GOLD.map(q => q * (0.8 + Math.sin(t * Math.PI) * 0.35 * (py < 5 ? 1 : 0.7))); }
      const k = Math.floor(px / P), fx = px - k * P - P / 2, fy = py - gy, dm = Math.abs(fx) / 5 + Math.abs(fy) / 5;
      if (dm < 1) { const gc = GLASS[k % 3], facet = (fx < 0 ? 0.1 : -0.05) + (fy < 0 ? 0.12 : -0.1); col = gc.map(q => q * (0.85 + facet)); if (dm > 0.82) col = GOLD.map(q => q * 0.8);
        col = mix(col, [255, 255, 255], Math.exp(-(((fx + 1.5) ** 2) + ((fy + 1.5) ** 2)) / 0.8) * 0.8); }
      col = col.map(q => q * (1 + pxNoise(X, Y, seed) * 0.03));
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 3. BARK PAPER (pages, each its own size). Cream paper made from the bark
  //    of the khoi tree, as in Thai folding books: thick, soft, with long pale
  //    fibres and a few darker bark specks lying in it, a slightly mottled
  //    surface and soft uneven edges.
  // ---------------------------------------------------------------------
  function khoi(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const tone = Fbm(Math.max(3, Math.round(cw / 80)), Math.max(3, Math.round(ch / 80)), 4, r), fibA = Fbm(Math.max(10, Math.round(cw / 40)), Math.max(60, Math.round(ch / 1.5)), 2, r), fibB = Fbm(Math.max(60, Math.round(cw / 1.5)), Math.max(10, Math.round(ch / 40)), 2, r), edge = Fbm(Math.max(10, Math.round(cw / 6)), Math.max(10, Math.round(ch / 6)), 2, r);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const e = Math.min(px, py, cw - px, ch - py) - (edge(u, v) - 0.5) * 3;
      if (e < 0) { d[i + 3] = 0; continue; }
      let col = [234, 222, 194].map(q => q * (0.96 + (tone(u, v) - 0.5) * 0.08));
      const fa = Math.abs(fibA(u, v) - 0.5), fb = Math.abs(fibB(u, v) - 0.5);
      if (fa < 0.01 || fb < 0.01) col = col.map(q => q * 1.035);                        // long pale fibres
      if (pxNoise(Math.floor(px / 1.4), Math.floor(py / 1.4), seed + 3) > 0.4985) col = mix(col, [120, 90, 60], 0.6);   // bark specks
      col = mix(col, [204, 186, 150], (1 - sstep(0, 16, e)) * 0.3);
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * clamp01(e * sc);
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 4. ENAMELLED PORCELAIN (buttons, each its own size). White porcelain under a
  //    jade-green enamel ground with a raised gold rim, and at each end, clear of
  //    the text, a small four-petal flower in pink and white enamel with a gold
  //    centre. Enamel is glossy with a broad soft sheen. Raised, soft shadow.
  // ---------------------------------------------------------------------
  function enamel(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, textW: 60 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const tone = Fbm(Math.max(3, Math.round(cw / 30)), 3, 3, r);
    const m = 3, rr = 7, w = cw - 2 * m, h = ch - 2 * m, rim = 2.4, tw = opt.textW / 2 + 4, fxs = [cw / 2 - tw - 9, cw / 2 + tw + 9];
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const sd = sdRound(px - m, py - m, w, h, rr), e = -sd;
      if (sd > 0) { const sh = 0.5 * clamp01((rr + 2 - sdRound(px - m - 1, py - m - 2, w, h, rr) - rr) / 3.5); d[i] = 10; d[i + 1] = 12; d[i + 2] = 8; d[i + 3] = 255 * sh; continue; }
      const gx = sdRound(px - m + 0.5, py - m, w, h, rr) - sdRound(px - m - 0.5, py - m, w, h, rr), gy = sdRound(px - m, py - m + 0.5, w, h, rr) - sdRound(px - m, py - m - 0.5, w, h, rr);
      let col;
      if (e < rim) { const s = Math.cos(e / rim * Math.PI); col = GOLD.map(q => q * (1 - (gx * 0.6 + gy * 0.8) * s * 0.5)); }
      else {
        col = [96, 164, 126].map(q => q * (0.95 + (tone(u, v) - 0.5) * 0.1));
        for (const fx of fxs) { if (fx < m + 9 || fx > cw - m - 9) continue; const dx = px - fx, dy = py - ch / 2, dd = Math.hypot(dx, dy), a = Math.atan2(dy, dx), pet = 5.4 * Math.pow(Math.abs(Math.cos(a * 2.5 + 0.3)), 0.7) + 1.2;
          if (dd < 1.6) col = GOLD.map(q => q * 1.05); else if (dd < pet) col = mix([226, 104, 140], [252, 228, 236], dd / pet * 0.8); else if (dd < pet + 0.7) col = GOLD.map(q => q * 0.85); }
        col = mix(col, [255, 255, 255], Math.exp(-(((v - 0.26) / 0.2) ** 2)) * 0.2);
      }
      d[i] = col[0] + pxNoise(X, Y, seed) * 2; d[i + 1] = col[1] + pxNoise(X, Y, seed) * 2; d[i + 2] = col[2] + pxNoise(X, Y, seed) * 2; d[i + 3] = 255 * clamp01(e * sc + 0.5);
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 5. SHOT SILK (hero card, its own size). Hand-woven silk with a magenta warp
  //    and a green weft: the colour shifts with the angle of the cloth, so soft
  //    broad folds swing between deep magenta and bottle green; slubs along the
  //    weft; a woven gold band border with a small step pattern.
  // ---------------------------------------------------------------------
  function shot(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const fold = Fbm(4, 4, 3, r), slub = Fbm(3, Math.max(40, Math.round(ch / 2)), 2, r), B = 12;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const e = Math.min(px, py, cw - px, ch - py);
      let col;
      if (e < B) {
        const step = (Math.floor((e < B / 2 ? px + py : px - py) / 4) & 1) && e > 3 && e < B - 3;
        col = (step ? [120, 30, 70] : GOLD).map(q => q * (0.9 + ((X + Y) & 1 ? 0.05 : -0.03)));
        if (e < 1.2 || e > B - 1.2) col = col.map(q => q * 0.65);
      } else {
        const f = fold(u, v), ang = sstep(0.3, 0.7, f);
        col = mix([96, 18, 60], [28, 80, 56], ang * 0.55).map(q => q * (0.85 + Math.sin(f * 9) * 0.08));
        col = col.map(q => q * (1 + (Math.abs(slub(u, v) - 0.5) < 0.012 ? 0.08 : 0)) * ((X + Y) & 1 ? 1.02 : 0.98));
      }
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 6. CLAY LAMP (status marks, 30 x 32). A small round unglazed clay oil lamp
  //    seen from above with its lip pinched into a spout. On: a flame at the
  //    spout, white at the core, orange at the tip, soft halo. Off: a dark wick.
  // ---------------------------------------------------------------------
  function lamp(w, h, seed, opt) {
    opt = Object.assign({ scale: 1, on: false }, opt || {});
    const sc = opt.scale, W = Math.round(w * sc), H = Math.round(h * sc), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cx = 13, cy = 20, R = 8.5, sx = 20.5, sy = 15;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, x = (X + 0.5) / sc, y = (Y + 0.5) / sc, dx = x - cx, dy = y - cy, rr = Math.hypot(dx, dy);
      const a = Math.atan2(dy, dx), pinch = Math.max(0, Math.cos(a + 0.6)) ** 8 * 3.2, Re = R + pinch, inside = rr < Re;
      const fx = x - sx, fy = y - (sy - 4.5), fl = Math.hypot(fx / 2.4, fy > 0 ? fy / 3 : fy / 6.5);
      if (opt.on && fl < 1) { const col = mix([255, 252, 236], [255, 140, 30], sstep(0.2, 1, fl)); d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * clamp01((1 - fl) * 5); continue; }
      if (!inside) {
        const halo = opt.on ? clamp01(1 - Math.hypot(fx, fy) / 13) * 0.6 : 0, sh = 0.45 * clamp01((Re + 2 - Math.hypot(dx - 1, dy - 1.4)) / 3);
        if (halo > sh * 0.4) { d[i] = 255; d[i + 1] = 176; d[i + 2] = 80; d[i + 3] = 255 * halo * halo; } else { d[i] = 10; d[i + 1] = 6; d[i + 2] = 2; d[i + 3] = 255 * sh; }
        continue;
      }
      const t = rr / Re, n = -(dx * 0.6 + dy * 0.8) / Math.max(1, rr);
      let col = [176, 106, 66];
      if (t > 0.72) col = col.map(q => q * (1 + n * 0.3 * Math.sin((t - 0.72) / 0.28 * Math.PI)));
      else col = mix([120, 90, 40], [70, 50, 20], t).map(q => q * (1 - n * 0.15));     // oil inside
      if (Math.hypot(x - sx, y - sy) < 1.2) col = opt.on ? [255, 210, 130] : [20, 14, 8];
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * clamp01((Re - rr) * sc + 0.5);
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  global.TFThai = { panels, eave, khoi, enamel, shot, lamp };
})(window);
