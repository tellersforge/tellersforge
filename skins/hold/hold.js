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

  global.TFHold = { cyclopean, bronzeBand, rawhide, bone, smoked, ember };
})(window);
