/* Teller's Forge skin textures: "Neon Alley" (cyberpunk).
 * Mood only (the classic rain-and-neon cyberpunk films, books and games);
 * no look, names, logos, lettering or art is copied from them. The neon
 * signs carry invented glyphs from no real script, so they read as signage
 * without saying anything. A back alley in a megacity at night: wet cast
 * concrete panels with form-tie holes and rain streaks, neon tube signs
 * bolted to them that light the wet wall, a roller shutter header, smoked
 * polycarbonate panels with scuffs and hex bolts, backlit mechanical
 * keycaps for buttons, a holographic foil ID card for the hero, and small
 * LED lamps for status.
 * Uses ../lib/textures.js. See SOURCES.md.
 * Every painter takes real screen pixels (W, H) plus opt.scale
 * (devicePixelRatio); light from the top left; nothing repeats: panel
 * sizes, signs, scratches and wear are rolled per surface.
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
  // signed distance to a rounded box (x0,y0)-(x1,y1), radius rad; negative inside
  const sdRound = (px, py, x0, y0, x1, y1, rad) => {
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, hx = (x1 - x0) / 2 - rad, hy = (y1 - y0) / 2 - rad;
    const qx = Math.abs(px - cx) - hx, qy = Math.abs(py - cy) - hy;
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - rad;
  };
  const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

  // neon gas and phosphor colours: neon red-orange, argon-mercury blue, and coated tubes
  const NEON = { pink: [255, 56, 170], cyan: [40, 226, 255], acid: [150, 255, 70], amber: [255, 168, 40], violet: [176, 96, 255], red: [255, 54, 44] };
  const NEON_KEYS = Object.keys(NEON);

  // an invented glyph: 2-4 tube strokes walking a 3 x 4 grid of nodes (no real script)
  function glyph(r) {
    const strokes = [], used = new Set(), n = 2 + Math.floor(r() * 3);
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];
    for (let s = 0; s < n; s++) {
      let x = Math.floor(r() * 3), y = Math.floor(r() * 4); const pts = [[x, y]];
      const steps = 1 + Math.floor(r() * 3);
      for (let k = 0; k < steps; k++) {
        const opts = dirs.filter(([dx, dy]) => { const nx = x + dx, ny = y + dy; if (nx < 0 || nx > 2 || ny < 0 || ny > 3) return false; const key = [x, y, nx, ny].join(), rk = [nx, ny, x, y].join(); return !used.has(key) && !used.has(rk) && (dx === 0 || dy === 0 || r() < 0.5); });
        if (!opts.length) break;
        const [dx, dy] = opts[Math.floor(r() * opts.length)]; used.add([x, y, x + dx, y + dy].join()); x += dx; y += dy; pts.push([x, y]);
      }
      if (pts.length > 1) strokes.push(pts);
    }
    return strokes;
  }

  // ---------------------------------------------------------------------
  // 1. ALLEY WALL (whole screen). Precast concrete panels in courses, each
  //    its own size, with chamfered edges and dark sealant joints. Form-tie
  //    holes in a loose grid, each with a rust-and-dirt streak run down
  //    below it; bug holes (small air pits); rain runoff streaks from the
  //    joint above; the whole wall wet and dark. Neon tube signs (invented
  //    glyphs, a ring, an arrow) are bolted on; their tubes go on a clear
  //    layer (c.glow) laid over the page's darkening, and their light falls
  //    on the wet concrete, stronger along the wet streaks.
  // ---------------------------------------------------------------------
  function alley(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d');
    const cw = W / sc, ch = H / sc;
    const tone = Fbm(Math.max(4, Math.round(cw / 140)), Math.max(4, Math.round(ch / 140)), 4, r);
    const wet = Fbm(Math.max(3, Math.round(cw / 420)), Math.max(3, Math.round(ch / 420)), 3, r);
    const streak = Fbm(Math.max(8, Math.round(cw / 6)), Math.max(2, Math.round(ch / 520)), 3, r, 0.55);
    // panel courses
    const rows = []; let y = -r() * 140;
    while (y < ch) { const h = 250 + r() * 120, cells = []; let x = -r() * 260; while (x < cw) { const w = 320 + r() * 240, nx = Math.max(2, Math.round(w / 120)), ny = Math.max(2, Math.round(h / 110)), ties = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) ties.push({ x: (i + 0.5) / nx * w + (r() - 0.5) * 6, y: (j + 0.5) / ny * h + (r() - 0.5) * 6, len: 25 + r() * 80, k: 0.08 + r() * 0.22, plug: r() < 0.35 }); cells.push({ x, w, tone: r() * 2 - 1, ties }); x += w; } rows.push({ y, h, cells }); y += h; }

    // neon signs: placed first so the concrete can take their light
    const signs = [], nSigns = Math.max(3, Math.round(cw * ch / 320000));
    for (let s = 0, tries = 0; s < nSigns && tries < 60; tries++) {
      const kind = ['glyphs', 'glyphs', 'ring', 'arrow'][Math.floor(r() * 4)], vert = r() < 0.6;
      const n = 2 + Math.floor(r() * 3), cellW = 46, cellH = 60, tw = 4.2;
      let w, h;
      if (kind === 'glyphs') { w = vert ? cellW + 30 : n * cellW + 30; h = vert ? n * cellH + 30 : cellH + 30; }
      else if (kind === 'ring') { w = h = 110 + r() * 50; } else { w = 170 + r() * 60; h = 80; }
      const x0 = 30 + r() * Math.max(10, cw - w - 60), y0 = 30 + r() * Math.max(10, ch - h - 60);
      if (signs.some(q => x0 < q.x + q.w + 60 && x0 + w + 60 > q.x && y0 < q.y + q.h + 60 && y0 + h + 60 > q.y)) continue;
      const col = NEON[NEON_KEYS[Math.floor(r() * NEON_KEYS.length)]];
      let col2 = NEON[NEON_KEYS[Math.floor(r() * NEON_KEYS.length)]]; if (col2 === col) col2 = NEON.cyan === col ? NEON.pink : NEON.cyan;
      const paths = [], dark = [];
      if (kind === 'glyphs') {
        let prev = null;
        for (let k = 0; k < n; k++) {
          const gx = x0 + 15 + (vert ? 0 : k * cellW) + 6, gy = y0 + 15 + (vert ? k * cellH : 0) + 6;
          const P = ([a, b]) => [gx + a * (cellW - 12) / 2, gy + b * (cellH - 12) / 3];
          const st = glyph(r).map(s2 => s2.map(P));
          // tubes run on from letter to letter; the run between letters is painted black (blockout)
          if (prev && st.length) dark.push([prev, st[0][0]]);
          st.forEach(p => paths.push({ p, col }));
          if (st.length) { const ls = st[st.length - 1]; prev = ls[ls.length - 1]; }
        }
        if (r() < 0.6) paths.push({ p: [[x0, y0], [x0 + w, y0], [x0 + w, y0 + h], [x0, y0 + h], [x0, y0]], col: col2, frame: true });
      } else if (kind === 'ring') {
        const cx = x0 + w / 2, cy = y0 + h / 2, R = w / 2 - 6, ring = [];
        for (let a = 0; a <= 64; a++) ring.push([cx + Math.cos(a / 64 * Math.PI * 2) * R, cy + Math.sin(a / 64 * Math.PI * 2) * R]);
        paths.push({ p: ring, col });
        const R2 = R * (0.45 + r() * 0.2), ring2 = []; for (let a = 0; a <= 48; a++) ring2.push([cx + Math.cos(a / 48 * Math.PI * 2) * R2, cy + Math.sin(a / 48 * Math.PI * 2) * R2]);
        if (r() < 0.5) paths.push({ p: ring2, col: col2 }); else paths.push({ p: [[cx - R * 0.7, cy + R * 0.7], [cx + R * 0.7, cy - R * 0.7]], col: col2 });
      } else {
        const L = r() < 0.5, ax = L ? x0 : x0 + w, bx = L ? x0 + w : x0, dir = L ? 1 : -1, my = y0 + h / 2;
        paths.push({ p: [[ax + dir * 34, y0 + 4], [ax, my], [ax + dir * 34, y0 + h - 4]], col });
        paths.push({ p: [[ax + dir * 6, my], [bx, my]], col });
        paths.push({ p: [[ax + dir * 70, y0 + 4], [ax + dir * 36, my], [ax + dir * 70, y0 + h - 4]], col: col2 });
      }
      signs.push({ x: x0, y: y0, w, h, tw, paths, dark });
      s++;
    }
    const strokePath = (ctx, p, k) => { ctx.beginPath(); p.forEach(([x, yy], i) => i ? ctx.lineTo(x * k, yy * k) : ctx.moveTo(x * k, yy * k)); ctx.stroke(); };

    // light the signs throw on the wall: summed from points along every tube on a coarse
    // grid (soft 1/(1+(d/R)^2) falloff), then read back with smooth (bilinear) blending
    const pts = [];
    for (const s of signs) for (const q of s.paths) for (let k = 1; k < q.p.length; k++) {
      const [ax, ay] = q.p[k - 1], [bx, by] = q.p[k], n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / 8));
      for (let j = 0; j < n; j++) pts.push([lerp(ax, bx, (j + 0.5) / n), lerp(ay, by, (j + 0.5) / n), q.col]);
    }
    const gq = 10, gw = Math.ceil(cw / gq) + 2, gh = Math.ceil(ch / gq) + 2, LG = new Float32Array(gw * gh * 3), R2 = 70 * 70;
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
      const x = i * gq, yy = j * gq; let lr = 0, lg2 = 0, lb = 0;
      for (const [qx, qy, qc] of pts) { const dd = (x - qx) ** 2 + (yy - qy) ** 2; if (dd > 300000) continue; const f = 1 / (1 + dd / R2) - 0.12; if (f <= 0) continue; lr += qc[0] * f; lg2 += qc[1] * f; lb += qc[2] * f; }
      const o = (j * gw + i) * 3; LG[o] = lr * 0.05; LG[o + 1] = lg2 * 0.05; LG[o + 2] = lb * 0.05;
    }
    const light = (px, py, out) => {
      const fx = px / gq, fy = py / gq, i0 = Math.floor(fx), j0 = Math.floor(fy), tx = fx - i0, ty = fy - j0;
      for (let ch2 = 0; ch2 < 3; ch2++) { const a = LG[(j0 * gw + i0) * 3 + ch2], b = LG[(j0 * gw + i0 + 1) * 3 + ch2], c2 = LG[((j0 + 1) * gw + i0) * 3 + ch2], d2 = LG[((j0 + 1) * gw + i0 + 1) * 3 + ch2]; out[ch2] = lerp(lerp(a, b, tx), lerp(c2, d2, tx), ty); }
    };
    const Lc = [0, 0, 0];

    const im = g.createImageData(W, H), d = im.data;
    let ri = 0;
    for (let Y = 0; Y < H; Y++) {
      const py = (Y + 0.5) / sc; while (ri < rows.length - 1 && py >= rows[ri].y + rows[ri].h) ri++;
      const row = rows[ri], ly = py - row.y; let ci = 0;
      for (let X = 0; X < W; X++) {
        const i = (Y * W + X) * 4, px = (X + 0.5) / sc, u = px / cw, v = py / ch;
        while (ci < row.cells.length - 1 && px >= row.cells[ci].x + row.cells[ci].w) ci++;
        const cell = row.cells[ci], lx = px - cell.x;
        const eL = lx, eR = cell.w - lx, eT = ly, eB = row.h - ly, e = Math.min(eL, eR, eT, eB);
        let k = 100 + cell.tone * 7 + (tone(u, v) - 0.5) * 30 + pxNoise(X, Y, seed) * 7;
        // bug holes: little air pits in the cast face
        const bx = Math.floor(px / 3), by = Math.floor(py / 3);
        if (pxNoise(bx, by, seed + 11) > 0.488) { const dx = px - bx * 3 - 1.5, dy = py - by * 3 - 1.5, dd = Math.hypot(dx, dy); if (dd < 1.3) k *= dx + dy > 0 ? 0.85 : 0.55; }
        // form-tie holes (recess: upper-left inner wall in shade, lower-right lit) and the streak below each
        let stain = 0, rust = 0;
        for (const t of cell.ties) {
          const dx = lx - t.x, dy = ly - t.y;
          if (dy > -6 && dy < t.len && Math.abs(dx) < 6) { const wdt = 1.8 + dy * 0.035; if (dy > 0) { const f = (1 - dy / t.len) * sstep(wdt, wdt * 0.3, Math.abs(dx + Math.sin(dy * 0.15) * 0.6)); stain += f * t.k; rust += f * t.k; } }
          const rr = Math.hypot(dx, dy);
          if (rr < 5.5) { if (rr < 4) { k = t.plug ? 70 + (dx + dy) * 4 : 30 + clamp01((dx + dy) / 5) * 40; } else k *= dx + dy < 0 ? 1.12 : 0.8; }
        }
        // rain runoff from the joint above: thin streaks, strongest near the top of the panel
        const st = streak(u, v), run = sstep(0.5, 0.72, st) * (0.35 + 0.65 * Math.exp(-ly / (row.h * 0.7)));
        const wt = sstep(0.38, 0.68, wet(u, v));                                  // wet patches
        k *= 1 - run * 0.28 - stain * 0.9;
        let col = [k, k * 1.01, k * 1.04];
        col = mix(col, [k * 0.95, k * 0.62, k * 0.38], clamp01(rust * 1.6));
        // wet concrete: darker, a touch bluer
        const wf = 0.78 - wt * 0.16 - run * 0.08; col = [col[0] * wf, col[1] * wf, col[2] * (wf + 0.03)];
        // panel joints: chamfered edges (lit where they face the top left), dark sealant between
        if (e < 1.6) col = [20, 21, 23].map(q => q + pxNoise(X, Y, seed + 3) * 4);
        else if (e < 4.5) { const f = 1 - (e - 1.6) / 2.9; const lit = e === eT || e === eL ? 1 + 0.35 * f : 1 - 0.45 * f; col = col.map(q => q * lit); }
        // neon light on the wall, picked up more by the wet streaks and patches
        const li = 0.55 + 0.9 * wt + 1.1 * run; light(px, py, Lc);
        col = [col[0] + Math.min(255, Lc[0]) * li * 0.42, col[1] + Math.min(255, Lc[1]) * li * 0.42, col[2] + Math.min(255, Lc[2]) * li * 0.42];
        d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
      }
    }
    g.putImageData(im, 0, 0);

    // the signs themselves: glass tubes on clear standoffs, with painted-out runs
    const gl = canvas(W, H), gg = gl.getContext('2d');
    for (const ctx of [g, gg]) { ctx.lineCap = ctx.lineJoin = 'round'; }
    for (const s of signs) {
      // standoffs (the tube clips) and the thin feed wire to the transformer
      g.fillStyle = 'rgba(10,10,12,.8)';
      for (const q of s.paths) { const step = Math.max(1, Math.floor(q.p.length / 3)); for (let k = 0; k < q.p.length; k += step) { const [x, yy] = q.p[k]; g.beginPath(); g.arc((x + 1.5) * sc, (yy + 2) * sc, 2.6 * sc, 0, 7); g.fill(); } }
      g.strokeStyle = 'rgba(8,8,10,.7)'; g.lineWidth = 1.2 * sc; g.beginPath(); g.moveTo((s.x + s.w * 0.5) * sc, (s.y + s.h) * sc); g.bezierCurveTo((s.x + s.w * 0.55) * sc, (s.y + s.h + 60) * sc, (s.x + s.w * 0.4) * sc, (s.y + s.h + 90) * sc, (s.x + s.w * 0.48) * sc, ch * sc); g.stroke();
      // the tube's own shadow on the wall
      g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = s.tw * 1.6 * sc;
      for (const q of s.paths) { g.save(); g.translate(2.5 * sc, 4 * sc); strokePath(g, q.p, sc); g.restore(); }
      // painted-out runs between letters: black-painted tube, no light
      g.strokeStyle = '#141216'; g.lineWidth = s.tw * sc;
      for (const p of s.dark) strokePath(g, p, sc);
      g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 1 * sc;
      for (const p of s.dark) { g.save(); g.translate(-0.8 * sc, -0.8 * sc); strokePath(g, p, sc); g.restore(); }
      // lit tubes, on the glow layer: wide soft halo, coloured tube, hot pale core
      for (const q of s.paths) {
        gg.shadowColor = rgba(q.col, 0.9); gg.shadowBlur = 34 * sc; gg.strokeStyle = rgba(q.col, 0.32); gg.lineWidth = s.tw * 4.5 * sc; strokePath(gg, q.p, sc);
        gg.shadowBlur = 12 * sc; gg.strokeStyle = rgba(q.col, 0.95); gg.lineWidth = s.tw * 1.5 * sc; strokePath(gg, q.p, sc);
        gg.shadowBlur = 0; gg.strokeStyle = rgba(mix(q.col, [255, 255, 255], 0.7), 1); gg.lineWidth = s.tw * 0.6 * sc; strokePath(gg, q.p, sc);
        g.strokeStyle = rgba(mix(q.col, [255, 255, 255], 0.5), 1); g.lineWidth = s.tw * sc; strokePath(g, q.p, sc);
      }
    }
    c.glow = gl;
    return c;
  }

  // ---------------------------------------------------------------------
  // 2. ROLLER SHUTTER (header band). Curled steel slats, each with a lit
  //    curl along its top, a gently rounded face and a dark hinge crease
  //    at its foot. Dull blue-grey paint, worn through to grey galvanised
  //    steel on the curls where it rubs, rust blooming in the creases and
  //    toward the bottom, dirt run down from the slats.
  // ---------------------------------------------------------------------
  function shutter(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, slat: 15 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc, sl = opt.slat;
    const wear = Fbm(Math.max(6, Math.round(cw / 40)), Math.max(2, Math.round(ch / 40)), 4, r), rustN = Fbm(Math.max(8, Math.round(cw / 25)), Math.max(2, Math.round(ch / 25)), 4, r);
    const dirt = Fbm(Math.max(10, Math.round(cw / 8)), 2, 3, r), nSl = Math.ceil(ch / sl) + 1, slTone = []; for (let k = 0; k < nSl; k++) slTone.push((r() - 0.5) * 0.08);
    const paint = [58, 68, 76], zinc = [128, 132, 134], rustC = [112, 58, 30];
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const n = Math.floor(py / sl), t = py / sl - n;
      let shade;
      if (t < 0.16) shade = 1.2 + 0.25 * Math.sin(t / 0.16 * Math.PI);                    // the curl catches the light
      else if (t < 0.84) shade = 1.05 - 0.25 * (t - 0.16) / 0.68;                          // face turns away
      else shade = lerp(0.8, 0.25, sstep(0.84, 0.95, t)) + sstep(0.95, 1, t) * 0.7;          // hinge crease
      let col = paint.map(q => q * (1 + slTone[n % nSl]));
      const w = wear(u, v);
      if (t < 0.2 && w > 0.62) col = mix(col, zinc, 0.7 * sstep(0.62, 0.72, w));                  // worn through on the curls
      else if (w > 0.76) col = mix(col, zinc, 0.35 * sstep(0.76, 0.86, w));
      const rs = rustN(u, v) * (0.6 + 0.6 * v) + (t > 0.8 ? 0.15 : 0);
      if (rs > 0.62) col = mix(col, rustC.map(q => q * (0.8 + pxNoise(X, Y, seed + 5) * 0.6)), sstep(0.62, 0.78, rs) * 0.85);
      col = col.map(q => q * shade * (1 - 0.18 * sstep(0.45, 0.8, dirt(u, v)) * (t > 0.2 ? 1 : 0.3)) * (1 - 0.2 * v) + pxNoise(X, Y, seed) * 6);
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 3. SMOKED POLYCARBONATE PANEL (each page, its own size). Near-black
  //    see-through plastic with a faint cloud in its depth, a polished edge
  //    (lit top left, dark lower right), the top edge glowing faintly where
  //    the sign light enters it, fine scratches and wiping swirls (more
  //    toward the edges, all one screen pixel wide), and a steel hex-socket
  //    bolt in each corner.
  // ---------------------------------------------------------------------
  function slab(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, accent: NEON.cyan }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc, cloud = Fbm(3, 3, 4, r), ac = opt.accent;
    const bolts = [[13, 13], [cw - 13, 13], [13, ch - 13], [cw - 13, ch - 13]].map(b => b.concat(r() * Math.PI));
    const sd = (px, py) => sdRound(px, py, 0.5, 0.5, cw - 0.5, ch - 0.5, 7);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const e = -sd(px, py), a = clamp01(e * sc + 0.5);
      if (a <= 0) { d[i + 3] = 0; continue; }
      let col = [17, 19, 23].map(q => q + (cloud(u, v) - 0.5) * 10 + pxNoise(X, Y, seed) * 2.5);
      if (e < 3) { const hx = -sd(px + 0.5, py) + sd(px - 0.5, py), hy = -sd(px, py + 0.5) + sd(px, py - 0.5); const lit = hx + hy; /* hx, hy point inward: the top-left rim is lit, so the edge reads raised */ col = col.map(q => q + lit * 40 * (1 - e / 3)); }
      // light entering at the top edge
      const tg = Math.exp(-py / 2.2) * sstep(0, 0.25, Math.min(u, 1 - u)) * 0.55;
      col = mix(col, ac, tg);
      for (const [bx, by, rot] of bolts) {
        const dx = px - bx, dy = py - by, rr = Math.hypot(dx, dy);
        if (rr < 6) {
          const ang = Math.atan2(dy, dx) - rot, hexR = 2.6 / Math.cos(((ang % (Math.PI / 3)) + Math.PI / 3) % (Math.PI / 3) - Math.PI / 6);
          const lit = clamp01(0.55 - (dx + dy) / 9);
          col = rr < hexR ? [22, 23, 25].map(q => q + clamp01((dx + dy) / 3) * 30) : [70, 74, 80].map(q => q * (0.6 + lit * 1.1));
        } else if (rr < 8.5) { const s2 = Math.hypot(dx - 1.2, dy - 1.6); if (s2 < 7.5) col = col.map(q => q * 0.6); }
      }
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * a;
    }
    g.putImageData(im, 0, 0);
    // scratches and wiping swirls, one screen pixel wide, faint
    g.save(); g.beginPath(); g.roundRect(2 * sc, 2 * sc, W - 4 * sc, H - 4 * sc, 6 * sc); g.clip();
    const nS = Math.round(cw * ch / 1800);
    for (let k = 0; k < nS; k++) {
      let x = r() * cw, y = r() * ch; if (r() < 0.6) { const side = Math.floor(r() * 4); if (side === 0) y = r() * 40; else if (side === 1) y = ch - r() * 40; else if (side === 2) x = r() * 40; else x = cw - r() * 40; }
      const len = 4 + Math.pow(r(), 2) * 70, ang = r() * Math.PI, bend = (r() - 0.5) * 0.4;
      g.strokeStyle = `rgba(210,220,235,${0.04 + r() * 0.1})`; g.lineWidth = 1;
      g.beginPath(); g.moveTo(x * sc, y * sc); g.quadraticCurveTo((x + Math.cos(ang + bend) * len / 2) * sc, (y + Math.sin(ang + bend) * len / 2) * sc, (x + Math.cos(ang) * len) * sc, (y + Math.sin(ang) * len) * sc); g.stroke();
    }
    for (let k = 0; k < 6; k++) { const x = r() * cw, y = r() * ch, R = 30 + r() * 90, a0 = r() * 6.3; for (let j = 0; j < 8; j++) { g.strokeStyle = `rgba(200,210,225,${0.015 + r() * 0.02})`; g.beginPath(); g.arc(x * sc, y * sc, (R + j * 2.2) * sc, a0 + r() * 0.3, a0 + 0.8 + r() * 0.8); g.stroke(); } }
    g.restore();
    return c;
  }

  // ---------------------------------------------------------------------
  // 4. BACKLIT KEYCAP (each button, its own size). A sculpted keycap seen
  //    from above and a little in front: a wider skirt, a smaller dished
  //    top face set up and back, sides lit or shaded by which way they
  //    face. Dark smoked ABS, the dish lighter toward its lower edge (it
  //    faces up there), worn glossy where fingers press. A coloured light
  //    under the switch spills out round the foot of the cap onto the
  //    panel. No outline anywhere: edges show by shading only. The legend
  //    is lit from behind in the page's CSS.
  // ---------------------------------------------------------------------
  function keycap(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, glow: NEON.cyan }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc, m = 5, gc = opt.glow;
    const sx0 = m, sy0 = m, sx1 = cw - m, sy1 = ch - m, tx0 = sx0 + 5, ty0 = sy0 + 2.5, tx1 = sx1 - 5, ty1 = sy1 - 8;
    const base = [40, 42, 48].map(q => q * (0.95 + r() * 0.1));
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc;
      const es = sdRound(px, py, sx0, sy0, sx1, sy1, 6), et = sdRound(px, py, tx0, ty0, tx1, ty1, 5);
      const a = clamp01(-es * sc + 0.5);
      // light from under the cap, spilling out round its foot (more below, where the switch shows)
      const below = sstep(sy0, sy1 + 2, py), halo = Math.exp(-Math.max(es, 0) / 3) * (0.06 + 0.6 * below * below) * 0.8;
      const contact = Math.exp(-Math.max(es, 0) / 1.2) * 0.5, rim = sstep(0, m * 0.8, Math.min(px, py, cw - px, ch - py));
      let col;
      if (et < 0) {
        // dished top face
        const vv = (py - ty0) / (ty1 - ty0), uu = (px - tx0) / (tx1 - tx0);
        let k = 1.18 + 0.16 * (vv - 0.5) - 0.06 * Math.abs(uu - 0.5);
        k += 0.22 * clamp01(1 + et / 1.6) * clamp01(-((px - (tx0 + tx1) / 2) / (tx1 - tx0) + (py - (ty0 + ty1) / 2) / (ty1 - ty0)) * 2);   // rim catches light top-left
        const gloss = Math.exp(-(((uu - 0.5) / 0.32) ** 2 + ((vv - 0.55) / 0.42) ** 2)) * 0.1;
        col = base.map(q => q * k + gloss * 90);
      } else {
        // sides: shade by which way they face (light from the top left)
        const qx = px - Math.min(Math.max(px, tx0 + 5), tx1 - 5), qy = py - Math.min(Math.max(py, ty0 + 5), ty1 - 5), ql = Math.hypot(qx, qy) || 1;
        const lit = -(qx / ql * -0.6 + qy / ql * -0.8);
        const k = 0.78 + 0.38 * lit * -1 - 0.12 * sstep(0, 1, 1 + es / 4);
        col = base.map(q => q * Math.max(0.4, k));
        // glow from below creeps up the front skirt
        col = mix(col, gc, 0.18 * below * clamp01(1 + es / 3));
      }
      col = col.map(q => q + pxNoise(X, Y, seed) * 2.5);
      if (a >= 1) { d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255; continue; }
      // outside: coloured spill light over a dark contact shadow
      const ha = clamp01(halo + contact) * rim, hc = mix([0, 0, 0], gc, halo / (halo + contact + 1e-6));
      const oa = a + ha * (1 - a), f = a / (oa || 1);
      d[i] = lerp(hc[0], col[0], f); d[i + 1] = lerp(hc[1], col[1], f); d[i + 2] = lerp(hc[2], col[2], f); d[i + 3] = 255 * oa;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 5. HOLOGRAPHIC ID CARD (hero card, its own size). A laminated card
  //    with a holographic foil face: pearly silver, with a rainbow that
  //    shifts across it (Quilez cosine palette) and a fine diffraction
  //    pattern of wavy rings, soft in the middle where the text sits and
  //    stronger toward the edges; a glare band from the lamination; a
  //    gold contact chip in the top right corner.
  // ---------------------------------------------------------------------
  function holo(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc, warp = Fbm(3, 3, 3, r), ox = -cw * (0.2 + r() * 0.4), oy = ch * (1.1 + r() * 0.5), ph0 = r();
    const chip = { x0: cw - 74, y0: 13, x1: cw - 26, y1: 49 };
    const sd = (px, py) => sdRound(px, py, 0.5, 0.5, cw - 0.5, ch - 0.5, 12);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const e = -sd(px, py), a = clamp01(e * sc + 0.5);
      if (a <= 0) { d[i + 3] = 0; continue; }
      const dd = Math.hypot(px - ox, py - oy), an = Math.atan2(py - oy, px - ox);
      const fine = Math.sin(dd * 0.85 + 2.2 * Math.sin(an * 14 + dd * 0.01));
      const line = sstep(0.75, 1, fine);
      const ph = ph0 + (px * 0.7 + py) / (cw + ch) * 2.2 + (warp(u, v) - 0.5) * 0.9 + line * 0.12;
      const rb = [0, 0.33, 0.67].map(o => 255 * (0.5 + 0.5 * Math.cos(6.2832 * (ph + o))));
      const edgeF = 1 - sstep(0, 46, e), s = lerp(0.16, 0.5, edgeF) + line * 0.08;
      let col = mix([200, 204, 212], rb, s).map(q => q * (0.97 + line * 0.05));
      col = col.map(q => q + 26 * Math.exp(-(((u * 0.7 + v) - 0.42) ** 2) / 0.012) + pxNoise(X, Y, seed) * 2);
      if (e < 2) { const hx = -sd(px + 0.5, py) + sd(px - 0.5, py), hy = -sd(px, py + 0.5) + sd(px, py - 0.5); col = col.map(q => q + (hx + hy) * 40 * (1 - e / 2)); }   // top-left rim lit: reads raised
      // gold contact chip
      const ec = sdRound(px, py, chip.x0, chip.y0, chip.x1, chip.y1, 5);
      if (ec < 0.5) {
        const cu = (px - chip.x0) / (chip.x1 - chip.x0), cv = (py - chip.y0) / (chip.y1 - chip.y0);
        let gcol = mix([236, 200, 110], [150, 106, 34], clamp01(cv * 0.8 + cu * 0.3)).map(q => q + pxNoise(X, Math.floor(Y / 3), seed + 9) * 10);
        const lx = px - chip.x0, ly = py - chip.y0, cwid = chip.x1 - chip.x0, chh = chip.y1 - chip.y0;
        const cut = Math.abs(lx - cwid / 3) < 0.6 || Math.abs(lx - cwid * 2 / 3) < 0.6 || ((lx < cwid / 3 || lx > cwid * 2 / 3) && (Math.abs(ly - chh / 3) < 0.6 || Math.abs(ly - chh * 2 / 3) < 0.6)) || (lx > cwid / 3 && lx < cwid * 2 / 3 && Math.abs(ly - chh / 2) < 0.6);
        if (cut) gcol = gcol.map(q => q * 0.55);
        if (ec > -1.4) gcol = gcol.map(q => q * (px - chip.x0 < 2 || py - chip.y0 < 2 ? 1.12 : 0.75));
        col = mix(col, gcol, clamp01((0.5 - ec) * sc));
      }
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * a;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 6. LED LAMP (status marks, 30 x 32). A 5 mm LED in a black bezel. On:
  //    a bright coloured lens with a pale hot centre and a little glow.
  //    Off: a dark tinted lens with a small reflection, never empty.
  // ---------------------------------------------------------------------
  function led(w, h, seed, opt) {
    opt = Object.assign({ scale: 1, on: false, col: NEON.cyan }, opt || {});
    const sc = opt.scale, W = Math.round(w * sc), H = Math.round(h * sc), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cx = w / 2, cy = h / 2, lc = opt.col;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, dx = (X + 0.5) / sc - cx, dy = (Y + 0.5) / sc - cy, rr = Math.hypot(dx, dy);
      let col, a;
      if (rr < 5.2) {
        if (opt.on) { const hot = Math.exp(-((dx + 1) ** 2 + (dy + 1) ** 2) / 6); col = mix(lc, [255, 255, 255], 0.25 + hot * 0.6); }
        else { col = lc.map(q => q * 0.16 + 14); col = col.map(q => q * (1 - rr / 14)); }
        const spec = Math.exp(-((dx + 2.2) ** 2 + (dy + 2.4) ** 2) / 1.2); col = mix(col, [255, 255, 255], spec * 0.7);
        a = 1;
      } else if (rr < 8) { const lit = clamp01(0.5 - (dx + dy) / (rr * 2)); col = [26, 27, 30].map(q => q * (0.6 + lit * 1.4)); a = clamp01((8 - rr) * sc); }
      else if (opt.on) { const gl = Math.exp(-(rr - 8) / 3) * 0.6; col = lc; a = gl; }
      else { a = 0; col = [0, 0, 0]; }
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * a;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  global.TFNeon = { alley, shutter, slab, keycap, holo, led, NEON };
})(window);
