/* Teller's Forge skin textures: "Inventor's Workshop" (steampunk).
 * Mood only (steampunk books, films and games); no look, names, logos or art
 * is copied from them. A Victorian inventor's workshop in a boiler house: a
 * wall of riveted copper plates with brass steam pipes, flanges, a valve
 * wheel and a pressure gauge, a riveted brass band for the header,
 * blueprints (cyanotype prints) pinned up for pages, ivory keys in brass
 * rims for buttons, an oiled steel plate with counter windows for the hero,
 * and carbon filament bulbs for status.
 * Uses ../lib/textures.js. See SOURCES.md.
 * Every painter takes real screen pixels (W, H) plus opt.scale
 * (devicePixelRatio); light from the top left; nothing repeats.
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
  const sdRound = (px, py, x0, y0, x1, y1, rad) => {
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, hx = (x1 - x0) / 2 - rad, hy = (y1 - y0) / 2 - rad;
    const qx = Math.abs(px - cx) - hx, qy = Math.abs(py - cy) - hy;
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - rad;
  };
  // a domed rivet head at (dx, dy) from its centre, radius R: colour multiplier or null
  const rivet = (dx, dy, R) => {
    const rr = Math.hypot(dx, dy);
    if (rr < R) { const lit = clamp01(0.55 - (dx + dy) / (R * 2.2)), spec = Math.exp(-((dx + R * 0.35) ** 2 + (dy + R * 0.35) ** 2) / (R * R * 0.12)); return 0.62 + lit * 0.75 + spec * 0.6; }
    const s = Math.hypot(dx - R * 0.25, dy - R * 0.4); if (s < R * 1.3) return 0.6 + 0.4 * sstep(R * 0.9, R * 1.3, s);
    return null;
  };

  // ---------------------------------------------------------------------
  // 1. COPPER WALL (whole screen). Copper sheets in courses, each its own
  //    size, lapped over the one to its right and below (the lap edge lit,
  //    a thin shadow under it), with rows of domed rivets along every edge.
  //    The copper is warm and uneven: brushed and planished, darkened brown
  //    with age, faint heat tints, and green verdigris run down from the
  //    rivets and seams where steam condenses. Brass steam pipes cross it
  //    with bolted flanges, a valve wheel and a pressure gauge.
  // ---------------------------------------------------------------------
  function copperWall(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc;
    const tone = Fbm(Math.max(4, Math.round(cw / 120)), Math.max(4, Math.round(ch / 120)), 4, r), age = Fbm(Math.max(3, Math.round(cw / 200)), Math.max(3, Math.round(ch / 200)), 4, r);
    const heat = Fbm(Math.max(3, Math.round(cw / 260)), Math.max(3, Math.round(ch / 260)), 3, r), brush = Fbm(Math.max(4, Math.round(cw / 300)), Math.max(60, Math.round(ch / 2)), 2, r);
    const rows = []; let y = -r() * 120;
    while (y < ch) { const h = 200 + r() * 110, cells = []; let x = -r() * 200; while (x < cw) { const w = 260 + r() * 180; cells.push({ x, w, tone: r() * 2 - 1, drips: [] }); x += w; } rows.push({ y, h, cells }); y += h; }
    const RS = 24, RI = 9, RR = 3.6;                                          // rivet spacing, inset, radius
    for (const row of rows) for (const cell of row.cells) { const n = Math.floor(cell.w / RS); for (let k = 0; k < n; k++) if (r() < 0.22) cell.drips.push({ x: (k + 0.5) * cell.w / n, len: 20 + r() * 70, k: 0.25 + r() * 0.45 }); }
    let ri = 0;
    for (let Y = 0; Y < H; Y++) {
      const py = (Y + 0.5) / sc; while (ri < rows.length - 1 && py >= rows[ri].y + rows[ri].h) ri++;
      const row = rows[ri], ly = py - row.y; let ci = 0;
      for (let X = 0; X < W; X++) {
        const i = (Y * W + X) * 4, px = (X + 0.5) / sc, u = px / cw, v = py / ch;
        while (ci < row.cells.length - 1 && px >= row.cells[ci].x + row.cells[ci].w) ci++;
        const cell = row.cells[ci], lx = px - cell.x, eL = lx, eR = cell.w - lx, eT = ly, eB = row.h - ly;
        let col = [178, 100, 60].map(q => q * (0.9 + cell.tone * 0.05 + (tone(u, v) - 0.5) * 0.3 + (brush(u, v) - 0.5) * 0.12) + pxNoise(X, Y, seed) * 5);
        col = mix(col, [104, 60, 40], sstep(0.45, 0.75, age(u, v)) * 0.6);   // aged brown
        const ht = heat(u, v); col = mix(col, ht > 0.5 ? [120, 70, 110] : [200, 150, 70], sstep(0.62, 0.8, Math.abs(ht - 0.5) * 2 + 0.3) * 0.18);
        // verdigris run down from a rivet in the top row and from the seam
        let vg = sstep(10, 0, eT) * 0.25;
        for (const dp of cell.drips) { const dy = ly - RI, dx = Math.abs(lx - dp.x + Math.sin(dy * 0.12) * 0.8); if (dy > 0 && dy < dp.len) vg += dp.k * (1 - dy / dp.len) * sstep(2.6 + dy * 0.02, 0.6, dx); }
        col = mix(col, [86, 150, 118].map(q => q + pxNoise(X, Y, seed + 3) * 20), clamp01(vg));
        // lap joints: this sheet laps over the one to its left and above, so its left and top edges are lit, and
        // its right and bottom edges sit under the next sheet (a thin shadow)
        if (eL < 2.2 || eT < 2.2) col = col.map(q => q * 1.3);
        else if (eR < 2 || eB < 2) col = col.map(q => q * 0.35);
        else if (eR < 5 || eB < 5) col = col.map(q => q * (0.6 + 0.4 * (Math.min(eR, eB) - 2) / 3));
        // rivets along every edge
        const nx = Math.max(1, Math.floor(cell.w / RS)), sx = cell.w / nx, ny = Math.max(1, Math.floor(row.h / RS)), sy = row.h / ny;
        let rm = null;
        if (eT < RI + 6 || eB < RI + 6) { const ky = eT < RI + 6 ? RI : row.h - RI, kx = (Math.floor(lx / sx) + 0.5) * sx; rm = rivet(lx - kx, ly - ky, RR); }
        if (rm === null && (eL < RI + 6 || eR < RI + 6)) { const kx = eL < RI + 6 ? RI : cell.w - RI, ky = (Math.floor(ly / sy) + 0.5) * sy; rm = rivet(lx - kx, ly - ky, RR); }
        if (rm !== null) col = col.map(q => q * rm);
        d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
      }
    }
    g.putImageData(im, 0, 0);

    // brass steam pipes with bolted flanges, a valve wheel and a pressure gauge
    const S = v => v * sc, brassStops = (gr, dir) => { [[0, '#5a4214'], [0.18, '#e9cf82'], [0.32, '#c8a24c'], [0.62, '#8a6624'], [0.9, '#4a3410'], [1, '#2e2008']].forEach(([o, cc]) => gr.addColorStop(dir ? o : 1 - o, cc)); };
    const pipes = [];
    const nh = 1 + (r() < 0.5 ? 1 : 0), nv = 1 + (r() < 0.4 ? 1 : 0);
    for (let k = 0; k < nh; k++) pipes.push({ h: true, at: ch * (0.18 + r() * 0.7), R: 11 + r() * 6 });
    for (let k = 0; k < nv; k++) pipes.push({ h: false, at: cw * (0.08 + r() * 0.84), R: 10 + r() * 6 });
    for (const p of pipes) {
      g.save(); g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = S(10); g.shadowOffsetX = S(4); g.shadowOffsetY = S(7);
      const gr = p.h ? g.createLinearGradient(0, S(p.at - p.R), 0, S(p.at + p.R)) : g.createLinearGradient(S(p.at - p.R), 0, S(p.at + p.R), 0); brassStops(gr, true);
      g.fillStyle = gr; if (p.h) g.fillRect(0, S(p.at - p.R), W, S(2 * p.R)); else g.fillRect(S(p.at - p.R), 0, S(2 * p.R), H);
      g.restore();
      // flanges with bolts every so often
      const len = p.h ? cw : ch; let t = 80 + r() * 200;
      while (t < len - 40) {
        const FR = p.R + 6, FW = 10;
        const fg = p.h ? g.createLinearGradient(0, S(p.at - FR), 0, S(p.at + FR)) : g.createLinearGradient(S(p.at - FR), 0, S(p.at + FR), 0); brassStops(fg, true);
        g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = S(4); g.shadowOffsetX = S(2); g.shadowOffsetY = S(3); g.fillStyle = fg;
        if (p.h) g.fillRect(S(t), S(p.at - FR), S(FW), S(2 * FR)); else g.fillRect(S(p.at - FR), S(t), S(2 * FR), S(FW)); g.restore();
        // the flange face catches light on its left (or top) edge
        g.fillStyle = 'rgba(255,240,190,.35)'; if (p.h) g.fillRect(S(t), S(p.at - FR), S(1.2), S(2 * FR)); else g.fillRect(S(p.at - FR), S(t), S(2 * FR), S(1.2));
        g.fillStyle = 'rgba(30,20,6,.5)'; if (p.h) g.fillRect(S(t + FW - 1.2), S(p.at - FR), S(1.2), S(2 * FR)); else g.fillRect(S(p.at - FR), S(t + FW - 1.2), S(2 * FR), S(1.2));
        t += 260 + r() * 300;
      }
    }
    // where two pipes cross, a cast brass cross fitting joins them
    for (const ph of pipes.filter(p => p.h)) for (const pv of pipes.filter(p => !p.h)) {
      const FR = Math.max(ph.R, pv.R) + 7, x = pv.at, yy = ph.at;
      g.save(); g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = S(8); g.shadowOffsetX = S(4); g.shadowOffsetY = S(6);
      const fg = g.createRadialGradient(S(x - FR * 0.4), S(yy - FR * 0.4), S(2), S(x), S(yy), S(FR * 1.5)); fg.addColorStop(0, '#f0d890'); fg.addColorStop(0.45, '#a8823a'); fg.addColorStop(1, '#3e2c0c');
      g.fillStyle = fg; g.beginPath(); g.roundRect(S(x - FR), S(yy - FR), S(2 * FR), S(2 * FR), S(5)); g.fill(); g.restore();
      g.fillStyle = 'rgba(30,20,6,.6)'; for (const [bx, by] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.beginPath(); g.arc(S(x + bx * (FR - 5)), S(yy + by * (FR - 5)), S(2.2), 0, 7); g.fill(); }
    }
    // valve wheel on the first pipe
    const vp = pipes[0]; let vxx = cw * (0.2 + r() * 0.6); for (const pv of pipes.filter(p => !p.h)) if (Math.abs(vxx - pv.at) < 90) vxx = (vxx + 180) % (cw - 60) + 30; const vx = vp.h ? vxx : vp.at, vy = vp.h ? vp.at : ch * (0.2 + r() * 0.6), WR = 30 + r() * 10;
    g.save(); g.translate(S(vx), S(vy)); g.rotate(r() * 6.3);
    g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = S(8); g.shadowOffsetX = S(4); g.shadowOffsetY = S(6);
    g.strokeStyle = '#7a1e14'; g.lineWidth = S(6); g.beginPath(); g.arc(0, 0, S(WR), 0, 7); g.stroke();       // red-painted iron rim
    for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283; g.lineWidth = S(4); g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * S(WR), Math.sin(a) * S(WR)); g.stroke(); }
    g.shadowColor = 'transparent'; g.strokeStyle = 'rgba(255,170,140,.35)'; g.lineWidth = S(1.5); g.beginPath(); g.arc(0, 0, S(WR + 1.5), 3.4, 5.0); g.stroke();
    const hub = g.createRadialGradient(-S(3), -S(3), 0, 0, 0, S(9)); hub.addColorStop(0, '#f2dc98'); hub.addColorStop(1, '#5a4214'); g.fillStyle = hub; g.beginPath(); g.arc(0, 0, S(8), 0, 7); g.fill();
    g.restore();
    // pressure gauge on the last pipe (white enamel dial, brass bezel, black needle)
    const gp = pipes[pipes.length - 1], gx = gp.h ? cw * (0.15 + r() * 0.7) : gp.at, gy = gp.h ? gp.at - gp.R - 34 : ch * (0.2 + r() * 0.6), GR = 30;
    if (Math.hypot(gx - vx, gy - vy) > 110) {
      g.save(); g.translate(S(gx), S(gy));
      if (gp.h) { const st = g.createLinearGradient(-S(5), 0, S(5), 0); brassStops(st, true); g.fillStyle = st; g.fillRect(-S(5), 0, S(10), S(34)); }
      g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = S(9); g.shadowOffsetX = S(4); g.shadowOffsetY = S(6);
      const bz = g.createLinearGradient(-S(GR), -S(GR), S(GR), S(GR)); brassStops(bz, true); g.fillStyle = bz; g.beginPath(); g.arc(0, 0, S(GR), 0, 7); g.fill();
      g.shadowColor = 'transparent';
      const face = g.createRadialGradient(-S(6), -S(8), 0, 0, 0, S(GR - 5)); face.addColorStop(0, '#f7f2e4'); face.addColorStop(1, '#cfc6ae'); g.fillStyle = face; g.beginPath(); g.arc(0, 0, S(GR - 5), 0, 7); g.fill();
      g.strokeStyle = '#2a2420'; g.lineWidth = S(1);
      for (let k = 0; k <= 10; k++) { const a = Math.PI * 0.75 + k / 10 * Math.PI * 1.5, r0 = GR - 9, r1 = k % 5 ? GR - 12 : GR - 15; g.beginPath(); g.moveTo(Math.cos(a) * S(r0), Math.sin(a) * S(r0)); g.lineTo(Math.cos(a) * S(r1), Math.sin(a) * S(r1)); g.stroke(); }
      g.strokeStyle = '#a3241a'; g.lineWidth = S(2); g.beginPath(); g.arc(0, 0, S(GR - 10.5), Math.PI * 2.0, Math.PI * 2.25); g.stroke();   // red line
      const na = Math.PI * 0.75 + (0.3 + r() * 0.45) * Math.PI * 1.5; g.strokeStyle = '#111'; g.lineWidth = S(1.8); g.beginPath(); g.moveTo(-Math.cos(na) * S(5), -Math.sin(na) * S(5)); g.lineTo(Math.cos(na) * S(GR - 11), Math.sin(na) * S(GR - 11)); g.stroke();
      g.fillStyle = '#222'; g.beginPath(); g.arc(0, 0, S(2.5), 0, 7); g.fill();
      const gl = g.createLinearGradient(-S(GR), -S(GR), S(GR * 0.2), S(GR * 0.2)); gl.addColorStop(0, 'rgba(255,255,255,.35)'); gl.addColorStop(0.5, 'rgba(255,255,255,0)'); g.fillStyle = gl; g.beginPath(); g.arc(0, 0, S(GR - 5), 0, 7); g.fill();
      g.restore();
    }
    return c;
  }

  // ---------------------------------------------------------------------
  // 2. RIVETED BRASS BAND (header, its own size). Worn brass from the shared
  //    brass painter, a rolled edge top and bottom (lit above, dark below),
  //    and a row of domed rivets along each edge.
  // ---------------------------------------------------------------------
  function brassBand(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, cw = W / sc, ch = H / sc, c = canvas(W, H), g = c.getContext('2d');
    g.drawImage(T.brass(W, H, seed, { hi: '#d9b864', lo: '#6a4c18', tarnish: '#3e3418', tarnishAmt: 0.5, stroke: Math.round(14 * sc), strength: 0.2 }), 0, 0);
    const im = g.getImageData(0, 0, W, H), d = im.data, RS = 34;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, top = py, bot = ch - py;
      let k = 0.85;
      if (top < 4) k *= 1 + (1 - top / 4) * 0.45; else if (bot < 5) k *= 1 - (1 - bot / 5) * 0.6;
      const ky = top < ch / 2 ? 9 : ch - 9, kx = (Math.floor(px / RS) + 0.5) * RS, rm = rivet(px - kx, py - ky, 3.4);
      if (rm !== null) k *= rm;
      d[i] *= k; d[i + 1] *= k; d[i + 2] *= k;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 3. BLUEPRINT (each page, its own size). A cyanotype print on rag paper:
  //    Prussian blue, unevenly exposed (lighter and darker clouds), a paper
  //    tooth, faint ghost construction lines from the drawing (centre lines,
  //    arcs, a dimension line), a thin drafting border, worn pale along its
  //    folds, and a brass drawing pin in each top corner.
  // ---------------------------------------------------------------------
  function blueprint(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc, expo = Fbm(3, 3, 5, r), tooth = Fbm(Math.max(10, Math.round(cw / 5)), Math.max(10, Math.round(ch / 5)), 2, r), edgeN = Fbm(Math.max(8, Math.round(cw / 6)), Math.max(8, Math.round(ch / 6)), 3, r);
    const folds = [cw * (0.45 + r() * 0.1)], hfold = ch * (0.4 + r() * 0.2);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const e = Math.min(px, py, cw - px, ch - py), a = clamp01((e - 0.8 - (edgeN(u, v) - 0.5) * 1.6) * sc + 0.5);
      if (a <= 0) { d[i + 3] = 0; continue; }
      let col = [26, 58, 116].map(q => q * (0.9 + (expo(u, v) - 0.5) * 0.4) * (0.97 + (tooth(u, v) - 0.5) * 0.12) + pxNoise(X, Y, seed) * 4);
      col = mix(col, [70, 104, 150], (1 - sstep(0, 18, e)) * 0.35);           // edges faded by light
      // worn folds: paler where the paper creased
      const fd = Math.min(Math.abs(px - folds[0]), Math.abs(py - hfold));
      if (fd < 3) col = mix(col, [120, 150, 186], (1 - fd / 3) * 0.3);
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * a;
    }
    g.putImageData(im, 0, 0);
    // ghost linework from the drawing, faint, one screen pixel wide
    g.save(); g.strokeStyle = 'rgba(225,236,255,.10)'; g.lineWidth = 1;
    const m = 10; g.strokeRect(S2(m), S2(m), W - S2(2 * m), H - S2(2 * m)); g.strokeStyle = 'rgba(225,236,255,.07)'; g.strokeRect(S2(m + 4), S2(m + 4), W - S2(2 * m + 8), H - S2(2 * m + 8));
    function S2(v) { return Math.round(v * sc) + 0.5; }
    g.strokeStyle = 'rgba(225,236,255,.06)';
    for (let k = 0; k < 5; k++) {
      const kind = r();
      if (kind < 0.35) { const x = r() * cw, y = r() * ch, R = 30 + r() * 120; g.beginPath(); g.arc(x * sc, y * sc, R * sc, r() * 6, r() * 6 + 1 + r() * 3); g.stroke(); }
      else if (kind < 0.7) { const y = (0.1 + r() * 0.8) * ch; g.setLineDash([S2(18), S2(4), S2(3), S2(4)]); g.beginPath(); g.moveTo(S2(m + 8), S2(y)); g.lineTo(W - S2(m + 8), S2(y)); g.stroke(); g.setLineDash([]); }
      else { const x = (0.1 + r() * 0.8) * cw, y = (0.1 + r() * 0.8) * ch, L = 60 + r() * 140; g.beginPath(); g.moveTo(x * sc, y * sc); g.lineTo((x + L) * sc, y * sc); g.moveTo(x * sc, (y - 5) * sc); g.lineTo(x * sc, (y + 5) * sc); g.moveTo((x + L) * sc, (y - 5) * sc); g.lineTo((x + L) * sc, (y + 5) * sc); g.stroke(); }
    }
    g.restore();
    // brass drawing pins
    for (const [x, y] of [[15 + r() * 4, 14 + r() * 3], [cw - 15 - r() * 4, 14 + r() * 3]]) {
      g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 3 * sc; g.shadowOffsetX = 1.5 * sc; g.shadowOffsetY = 2.5 * sc;
      const pg = g.createRadialGradient((x - 1.8) * sc, (y - 2) * sc, 0, x * sc, y * sc, 6 * sc); pg.addColorStop(0, '#fff1c0'); pg.addColorStop(0.35, '#d8b25a'); pg.addColorStop(1, '#6a4a14');
      g.fillStyle = pg; g.beginPath(); g.arc(x * sc, y * sc, 5.5 * sc, 0, 7); g.fill(); g.restore();
    }
    return c;
  }

  // ---------------------------------------------------------------------
  // 4. IVORY KEY IN A BRASS RIM (each button, its own size). A plate of
  //    ivory-coloured celluloid ("French ivory", with its fine wavy grain)
  //    set a little low in a rolled brass rim: the rim is convex (lit on
  //    its upper-left curve, dark lower right), the ivory face slightly
  //    dished (lighter toward its lower edge). A soft shadow under the key.
  // ---------------------------------------------------------------------
  function ivoryKey(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc, m = 3, rim = 4, grain = Fbm(Math.max(3, Math.round(cw / 60)), Math.max(10, Math.round(ch / 1.6)), 3, r), warp = Fbm(3, 2, 2, r), tone = Fbm(3, 2, 3, r);
    const sdo = (px, py) => sdRound(px, py, m, m - 1, cw - m, ch - m - 1, 8), sdi = (px, py) => sdRound(px, py, m + rim, m - 1 + rim, cw - m - rim, ch - m - 1 - rim, 5);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const eo = -sdo(px, py), a = clamp01(eo * sc + 0.5), shA = 0.5 * clamp01((-sdo(px - 1.4, py - 2.4) + 3) / 4);
      if (a <= 0) { d[i] = 14; d[i + 1] = 9; d[i + 2] = 4; d[i + 3] = 255 * shA; continue; }
      const ei = -sdi(px, py);
      let col;
      if (ei < 0) {
        // brass rim: convex, so its face turns from lit (upper left) to dark (lower right) across its width
        const hx = -sdo(px + 0.5, py) + sdo(px - 0.5, py), hy = -sdo(px, py + 0.5) + sdo(px, py - 0.5);   // inward normal
        const t = clamp01(eo / rim), facing = (hx + hy) * (1 - t * 2);   // inward normal: the outer half of the rim faces up-left (lit), the inner half down into the key                                  // outer half faces out, inner half faces in
        col = mix([196, 156, 70], [120, 88, 30], 0.4 + pxNoise(X >> 1, Y, seed + 2) * 0.3).map(q => q * (0.85 + facing * 0.55));
        col = mix(col, [255, 236, 170], clamp01(facing - 0.3) * 0.5);
      } else {
        const gv = grain(u + (warp(u, v) - 0.5) * 0.08, v);
        col = [236, 226, 200].map(q => q * (0.97 + (gv - 0.5) * 0.06 + (tone(u, v) - 0.5) * 0.05) + pxNoise(X, Y, seed) * 2.5);
        col = col.map(q => q * (0.94 + 0.08 * (py - (m + rim)) / (ch - 2 * (m + rim))));               // dished face
        if (ei < 2.5) { const upperLeft = Math.min(px - m - rim, py - m - rim) < Math.min(cw - m - rim - px, ch - m - rim - py); col = col.map(q => q * (upperLeft ? 0.78 + 0.22 * ei / 2.5 : 1)); }   // sits below the rim
      }
      const oa = a + shA * (1 - a), f = a / oa;
      d[i] = lerp(14, col[0], f); d[i + 1] = lerp(9, col[1], f); d[i + 2] = lerp(4, col[2], f); d[i + 3] = 255 * oa;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 5. OILED STEEL PLATE (hero card, its own size). Blued and oiled steel,
  //    a fine brushed grain, darker oily patches, a rolled edge lit at the
  //    top left, and a domed brass rivet in each corner. The stat values
  //    sit in counter windows drawn by the page's CSS.
  // ---------------------------------------------------------------------
  function steelPlate(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc, brush = Fbm(Math.max(2, Math.round(cw / 200)), Math.max(40, Math.round(ch / 1.5)), 2, r), oil = Fbm(3, 3, 4, r);
    const sd = (px, py) => sdRound(px, py, 0.5, 0.5, cw - 0.5, ch - 0.5, 8), corners = [[13, 13], [cw - 13, 13], [13, ch - 13], [cw - 13, ch - 13]];
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const e = -sd(px, py), a = clamp01(e * sc + 0.5);
      if (a <= 0) { d[i + 3] = 0; continue; }
      let col = [58, 64, 74].map(q => q * (0.92 + (brush(u, v) - 0.5) * 0.18) * (1 - sstep(0.5, 0.8, oil(u, v)) * 0.18) + pxNoise(X, Y, seed) * 4);
      col = col.map(q => q * (1.08 - 0.16 * (u * 0.4 + v * 0.6)));
      if (e < 3) { const hx = -sd(px + 0.5, py) + sd(px - 0.5, py), hy = -sd(px, py + 0.5) + sd(px, py - 0.5); col = col.map(q => q * (1 + (hx + hy) * 0.7 * (1 - e / 3))); }   // hx, hy point inward: the top-left rim is lit, so the edge reads raised
      for (const [rx, ry] of corners) { const rm = rivet(px - rx, py - ry, 4.2); if (rm !== null) { col = Math.hypot(px - rx, py - ry) < 4.2 ? [190, 150, 70].map(q => q * rm * 0.8) : col.map(q => q * rm); } }
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * a;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 6. CARBON FILAMENT BULB (status marks, 30 x 32). A small clear glass
  //    bulb in a brass collar, seen from the front, with its looped filament.
  //    On: the filament glows orange-white and lights the glass warm, with a
  //    soft halo. Off: clear dark glass, a dull filament, a small reflection.
  // ---------------------------------------------------------------------
  function bulb(w, h, seed, opt) {
    opt = Object.assign({ scale: 1, on: false }, opt || {});
    const sc = opt.scale, W = Math.round(w * sc), H = Math.round(h * sc), c = canvas(W, H), g = c.getContext('2d');
    const cx = w / 2, cy = h / 2 - 2, R = 9;
    g.scale(sc, sc);
    if (opt.on) { const hg = g.createRadialGradient(cx, cy, 2, cx, cy, 15); hg.addColorStop(0, 'rgba(255,190,90,.55)'); hg.addColorStop(1, 'rgba(255,150,40,0)'); g.fillStyle = hg; g.fillRect(0, 0, w, h); }
    // collar
    const cg = g.createLinearGradient(cx - 5, 0, cx + 5, 0); [[0, '#5a4214'], [0.3, '#ecd38a'], [0.7, '#8a6624'], [1, '#3a2a0c']].forEach(([o, cc]) => cg.addColorStop(o, cc));
    g.fillStyle = cg; g.fillRect(cx - 4.5, cy + R - 1.5, 9, 5.5); g.fillStyle = 'rgba(40,28,8,.6)'; for (let k = 0; k < 3; k++) g.fillRect(cx - 4.5, cy + R + k * 1.8, 9, 0.5);
    // glass
    const gg = g.createRadialGradient(cx - 3, cy - 3, 1, cx, cy, R);
    if (opt.on) { gg.addColorStop(0, 'rgba(255,236,180,.95)'); gg.addColorStop(1, 'rgba(255,150,50,.75)'); } else { gg.addColorStop(0, 'rgba(120,118,110,.55)'); gg.addColorStop(1, 'rgba(40,40,38,.8)'); }
    g.fillStyle = gg; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
    // filament loop
    g.strokeStyle = opt.on ? '#fff6d8' : '#3a3026'; g.lineWidth = opt.on ? 1.1 : 0.8; g.beginPath(); g.moveTo(cx - 2.5, cy + R - 1); g.lineTo(cx - 2.5, cy - 1); g.arc(cx, cy - 1, 2.5, Math.PI, 0); g.lineTo(cx + 2.5, cy + R - 1); g.stroke();
    if (opt.on) { g.shadowColor = '#ffb050'; g.shadowBlur = 4; g.stroke(); g.shadowBlur = 0; }
    g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.ellipse(cx - 4, cy - 4.5, 1.6, 1, -0.7, 0, 7); g.fill();
    return c;
  }

  global.TFSteam = { copperWall, brassBand, blueprint, ivoryKey, steelPlate, bulb };
})(window);
