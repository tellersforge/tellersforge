/* Teller's Forge skin: "Scholar's Studio" (Song dynasty China, 11th-12th c.).
 * A scholar's studio in a southern garden house: a wall of blue-grey fired brick with fine white lime joints; a beam
 * of cinnabar-red lacquer; pages of aged painting silk mounted like a hanging scroll in a blue-green damask border;
 * pale green celadon buttons with fine crackle; a dark inkstone slab for the hero card; small bronze incense burners
 * for status. No characters or seal script anywhere: materials and crafts only.
 * Uses ../lib/textures.js. Every painter takes real screen pixels (W, H) plus opt.scale (devicePixelRatio);
 * light from the top left; nothing repeats.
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
  const slopeLit = (hm, W, H, X, Y, k) => hm[Math.min(H - 1, Y + k) * W + Math.min(W - 1, X + k)] - hm[Math.max(0, Y - k) * W + Math.max(0, X - k)];
  const BRONZE = [150, 112, 64];

  // ---------------------------------------------------------------------
  // 1. GREY BRICK (whole screen). Blue-grey fired brick laid in running bond
  //    with thin white lime joints struck flush; each brick its own slate tone,
  //    a fine sandy skin, a few softened arrises and the odd pale efflorescence.
  //    Height map lit from the top left; no outlines.
  // ---------------------------------------------------------------------
  function brick(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const tone = Fbm(Math.max(4, Math.round(cw / 60)), Math.max(4, Math.round(ch / 60)), 4, r), grit = Fbm(Math.max(20, Math.round(cw / 3)), Math.max(20, Math.round(ch / 3)), 2, r), bloom = Fbm(Math.max(3, Math.round(cw / 160)), Math.max(3, Math.round(ch / 160)), 3, r);
    const BW = 46, BH = 18, J = 2.2, ox = r() * 400;
    const hm = new Float32Array(W * H), cb = new Float32Array(W * H * 3);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const px = (X + 0.5) / sc + ox, py = (Y + 0.5) / sc, u = px / cw, v = py / ch, j = Y * W + X;
      const row = Math.floor(py / (BH + J)), fy = py - row * (BH + J), shift = (row & 1) * (BW + J) / 2;
      const cl = Math.floor((px + shift) / (BW + J)), fx = px + shift - cl * (BW + J), inB = fx < BW && fy < BH, e = Math.min(fx, BW - fx, fy, BH - fy);
      let col, h;
      if (!inB) { col = [214, 212, 204].map(q => q * (0.94 + (grit(u, v) - 0.5) * 0.12)); h = -0.12; }
      else {
        const id = hash(cl * 5 + 1, row);
        col = mix([96, 102, 108], [126, 130, 132], id).map(q => q * (0.93 + (tone(u, v) - 0.5) * 0.16) * (0.94 + (grit(u, v) - 0.5) * 0.16));
        col = mix(col, [196, 196, 188], sstep(0.66, 0.85, bloom(u, v)) * 0.25);          // pale efflorescence
        h = 0.05 - (1 - sstep(0, 1.6 + id, e)) * 0.25 + (grit(u * 2, v * 2) - 0.5) * 0.1;
      }
      hm[j] = h; cb[j * 3] = col[0]; cb[j * 3 + 1] = col[1]; cb[j * 3 + 2] = col[2];
    }
    const k = Math.max(1, Math.round(sc));
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, j = Y * W + X, lit = slopeLit(hm, W, H, X, Y, k) * 2.6, m = 1 + Math.max(-0.3, Math.min(0.3, lit)), n = 1 + pxNoise(X, Y, seed) * 0.06;
      d[i] = cb[j * 3] * m * n; d[i + 1] = cb[j * 3 + 1] * m * n; d[i + 2] = cb[j * 3 + 2] * m * n; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 2. CINNABAR LACQUER BEAM (header, its own size). A beam coated in many
  //    layers of red lacquer coloured with cinnabar, polished to a deep soft
  //    gloss (one broad sheen, no smears), worn through to black undercoat on
  //    the lower arris, with a thin gold line painted near top and bottom.
  // ---------------------------------------------------------------------
  function beam(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const tone = Fbm(Math.max(4, Math.round(cw / 80)), 4, 4, r), wear = Fbm(Math.max(8, Math.round(cw / 20)), 3, 4, r);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      let col = [168, 36, 26].map(q => q * (0.92 + (tone(u, v) - 0.5) * 0.14));
      col = mix(col, [250, 210, 190], Math.exp(-(((v - 0.3) / 0.2) ** 2)) * 0.14);
      if (Math.abs(py - 6) < 0.7 || Math.abs(py - (ch - 9)) < 0.7) col = [214, 170, 80];   // painted gold lines
      if (py > ch - 3 && wear(u, v) > 0.66) col = mix(col, [60, 22, 16], sstep(0.66, 0.78, wear(u, v)) * 0.7);   // black undercoat on the worn arris
      if (py < 2) col = col.map(q => q * 1.12); if (py > ch - 2) col = col.map(q => q * 0.6);
      col = col.map(q => q * (1 + pxNoise(X, Y, seed) * 0.025));
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 3. MOUNTED SILK (pages, each its own size). Aged painting silk, warm tan,
  //    its fine plain weave at screen pixels, mounted like a hanging scroll: a
  //    blue-green silk damask border (a small woven lozenge figure seen only in
  //    the sheen) with a thin ivory strip between border and field.
  // ---------------------------------------------------------------------
  function silk(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const tone = Fbm(Math.max(3, Math.round(cw / 100)), Math.max(3, Math.round(ch / 100)), 4, r), age = Fbm(Math.max(3, Math.round(cw / 50)), Math.max(3, Math.round(ch / 50)), 3, r);
    const B = 13, S = 2.5;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const e = Math.min(px, py, cw - px, ch - py);
      const weave = ((X + Y) & 1) ? 1.02 : 0.98;
      let col;
      if (e < B) {
        const fx = ((px % 10) + 10) % 10 - 5, fy = ((py % 10) + 10) % 10 - 5, lz = Math.abs(fx) + Math.abs(fy) < 3.2 && Math.abs(fx) + Math.abs(fy) > 2;
        col = [64, 106, 102].map(q => q * (0.92 + (tone(u * 2, v * 2) - 0.5) * 0.14) * (lz ? 1.1 : 1) * weave);
        if (e < 1.2) col = col.map(q => q * 0.7);
      } else if (e < B + S) col = [222, 212, 186].map(q => q * weave);
      else {
        col = [206, 180, 136].map(q => q * (0.95 + (tone(u, v) - 0.5) * 0.08) * weave);
        col = mix(col, [178, 146, 100], sstep(0.6, 0.85, age(u, v)) * 0.25);            // age toning
        if (e < B + S + 1) col = col.map(q => q * 0.9);
      }
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 4. CELADON (buttons, each its own size). A fired stoneware plaque under a
  //    thick pale green celadon glaze: the glaze pools deeper green in the
  //    middle and thins paler over the rounded edge, a fine crackle network in
  //    two sizes, a soft milky depth and one broad soft gloss. Raised, soft shadow.
  // ---------------------------------------------------------------------
  function celadon(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, textW: 60 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const tone = Fbm(Math.max(3, Math.round(cw / 30)), 3, 3, r), cr1 = Cells(Math.max(3, Math.round(cw / 18)), Math.max(2, Math.round(ch / 18)), 0.9, r), cr2 = Cells(Math.max(5, Math.round(cw / 8)), Math.max(3, Math.round(ch / 8)), 0.9, r);
    const m = 3, rr = 8, w = cw - 2 * m, h = ch - 2 * m;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const sd = sdRound(px - m, py - m, w, h, rr), e = -sd;
      if (sd > 0) { const sh = 0.5 * clamp01((rr + 2 - sdRound(px - m - 1, py - m - 2, w, h, rr) - rr) / 3.5); d[i] = 10; d[i + 1] = 14; d[i + 2] = 12; d[i + 3] = 255 * sh; continue; }
      const gx = sdRound(px - m + 0.5, py - m, w, h, rr) - sdRound(px - m - 0.5, py - m, w, h, rr), gy = sdRound(px - m, py - m + 0.5, w, h, rr) - sdRound(px - m, py - m - 0.5, w, h, rr);
      const pool = sstep(0, 8, e);
      let col = mix([196, 216, 194], [150, 184, 160], pool * 0.8).map(q => q * (0.97 + (tone(u, v) - 0.5) * 0.08));
      const rim = 1 - sstep(0, 5, e); col = col.map(q => q * (1 - (gx * 0.6 + gy * 0.8) * rim * 0.35));
      const a = cr1(u, v), b = cr2(u, v);
      if ((a.f2 - a.f1) * 18 < 0.3) col = col.map(q => q * 0.84);
      else if ((b.f2 - b.f1) * 8 < 0.12) col = col.map(q => q * 0.93);
      col = mix(col, [250, 255, 250], Math.exp(-(((v - 0.26) / 0.2) ** 2)) * 0.22);
      d[i] = col[0] + pxNoise(X, Y, seed) * 2; d[i + 1] = col[1] + pxNoise(X, Y, seed) * 2; d[i + 2] = col[2] + pxNoise(X, Y, seed) * 2; d[i + 3] = 255 * clamp01(e * sc + 0.5);
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 5. INKSTONE (hero card, its own size). A slab of fine dark purple-grey
  //    stone, smoothed and oiled by years of grinding ink: faint pale mineral
  //    spots ("eyes"), a soft polish, a carved raised lip all round (lit top,
  //    dark under) and a shallow ink well at the top where a little ink stands.
  // ---------------------------------------------------------------------
  function inkstone(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const tone = Fbm(5, 5, 4, r), spot = Fbm(Math.max(6, Math.round(cw / 16)), Math.max(6, Math.round(ch / 16)), 3, r), lip = 9;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const e = -sdRound(px, py, cw, ch, 8);
      if (e < 0) { d[i + 3] = 0; continue; }
      let col = [58, 46, 54].map(q => q * (0.9 + (tone(u, v) - 0.5) * 0.25));
      const s2 = spot(u, v); if (s2 > 0.78) col = mix(col, [140, 132, 100], sstep(0.78, 0.86, s2) * 0.4);
      if (e < lip) { const t = e / lip, s = Math.sin(t * Math.PI), top = py < ch - py && py < Math.min(px, cw - px) + 3 || px < cw - px && px < Math.min(py, ch - py) + 3;
        col = col.map(q => q * (1 + (top ? 1 : -1) * s * 0.35 + 0.08)); if (t > 0.85) col = col.map(q => q * 0.7); }
      col = mix(col, [190, 180, 196], Math.exp(-(((u + v * 0.6 - 0.55) / 0.35) ** 2)) * 0.08);
      col = col.map(q => q * (1 + pxNoise(X, Y, seed) * 0.04));
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * clamp01(e * sc);
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 6. INCENSE BURNER (status marks, 30 x 32). A small bronze burner seen from
  //    above: a round bowl with a rolled lip, pale ash inside. On: a glowing
  //    ember at the centre, orange with a hot core and a soft halo, a faint curl
  //    of smoke. Off: grey ash and a dead black tip.
  // ---------------------------------------------------------------------
  function burner(w, h, seed, opt) {
    opt = Object.assign({ scale: 1, on: false }, opt || {});
    const sc = opt.scale, W = Math.round(w * sc), H = Math.round(h * sc), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cx = w / 2 - 0.5, cy = h / 2 + 1, R = 10, Ri = 7.2;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, x = (X + 0.5) / sc, y = (Y + 0.5) / sc, dx = x - cx, dy = y - cy, rr = Math.hypot(dx, dy);
      if (rr > R) {
        const smoke = opt.on ? clamp01(1 - Math.abs(x - cx - Math.sin(y * 0.5) * 2) / 2) * clamp01((cy - y) / 10) * 0.35 : 0, halo = opt.on ? clamp01(1 - rr / 14) * 0.35 : 0;
        const sh = 0.45 * clamp01((R + 2 - Math.hypot(dx - 1, dy - 1.5)) / 3);
        if (smoke > 0.05) { d[i] = 220; d[i + 1] = 220; d[i + 2] = 214; d[i + 3] = 255 * smoke; }
        else if (halo > sh * 0.4) { d[i] = 255; d[i + 1] = 150; d[i + 2] = 60; d[i + 3] = 255 * halo * halo; } else { d[i] = 8; d[i + 1] = 6; d[i + 2] = 4; d[i + 3] = 255 * sh; }
        continue;
      }
      let col;
      if (rr > Ri) { const n = (-dx * 0.6 - dy * 0.8) / rr, prof = Math.sin((rr - Ri) / (R - Ri) * Math.PI); col = BRONZE.map(q => q * (0.9 + n * prof * 0.45)); if (pxNoise(X, Y, 3) > 0.42) col = mix(col, [90, 130, 110], 0.4); }
      else {
        col = [176, 170, 160].map(q => q * (0.9 + pxNoise(Math.floor(x * 2), Math.floor(y * 2), seed) * 0.2) * (rr > Ri - 1.5 ? 0.75 : 1));
        const em = Math.hypot(dx, dy);
        if (em < 1.6) col = opt.on ? mix([255, 240, 190], [240, 110, 30], em / 1.6) : [30, 26, 22];
        else if (opt.on && em < 3) col = mix(col, [230, 120, 50], (1 - (em - 1.6) / 1.4) * 0.5);
      }
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * clamp01((R - rr) * sc + 0.5);
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  global.TFChina = { brick, beam, silk, celadon, inkstone, burner };
})(window);
