/* Teller's Forge skin: "Deep Sea Salon" (pulp science fiction, 1860s-70s scientific romance).
 * The salon of an inventor's submarine boat far below the surface: a wall of painted, riveted hull plating with
 * thick round viewports full of deep green-blue water; a mahogany rail with a brass strip for the header; pages of
 * squared logbook paper; mother-of-pearl buttons in brass rims; a thick viewing window of dark water for the hero
 * card; glowing glass globes for status. Mood reference only (19th c. scientific romances): no ship, crest or
 * drawing from any book, film or game.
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
  const BRASS = [196, 156, 84];
  // a domed rivet or bolt head lit from the top left; returns a colour multiplier or null
  const dome = (dx, dy, R) => { const d = Math.hypot(dx, dy); if (d >= R) return null; const z = Math.sqrt(1 - (d / R) ** 2); return 0.62 + 0.75 * clamp01(-dx / R * 0.5 - dy / R * 0.6 + z * 0.55); };

  // deep water seen through thick glass: green-blue, darker below, faint caustic light near the top, marine snow
  function water(u, v, x, y, seed, cau) {
    let col = mix([34, 96, 104], [4, 18, 30], sstep(0, 1, v));
    col = mix(col, [120, 190, 180], Math.pow(cau, 3) * 0.25 * (1 - v));
    if (pxNoise(Math.floor(x / 1.5), Math.floor(y / 1.5), seed + 77) > 0.494) col = mix(col, [190, 220, 214], 0.5 * (1 - v * 0.6));
    return col;
  }

  // ---------------------------------------------------------------------
  // 1. HULL PLATING (whole screen). Iron hull plates painted a deep sea green,
  //    lapped like clinker so each row's lower edge stands over the next (lit
  //    top lip, shadow under), rows of domed rivets along every seam, the paint
  //    worn thin and bloomed with rust round some rivets. Round viewports with
  //    thick brass rings and bolts show the dark water outside; the water is
  //    returned as c.glow so it stays bright above the room darkening.
  // ---------------------------------------------------------------------
  function hull(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const gc = canvas(W, H), gg = gc.getContext('2d'), gim = gg.createImageData(W, H), gd = gim.data;
    const tone = Fbm(Math.max(4, Math.round(cw / 70)), Math.max(4, Math.round(ch / 70)), 4, r), wear = Fbm(Math.max(6, Math.round(cw / 30)), Math.max(6, Math.round(ch / 30)), 4, r), cau = Fbm(Math.max(6, Math.round(cw / 40)), Math.max(6, Math.round(ch / 40)), 3, r);
    const RH = 170, offs = []; for (let k = 0; k < Math.ceil(ch / RH) + 2; k++) offs.push(r() * 300);
    const ports = []; const nP = Math.max(2, Math.round(cw / 520));
    for (let k = 0; k < nP; k++) ports.push({ x: (k + 0.3 + r() * 0.4) * cw / nP, y: ch * (0.25 + r() * 0.55), R: 44 + r() * 8 });
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      let col = null, glow = null;
      for (const P of ports) { const dx = px - P.x, dy = py - P.y, dd = Math.hypot(dx, dy);
        if (dd < P.R) { glow = water(clamp01((dx / P.R + 1) / 2), clamp01((dy / P.R + 1) / 2), px, py, seed, cau(u, v)); const ref = Math.exp(-(((dx / P.R + 0.4) ** 2) + ((dy / P.R + 0.45) ** 2)) / 0.05) * 0.18; glow = mix(glow, [230, 240, 240], ref); if (dd > P.R - 4) glow = glow.map(q => q * (0.5 + 0.5 * (P.R - dd) / 4)); break; }
        if (dd < P.R + 15) { const t = (dd - P.R) / 15, n = (-dx * 0.6 - dy * 0.8) / dd, prof = Math.sin(t * Math.PI);
          col = BRASS.map(q => q * (0.8 + (tone(u * 3, v * 3) - 0.5) * 0.2) * (1 + n * prof * 0.45 - (t < 0.15 ? 0.25 : 0)));
          const a = Math.atan2(dy, dx), ka = Math.round(a / (Math.PI / 4)) * (Math.PI / 4), bx = P.x + Math.cos(ka) * (P.R + 8), by = P.y + Math.sin(ka) * (P.R + 8), m = dome(px - bx, py - by, 2.8);
          if (m) col = [150, 120, 70].map(q => q * m);
          break; }
        if (dd < P.R + 19 && dx + dy > 0) { col = 'shadow'; break; } }
      if (!glow && (col === null || col === 'shadow')) {
        const row = Math.floor(py / RH), fy = py - row * RH;
        let x0 = -offs[row], bi = 0, L = 260 + hash(0, row) * 120; while (x0 + L <= px) { x0 += L; bi++; L = 260 + hash(bi, row) * 120; }
        const fx = px - x0, id = hash(bi * 3 + 1, row * 5);
        let c2 = [56, 84, 80].map(q => q * (0.9 + (tone(u, v) - 0.5) * 0.2 + (id - 0.5) * 0.08));
        const w = wear(u, v); if (w > 0.66) c2 = mix(c2, [78, 76, 72], sstep(0.66, 0.8, w) * 0.6);   // paint worn to grey iron
        // lap: the plate above overhangs this one; bottom edge of each plate is a lit lip with shadow under it
        if (fy > RH - 3) c2 = c2.map(q => q * (fy > RH - 1.2 ? 0.75 : 1.22));
        if (fy < 6) c2 = c2.map(q => q * (0.6 + 0.4 * fy / 6));                       // shadow cast by the plate above
        if (fx < 2.5) c2 = c2.map(q => q * 1.18); else if (fx > L - 1.5) c2 = c2.map(q => q * 0.7);   // butt joint: lit left lip, dark gap
        // rivets: rows 10 px in from the seams, every 22 px; vertical seams too
        const rows = [11, RH - 12];
        for (const ry of rows) { const k = Math.round((px - x0) / 22), rx = x0 + k * 22; const m = dome(px - rx, fy - ry, 3.2); if (m) { c2 = [60, 86, 82].map(q => q * m); if (hash(k + bi * 31, row) > 0.8) c2 = mix(c2, [120, 70, 40], 0.5); } else { const sd = Math.hypot(px - rx - 1.2, fy - ry - 1.6); if (sd < 4 && Math.hypot(px - rx, fy - ry) >= 3.2) c2 = c2.map(q => q * 0.8); const rb = Math.hypot(px - rx, fy - ry); if (rb < 9 && hash(k + bi * 31, row) > 0.8) c2 = mix(c2, [110, 66, 40], (1 - rb / 9) * 0.45); } }
        for (const rx of [8, L - 9]) { const k = Math.round((fy - 11) / 22), ry = 11 + k * 22; if (ry > RH - 12) continue; const m = dome(fx - rx, fy - ry, 3.2); if (m) c2 = [60, 86, 82].map(q => q * m); }
        if (col === 'shadow') c2 = c2.map(q => q * 0.6);
        col = c2;
      }
      if (glow) { col = [0, 0, 0]; gd[i] = glow[0]; gd[i + 1] = glow[1]; gd[i + 2] = glow[2]; gd[i + 3] = 255; }
      const n = 1 + pxNoise(X, Y, seed) * 0.06;
      d[i] = col[0] * n; d[i + 1] = col[1] * n; d[i + 2] = col[2] * n; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0); gg.putImageData(gim, 0, 0);
    c.glow = gc;
    return c;
  }

  // ---------------------------------------------------------------------
  // 2. MAHOGANY RAIL (header, its own size). A rail of red mahogany, French
  //    polished, its long figure running along it, one broad soft sheen; a brass
  //    strip let in along the bottom with countersunk screws, lit on its top edge.
  // ---------------------------------------------------------------------
  function rail(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const fig = Fbm(Math.max(3, Math.round(cw / 400)), Math.max(10, Math.round(ch / 2)), 4, r), tone = Fbm(Math.max(4, Math.round(cw / 120)), 4, 3, r), bt = Fbm(Math.max(20, Math.round(cw / 6)), 3, 2, r);
    const strip = 9, sy = ch - strip - 5;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      let col;
      if (py >= sy && py < sy + strip) {
        const t = (py - sy) / strip; col = BRASS.map(q => q * (1.05 - t * 0.3) * (0.92 + (bt(u, v) - 0.5) * 0.16));
        if (t < 0.12) col = col.map(q => q * 1.2); if (t > 0.88) col = col.map(q => q * 0.6);
        const k = Math.round(px / 120), sx = k * 120 + 40, dd = Math.hypot(px - sx, py - sy - strip / 2);
        if (dd < 2.6) { col = col.map(q => q * (0.75 + 0.35 * clamp01((-(px - sx) - (py - sy - strip / 2)) / 2.6))); if (Math.abs(px - sx - (py - sy - strip / 2)) < 0.45) col = col.map(q => q * 0.5); }
      } else {
        const f = fig(u, v), streak = Math.sin((v * 34 + f * 9) * Math.PI);
        col = mix([96, 38, 24], [140, 64, 38], 0.5 + streak * 0.22 + (tone(u, v) - 0.5) * 0.4);
        const sheen = Math.exp(-(((v - 0.28) / 0.18) ** 2)) * 0.12; col = mix(col, [236, 196, 160], sheen);
        if (py < 3) col = col.map(q => q * 1.15); if (py > ch - 3) col = col.map(q => q * 0.62);
        if (py > sy - 1.5 && py < sy) col = col.map(q => q * 0.6);                   // shadow of the strip's lip
      }
      col = col.map(q => q * (1 + pxNoise(X, Y, seed) * 0.03));
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 3. LOGBOOK PAPER (pages, each its own size). Cream rag paper printed with a
  //    pale blue squared grid (a heavier line every fifth square), a little
  //    foxing in brown spots, the edges toned darker with handling, and a soft
  //    torn-off deckle on all four sides.
  // ---------------------------------------------------------------------
  function logpaper(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const tone = Fbm(Math.max(3, Math.round(cw / 100)), Math.max(3, Math.round(ch / 100)), 4, r), fox = Fbm(Math.max(6, Math.round(cw / 14)), Math.max(6, Math.round(ch / 14)), 3, r), fib = Fbm(Math.max(20, Math.round(cw / 3)), Math.max(20, Math.round(ch / 3)), 2, r);
    const S = 18, ox = 10 + r() * 6, oy = 10 + r() * 6;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const e = Math.min(px, py, cw - px, ch - py) - 1.5 * (fib(u * 3, v * 3) - 0.5) * 2;
      if (e < 0) { d[i + 3] = 0; continue; }
      let col = [238, 230, 208].map(q => q * (0.96 + (tone(u, v) - 0.5) * 0.08) * (0.99 + (fib(u, v) - 0.5) * 0.04));
      const gx = (px - ox) / S, gy = (py - oy) / S, ix = Math.round(gx), iy = Math.round(gy), dxl = Math.abs(gx - ix) * S, dyl = Math.abs(gy - iy) * S;
      const strong = (k) => ((k % 5) + 5) % 5 === 0;
      const lx = dxl < (strong(ix) ? 0.7 : 0.45) ? (strong(ix) ? 0.32 : 0.16) : 0, ly = dyl < (strong(iy) ? 0.7 : 0.45) ? (strong(iy) ? 0.32 : 0.16) : 0;
      col = mix(col, [96, 136, 176], Math.max(lx, ly) * (0.85 + (tone(u * 4, v * 4) - 0.5) * 0.4));
      const f = fox(u, v); if (f > 0.8) col = mix(col, [176, 128, 80], sstep(0.8, 0.9, f) * 0.22);
      col = mix(col, [196, 170, 124], (1 - sstep(0, 26, e)) * 0.35);
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * clamp01(e * sc);
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 4. MOTHER-OF-PEARL (buttons, each its own size). A plate cut from shell:
  //    milky white with soft iridescent bands (pink, green, blue, never strong)
  //    following the shell's wavy growth lines, set in a thin raised brass rim.
  //    Raised: lit top, dark below, soft cast shadow. Dark ink letters.
  // ---------------------------------------------------------------------
  function nacre(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, textW: 60 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const flow = Fbm(Math.max(3, Math.round(cw / 40)), 3, 4, r), hue = Fbm(Math.max(3, Math.round(cw / 26)), 3, 3, r);
    const m = 3, rr = 5, w = cw - 2 * m, h = ch - 2 * m, rim = 2.6, ang = r() * 0.8 - 0.4;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const sd = sdRound(px - m, py - m, w, h, rr), e = -sd;
      if (sd > 0) { const sh = 0.5 * clamp01((rr + 2 - sdRound(px - m - 1, py - m - 2, w, h, rr) - rr) / 3.5); d[i] = 8; d[i + 1] = 10; d[i + 2] = 12; d[i + 3] = 255 * sh; continue; }
      const gx = sdRound(px - m + 0.5, py - m, w, h, rr) - sdRound(px - m - 0.5, py - m, w, h, rr), gy = sdRound(px - m, py - m + 0.5, w, h, rr) - sdRound(px - m, py - m - 0.5, w, h, rr);
      let col;
      if (e < rim) { const s = Math.cos(e / rim * Math.PI); col = BRASS.map(q => q * (1 - (gx * 0.6 + gy * 0.8) * s * 0.45)); }
      else {
        const along = px * Math.cos(ang) + py * Math.sin(ang), growth = Math.sin(along * 0.55 + flow(u, v) * 18);
        const hph = hue(u, v) * 6.28 + growth * 0.8;
        const irid = [Math.cos(hph) * 0.5 + 0.5, Math.cos(hph - 2.1) * 0.5 + 0.5, Math.cos(hph - 4.2) * 0.5 + 0.5];
        col = [230, 228, 222].map((q, k) => q * (0.95 + growth * 0.02) + (irid[k] - 0.5) * 13 * (0.6 + 0.4 * growth));
        if (e < rim + 1.2) col = col.map(q => q * 0.86);                               // the shell sits just below the rim
        const sheen = Math.exp(-(((v - 0.3) / 0.25) ** 2)) * 0.12; col = mix(col, [255, 255, 255], sheen);
      }
      d[i] = col[0] + pxNoise(X, Y, seed) * 3; d[i + 1] = col[1] + pxNoise(X, Y, seed) * 3; d[i + 2] = col[2] + pxNoise(X, Y, seed) * 3; d[i + 3] = 255 * clamp01(e * sc + 0.5);
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 5. VIEWING WINDOW (hero card, its own size). A thick glass window onto the
  //    deep: dark green-blue water, lighter toward the top where a little light
  //    comes down, slow caustic ripples, drifting specks, one soft reflection on
  //    the glass; a heavy brass frame with bolts all round, its inner lip in shade.
  // ---------------------------------------------------------------------
  function viewport(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const tone = Fbm(5, 5, 4, r), cau = Fbm(Math.max(6, Math.round(cw / 30)), Math.max(6, Math.round(ch / 30)), 3, r), fz = 14;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const e = -sdRound(px, py, cw, ch, 10);
      if (e < 0) { d[i + 3] = 0; continue; }
      let col;
      if (e < fz) {
        const t = e / fz, top = py < ch - py && (py - Math.min(px, cw - px)) < 0 || px < cw - px && px < py && px < ch - py;
        col = BRASS.map(q => q * (0.82 + (tone(u * 2, v * 2) - 0.5) * 0.2));
        if (t < 0.25) col = col.map(q => q * (top ? 1.25 : 0.7)); else if (t > 0.78) col = col.map(q => q * (top ? 0.55 : 1.15));
        // bolts along the frame, every ~48 px, centred in it
        const per = (cw + ch) * 2, along = py < fz ? px : px > cw - fz ? cw + py : py > ch - fz ? cw + ch + (cw - px) : 2 * cw + ch + (ch - py);
        const k = Math.round(along / 48), bp = k * 48; let bx, by; if (bp < cw) { bx = bp; by = fz / 2; } else if (bp < cw + ch) { bx = cw - fz / 2; by = bp - cw; } else if (bp < 2 * cw + ch) { bx = cw - (bp - cw - ch); by = ch - fz / 2; } else { bx = fz / 2; by = ch - (bp - 2 * cw - ch); }
        const m = Math.min(bx, by, cw - bx, ch - by) > fz * 0.3 ? dome(px - bx, py - by, 3.4) : null; if (m) col = [160, 128, 70].map(q => q * m);
        void per;
      } else {
        col = water(u, clamp01((py - fz) / (ch - 2 * fz)) * 0.85 + 0.1, px, py, seed, cau(u, v));
        const ref = Math.exp(-(((u - 0.2) ** 2) / 0.03 + ((v - 0.15) ** 2) / 0.01)) * 0.1; col = mix(col, [220, 236, 236], ref);
        const inner = e - fz; if (inner < 7) col = col.map(q => q * (0.45 + 0.55 * inner / 7));
      }
      col = col.map(q => q * (1 + pxNoise(X, Y, seed) * 0.03));
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * clamp01(e * sc);
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 6. GLASS GLOBE (status marks, 30 x 32). A small glass globe in a brass
  //    collar. On: a pale green-white glow, hot at the centre, soft halo.
  //    Off: clear dark glass with one cold highlight.
  // ---------------------------------------------------------------------
  function globe(w, h, seed, opt) {
    opt = Object.assign({ scale: 1, on: false }, opt || {});
    const sc = opt.scale, W = Math.round(w * sc), H = Math.round(h * sc), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cx = w / 2 - 0.5, cy = h / 2 - 0.5, R = 10.5, Rg = 7.8;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, x = (X + 0.5) / sc, y = (Y + 0.5) / sc, dx = x - cx, dy = y - cy, rr = Math.hypot(dx, dy);
      if (rr > R) {
        const sh = 0.5 * clamp01((R + 2 - Math.hypot(dx - 1, dy - 1.6)) / 3), halo = opt.on ? clamp01(1 - rr / 15) * 0.5 : 0;
        if (halo > sh * 0.3) { d[i] = 170; d[i + 1] = 255; d[i + 2] = 210; d[i + 3] = 255 * halo * halo; } else { d[i] = 4; d[i + 1] = 6; d[i + 2] = 6; d[i + 3] = 255 * sh; }
        continue;
      }
      let col;
      if (rr > Rg) { const n = (dx * -0.6 + dy * -0.8) / rr; col = BRASS.map(q => q * (1 + n * 0.4 * Math.sin((rr - Rg) / (R - Rg) * Math.PI))); }
      else {
        const t = rr / Rg;
        col = opt.on ? mix([240, 255, 236], [60, 190, 140], Math.pow(t, 0.8)) : mix([40, 70, 66], [10, 24, 24], t);
        const hl = Math.exp(-(((dx + 2.6) ** 2) + ((dy + 2.8) ** 2)) / 1.6); col = mix(col, [255, 255, 255], hl * 0.85);
        if (t > 0.86) col = col.map(q => q * 0.75);
      }
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * clamp01((R - rr) * sc + 0.5);
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  global.TFVerne = { hull, rail, logpaper, nacre, viewport, globe };
})(window);
