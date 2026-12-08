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
  // 1. STEEL WALL PANELS (whole screen). The wall is a row of tall narrow
  //    panels (about 1 : 2.6), stacked in courses. Each panel is one of a
  //    few common types, arranged the way such sets are built:
  //      plate  - banded top and bottom (a groove, with a pair of short
  //               slots at each outer corner), a big raised trapezoid plate
  //               with two small recesses and a vent trio, a thin bar below;
  //      split  - two raised trapezoids, mirrored top and bottom, with a
  //               louvre band between;
  //      kit    - banded, with long thin vertical recesses on one side and
  //               raised equipment boxes with tiny lit keys on the other;
  //      grille - columns of rounded slots lit from behind; each column is
  //               cut into slots of different lengths, rolled per panel, so
  //               no two grilles match.
  //    Each shape is a distance field; its bevel is lit from the top left
  //    from the field's slope (raised: lit upper-left rim; recessed: the
  //    reverse). Light from the grilles spills onto the panels beside them.
  // ---------------------------------------------------------------------
  const sdBox = (x, y, cx, cy, hw, hh) => { const qx = Math.abs(x - cx) - hw, qy = Math.abs(y - cy) - hh; return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0); };
  const sdCap = (x, y, cx, y0, y1, rad) => { const yy = Math.max(y0 + rad, Math.min(y1 - rad, y)); return Math.hypot(x - cx, y - yy) - rad; };
  const sdTrap = (x, y, cx, y0, y1, w0, w1) => { const t = clamp01((y - y0) / (y1 - y0)), hw = lerp(w0, w1, t) / 2, slope = (w1 - w0) / 2 / (y1 - y0), k = 1 / Math.hypot(1, slope); return Math.max(Math.abs(y - (y0 + y1) / 2) - (y1 - y0) / 2, (Math.abs(x - cx) - hw) * k); };
  function layout(type, w, h, r) {
    const S = [], add = (kind, f, bb) => S.push({ kind, f, bb });           // bb: [x0,y0,x1,y1] for skipping
    const band = () => {
      for (const yy of [h * 0.1, h * 0.9]) add('groove', (x, y) => Math.abs(y - yy) - 0.7, [0, yy - 3, w, yy + 3]);
      for (const yy of [h * 0.035, h * 0.065, h * 0.935, h * 0.965]) for (const xx of [w * 0.16, w * 0.84])
        add('slot', (x, y) => sdBox(x, y, xx, yy, w * 0.07, 1.3), [xx - w * 0.08 - 3, yy - 5, xx + w * 0.08 + 3, yy + 5]);
    };
    if (type === 'plate') {
      band();
      const y0 = h * 0.2, y1 = h * 0.62 + r() * h * 0.06, wTop = w * (0.5 + r() * 0.1);
      add('raised', (x, y) => sdTrap(x, y, w / 2, y0, y1, wTop, w * 0.86), [0, y0 - 4, w, y1 + 4]);
      for (const xx of [w * 0.2, w * 0.8]) add('recess', (x, y) => sdBox(x, y, xx, y1 - h * 0.035, w * 0.08, h * 0.026), [0, y1 - h * 0.08, w, y1 + 2]);
      for (let k = 0; k < 3; k++) { const xx = w * (0.4 + k * 0.06); add('slot', (x, y) => sdBox(x, y, xx, y1 - h * 0.05, 1.6, h * 0.013), [xx - 5, y1 - h * 0.08, xx + 5, y1 - h * 0.02]); }
      const yb = h * (0.76 + r() * 0.05); add('recess', (x, y) => sdBox(x, y, w / 2, yb, w * 0.38, 3.2), [0, yb - 7, w, yb + 7]);
    } else if (type === 'split') {
      band();
      const m = h * 0.5, gap = h * 0.05;
      add('raised', (x, y) => sdTrap(x, y, w / 2, h * 0.17, m - gap, w * 0.55, w * 0.86), [0, h * 0.15, w, m]);
      add('raised', (x, y) => sdTrap(x, y, w / 2, m + gap, h * 0.83, w * 0.86, w * 0.55), [0, m, w, h * 0.85]);
      for (let k = 0; k < 5; k++) { const yy = m - gap * 0.7 + k * gap * 0.35; add('slot', (x, y) => sdBox(x, y, w / 2, yy, w * 0.4, 0.9), [0, yy - 3, w, yy + 3]); }
      for (const yy of [h * 0.36, h * 0.64]) add('recess', (x, y) => sdBox(x, y, w / 2, yy, w * 0.09, h * 0.02), [w * 0.3, yy - h * 0.03, w * 0.7, yy + h * 0.03]);
    } else if (type === 'kit') {
      band();
      const left = r() < 0.5, sx = left ? w * 0.14 : w * 0.86, bx = left ? w * 0.6 : w * 0.4;
      add('recess', (x, y) => sdBox(x, y, sx, h * 0.33, w * 0.035, h * 0.13), [sx - w * 0.05 - 3, h * 0.18, sx + w * 0.05 + 3, h * 0.48]);
      add('recess', (x, y) => sdBox(x, y, sx, h * 0.68, w * 0.035, h * 0.16), [sx - w * 0.05 - 3, h * 0.5, sx + w * 0.05 + 3, h * 0.86]);
      let y = h * 0.17;
      while (y < h * 0.8) {
        const bh = h * (0.08 + r() * 0.1), cy = y + bh / 2, yy = y;
        add('raised', (x, Y) => sdBox(x, Y, bx, cy, w * 0.26, bh / 2), [bx - w * 0.28, yy - 3, bx + w * 0.28, yy + bh + 3]);
        const nk = 1 + Math.floor(r() * 3);
        for (let k = 0; k < nk; k++) { const ky = cy + (k - (nk - 1) / 2) * 9, kx = bx + w * 0.12; add(r() < 0.4 ? 'lamp' : 'recess', (x, Y) => sdBox(x, Y, kx, ky, 2.6, 2.6), [kx - 6, ky - 6, kx + 6, ky + 6]); }
        y += bh + h * 0.03;
      }
    } else {                                                                // grille
      const cols = 5, cw = w * 0.84 / cols, rad = Math.min(cw * 0.3, 5.5);
      for (let c = 0; c < cols; c++) {
        const cx = w * 0.08 + cw * (c + 0.5);
        const cut = [h * 0.035, h * 0.1];                                   // short slots top and bottom, like the bands
        let y = h * 0.12; const end = h * 0.88;
        while (y < end - 6) { const len = Math.min(end - y, h * (0.06 + r() * 0.16)); cut.push(y, y + len - rad * 1.6); y += len; }
        cut.push(h * 0.9, h * 0.965);
        for (let k = 0; k < cut.length; k += 2) { const y0 = cut[k], y1 = cut[k + 1]; if (y1 - y0 < rad * 2) continue;
          add('light', (x, Y) => sdCap(x, Y, cx, y0, y1, rad), [cx - rad - 3, y0 - 3, cx + rad + 3, y1 + 3]); }
      }
      add('groove', (x, y) => Math.abs(y - h * 0.5) - 0.7, [0, h * 0.5 - 3, w, h * 0.5 + 3]);
    }
    return S;
  }
  function wall(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, glow: [236, 242, 252] }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    // the lit slots also go on a separate clear layer (c.glow) that the page lays OVER its darkening,
    // so the backlight stays far brighter than the room light
    const gl = canvas(W, H), gg = gl.getContext('2d'), gim = gg.createImageData(W, H), gd = gim.data;
    const cw = W / sc, ch = H / sc, grime = Fbm(Math.max(4, Math.round(cw / 220)), Math.max(4, Math.round(ch / 220)), 4, r), Gc = opt.glow;
    const TYPES = ['plate', 'split', 'kit', 'grille'];
    const rows = []; let y = -r() * 120;
    while (y < ch) {
      const ph = 300 + r() * 40, row = { y0: y, y1: y + ph, panels: [] }; let x = -r() * 110, prev = '';
      while (x < cw) {
        const pw = 104 + r() * 26; let t; do { const q = r(); t = q < 0.3 ? 'plate' : q < 0.55 ? 'split' : q < 0.8 ? 'kit' : 'grille'; } while (t === prev && t === 'grille');
        row.panels.push({ x0: x, x1: x + pw, tone: 0.94 + r() * 0.1, S: layout(t, pw, ph, r), grille: t === 'grille' }); prev = t; x += pw;
      }
      rows.push(row); y += ph;
    }
    const lit = (f, x, y) => { const e = 0.6; return { d: f(x, y), gx: f(x + e, y) - f(x - e, y), gy: f(x, y + e) - f(x, y - e) }; };
    for (let Y = 0; Y < H; Y++) {
      const py = (Y + 0.5) / sc;
      let row = rows[0]; for (const o of rows) if (py >= o.y0 && py < o.y1) { row = o; break; }
      for (let X = 0; X < W; X++) {
        const i = (Y * W + X) * 4, px = (X + 0.5) / sc, u = px / cw, v = py / ch;
        let p = row.panels[0], pi = 0; for (let q = 0; q < row.panels.length; q++) if (px >= row.panels[q].x0 && px < row.panels[q].x1) { p = row.panels[q]; pi = q; break; }
        const lx = px - p.x0, ly = py - row.y0, pw = p.x1 - p.x0, ph = row.y1 - row.y0;
        const e = Math.min(lx, ly, pw - lx, ph - ly);
        let k = p.tone * (0.93 + 0.1 * (1 - ly / ph)) * (1 + pxNoise(X, Y, seed + 8) * 0.02) * (0.94 + 0.12 * grime(u, v));
        let glow = 0;
        if (e < 1.4) k *= 0.25;                                                // seam between panels
        else if (e < 3) k *= (Math.min(lx, ly) < Math.min(pw - lx, ph - ly)) ? 1.15 : 0.7;
        else for (const sh of p.S) {
          const bb = sh.bb; if (lx < bb[0] || lx > bb[2] || ly < bb[1] || ly > bb[3]) continue;
          const L = lit(sh.f, lx, ly), dd = L.d, aa = clamp01(0.5 - dd * sc), slope = -(L.gx + L.gy) * 0.6;
          if (sh.kind === 'raised') { if (dd < 0 && dd > -2) k *= 1 + slope * 0.35; else if (dd >= 0 && dd < 2.5) k *= 0.82; }
          else if (sh.kind === 'recess') { if (dd < 0) k *= dd > -2 ? 1 - slope * 0.4 : 0.78; else if (dd < 1) k *= 1 - slope * 0.2; }
          else if (sh.kind === 'groove') { if (dd < 0.6) k *= 0.55; else if (dd < 1.6 && ly > (bb[1] + bb[3]) / 2) k *= 1.12; }
          else if (sh.kind === 'slot') { if (dd < 0) k = lerp(k, k * 0.22, aa); else if (dd < 1) k *= 1 - slope * 0.25; }
          else if (sh.kind === 'lamp' || sh.kind === 'light') {
            if (dd < 0) glow = Math.max(glow, aa * (0.9 + 0.1 * clamp01(-dd / 3)));
            else if (dd < 1.2) k *= 0.5;
          }
        }
        let val = 122 * k, col = [val * 0.94, val * 0.99, val * 1.07];
        // spill from neighbouring grilles: soft cool light on the face
        if (!glow) { let sp = 0; for (const q of [row.panels[pi - 1], row.panels[pi + 1], p]) if (q && q.grille) { const dx = px < q.x0 ? q.x0 - px : px > q.x1 ? px - q.x1 : 0; sp += Math.exp(-dx / 30) * 0.18; } col = mix(col, Gc, clamp01(sp)); }
        if (glow) { col = mix(col, Gc, glow); gd[i] = Gc[0]; gd[i + 1] = Gc[1]; gd[i + 2] = Gc[2]; gd[i + 3] = 255 * glow; }
        d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
      }
    }
    g.putImageData(im, 0, 0);
    // glow layer: the sharp slots plus a soft bloom round them
    const sharp = canvas(W, H); sharp.getContext('2d').putImageData(gim, 0, 0);
    gg.filter = `blur(${Math.round(7 * sc)}px)`; gg.globalAlpha = 0.85; gg.drawImage(sharp, 0, 0);
    gg.filter = `blur(${Math.round(2 * sc)}px)`; gg.globalAlpha = 0.9; gg.drawImage(sharp, 0, 0);
    gg.filter = 'none'; gg.globalAlpha = 1; gg.drawImage(sharp, 0, 0);
    c.glow = gl;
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
  // 3. CONSOLE PANEL (pages, each its own size). A chunky satin grey steel
  //    frame with cut corners and a screw in each corner, holding a matte
  //    black face plate (fine grain, faint scuffs) that sits a step below
  //    the frame: the frame's inner edge is lit on the lower right, shaded
  //    on the upper left, and the face has a soft shadow under the frame.
  //    Returned on a clear background so the cut corners show the wall.
  // ---------------------------------------------------------------------
  function panel(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, frame: [150, 154, 159], cut: 16, fw: 12 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc, tone = Fbm(4, 4, 4, r), scuff = Fbm(Math.max(6, Math.round(cw / 25)), Math.max(6, Math.round(ch / 25)), 3, r), Fc = opt.frame, cut = opt.cut, fw = opt.fw;
    const screws = [[fw / 2 + 4, fw / 2 + 4], [cw - fw / 2 - 4, fw / 2 + 4], [fw / 2 + 4, ch - fw / 2 - 4], [cw - fw / 2 - 4, ch - fw / 2 - 4]].map(([sx, sy]) => [sx, sy, r() * Math.PI]);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const e = chamferBox(px, py, cw, ch, cut), a = clamp01(e * sc);
      if (a <= 0) { d[i + 3] = 0; continue; }
      const tl = Math.min(px, py) < Math.min(cw - px, ch - py);
      let col;
      if (e < fw) {                                                          // grey frame
        let k = (0.95 + 0.08 * (1 - v)) * (1 + (tone(u, v) - 0.5) * 0.05 + pxNoise(X, Y, seed) * 0.025);
        if (e < 2) k *= tl ? 1.2 : 0.62;                                     // outer bevel, lit top-left
        else if (e > fw - 1.6) k *= tl ? 0.55 : 1.25;                         // inner step down to the face
        col = Fc.map(q => q * k);
        for (const [sx, sy, rot] of screws) {
          const dx = px - sx, dy = py - sy, rr = Math.hypot(dx, dy);
          if (rr < 3.6) {
            if (rr > 2.9) col = Fc.map(q => q * ((dx + dy) < 0 ? 0.55 : 1.15));
            else { const lit = 0.9 + 0.25 * (-(dx + dy) / 3.5); col = [182 * lit, 185 * lit, 190 * lit];
              const ang = Math.atan2(dy, dx) - rot, hex = rr * Math.cos(((ang % (Math.PI / 3)) + Math.PI / 3) % (Math.PI / 3) - Math.PI / 6);
              if (hex < 1.3) col = col.map(q => q * 0.35); }
          }
        }
      } else {                                                               // matte black face
        let val = 20 + 4 * tone(u * 2, v * 2) + pxNoise(X, Y, seed + 3) * 3 + Math.max(0, scuff(u, v) - 0.72) * 18;
        val *= 0.55 + 0.45 * sstep(fw, fw + 5, e);                            // shadow under the frame
        col = [val, val * 1.02, val * 1.05];
      }
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * a;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 4. BACKLIT BUTTONS (each button, its own size). A big flat frosted
  //    acrylic cap in a simple shape (rectangle with a small cut corner),
  //    lit from behind by a small INCANDESCENT bulb, not an LED: the light
  //    is warm, brightest over the bulb and falling off softly toward the
  //    edges, and toward the hot centre the colour washes out toward
  //    yellow-white (a red lens glows orange-white in the middle, deep red
  //    at its edge). Where the bulb sits is rolled per button, so no two
  //    glow alike. Thin dark gap, then a grey bezel ring.
  //    opt.color: 'white' (warm cream), 'red', 'blue', 'amber'.
  //    opt.shape: 'rect' (small cut corners, holds a legend), or the true
  //    regular shapes 'round', 'hex' and 'oct' (a lit cap with its label
  //    printed on the panel beside it, as on real panels).
  // ---------------------------------------------------------------------
  const LENS = { white: { edge: [238, 222, 188], hot: [255, 246, 222] }, red: { edge: [205, 36, 22], hot: [255, 160, 110] },
                 blue: { edge: [40, 74, 200], hot: [150, 175, 255] }, amber: { edge: [196, 112, 18], hot: [255, 222, 150] } };
  // distance inside a button shape (positive inside), for a box cw x ch with 1 px margin
  // distance inside a button shape (positive inside), for a box cw x ch with 1 px margin.
  // round, hex and oct are true regular shapes (circle, regular hexagon with
  // points left and right, regular octagon), sized to fit the box.
  function shapeIn(shape, px, py, cw, ch) {
    const hw = cw / 2 - 1, hh = ch / 2 - 1, dx = Math.abs(px - cw / 2), dy = Math.abs(py - ch / 2), R = Math.min(hw, hh);
    if (shape === 'round') return R - Math.hypot(dx, dy);
    if (shape === 'hex') { const Rc = Math.min(hw, hh / 0.866), ap = Rc * 0.866; return Math.min(ap - dy, ap - (dx * 0.866 + dy * 0.5)); }
    if (shape === 'oct') return Math.min(R - dx, R - dy, R - (dx + dy) * 0.7071);
    return chamferBox(px, py, cw, ch, 4);
  }
  function lit(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, color: 'white', bright: 1, shape: 'rect' }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc, L = LENS[opt.color] || LENS.white, bez = 2.2, gap = 1.2;
    const bx = cw * (0.42 + r() * 0.16), by = ch * (0.4 + r() * 0.2), spread = Math.max(cw, ch * 2.2) * (0.55 + r() * 0.15);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc;
      const e = shapeIn(opt.shape, px, py, cw, ch), a = clamp01(e * sc);
      if (a <= 0) { d[i + 3] = 0; continue; }
      let col;
      if (e < bez) { const tl = opt.shape === 'rect' ? Math.min(px, py) < Math.min(cw - px, ch - py) : (px - cw / 2) / cw + (py - ch / 2) / ch < 0; const k = tl ? 1.15 : 0.6; col = [128 * k, 131 * k, 136 * k]; }
      else if (e < bez + gap) col = [8, 8, 9];
      else {
        const dd = Math.hypot((px - bx) / spread, (py - by) / (spread * 0.6));
        const glow = Math.exp(-dd * dd * 2.2) * opt.bright;                 // bulb's warm hot spot, soft falloff
        const k = 0.8 + 0.2 * glow;
        col = mix(L.edge, L.hot, clamp01(glow * 0.85)).map(q => q * k);
        const ee = e - bez - gap;
        if (ee < 2) col = col.map(q => q * (0.75 + 0.125 * ee));             // lens edge, a touch darker
        col = col.map(q => q * (1 + pxNoise(X, Y, seed) * 0.03));            // frosting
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
        const tl = Math.min(px, py) < Math.min(cw - px, ch - py), k = e < 1.2 ? (tl ? 1.4 : 0.6) : e > bz - 1.2 ? (tl ? 0.4 : 1.5) : 1;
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
  // 6. INDICATOR LAMP (status mark, 30 x 32 area). A round frosted lens in
  //    a grey bezel, with an incandescent pea bulb behind it. On: warm
  //    light, a hot yellow-white centre fading to the lens colour, a soft
  //    warm halo on the panel. Off: the lens still shows, dark and dull,
  //    with one glint from the room light.
  // ---------------------------------------------------------------------
  function lamp(w, h, seed, opt) {
    opt = Object.assign({ scale: 1, on: false, color: 'red' }, opt || {});
    const sc = opt.scale, W = Math.round(w * sc), H = Math.round(h * sc), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cx = w / 2, cy = h / 2, Rb = 8, Rl = 6, L = LENS[opt.color] || LENS.red;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, dx = px - cx, dy = py - cy, rr = Math.hypot(dx, dy);
      let col = [0, 0, 0], a = 0;
      if (opt.on && rr < 15) { a = Math.pow(1 - rr / 15, 2) * 0.45; col = mix(L.edge, L.hot, 0.4); }
      if (rr < Rb + 0.5) {
        const ab = clamp01(Rb + 0.5 - rr), tl = (dx + dy) < 0;
        let cc = rr > Rl + 0.8 ? [128 * (tl ? 1.2 : 0.6), 131 * (tl ? 1.2 : 0.6), 136 * (tl ? 1.2 : 0.6)] : [8, 8, 9];
        if (rr < Rl + 0.5) {
          const al = clamp01(Rl + 0.5 - rr), t = rr / Rl;
          let lc;
          if (opt.on) { const glow = Math.exp(-t * t * 2.4); lc = mix(L.edge, L.hot, glow).map(q => q * (0.7 + 0.3 * glow)); }
          else lc = L.edge.map(q => q * (0.22 + 0.06 * (1 - t)));
          if (Math.hypot(dx + 2.2, dy + 2.4) < 1) lc = opt.on ? [255, 250, 235] : [130, 120, 115];
          cc = mix(cc, lc, al);
        }
        col = mix(col, cc, ab); a = a + (1 - a) * ab;
      }
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * a;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 7. DEAD CONTROLS (decorative strip, its own size). The non-working
  //    hardware a set panel is dressed with, in a row: a bank of small
  //    square lamps (incandescent, some off), bat-handle toggle switches on
  //    hex nuts, a slide lever in a slot, a knurled rotary knob with a
  //    printed scale, and a pair of lit jewels in true regular shapes. The
  //    mix and order are rolled per strip. Drawn with canvas paths and
  //    gradients on a clear background; light from the top left.
  // ---------------------------------------------------------------------
  function deco(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d');
    const cw = W / sc, ch = H / sc, cy = ch / 2, cols = ['white', 'red', 'blue', 'amber'];
    g.scale(sc, sc);
    const steel = (x0, y0, x1, y1, a = '#e6e9ec', b = '#6d737a') => { const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, a); gr.addColorStop(1, b); return gr; };
    // blinking lamps (Danny): some lit lamps blink slowly and out of step, like dressed film panels.
    // Each blinker is drawn OFF into the strip, and its lit look goes into a small sprite (c.blinks)
    // that the page lays over it and fades in and out (a bulb takes a moment to warm and cool).
    const rb = mulberry32(seed + 99), blinks = [];
    const blinker = (x, y, rad, col, sq, clip) => {
      const pad = 12, sz = 2 * (rad + pad), sp = canvas(Math.round(sz * sc), Math.round(sz * sc)), sg = sp.getContext('2d');
      sg.scale(sc, sc); sg.translate(pad + rad - x, pad + rad - y);
      if (clip) { clip(sg); sg.clip(); }
      bulb(x, y, rad, col, true, sq, sg);
      blinks.push({ x: x - rad - pad, y: y - rad - pad, w: sz, h: sz, c: sp, period: 0.9 + rb() * 1.7, duty: 0.35 + rb() * 0.35, phase: rb() });
    };
    const bulb = (x, y, rad, col, on, sq, G) => {
      const g = G || c.getContext('2d');
      const L = LENS[col]; g.save();
      g.fillStyle = '#08090a'; sq ? g.fillRect(x - rad - 1.5, y - rad - 1.5, 2 * rad + 3, 2 * rad + 3) : (g.beginPath(), g.arc(x, y, rad + 1.5, 0, 7), g.fill());
      const gr = g.createRadialGradient(x - rad * 0.15, y - rad * 0.1, 0, x, y, rad * 1.3);
      const rgb = a => `rgb(${a.map(Math.round).join(',')})`;
      if (on) { gr.addColorStop(0, rgb(L.hot)); gr.addColorStop(0.55, rgb(mix(L.hot, L.edge, 0.6))); gr.addColorStop(1, rgb(L.edge.map(q => q * 0.8))); g.shadowColor = rgb(L.edge); g.shadowBlur = 8 * sc; }
      else { gr.addColorStop(0, rgb(L.edge.map(q => q * 0.3))); gr.addColorStop(1, rgb(L.edge.map(q => q * 0.16))); }
      g.fillStyle = gr; sq ? g.fillRect(x - rad, y - rad, 2 * rad, 2 * rad) : (g.beginPath(), g.arc(x, y, rad, 0, 7), g.fill());
      g.restore();
    };
    const mods = {
      lamps(x) { const n = 3 + Math.floor(r() * 3), s = 22, gap = 8, rows = ch > 70 ? 2 : 1;
        for (let k = 0; k < n; k++) for (let j = 0; j < rows; j++) {
          const bx = x + 8 + k * (s + gap) + s / 2, by = cy + (j - (rows - 1) / 2) * (s + gap), col = cols[Math.floor(r() * 4)], on = r() < 0.75;
          const bl = on && rb() < 0.45; bulb(bx, by, s / 2, col, on && !bl, true); if (bl) blinker(bx, by, s / 2, col, true); }
        return n * (s + gap) + 10; },
      toggles(x) { const n = 2 + Math.floor(r() * 3);
        for (let k = 0; k < n; k++) { const tx = x + 16 + k * 26, up = r() < 0.5;
          g.fillStyle = steel(tx - 8, cy - 8, tx + 8, cy + 8); g.beginPath(); for (let a = 0; a < 6; a++) g.lineTo(tx + 8 * Math.cos(a * Math.PI / 3), cy + 8 * Math.sin(a * Math.PI / 3)); g.fill();
          g.fillStyle = '#2b2e32'; g.beginPath(); g.arc(tx, cy, 4, 0, 7); g.fill();
          const ty = up ? cy - 20 : cy + 20; g.strokeStyle = steel(tx - 3, 0, tx + 3, 0, '#f2f4f6', '#7b8188'); g.lineWidth = 4.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(tx, cy); g.lineTo(tx, ty); g.stroke();
          g.fillStyle = steel(tx - 4, ty - 4, tx + 4, ty + 4, '#ffffff', '#8a9097'); g.beginPath(); g.arc(tx, ty, 4, 0, 7); g.fill(); }
        return n * 26 + 8; },
      lever(x) { const lx = x + 22, h = ch - 18, pos = 0.15 + r() * 0.7, hy = cy - h / 2 + h * pos;
        g.fillStyle = '#060707'; g.fillRect(lx - 4, cy - h / 2, 8, h); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(lx + 4, cy - h / 2, 1, h);
        for (let k = 0; k <= 4; k++) { g.fillStyle = 'rgba(225,228,232,.8)'; g.fillRect(lx + 9, cy - h / 2 + k * h / 4 - 0.6, k % 2 ? 4 : 7, 1.2); }
        g.fillStyle = steel(lx - 14, hy - 6, lx - 14, hy + 6); g.fillRect(lx - 14, hy - 6, 28, 12); g.fillStyle = '#b3261e'; g.fillRect(lx - 14, hy - 6, 6, 12);
        return 52; },
      knob(x) { const kx = x + 34, R = Math.min(24, ch / 2 - 12);
        for (let k = 0; k <= 10; k++) { const a = Math.PI * (0.75 + k * 0.15); g.strokeStyle = 'rgba(225,228,232,.8)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(kx + Math.cos(a) * (R + 3), cy + Math.sin(a) * (R + 3)); g.lineTo(kx + Math.cos(a) * (R + (k % 5 ? 6 : 8)), cy + Math.sin(a) * (R + (k % 5 ? 6 : 8))); g.stroke(); }
        g.save(); g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = 4 * sc; g.shadowOffsetY = 2 * sc; g.fillStyle = steel(kx - R, cy - R, kx + R, cy + R); g.beginPath(); g.arc(kx, cy, R, 0, 7); g.fill(); g.restore();
        for (let k = 0; k < 36; k++) { const a = k * Math.PI / 18; g.strokeStyle = k % 2 ? 'rgba(0,0,0,.25)' : 'rgba(255,255,255,.2)'; g.lineWidth = 1; g.beginPath(); g.moveTo(kx + Math.cos(a) * (R - 3), cy + Math.sin(a) * (R - 3)); g.lineTo(kx + Math.cos(a) * R, cy + Math.sin(a) * R); g.stroke(); }
        g.fillStyle = steel(kx - R, cy - R, kx + R, cy + R, '#cfd3d7', '#8b9198'); g.beginPath(); g.arc(kx, cy, R - 4, 0, 7); g.fill();
        const a = Math.PI * (0.75 + r() * 1.5); g.strokeStyle = '#141618'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(kx + Math.cos(a) * 4, cy + Math.sin(a) * 4); g.lineTo(kx + Math.cos(a) * (R - 6), cy + Math.sin(a) * (R - 6)); g.stroke();
        return 70; },
      jewels(x) { const n = 2 + Math.floor(r() * 2), rad = 13;
        for (let k = 0; k < n; k++) { const jx = x + 19 + k * 36, col = cols[Math.floor(r() * 4)], on = r() < 0.8, sides = r() < 0.5 ? 6 : 8;
          const path = (R, G) => { const q = G || g; q.beginPath(); for (let a = 0; a < sides; a++) { const t = a * 2 * Math.PI / sides + (sides === 8 ? Math.PI / 8 : 0); q.lineTo(jx + R * Math.cos(t), cy + R * Math.sin(t)); } q.closePath(); };
          g.fillStyle = steel(jx - 12, cy - 12, jx + 12, cy + 12, '#c3c7cc', '#585e65'); path(rad + 3.5); g.fill(); g.fillStyle = '#08090a'; path(rad + 1); g.fill();
          const bl = on && rb() < 0.45;
          g.save(); path(rad); g.clip(); bulb(jx, cy, rad + 2, col, on && !bl, true); g.restore();
          if (bl) blinker(jx, cy, rad + 2, col, true, sg => path(rad, sg)); }
        return n * 36 + 6; }
    };
    // each kind of control at most once per strip, in a rolled order; stop when the next will not fit
    const names = Object.keys(mods); for (let k = names.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [names[k], names[j]] = [names[j], names[k]]; }
    const need = { lamps: 125, toggles: 100, lever: 52, knob: 70, jewels: 112 }; let x = 6, first = true;
    for (const m of names) {
      if (x + need[m] > cw - 6) continue;
      if (!first) { g.fillStyle = 'rgba(225,228,232,.35)'; g.fillRect(x - 6, 8, 1, ch - 16); }
      x += mods[m](x) + 12; first = false;
    }
    c.blinks = blinks;
    return c;
  }

  global.TFStar = { wall, deck, panel, lit, display, lamp, deco, LENS };
})(window);
