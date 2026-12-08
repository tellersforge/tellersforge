/* Teller's Forge skin: "Warlord's Hold" (barbaric fantasy, bronze age).
 * The feast hall of a hill-fort warlord: a wall of huge dry-laid
 * polygonal stones, sooted above and lit warm by the hearth below, a band
 * of hammered bronze with punched dot rows for the header, scraped
 * rawhide pages laced at the edge, carved bone plaques for buttons, a
 * smoked leather hero panel, and embers in iron dishes for status.
 * Mood reference only (sword-and-sorcery films and pulp): no names,
 * symbols or art from any work.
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
  const sdRound = (px, py, w, h, rr) => { const qx = Math.abs(px - w / 2) - (w / 2 - rr), qy = Math.abs(py - h / 2) - (h / 2 - rr); return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - rr; };

  // ---------------------------------------------------------------------
  // 1. CYCLOPEAN WALL (whole screen). Huge stones of many sides fitted
  //    without mortar: each stone its own colour and grain, its face
  //    bulging, worked back toward its edges; the narrow gaps between are
  //    dark only because they are deep. Relief from a height map lit from
  //    the top left (no outline: an edge shows by shading and colour only).
  //    Soot darkens the upper wall; the hearth below throws warm light up.
  // ---------------------------------------------------------------------
  function cyclopean(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const nx = Math.max(4, Math.round(cw / 150)), ny = Math.max(3, Math.round(ch / 120));
    const cells = Cells(nx, ny, 0.85, r), warp = Fbm(Math.max(6, Math.round(cw / 40)), Math.max(6, Math.round(ch / 40)), 3, r);
    const grain = Fbm(Math.max(20, Math.round(cw / 5)), Math.max(20, Math.round(ch / 5)), 4, r), tone = Fbm(Math.max(4, Math.round(cw / 60)), Math.max(4, Math.round(ch / 60)), 4, r), soot = Fbm(Math.max(3, Math.round(cw / 160)), Math.max(3, Math.round(ch / 160)), 4, r), rough = Fbm(Math.max(8, Math.round(cw / 22)), Math.max(8, Math.round(ch / 22)), 5, r), lichen = Fbm(Math.max(8, Math.round(cw / 14)), Math.max(8, Math.round(ch / 14)), 4, r);
    const cellPx = Math.min(cw / nx, ch / ny);
    const hm = new Float32Array(W * H), ids = new Float32Array(W * H);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const wu = u + (warp(u, v) - 0.5) * 0.012, wv = v + (warp(v, u) - 0.5) * 0.016;
      const cc = cells(wu, wv), edge = (cc.f2 - cc.f1) * cellPx;              // distance to the joint, page px
      const work = sstep(0.4, 9, edge);                                      // worked-back margin, rounded
      const bulge = 1 - Math.pow(cc.f1 * 1.2, 2) * 0.35;                    // face bulges toward its middle
      hm[Y * W + X] = Math.sqrt(work) * 0.75 * bulge + (rough(u, v) - 0.5) * 0.35 * work + (grain(u, v) - 0.5) * 0.08 + pxNoise(X >> 1, Y >> 1, seed + 3) * 0.02;
      ids[Y * W + X] = cc.id;
    }
    const k = Math.max(1, Math.round(sc * 1.5));
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, j = Y * W + X, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch, id = ids[j];
      // each stone its own rock: grey granite, brown, a darker greenish one now and then
      const base = id < 0.6 ? [160, 152, 138] : id < 0.88 ? [166, 140, 108] : [126, 128, 114];
      let col = base.map(q => q * (0.86 + id * 0.22) * (0.92 + (tone(u, v) - 0.5) * 0.2) * (0.94 + (grain(u, v) - 0.5) * 0.18) + pxNoise(X, Y, seed) * 5);
      col = mix(col, [120, 124, 90], sstep(0.68, 0.8, lichen(u, v)) * 0.25 * sstep(0.4, 1, v));   // a little lichen low down
      const h0 = hm[j], hA = hm[Math.max(0, Y - k) * W + Math.max(0, X - k)], hB = hm[Math.min(H - 1, Y + k) * W + Math.min(W - 1, X + k)];
      const lit = (hB - hA) * 2.2;                                           // >0 on slopes facing the top left: bright (raised)
      col = col.map(q => q * (0.5 + 0.5 * h0) * (1 + Math.max(-0.45, Math.min(0.45, lit))));
      // soot from the hearth smoke (heavier high up), warm firelight from below
      const s = sstep(0.0, 0.7, 1 - v) * (0.5 + soot(u, v) * 0.6);
      col = col.map(q => q * (1 - s * 0.32));
      const fire = sstep(0.45, 1.05, v);
      col = [col[0] * (1 + fire * 0.35), col[1] * (1 + fire * 0.12), col[2] * (1 - fire * 0.1)];
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 2. BRONZE BAND (header, its own size). A broad strip of bronze beaten
  //    out by hand: shallow hammer facets, a dark brown-green patina in the
  //    hollows with the high spots rubbed back to metal, rows of punched
  //    dots along both edges (each dot a small dome pushed out from behind:
  //    lit on its upper-left), and big domed rivets at intervals clear of
  //    the title. The edges are rolled over (lit on top, dark below).
  // ---------------------------------------------------------------------
  function bronzeBand(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, clearLeft: 620 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const facet = Cells(Math.max(4, Math.round(cw / 17)), Math.max(2, Math.round(ch / 17)), 0.95, r), pat = Fbm(Math.max(10, Math.round(cw / 6)), Math.max(4, Math.round(ch / 6)), 4, r), tone = Fbm(Math.max(4, Math.round(cw / 80)), 3, 3, r);
    const rivets = []; let x = opt.clearLeft + 30 + r() * 30; while (x < cw - 250) { rivets.push(x); x += 220 + r() * 60; }
    const metal = [196, 138, 68], dark = [64, 40, 22], patina = [54, 78, 60];
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const fc = facet(u, v), fh = 1 - fc.f1, dd0 = 0.8;
      const hP = facet(u + dd0 / cw, v + dd0 / ch).f1 ** 2, hM = facet(u - dd0 / cw, v - dd0 / ch).f1 ** 2;
      const fx = hP - hM;                                                    // hammer dishes: >0 where the surface climbs toward the bottom-right (faces the light)
      let L = 0.55 + (tone(u, v) - 0.5) * 0.18 + fx * 1.0 + (fc.id - 0.5) * 0.06;
      let col = mix(dark, metal, clamp01(L));
      const hollow = sstep(0.6, 0.72, pat(u, v)) * clamp01(1 - L) * (0.6 + fc.f1);
      col = mix(col, patina, hollow * 0.45);
      // rolled edges
      if (py < 4) col = col.map(q => q * (1.3 - py * 0.08)); else if (py > ch - 4) col = col.map(q => q * (0.55 + (ch - py) * 0.08));
      // punched dot rows (domes, raised): lit on the upper-left
      for (const row of [9, ch - 9]) {
        const cell = 9, n = Math.round(px / cell), dx = px - n * cell, dy = py - row, dd = Math.hypot(dx, dy);
        if (dd < 2.2) { col = col.map(q => q * (1 - (dx + dy) / 2.2 * 0.35) + 10); }
        else if (dd < 3.4 && dx + dy > 0) col = col.map(q => q * 0.82);       // its shadow down-right
      }
      for (const rx of rivets) {
        const dx = px - rx, dy = py - ch / 2, dd = Math.hypot(dx, dy), R = 7;
        if (dd < R) { const z = Math.sqrt(1 - (dd / R) ** 2), nl = (-dx - dy) / R * 0.7 + z * 0.3; col = mix(dark, metal.map(q => q * 1.15), clamp01(0.45 + nl * 0.7)); if (dd < R && dd > R - 0.8) col = col.map(q => q * 0.8); }
        else if (dd < R + 3 && dx + dy > 0) col = col.map(q => q * (0.7 + 0.3 * (dd - R) / 3));
      }
      col = col.map(q => q + pxNoise(X, Y, seed) * 4);
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 3. RAWHIDE (each page, its own size). A scraped, dried hide: pale
  //    ochre, slightly see-through and uneven in thickness, faint veins,
  //    scrape marks, a ragged edge that is darker and harder, and punched
  //    holes along the edges with a dark thong laced through them.
  // ---------------------------------------------------------------------
  function rawhide(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const thick = Fbm(Math.max(3, Math.round(cw / 50)), Math.max(3, Math.round(ch / 50)), 5, r), vein = Fbm(Math.max(4, Math.round(cw / 40)), Math.max(4, Math.round(ch / 40)), 5, r), scrape = Fbm(Math.max(30, Math.round(cw / 2)), Math.max(4, Math.round(ch / 30)), 2, r), edgeN = Fbm(Math.max(6, Math.round(cw / 14)), Math.max(6, Math.round(ch / 14)), 4, r);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const e = Math.min(px, py, cw - px, ch - py), ee = e - 2 - (edgeN(u, v) - 0.5) * 9, a = clamp01(ee * sc + 0.5);
      if (a <= 0) { d[i + 3] = 0; continue; }
      let col = mix([226, 196, 146], [204, 166, 112], clamp01((thick(u, v) - 0.3) * 1.4));
      const vl = Math.abs(vein(u, v) - 0.5); if (vl < 0.012) col = col.map(q => q * (0.93 + vl / 0.012 * 0.07));
      col = col.map(q => q * (0.97 + (scrape(u, v) - 0.5) * 0.08) + pxNoise(X, Y, seed) * 3);
      col = mix(col, [120, 78, 40], (1 - sstep(0, 18, ee)) * 0.5);           // edges dry harder and darker
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * a;
    }
    g.putImageData(im, 0, 0);
    // lacing holes and thong along the left and right edges
    g.save(); g.scale(sc, sc);
    for (const side of [0, 1]) {
      const x = side ? cw - 9 : 9; let y = 22 + r() * 6;
      while (y < ch - 20) {
        g.fillStyle = 'rgba(40,22,10,0.9)'; g.beginPath(); g.arc(x, y, 1.8, 0, 7); g.fill();
        // the thong wraps over the edge: a short strap from the hole to the edge
        const ex = side ? cw + 1 : -1; g.strokeStyle = '#3c2414'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x, y); g.lineTo(ex, y + 3); g.stroke();
        g.strokeStyle = 'rgba(150,104,64,0.55)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x, y - 0.8); g.lineTo(ex, y + 2.2); g.stroke();
        y += 34 + r() * 8;
      }
    }
    g.restore();
    return c;
  }

  // ---------------------------------------------------------------------
  // 4. BONE PLAQUE (each button, its own size). A flat plaque cut from a
  //    long bone: ivory-yellow, with fine pores and long grain running its
  //    length, a few dark age cracks along the grain near the ends (never
  //    under the text), a drilled hole at each end, and soft edges lit on
  //    the upper-left (raised).
  // ---------------------------------------------------------------------
  function bone(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, textW: 60 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const grainN = Fbm(Math.max(3, Math.round(cw / 40)), Math.max(10, Math.round(ch / 2.5)), 3, r), tone = Fbm(Math.max(3, Math.round(cw / 30)), 3, 4, r), crackN = Fbm(Math.max(3, Math.round(cw / 25)), Math.max(8, Math.round(ch / 3)), 3, r);
    const m = 3, rr = 7, tw = opt.textW, holeX = [m + 8, cw - m - 8];
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const sd = sdRound(px - m, py - m, cw - 2 * m, ch - 2 * m, rr), e = -sd;
      if (sd > 0) { const sh = 0.5 * clamp01((rr + 2 - sdRound(px - m - 1, py - m - 2, cw - 2 * m, ch - 2 * m, rr) - rr) / 3.5); d[i] = 10; d[i + 1] = 6; d[i + 2] = 2; d[i + 3] = 255 * sh; continue; }
      const a = clamp01(e * sc + 0.5);
      let col = mix([236, 222, 186], [204, 180, 128], clamp01((tone(u, v) - 0.3) * 1.3));
      col = col.map(q => q * (0.95 + (grainN(u, v) - 0.5) * 0.12));
      if (pxNoise(X >> 0, Y >> 0, seed + 7) > 0.47) col = col.map(q => q * 0.82);   // pores
      // age cracks along the grain, only out toward the ends
      const endZone = Math.abs(px - cw / 2) > tw / 2 + 10;
      if (endZone && Math.abs(crackN(u, v) - 0.5) < 0.006 && e > 2) col = col.map(q => q * 0.55);
      // drilled holes at the ends (a hole: dark on its upper-left inner wall, lit on its lower-right)
      for (const hx of holeX) { if (cw < 90) break; const dx = px - hx, dy = py - ch / 2, dd = Math.hypot(dx, dy); if (dd < 2.2) col = [40, 28, 16].map(q => q * (1 + (dx + dy) / 2.2 * 0.5)); else if (dd < 3) col = col.map(q => q * (dx + dy < 0 ? 0.78 : 1.06)); }
      // raised edge
      const gx = sdRound(px - m + 0.5, py - m, cw - 2 * m, ch - 2 * m, rr) - sdRound(px - m - 0.5, py - m, cw - 2 * m, ch - 2 * m, rr);
      const gy = sdRound(px - m, py - m + 0.5, cw - 2 * m, ch - 2 * m, rr) - sdRound(px - m, py - m - 0.5, cw - 2 * m, ch - 2 * m, rr);
      col = col.map(q => q * (1 - (gx + gy) * (1 - sstep(0, 3.5, e)) * 0.35) + pxNoise(X, Y, seed) * 3);
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * a;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 5. SMOKED LEATHER (hero card, its own size). Hide tanned dark over a
  //    smoky fire: the shared leather painter, started soft (Danny's rule:
  //    emboss about 0.12, crease close to the base, 1.5 px feather, the big
  //    crease pattern nearly gone), with a thong laced round the edge.
  // ---------------------------------------------------------------------
  function smoked(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), S = Math.max(W, H), cw = W / sc, ch = H / sc;
    const lt = T.leather(S, seed, { base: '#3a2618', crease: '#2c1c10', cells: Math.max(20, Math.round(S / sc / 8)), emboss: 0.12, saturation: 0.8, brightness: 1.05, feather: 1.5, bigCrease: 0.1 });
    const c = canvas(W, H), g = c.getContext('2d');
    g.drawImage(lt, 0, 0);
    g.save(); g.scale(sc, sc);
    // edge: slightly darker, rolled (lit on top and left, dark below and right)
    const lg = (x0, y0, x1, y1, col) => { const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); return gr; };
    g.fillStyle = lg(0, 0, 0, 4, 'rgba(255,220,170,.18)'); g.fillRect(0, 0, cw, 4);
    g.fillStyle = lg(0, 0, 4, 0, 'rgba(255,220,170,.12)'); g.fillRect(0, 0, 4, ch);
    g.fillStyle = lg(0, ch, 0, ch - 5, 'rgba(0,0,0,.45)'); g.fillRect(0, ch - 5, cw, 5);
    g.fillStyle = lg(cw, 0, cw - 5, 0, 'rgba(0,0,0,.4)'); g.fillRect(cw - 5, 0, 5, ch);
    // whip-stitched thong round the edge: slanted straight wraps
    g.lineCap = 'butt';
    const wrap = (x, y, dx, dy, nx, ny) => {
      g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x + nx * 7 + 0.5, y + ny * 7 + 0.8); g.lineTo(x + dx * 3 - nx * 1 + 0.5, y + dy * 3 - ny * 1 + 0.8); g.stroke();
      g.strokeStyle = '#8a6440'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(x + nx * 7, y + ny * 7); g.lineTo(x + dx * 3 - nx * 1, y + dy * 3 - ny * 1); g.stroke();
      g.strokeStyle = 'rgba(220,180,130,.45)'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(x + nx * 7 - 0.6, y + ny * 7 - 0.6); g.lineTo(x + dx * 3 - nx * 1 - 0.6, y + dy * 3 - ny * 1 - 0.6); g.stroke();
      g.fillStyle = '#140a04'; g.beginPath(); g.arc(x + nx * 7, y + ny * 7, 1.2, 0, 7); g.fill();
    };
    for (let x = 14; x < cw - 10; x += 12) { wrap(x, 0, 1, 0, 0, 1); wrap(x, ch, 1, 0, 0, -1); }
    for (let y = 14; y < ch - 10; y += 12) { wrap(0, y, 0, 1, 1, 0); wrap(cw, y, 0, 1, -1, 0); }
    g.restore();
    void r;
    return c;
  }

  // ---------------------------------------------------------------------
  // 6. EMBER DISH (status marks, 30 x 32). A small iron dish seen from
  //    above. On: a heap of embers glowing orange-white at the hot centre,
  //    cracked with dark ash, and a soft warm halo. Off: cold grey ash and
  //    black charcoal, no glow.
  // ---------------------------------------------------------------------
  function ember(w, h, seed, opt) {
    opt = Object.assign({ scale: 1, on: false }, opt || {});
    const sc = opt.scale, W = Math.round(w * sc), H = Math.round(h * sc), r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cx = w / 2 - 0.5, cy = h / 2 - 0.5, R = 10.5, lump = Cells(5, 5, 0.9, r);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, x = (X + 0.5) / sc, y = (Y + 0.5) / sc, dx = x - cx, dy = y - cy, rr = Math.hypot(dx, dy);
      if (rr > R) {
        const sh = 0.5 * clamp01((R + 2 - Math.hypot(dx - 1, dy - 1.6)) / 3), halo = opt.on ? clamp01(1 - rr / 15) * 0.55 : 0;
        if (halo > sh * 0.3) { d[i] = 255; d[i + 1] = 150; d[i + 2] = 60; d[i + 3] = 255 * halo * halo; } else { d[i] = 8; d[i + 1] = 4; d[i + 2] = 2; d[i + 3] = 255 * sh; }
        continue;
      }
      let col;
      if (rr > R - 2.2) { col = [70, 64, 60].map(q => q * ((dx + dy) < 0 ? 1.35 : 0.6)); }   // iron rim, raised
      else {
        const lc = lump((dx / R + 1) / 2, (dy / R + 1) / 2), crack = (lc.f2 - lc.f1) * 5 * R / 5;
        if (opt.on) {
          const heat = clamp01(1 - rr / (R - 2)) * (0.6 + lc.id * 0.6);
          col = mix([120, 20, 4], [255, 214, 140], heat); col = mix(col, [255, 120, 30], 0.3 * (1 - heat));
          if (crack < 0.35) col = col.map(q => q * 0.35);                    // dark ash between the coals
        } else {
          col = (lc.id < 0.5 ? [36, 32, 30] : [120, 116, 110]).map(q => q * (0.9 + lc.id * 0.2));
          if (crack < 0.35) col = col.map(q => q * 0.6);
          col = col.map(q => q * (1 - (dx + dy) / (R * 3)));
        }
      }
      col = col.map(q => q + pxNoise(X, Y, seed) * 4);
      const a = clamp01((R - rr) * sc + 0.5);
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * a;
    }
    g.putImageData(im, 0, 0);
    return c;
  }


  // ---------------------------------------------------------------------
  // 7. PAGE DECOR. What a warlord's hall is about: war, plunder and the
  //    feast. Each once, on a random page: a gold torc, a bronze arm ring,
  //    hacksilver, a lump of amber, sling stones, a bronze arrowhead, a
  //    bronze knife, a string of wolf fangs, an ear of barley, a gnawed rib.
  //    Knucklebones (gaming pieces) several times; a bone needle only about
  //    a quarter of the time. Never over text or buttons.
  // ---------------------------------------------------------------------
  const ITEMS = { barley: { L: 80, T: 24 }, torc: { L: 46, T: 44 }, armring: { L: 36, T: 28 }, sling: { L: 36, T: 20 }, fang: { L: 44, T: 30 }, amber: { L: 18, T: 14 }, hacksilver: { L: 34, T: 22 }, rib: { L: 64, T: 14 }, knuckles: { L: 34, T: 20 }, arrowhead: { L: 32, T: 12 }, needle: { L: 50, T: 6 }, knife: { L: 74, T: 12 } };
  function strew(g, kind, r) {
    const sc = g.__sc || 1;
    const sh = () => { g.shadowColor = 'rgba(40,22,8,0.45)'; g.shadowOffsetX = 1.4 * sc; g.shadowOffsetY = 1.8 * sc; g.shadowBlur = 2.2 * sc; };
    const nosh = () => { g.shadowColor = 'rgba(0,0,0,0)'; };
    g.lineCap = 'round'; g.lineJoin = 'round';
    const L = ITEMS[kind].L;
    const stem = (x0, x1, w, col, bend) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x0, 0.6); g.quadraticCurveTo((x0 + x1) / 2, bend || -1.2, x1, 0); g.stroke(); };
    const lin = (y0, y1, c0, c1, c2) => { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, c0); q.addColorStop(0.55, c1); q.addColorStop(1, c2); return q; };
    if (kind === 'barley') {
      // an ear of barley on its straw: plump grains packed in rows along the ear, each with a very long fine awn swept forward
      sh(); stem(-L / 2, 0, 1.4, '#c4a460');
      for (let q = 0; q < 10; q++) for (const side of [-1, 1]) {
        const x = 2 + q * 2.8, y = side * 1.7;
        g.save(); g.translate(x, y); g.rotate(side * 0.35); g.fillStyle = lin(-1.6, 1.6, '#e8cf92', '#cfae68', '#9a783a'); g.beginPath(); g.ellipse(1.8, 0, 2.6, 1.5, 0, 0, 7); g.fill(); g.restore();
      }
      nosh();
      for (let q = 0; q < 10; q++) for (const side of [-1, 1]) { const x = 4 + q * 2.8, y = side * 1.7; g.strokeStyle = 'rgba(206,178,112,0.8)'; g.lineWidth = 0.35; g.beginPath(); g.moveTo(x + 2, y); g.lineTo(x + 26 + r() * 8, y + side * (3 + r() * 3)); g.stroke(); }
    } else if (kind === 'juniper') {
      // a juniper sprig: a woody twig, short sharp needles in threes along it, and two or three blue-black berries with a pale bloom
      sh(); stem(-L / 2, L / 2 - 4, 1.2, '#6a4a2a'); nosh();
      for (let x = -L / 2 + 6; x < L / 2 - 4; x += 3.2) for (const a of [-0.9, 0.9, 2.6]) { const an = a + (r() - 0.5) * 0.3; g.strokeStyle = `rgb(${60 + r() * 20 | 0},${92 + r() * 20 | 0},${64 + r() * 14 | 0})`; g.lineWidth = 0.7; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + Math.cos(an) * 5 + 2, Math.sin(an) * 5); g.stroke(); }
      const nb = 2 + Math.floor(r() * 2);
      for (let q = 0; q < nb; q++) { const bx = -6 + q * 9 + (r() - 0.5) * 3, by = (q % 2 ? 4 : -4); sh(); const bg = g.createRadialGradient(bx - 0.8, by - 0.8, 0, bx, by, 2.6); bg.addColorStop(0, '#8a9ab0'); bg.addColorStop(0.5, '#3a4660'); bg.addColorStop(1, '#1a2030'); g.fillStyle = bg; g.beginPath(); g.arc(bx, by, 2.6, 0, 7); g.fill(); nosh(); }
    } else if (kind === 'heather') {
      // a heather twig: wiry stem, tiny scale leaves, and a spike of small pink-purple bells crowded toward the tip
      sh(); stem(-L / 2, L / 2, 0.9, '#5a3e2a', -2); nosh();
      for (let x = -L / 2 + 4; x < L / 2; x += 2.2) {
        const t = (x + L / 2) / L;
        if (t < 0.4) { g.strokeStyle = '#5a6e3a'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(x, -0.4); g.lineTo(x + 1.6, (r() < 0.5 ? -1 : 1) * 1.8); g.stroke(); continue; }
        for (const side of [-1, 1]) { if (r() < 0.25) continue; sh(); g.fillStyle = `rgb(${150 + r() * 24 | 0},${100 + r() * 20 | 0},${136 + r() * 20 | 0})`; g.beginPath(); g.ellipse(x, side * 2.2, 1.3, 1.6, 0, 0, 7); g.fill(); nosh(); }
      }
    } else if (kind === 'hazel') {
      // two or three hazelnuts: glossy brown shells with a pale rough base, one cracked open showing the kernel
      const n = 2 + Math.floor(r() * 2);
      for (let q = 0; q < n; q++) {
        g.save(); g.translate((q - (n - 1) / 2) * 11, (r() - 0.5) * 5); g.rotate(r() * 6.28);
        sh(); const hg = g.createRadialGradient(-1.5, -1.5, 0, 0, 0, 5); hg.addColorStop(0, '#b47a46'); hg.addColorStop(0.6, '#7a4a24'); hg.addColorStop(1, '#4a2a12'); g.fillStyle = hg;
        g.beginPath(); g.moveTo(0, -5.5); g.bezierCurveTo(4.6, -4.5, 5, 3, 0, 4.6); g.bezierCurveTo(-5, 3, -4.6, -4.5, 0, -5.5); g.fill(); nosh();
        g.fillStyle = '#c8a878'; g.beginPath(); g.ellipse(0, 3.6, 3.4, 1.4, 0, 0, 7); g.fill();
        g.strokeStyle = 'rgba(60,32,14,0.5)'; g.lineWidth = 0.3; for (const dx of [-1.6, 0, 1.6]) { g.beginPath(); g.moveTo(dx * 0.4, -4.8); g.quadraticCurveTo(dx, -1, dx * 0.9, 2.6); g.stroke(); }
        if (q === 0) { g.fillStyle = '#e8d2a8'; g.beginPath(); g.moveTo(-2.6, -1); g.quadraticCurveTo(0, -3.2, 2.6, -0.6); g.quadraticCurveTo(0, 1.2, -2.6, -1); g.fill(); g.strokeStyle = '#3a2210'; g.lineWidth = 0.4; g.beginPath(); g.moveTo(-3, -1.2); g.lineTo(-1, -0.4); g.lineTo(0.6, -1.6); g.lineTo(3, -0.8); g.stroke(); }
        g.restore();
      }
    } else if (kind === 'feather') {
      // a raven feather: dark quill and shaft, the vane in fine barbs, a blue-green sheen down one side, a few split barbs
      sh(); g.strokeStyle = '#2a2420'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(-L / 2, 0); g.quadraticCurveTo(0, -2, L / 2, -1); g.stroke(); nosh();
      for (let x = -L / 2 + 14; x < L / 2 - 2; x += 0.9) {
        const t = (x + L / 2 - 14) / (L - 16), w = 6.5 * Math.sin(Math.PI * Math.min(1, t * 0.85 + 0.15)), y0 = -1 - t * 0.6;
        for (const side of [-1, 1]) { if (r() < 0.03) continue; g.strokeStyle = side < 0 ? `rgba(${30 + r() * 20 | 0},${38 + r() * 20 | 0},${48 + r() * 24 | 0},0.9)` : 'rgba(20,18,20,0.92)'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(x, y0); g.lineTo(x + w * 0.55, y0 + side * w); g.stroke(); }
      }
      g.strokeStyle = 'rgba(200,190,170,0.5)'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(-L / 2, 0); g.lineTo(-L / 2 + 12, -0.4); g.stroke();
    } else if (kind === 'torc') {
      // plunder: a gold torc, a heavy twisted neck ring left open at the front, with knobbed ends; the twist catches the light
      sh(); g.strokeStyle = '#8a6420'; g.lineWidth = 4.2; g.beginPath(); g.ellipse(0, 0, 19, 17, 0, -1.25, 4.39); g.stroke(); nosh();
      for (let a = -1.25; a < 4.39; a += 0.09) { const x = Math.cos(a) * 19, y = Math.sin(a) * 17, lit = 0.5 + 0.5 * Math.cos(a + 2.36); g.strokeStyle = `rgba(${236 + lit * 19 | 0},${196 + lit * 40 | 0},${96 + lit * 80 | 0},${0.5 + lit * 0.45})`; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x - Math.sin(a) * 1.6 - Math.cos(a) * 1.6, y + Math.cos(a) * 1.6 - Math.sin(a) * 1.6); g.lineTo(x + Math.sin(a) * 1.6 + Math.cos(a) * 1.6, y - Math.cos(a) * 1.6 + Math.sin(a) * 1.6); g.stroke(); }
      for (const a of [-1.25, 4.39]) { const x = Math.cos(a) * 19, y = Math.sin(a) * 17; sh(); const tg = g.createRadialGradient(x - 1.2, y - 1.2, 0, x, y, 3.6); tg.addColorStop(0, '#fff0b0'); tg.addColorStop(0.5, '#d8a840'); tg.addColorStop(1, '#7a5418'); g.fillStyle = tg; g.beginPath(); g.arc(x, y, 3.6, 0, 7); g.fill(); nosh(); }
    } else if (kind === 'armring') {
      // a bronze arm ring: a flat band wound in a spiral of two and a half turns, dark bronze with bright worn high spots
      for (let k = 0; k < 3; k++) { sh(); g.strokeStyle = k === 1 ? '#a87a3c' : '#8a5e2a'; g.lineWidth = 2.6; g.beginPath(); g.ellipse(k * 1.6 - 1.6, k * 0.8, 15, 11, 0, k === 2 ? 0 : 0, k === 2 ? 3.4 : 6.283); g.stroke(); nosh(); }
      g.strokeStyle = 'rgba(250,214,150,0.6)'; g.lineWidth = 0.7; g.beginPath(); g.ellipse(0, 0, 15, 11, 0, 3.4, 4.9); g.stroke();
    } else if (kind === 'sling') {
      // sling stones: two or three smooth river pebbles of grey and brown, rounded, lit top-left
      const n = 2 + Math.floor(r() * 2);
      for (let q = 0; q < n; q++) { const x = (q - (n - 1) / 2) * 11 + (r() - 0.5) * 3, y = (r() - 0.5) * 6, rx = 4.2 + r() * 1.2, ry = 3.4 + r(); sh(); const c0 = r() < 0.5 ? [150, 146, 138] : [142, 120, 96]; const sg = g.createRadialGradient(x - rx * 0.4, y - ry * 0.4, 0, x, y, rx); sg.addColorStop(0, `rgb(${c0[0] + 50},${c0[1] + 50},${c0[2] + 50})`); sg.addColorStop(0.6, `rgb(${c0})`); sg.addColorStop(1, `rgb(${c0.map(v => v * 0.6 | 0)})`); g.fillStyle = sg; g.beginPath(); g.ellipse(x, y, rx, ry, r() * 3, 0, 7); g.fill(); nosh(); }
    } else if (kind === 'fang') {
      // a trophy: three wolf fangs bored and strung on a leather thong, the thong lying in a loose curve
      g.strokeStyle = '#4a2c16'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(-21, -10); g.bezierCurveTo(-14, 10, 12, 10, 21, -9); g.stroke();
      for (let q = 0; q < 3; q++) { const t = 0.32 + q * 0.18, x = -21 * (1 - t) ** 3 + 3 * (1 - t) ** 2 * t * -14 + 3 * (1 - t) * t * t * 12 + t ** 3 * 21, y = -10 * (1 - t) ** 3 + 3 * (1 - t) ** 2 * t * 10 + 3 * (1 - t) * t * t * 10 + t ** 3 * -9;
        g.save(); g.translate(x, y + 1); g.rotate((q - 1) * 0.35); sh(); g.fillStyle = lin(-2, 2, '#fbf2dc', '#e2d0a6', '#b49a6a'); g.beginPath(); g.moveTo(-2.4, 0); g.quadraticCurveTo(-2.2, 7, 0.6, 11); g.quadraticCurveTo(2.6, 6, 2.4, 0); g.closePath(); g.fill(); nosh(); g.fillStyle = '#3a2210'; g.beginPath(); g.arc(0, 1.2, 0.7, 0, 7); g.fill(); g.restore(); }
    } else if (kind === 'amber') {
      // a lump of raw amber from the northern trade: a rounded nugget, honey gold, lit from inside, a little cloudy
      sh(); const ag = g.createRadialGradient(-1.6, -1.4, 0, 0, 0, 7); ag.addColorStop(0, '#ffd68a'); ag.addColorStop(0.5, '#d88a1e'); ag.addColorStop(1, '#7a3a08'); g.fillStyle = ag;
      g.beginPath(); g.moveTo(-6, -1); g.quadraticCurveTo(-5, -6, 1, -5.6); g.quadraticCurveTo(7, -4, 6.4, 1); g.quadraticCurveTo(5, 5.6, -1, 5); g.quadraticCurveTo(-6.6, 4, -6, -1); g.fill(); nosh();
      g.fillStyle = 'rgba(255,250,220,0.7)'; g.beginPath(); g.ellipse(-2.4, -2.6, 1.6, 0.8, -0.5, 0, 7); g.fill();
    } else if (kind === 'hacksilver') {
      // hacksilver: loot paid out by weight, bits of silver ring and bar chopped with an axe, grey-white with dark tarnish
      const n = 3 + Math.floor(r() * 2);
      for (let q = 0; q < n; q++) {
        g.save(); g.translate((r() - 0.5) * 22, (r() - 0.5) * 10); g.rotate(r() * 6.28); sh();
        g.fillStyle = lin(-2, 2, '#f0eee6', '#b8b4aa', '#6a665e');
        if (q % 2) { g.beginPath(); g.moveTo(-5, -1.8); g.lineTo(5.4, -2.2); g.lineTo(4.4, 2); g.lineTo(-5.6, 1.6); g.closePath(); g.fill(); }
        else { g.lineWidth = 2.4; g.strokeStyle = g.fillStyle; g.lineCap = 'butt'; g.beginPath(); g.arc(0, 4, 6, -2.4, -0.7); g.stroke(); g.lineCap = 'round'; }
        nosh(); g.restore();
      }
    } else if (kind === 'rib') {
      // a gnawed rib bone: a gently curved flat bone, ivory going brown at the ends, tooth marks and a broken end
      sh(); g.strokeStyle = '#d8c49a'; g.lineWidth = 5; g.beginPath(); g.moveTo(-L / 2 + 2, 2); g.quadraticCurveTo(0, -5, L / 2 - 2, 1); g.stroke(); nosh();
      g.strokeStyle = 'rgba(255,248,226,0.6)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-L / 2 + 4, 0.6); g.quadraticCurveTo(0, -6.4, L / 2 - 4, -0.4); g.stroke();
      g.fillStyle = 'rgba(140,96,56,0.6)'; for (const ex of [-L / 2 + 3, L / 2 - 3]) { g.beginPath(); g.arc(ex, ex < 0 ? 2 : 1, 2.6, 0, 7); g.fill(); }
      g.strokeStyle = 'rgba(110,80,50,0.55)'; g.lineWidth = 0.4; for (let q = 0; q < 5; q++) { const x = -8 + q * 4 + r() * 2; g.beginPath(); g.moveTo(x, -3.6); g.lineTo(x + 1, -1.2); g.stroke(); }
    } else if (kind === 'knuckles') {
      // one to three knucklebones (sheep astragali, the gaming pieces): knobbly blocks of bone with a waist and a pit, ivory to tan
      const n = 1 + Math.floor(r() * 3);
      for (let q = 0; q < n; q++) {
        g.save(); g.translate((q - (n - 1) / 2) * 11 + (r() - 0.5) * 3, (r() - 0.5) * 6); g.rotate(r() * 6.28);
        sh(); const kg = g.createRadialGradient(-1.5, -1.5, 0, 0, 0, 6); kg.addColorStop(0, '#f2e4c2'); kg.addColorStop(0.6, '#d8c08e'); kg.addColorStop(1, '#a8885a'); g.fillStyle = kg;
        g.beginPath(); g.moveTo(-5, -3.2); g.quadraticCurveTo(-1, -2.2, 0, -3.6); g.quadraticCurveTo(1, -2.4, 5, -3.4); g.quadraticCurveTo(6.2, 0, 5, 3.2); g.quadraticCurveTo(0, 2.2, -5, 3.4); g.quadraticCurveTo(-6.2, 0, -5, -3.2); g.fill(); nosh();
        g.fillStyle = 'rgba(110,80,46,0.55)'; g.beginPath(); g.ellipse(-1, 0.4, 1.6, 0.9, 0.3, 0, 7); g.fill();
        g.fillStyle = 'rgba(255,250,232,0.5)'; g.beginPath(); g.ellipse(2.4, -1.6, 1.4, 0.7, 0, 0, 7); g.fill();
        g.restore();
      }
    } else if (kind === 'arrowhead') {
      // a cast bronze arrowhead: leaf-shaped blade with a midrib and a hollow socket, dull brown bronze with a little green
      sh(); g.fillStyle = lin(-4, 4, '#c49a5a', '#8a6232', '#5a3e1e'); g.beginPath(); g.moveTo(14, 0); g.quadraticCurveTo(2, -5, -4, -3); g.lineTo(-4, 3); g.quadraticCurveTo(2, 5, 14, 0); g.fill();
      g.fillRect(-14, -1.6, 11, 3.2); nosh();
      g.strokeStyle = 'rgba(240,210,150,0.55)'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(-3, -0.4); g.lineTo(13, -0.2); g.stroke();
      g.fillStyle = 'rgba(90,130,100,0.35)'; g.beginPath(); g.arc(-8, 0.6, 1.6, 0, 7); g.fill();
      g.fillStyle = '#2a1a0c'; g.beginPath(); g.ellipse(-14, 0, 0.6, 1.3, 0, 0, 7); g.fill();
    } else if (kind === 'needle') {
      // a bone needle: polished, tapering to a point, a drilled eye at the thick end
      sh(); g.fillStyle = lin(-1.6, 1.6, '#f4e6c4', '#dcc494', '#a88a5a'); g.beginPath(); g.moveTo(-L / 2, -1.5); g.lineTo(L / 2, 0); g.lineTo(-L / 2, 1.5); g.quadraticCurveTo(-L / 2 - 1.6, 0, -L / 2, -1.5); g.fill(); nosh();
      g.fillStyle = '#4a3018'; g.beginPath(); g.ellipse(-L / 2 + 3, 0, 1.2, 0.6, 0, 0, 7); g.fill();
    } else if (kind === 'knife') {
      // a small bronze knife: a cast blade with a slight curve, a dull edge line and a midrib, a grip wound with leather thong
      sh(); g.fillStyle = lin(-4, 4, '#caa060', '#946a36', '#5e4020'); g.beginPath(); g.moveTo(-6, -3.4); g.lineTo(28, -2); g.quadraticCurveTo(36, 0, 37, 1.6); g.quadraticCurveTo(16, 3.8, -6, 3); g.closePath(); g.fill();
      g.fillStyle = '#4a2a16'; g.beginPath(); g.roundRect(-36, -3, 31, 6, 2); g.fill(); nosh();
      g.strokeStyle = 'rgba(250,220,160,0.55)'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(-4, 2.4); g.quadraticCurveTo(16, 3.2, 35, 1.4); g.stroke();
      g.strokeStyle = 'rgba(30,16,6,0.6)'; g.lineWidth = 0.5; for (let x = -34; x < -6; x += 2.2) { g.beginPath(); g.moveTo(x, -3); g.lineTo(x + 1.4, 3); g.stroke(); }
      g.fillStyle = 'rgba(90,130,100,0.3)'; g.beginPath(); g.arc(10, -0.6, 2, 0, 7); g.fill();
    }
  }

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
    const IMPL = ['needle'];   // implements turn up only about a quarter of the time each
    const list = Object.keys(ITEMS).filter(k => k !== 'knuckles' && (!IMPL.includes(k) || r() < 0.25));
    for (let k = list.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [list[k], list[j]] = [list[j], list[k]]; }
    const knuckleCount = 4 + Math.floor(r() * 3);
    for (let k = 0; k < knuckleCount; k++) list.splice(Math.floor(r() * (list.length + 1)), 0, 'knuckles');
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
  global.TFHold = { cyclopean, bronzeBand, rawhide, bone, smoked, ember, strew, dressPages, ITEMS };
})(window);
