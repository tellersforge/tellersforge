/* Teller's Forge skin textures: "Star Liner" (space opera, galactic empire).
 * Mood only (the big space-opera films); no look, names, symbols, lettering
 * or art is copied from them. The bridge of a capital warship: grey steel
 * wall panels with recessed light strips, a glossy dark deck band, satin
 * grey steel console panels, chunky square keys, black readout displays and
 * square indicator lamps.
 * Uses ../lib/textures.js. See SOURCES.md.
 * Every painter takes real screen pixels (W, H) plus opt.scale
 * (devicePixelRatio); light from the top left; no visible repeating tiles:
 * panel sizes, tones and fittings are rolled per panel.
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
  // signed distance to a box with chamfered (cut) corners; positive inside
  const chamferBox = (px, py, w, h, ch) => Math.min(px, py, w - px, h - py, (Math.min(px, w - px) + Math.min(py, h - py) - ch) * 0.7071);

  // ---------------------------------------------------------------------
  // 1. STEEL WALL PANELS (whole screen). The wall is built in courses of
  //    pressed steel panels. Each course has its own height and each panel
  //    its own width, tone and fittings, so nothing repeats. Panels are
  //    satin painted grey with a soft brushed grain, a lit top-left bevel
  //    and a dark lower-right bevel, set apart by dark recessed seams. Some
  //    courses are light strips: a recessed slot behind a frosted cover,
  //    glowing cool white, its light spilling onto the panels beside it.
  //    Some panels carry a vent grille (a row of slots) or a raised plate.
  // ---------------------------------------------------------------------
  function wall(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc, grime = Fbm(Math.max(4, Math.round(cw / 220)), Math.max(4, Math.round(ch / 220)), 4, r);
    // courses: [y0, y1, kind, panels]
    const rows = []; let y = -r() * 60;
    while (y < ch) {
      const light = rows.length > 0 && rows[rows.length - 1].kind !== 'light' && r() < 0.4;
      const hgt = light ? 18 : 90 + r() * 150, row = { y0: y, y1: y + hgt, kind: light ? 'light' : 'panel', panels: [] };
      if (!light) { let x = -r() * 120; while (x < cw) { const w = 120 + r() * 260; row.panels.push({ x0: x, x1: x + w, tone: 0.9 + r() * 0.2, vent: r() < 0.18, plate: r() < 0.2, pr: r() }); x += w; } }
      rows.push(row); y += hgt;
    }
    const lights = rows.filter(o => o.kind === 'light');
    for (let Y = 0; Y < H; Y++) {
      const py = (Y + 0.5) / sc;
      let row = rows[0]; for (const o of rows) if (py >= o.y0 && py < o.y1) { row = o; break; }
      // light spill from strips above and below
      let spill = 0; for (const L of lights) { const dd = py < L.y0 ? L.y0 - py : py > L.y1 ? py - L.y1 : 0; spill += Math.exp(-dd / 45) * (dd > 0 ? 1 : 0); }
      for (let X = 0; X < W; X++) {
        const i = (Y * W + X) * 4, px = (X + 0.5) / sc, u = px / cw, v = py / ch;
        let col;
        if (row.kind === 'light') {
          const e = Math.min(py - row.y0, row.y1 - py);
          if (e < 2.5) col = [28, 30, 33];                                   // recessed slot walls
          else { const k = 0.9 + 0.1 * Math.sin(Math.PI * (py - row.y0) / (row.y1 - row.y0)) + pxNoise(X, Y, seed) * 0.02; col = [238 * k, 244 * k, 250 * k]; }
        } else {
          let p = row.panels[0]; for (const q of row.panels) if (px >= q.x0 && px < q.x1) { p = q; break; }
          const lx = px - p.x0, ly = py - row.y0, pw = p.x1 - p.x0, ph = row.y1 - row.y0;
          const e = Math.min(lx, ly, pw - lx, ph - ly);
          let k = p.tone * (0.92 + 0.12 * (1 - ly / ph)) * (1 + pxNoise(0, Y, seed + 7) * 0.03 + pxNoise(X, Y, seed + 8) * 0.025) * (0.93 + 0.14 * grime(u, v));
          if (e < 1.5) k *= 0.25;                                             // seam
          else if (e < 3.5) { const tl = Math.min(lx, ly) < Math.min(pw - lx, ph - ly); k *= tl ? 1.22 : 0.62; }   // bevel, lit top-left
          // vent grille: a row of rounded slots in the lower part of the panel
          if (p.vent && e >= 3.5) {
            const gx0 = pw * 0.2, gx1 = pw * 0.8, gy0 = ph * 0.62, gy1 = ph * 0.62 + 26;
            if (lx > gx0 && lx < gx1 && ly > gy0 && ly < gy1) { const sx = ((lx - gx0) % 9); if (sx < 4.5) { k *= (ly - gy0 < 2) ? 0.2 : 0.35; } else if (sx < 5.5) k *= 1.15; }
          }
          // raised plate: a smaller panel proud of the face
          if (p.plate && e >= 3.5) {
            const qx = lx - pw * 0.15, qy = ly - ph * 0.18, qw = pw * 0.7, qh = ph * 0.3, qe = Math.min(qx, qy, qw - qx, qh - qy);
            if (qe > -1.5 && qe < 0) k *= (qx > qw - 2 || qy > qh - 2) ? 0.55 : 0.8; else if (qe >= 0 && qe < 1.5) k *= (qx < 2 || qy < 2) ? 1.25 : 0.7;
          }
          const val = 118 * k;
          col = [val * 0.98, val, val * 1.03];
          col = mix(col, [235, 242, 250], clamp01(spill * 0.5));
        }
        d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
      }
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 2. DECK BAND (header, its own size). Glossy dark grey deck plating: a
  //    near-black polished face that reads from its reflections, a broad
  //    soft sheen across the upper part, very faint plate joints, and a
  //    recessed light strip along the bottom edge.
  // ---------------------------------------------------------------------
  function deck(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc, cloud = Fbm(Math.max(3, Math.round(cw / 300)), 2, 3, r);
    const joints = []; let x = r() * 200; while (x < cw) { joints.push(x); x += 260 + r() * 240; }
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      let val = 30 + 10 * cloud(u, v) + pxNoise(X, Y, seed) * 2;
      val += 26 * Math.exp(-Math.pow((v - 0.22) / 0.16, 2)) * (0.7 + 0.3 * cloud(u * 2, v));   // sheen band
      for (const j of joints) { const dx = Math.abs(px - j); if (dx < 0.8) val *= 0.5; else if (dx < 1.8 && px > j) val *= 1.2; }
      let col = [val * 0.97, val, val * 1.04];
      const sb = ch - py;                                                    // light strip along the bottom
      if (sb < 4) col = sb < 1 ? [24, 26, 28] : [228, 236, 245];
      else col = mix(col, [200, 215, 230], Math.exp(-(sb - 4) / 5) * 0.35);
      if (py < 1) col = col.map(q => q * 1.6);
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 3. CONSOLE PANEL (pages, each its own size). Satin light-grey painted
  //    steel with cut (chamfered) corners. Fine even grain, a lit top-left
  //    bevel and a dark lower-right bevel, a recessed line set in from the
  //    edge, and a flush hex-socket screw in each corner, clear of text.
  //    Returned on a clear background so the cut corners show the wall.
  // ---------------------------------------------------------------------
  function panel(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, base: [200, 203, 207], cut: 14 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc, tone = Fbm(4, 4, 4, r), Bc = opt.base, cut = opt.cut, ins = 9;
    const screws = [[13, 13], [cw - 13, 13], [13, ch - 13], [cw - 13, ch - 13]].map(([sx, sy]) => [sx, sy, r() * Math.PI]);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const e = chamferBox(px, py, cw, ch, cut), a = clamp01(e * sc);
      if (a <= 0) { d[i + 3] = 0; continue; }
      let k = (0.96 + 0.06 * (1 - v)) * (1 + (tone(u, v) - 0.5) * 0.05 + pxNoise(X, Y, seed) * 0.02);
      if (e < 2.5) { const tl = (px + py) < (cw - px + ch - py); k *= tl ? 1.12 : 0.7; }
      const gd = Math.abs(chamferBox(px, py, cw, ch, cut + 4) - ins);
      if (gd < 0.7) k *= 0.74; else if (gd < 1.6 && chamferBox(px, py, cw, ch, cut + 4) > ins) k *= 1.05;
      let col = [Bc[0] * k, Bc[1] * k, Bc[2] * k];
      for (const [sx, sy, rot] of screws) {
        const dx = px - sx, dy = py - sy, rr = Math.hypot(dx, dy);
        if (rr < 4.2) {
          if (rr > 3.4) col = col.map(q => q * ((dx + dy) < 0 ? 0.6 : 1.12));                // countersink rim
          else { const lit = 0.85 + 0.25 * (-(dx + dy) / 4); col = [168 * lit, 171 * lit, 176 * lit];
            const ang = Math.atan2(dy, dx) - rot, hex = rr * Math.cos(((ang % (Math.PI / 3)) + Math.PI / 3) % (Math.PI / 3) - Math.PI / 6);
            if (hex < 1.6) col = col.map(q => q * 0.35); }
        }
      }
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * a;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 4. SQUARE KEYS (each button, its own size). Chunky dark grey keys of
  //    moulded composite: a flat matte top with a fine grain, a broad lit
  //    bevel on the top and left, a dark bevel bottom and right, sitting in
  //    a black recess with a shadow below. Cut corners, never round.
  // ---------------------------------------------------------------------
  function key(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, base: [62, 67, 74] }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc, Bc = opt.base, bev = 3, tone = Fbm(3, 2, 2, r);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const e = chamferBox(px, py, cw, ch, 5), a = clamp01(e * sc);
      if (a <= 0) { d[i + 3] = 0; continue; }
      let col;
      if (e < 1) col = [10, 11, 13];                                          // recess edge
      else if (e < 1 + bev) {
        const top = py - 1 < bev + 0.5, left = px - 1 < bev + 0.5, bot = ch - py - 1 < bev + 0.5, right = cw - px - 1 < bev + 0.5;
        const k = top ? 1.55 : left ? 1.3 : bot ? 0.45 : right ? 0.6 : 1;
        col = Bc.map(q => q * k);
      } else {
        const k = (0.95 + 0.1 * (1 - v)) * (1 + (tone(u, v) - 0.5) * 0.06 + pxNoise(X, Y, seed) * 0.05);
        col = Bc.map(q => q * k);
      }
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * a;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 5. READOUT DISPLAY (hero card, its own size). A near-black display set
  //    deep in the console: a dark steel bezel lit on its lower-right inner
  //    edge, a black screen with a very faint glow in its colour toward the
  //    centre and a faint glass reflection at the top left. No grid, no
  //    repeating pattern.
  // ---------------------------------------------------------------------
  function display(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, glow: [120, 220, 150] }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc, Gc = opt.glow, cloud = Fbm(3, 3, 3, r), bz = 6;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const e = chamferBox(px, py, cw, ch, 10), a = clamp01(e * sc);
      if (a <= 0) { d[i + 3] = 0; continue; }
      let col;
      if (e < bz) {
        const tl = (px + py) < (cw - px + ch - py), k = e < 1.2 ? (tl ? 1.4 : 0.6) : e > bz - 1.2 ? (tl ? 0.4 : 1.5) : 1;
        col = [52 * k, 55 * k, 60 * k];
      } else {
        const cx = (u - 0.5) * 2, cy = (v - 0.5) * 2, glow = Math.exp(-(cx * cx + cy * cy) * 1.2) * 0.07;
        col = [6 + 4 * cloud(u, v), 8 + 4 * cloud(u, v), 8 + 4 * cloud(u, v)];
        col = mix(col, Gc, glow);
        col = col.map(q => q + sstep(0.55, 0, u * 0.7 + v) * 9 + pxNoise(X, Y, seed) * 1.5);
        if (e < bz + 3) col = col.map(q => q * (0.5 + 0.5 * (e - bz) / 3));   // inner shadow under the bezel
      }
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * a;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 6. INDICATOR LAMP (status mark, 30 x 32 area). A square lamp lens in a
  //    steel bezel. On: lit green from behind, brightest in the middle,
  //    with a faint glow round the bezel. Off: a dark red-tinted lens with
  //    one small glint (a real lamp that is off still shows its lens).
  // ---------------------------------------------------------------------
  function lamp(w, h, seed, opt) {
    opt = Object.assign({ scale: 1, on: false }, opt || {});
    const sc = opt.scale, W = Math.round(w * sc), H = Math.round(h * sc), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cx = w / 2, cy = h / 2, Rb = 8, Rl = 5.5;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, dx = px - cx, dy = py - cy, m = Math.max(Math.abs(dx), Math.abs(dy));
      let col = [0, 0, 0], a = 0;
      if (opt.on && m < 14) { a = Math.pow(1 - m / 14, 2) * 0.5; col = [110, 240, 140]; }
      if (m < Rb + 0.5) {
        const ab = clamp01(Rb + 0.5 - m);
        const edge = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1.3 : 0.6) : (dy < 0 ? 1.4 : 0.55);
        let cc = [96 * edge, 100 * edge, 106 * edge];
        if (m < Rb - 1 && m >= Rl + 0.5) cc = [40, 42, 46];
        if (m < Rl + 0.5) {
          const al = clamp01(Rl + 0.5 - m), cen = 1 - Math.hypot(dx, dy) / (Rl * 1.42);
          let lc = opt.on ? [90 + 130 * cen, 200 + 55 * cen, 110 + 100 * cen] : [52 + 14 * cen, 16, 16];
          if (dx > -4 && dx < -2.4 && dy > -4 && dy < -2.6) lc = opt.on ? [235, 255, 240] : [150, 120, 120];
          cc = mix(cc, lc, al);
        }
        col = mix(col, cc, ab); a = a + (1 - a) * ab;
      }
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * a;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  global.TFStar = { wall, deck, panel, key, display, lamp };
})(window);
