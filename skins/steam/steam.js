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
    const pat = Fbm(Math.max(4, Math.round(cw / 90)), Math.max(4, Math.round(ch / 90)), 5, r), patFine = Fbm(Math.max(20, Math.round(cw / 6)), Math.max(20, Math.round(ch / 6)), 2, r);
    const heat = Fbm(Math.max(3, Math.round(cw / 260)), Math.max(3, Math.round(ch / 260)), 3, r), brush = Fbm(Math.max(4, Math.round(cw / 300)), Math.max(60, Math.round(ch / 2)), 2, r);
    const rows = []; let y = -r() * 120;
    while (y < ch) { const h = 200 + r() * 110, cells = []; let x = -r() * 200; while (x < cw) { const w = 260 + r() * 180; cells.push({ x, w, tone: r() * 2 - 1, drips: [] }); x += w; } rows.push({ y, h, cells }); y += h; }
    const RS = 24, RI = 9, RR = 3.6;                                          // rivet spacing, inset, radius
    for (const row of rows) for (const cell of row.cells) { const n = Math.floor(cell.w / RS); for (let k = 0; k < n; k++) if (r() < 0.3) cell.drips.push({ x: (k + 0.5) * cell.w / n, len: 24 + r() * 80, k: 0.3 + r() * 0.5 }); }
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
        // patina: a dull green-brown oxide film in soft patches over the whole sheet, broken up finely at its edges
        { const pn = pat(u, v) + (patFine(u, v) - 0.5) * 0.18; col = mix(col, [92, 116, 88], sstep(0.5, 0.72, pn) * 0.42); col = mix(col, [88, 56, 40], sstep(0.35, 0.15, pn) * 0.3); }
        // verdigris run down from a rivet in the top row and from the seam
        let vg = sstep(10, 0, eT) * 0.32;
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
    const S = v => v * sc, brassStops = (gr, dir) => { [[0, '#5e420e'], [0.14, '#f4d47c'], [0.2, '#fff4c4'], [0.27, '#eabc50'], [0.36, '#b4862a'], [0.42, '#6a4a10'], [0.7, '#8a6220'], [0.9, '#523808'], [1, '#2e2004']].forEach(([o, cc]) => gr.addColorStop(dir ? o : 1 - o, cc)); };
    // brushed brass grain over a shaded shape: the shared brass painter (streaks run along the pipe), laid on with soft-light so
    // the cylinder shading stays, plus tarnish spots; then a crisp highlight line where the round pipe catches the light
    const brushOn = (x, y, w, h, along, k) => {
      const L = Math.max(4, Math.round(along ? w : h)), D = Math.max(4, Math.round(along ? h : w));
      const bt = T.brass(L, D, seed + 401 + k * 37, { hi: '#bcbcbc', lo: '#4a4a4a', tarnish: '#505048', tarnishAmt: 0.25, stroke: Math.round(8 * sc), strength: 0.42 });
      // patina: soft dull green-brown patches (a coarse noise grid scaled up smoothly), heavier toward the shaded side
      const pc = canvas(Math.max(2, Math.ceil(L / (10 * sc))), Math.max(2, Math.ceil(D / (6 * sc)))), pg = pc.getContext('2d'), pim = pg.createImageData(pc.width, pc.height), pr = mulberry32(seed + 911 + k * 13), pn = Fbm(Math.max(2, Math.round(pc.width / 6)), 2, 3, pr);
      for (let yy = 0; yy < pc.height; yy++) for (let xx = 0; xx < pc.width; xx++) { const q = (yy * pc.width + xx) * 4, a = sstep(0.5, 0.7, pn(xx / pc.width, yy / pc.height) + (yy / pc.height) * 0.12); pim.data[q] = 96; pim.data[q + 1] = 118; pim.data[q + 2] = 84; pim.data[q + 3] = 255 * a * 0.5; }
      pg.putImageData(pim, 0, 0);
      g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
      if (!along) { g.translate(x + w, y); g.rotate(Math.PI / 2); x = 0; y = 0; }
      g.globalCompositeOperation = 'overlay'; g.globalAlpha = 0.9; g.drawImage(bt, along ? x : 0, along ? y : 0);
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.imageSmoothingEnabled = true; g.drawImage(pc, along ? x : 0, along ? y : 0, L, D);
      g.restore();
    };
    const glc = canvas(W, H), gg = glc.getContext('2d');   // highlights also go on a clear layer laid above the room darkening, so polished brass shines
    const pipes = [];
    const nh = 1 + (r() < 0.5 ? 1 : 0), nv = 1 + (r() < 0.4 ? 1 : 0);
    // parallel pipes keep well apart (never doubled up side by side): at least a third of the wall between them
    const place = (h, a, b) => { for (let t = 0; t < 40; t++) { const at = (h ? ch : cw) * (a + r() * b); if (pipes.every(p => p.h !== h || Math.abs(p.at - at) > (h ? ch : cw) * 0.33)) return at; } return null; };
    for (let k = 0; k < nh; k++) { const at = place(true, 0.18, 0.7); if (at !== null) pipes.push({ h: true, at, R: 11 + r() * 6 }); }
    for (let k = 0; k < nv; k++) { const at = place(false, 0.08, 0.84); if (at !== null) pipes.push({ h: false, at, R: 10 + r() * 6 }); }
    for (const p of pipes) {
      g.save(); g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = S(10); g.shadowOffsetX = S(4); g.shadowOffsetY = S(7);
      const gr = p.h ? g.createLinearGradient(0, S(p.at - p.R), 0, S(p.at + p.R)) : g.createLinearGradient(S(p.at - p.R), 0, S(p.at + p.R), 0); brassStops(gr, true);
      g.fillStyle = gr; if (p.h) g.fillRect(0, S(p.at - p.R), W, S(2 * p.R)); else g.fillRect(S(p.at - p.R), 0, S(2 * p.R), H);
      g.restore();
      if (p.h) brushOn(0, S(p.at - p.R), W, S(2 * p.R), true, pipes.indexOf(p)); else brushOn(S(p.at - p.R), 0, S(2 * p.R), H, false, pipes.indexOf(p));
      // the specular line: thin, sharp, broken here and there where the polish has worn
      { const hl = p.at - p.R + 2 * p.R * 0.2, len = p.h ? W : H; g.save(); g.strokeStyle = 'rgba(255,250,226,.9)'; g.lineWidth = S(1.6); g.shadowColor = 'rgba(255,240,190,.8)'; g.shadowBlur = S(3); g.setLineDash([S(60 + r() * 120), S(4 + r() * 10), S(20 + r() * 60), S(3 + r() * 6)]); g.lineDashOffset = -r() * S(200); g.beginPath(); if (p.h) { g.moveTo(0, S(hl)); g.lineTo(len, S(hl)); } else { g.moveTo(S(hl), 0); g.lineTo(S(hl), len); } g.stroke(); g.restore();
        for (const [lw, al, blur] of [[2 * p.R * 0.16, 0.16, 4], [1.4, 0.55, 2]]) { gg.save(); gg.strokeStyle = `rgba(255,236,170,${al})`; gg.lineWidth = S(lw); gg.shadowColor = 'rgba(255,230,160,.6)'; gg.shadowBlur = S(blur); gg.beginPath(); if (p.h) { gg.moveTo(0, S(hl)); gg.lineTo(len, S(hl)); } else { gg.moveTo(S(hl), 0); gg.lineTo(S(hl), len); } gg.stroke(); gg.restore(); } }
      // flanges with bolts every so often
      const len = p.h ? cw : ch; let t = 80 + r() * 200;
      while (t < len - 40) {
        const FR = p.R + 6, FW = 10;
        const fg = p.h ? g.createLinearGradient(0, S(p.at - FR), 0, S(p.at + FR)) : g.createLinearGradient(S(p.at - FR), 0, S(p.at + FR), 0); brassStops(fg, true);
        g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = S(4); g.shadowOffsetX = S(2); g.shadowOffsetY = S(3); g.fillStyle = fg;
        if (p.h) g.fillRect(S(t), S(p.at - FR), S(FW), S(2 * FR)); else g.fillRect(S(p.at - FR), S(t), S(2 * FR), S(FW)); g.restore();
        if (p.h) brushOn(S(t), S(p.at - FR), S(FW), S(2 * FR), false, 9 + t | 0); else brushOn(S(p.at - FR), S(t), S(2 * FR), S(FW), true, 9 + t | 0);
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
      brushOn(S(x - FR), S(yy - FR), S(2 * FR), S(2 * FR), true, 77 + x | 0);
      gg.clearRect(S(x - FR), S(yy - FR), S(2 * FR), S(2 * FR));   // the fitting sits on top of the pipes: their shine stops at it
      { const hg = gg.createRadialGradient(S(x - FR * 0.45), S(yy - FR * 0.45), 0, S(x - FR * 0.45), S(yy - FR * 0.45), S(FR * 0.7)); hg.addColorStop(0, 'rgba(255,236,170,.35)'); hg.addColorStop(1, 'rgba(255,236,170,0)'); gg.fillStyle = hg; gg.fillRect(S(x - FR), S(yy - FR), S(2 * FR), S(2 * FR)); }
      g.fillStyle = 'rgba(30,20,6,.6)'; for (const [bx, by] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.beginPath(); g.arc(S(x + bx * (FR - 5)), S(yy + by * (FR - 5)), S(2.2), 0, 7); g.fill(); }
    }
    // valve wheel on the first pipe
    const vp = pipes[0]; let vxx = cw * (0.2 + r() * 0.6); for (const pv of pipes.filter(p => !p.h)) if (Math.abs(vxx - pv.at) < 90) vxx = (vxx + 180) % (cw - 60) + 30; const vx = vp.h ? vxx : vp.at, vy = vp.h ? vp.at : ch * (0.2 + r() * 0.6), WR = 30 + r() * 10;
    gg.save(); gg.globalCompositeOperation = 'destination-out'; gg.fillStyle = '#000'; gg.beginPath(); gg.arc(S(vx), S(vy), S(WR + 5), 0, 7); gg.fill(); gg.restore();   // the wheel stands in front of the pipe's shine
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
      gg.save(); gg.globalCompositeOperation = 'destination-out'; gg.fillStyle = '#000'; gg.beginPath(); gg.arc(S(gx), S(gy), S(GR + 3), 0, 7); gg.fill(); gg.restore();
      g.save(); g.translate(S(gx), S(gy));
      if (gp.h) { const st = g.createLinearGradient(-S(5), 0, S(5), 0); brassStops(st, true); g.fillStyle = st; g.fillRect(-S(5), 0, S(10), S(34)); }
      g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = S(9); g.shadowOffsetX = S(4); g.shadowOffsetY = S(6);
      const bz = g.createLinearGradient(-S(GR), -S(GR), S(GR), S(GR)); brassStops(bz, true); g.fillStyle = bz; g.beginPath(); g.arc(0, 0, S(GR), 0, 7); g.fill();
      g.shadowColor = 'transparent';
      const face = g.createRadialGradient(-S(6), -S(8), 0, 0, 0, S(GR - 5)); face.addColorStop(0, '#f7f2e4'); face.addColorStop(1, '#cfc6ae'); g.fillStyle = face; g.beginPath(); g.arc(0, 0, S(GR - 5), 0, 7); g.fill();
      // the bezel stands proud of the dial, so it throws a soft shadow onto the face just inside its upper-left rim
      g.save(); g.beginPath(); g.arc(0, 0, S(GR - 5), 0, 7); g.clip(); g.shadowColor = 'rgba(20,12,0,.7)'; g.shadowBlur = S(3.5); g.shadowOffsetX = S(2.4); g.shadowOffsetY = S(3);
      g.strokeStyle = '#000'; g.lineWidth = S(8); g.beginPath(); g.arc(0, 0, S(GR - 5 + 4), 0, 7); g.stroke(); g.restore();
      g.strokeStyle = '#2a2420'; g.lineWidth = S(1);
      for (let k = 0; k <= 10; k++) { const a = Math.PI * 0.75 + k / 10 * Math.PI * 1.5, r0 = GR - 9, r1 = k % 5 ? GR - 12 : GR - 15; g.beginPath(); g.moveTo(Math.cos(a) * S(r0), Math.sin(a) * S(r0)); g.lineTo(Math.cos(a) * S(r1), Math.sin(a) * S(r1)); g.stroke(); }
      g.strokeStyle = '#a3241a'; g.lineWidth = S(2); g.beginPath(); g.arc(0, 0, S(GR - 10.5), Math.PI * 2.0, Math.PI * 2.25); g.stroke();   // red line
      const na = Math.PI * 0.75 + (0.3 + r() * 0.45) * Math.PI * 1.5; g.strokeStyle = '#111'; g.lineWidth = S(1.8); g.beginPath(); g.moveTo(-Math.cos(na) * S(5), -Math.sin(na) * S(5)); g.lineTo(Math.cos(na) * S(GR - 11), Math.sin(na) * S(GR - 11)); g.stroke();
      g.fillStyle = '#222'; g.beginPath(); g.arc(0, 0, S(2.5), 0, 7); g.fill();
      const gl = g.createLinearGradient(-S(GR), -S(GR), S(GR * 0.2), S(GR * 0.2)); gl.addColorStop(0, 'rgba(255,255,255,.35)'); gl.addColorStop(0.5, 'rgba(255,255,255,0)'); g.fillStyle = gl; g.beginPath(); g.arc(0, 0, S(GR - 5), 0, 7); g.fill();
      g.restore();
    }
    c.glow = glc;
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
    g.drawImage(T.brass(W, H, seed, { tarnishAmt: 0.35, stroke: Math.round(14 * sc), strength: 0.22 }), 0, 0); // the Tavern Table brass (Danny: every flat brass surface)
    const im = g.getImageData(0, 0, W, H), d = im.data, RS = 34, rr = mulberry32(seed + 5);
    // sheen: polished brass mirrors the room, so it shows a few broad soft bright areas along the band (windows, lamps)
    // with soft darker stretches between; brighter toward the top of the band (it faces the light a little)
    const lobes = []; for (let x = -rr() * 300; x < cw + 300; x += 260 + rr() * 320) lobes.push({ x, w: 90 + rr() * 110, a: 0.5 + rr() * 0.5 });
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, top = py, bot = ch - py;
      let k = 0.85;
      if (top < 4) k *= 1 + (1 - top / 4) * 0.45; else if (bot < 5) k *= 1 - (1 - bot / 5) * 0.6;
      const ky = top < ch / 2 ? 9 : ch - 9, kx = (Math.floor(px / RS) + 0.5) * RS, rm = rivet(px - kx, py - ky, 3.4);
      if (rm !== null) k *= rm;
      let sh = 0; for (const L of lobes) sh += L.a * Math.exp(-((px - L.x) * (px - L.x)) / (2 * L.w * L.w));
      sh = Math.min(1, sh) * (0.75 + 0.25 * (1 - py / ch));
      const dark = 0.82 + 0.18 * sh;
      d[i] = d[i] * k * dark + sh * 70; d[i + 1] = d[i + 1] * k * dark + sh * 60; d[i + 2] = d[i + 2] * k * dark + sh * 34;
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
    const cw = W / sc, ch = H / sc, brush = Fbm(Math.max(6, Math.round(cw / 24)), Math.max(40, Math.round(ch / 1.5)), 2, r), oil = Fbm(3, 3, 4, r);
    const sd = (px, py) => sdRound(px, py, 0.5, 0.5, cw - 0.5, ch - 0.5, 8), corners = [[13, 13], [cw - 13, 13], [13, ch - 13], [cw - 13, ch - 13]];
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const e = -sd(px, py), a = clamp01(e * sc + 0.5);
      if (a <= 0) { d[i + 3] = 0; continue; }
      let col = [58, 64, 74].map(q => q * (0.92 + (brush(u, v) - 0.5) * 0.18) * (1 - sstep(0.5, 0.8, oil(u, v)) * 0.18) + pxNoise(X, Y, seed) * 4);
      col = col.map(q => q * (1.08 - 0.16 * (u * 0.4 + v * 0.6)));
      // gentle metal reflectivity: a broad soft band of the room's light across the plate from the top left, then a soft
      // darker dip below it (large soft areas only, no smears); fine brushed hairlines along the plate
      { const t = u * 0.55 + v * 0.45 + (oil(u, v) - 0.5) * 0.05, lobe = Math.exp(-((t - 0.3) * (t - 0.3)) / 0.012), dip = Math.exp(-((t - 0.5) * (t - 0.5)) / 0.02);
        const sx = (X + ((pxNoise(7, Y, seed + 23) + 0.5) * 64 | 0)) / sc, hair = pxNoise(sx / 6 | 0, Y, seed + 22) * 0.75 + pxNoise(sx / 3 | 0, Y, seed + 24) * 0.25;   // short strokes, about 6 px, staggered row to row
        col = col.map((q, k) => q * (1 - dip * 0.1) + lobe * [34, 38, 44][k] + hair * 7); }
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


  // ---------------------------------------------------------------------
  // 7. PAGE DECOR. An inventor's bench: things left lying on the
  //    blueprints in free spots. Each once, on a random page: an open
  //    pocket watch on its chain, brass goggles, a clock key, a coil
  //    spring, drafting dividers, a drafting pencil, a monocle. Loose brass
  //    cogs several times; a screwdriver, a small spanner and tweezers only
  //    about a quarter of the time each. Never over text or buttons.
  // ---------------------------------------------------------------------
  const ITEMS = { watch: { L: 58, T: 34 }, goggles: { L: 62, T: 26 }, clockkey: { L: 34, T: 16 }, spring: { L: 40, T: 12 }, dividers: { L: 64, T: 16 }, pencil: { L: 78, T: 7 }, monocle: { L: 46, T: 24 }, cogs: { L: 34, T: 26 }, screwdriver: { L: 70, T: 10 }, wrench: { L: 58, T: 14 }, tweezers: { L: 50, T: 8 } };
  function strew(g, kind, r) {
    const sc = g.__sc || 1;
    const sh = () => { g.shadowColor = 'rgba(4,12,30,0.55)'; g.shadowOffsetX = 1.4 * sc; g.shadowOffsetY = 1.8 * sc; g.shadowBlur = 2.2 * sc; };
    const nosh = () => { g.shadowColor = 'rgba(0,0,0,0)'; };
    g.lineCap = 'round'; g.lineJoin = 'round';
    const brass = (x, y, rr) => { const q = g.createRadialGradient(x - rr * 0.4, y - rr * 0.4, 0, x, y, rr); q.addColorStop(0, '#fbe4a0'); q.addColorStop(0.45, '#c89a48'); q.addColorStop(1, '#6a4a1c'); return q; };
    const lin = (y0, y1, c0, c1, c2) => { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, c0); q.addColorStop(0.55, c1); q.addColorStop(1, c2); return q; };
    const cog = (x, y, rr, teeth, hole) => {
      g.beginPath();
      for (let k = 0; k < teeth * 4; k++) { const a = k / (teeth * 4) * 6.2832, rad = (k % 4 < 2) ? rr : rr * 0.8; g.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad); }
      g.closePath(); sh(); g.fillStyle = brass(x, y, rr); g.fill(); nosh();
      g.fillStyle = 'rgba(60,40,12,0.35)'; for (let k = 0; k < 4; k++) { const a = k * 1.5708 + 0.4; g.beginPath(); g.arc(x + Math.cos(a) * rr * 0.45, y + Math.sin(a) * rr * 0.45, rr * 0.16, 0, 7); g.fill(); }
      g.fillStyle = '#14223a'; g.beginPath(); g.arc(x, y, hole, 0, 7); g.fill();
    };
    if (kind === 'cogs') {
      const n = 1 + Math.floor(r() * 3);
      for (let q = 0; q < n; q++) { const rr = 4.5 + r() * 4; cog((q - (n - 1) / 2) * 11 + (r() - 0.5) * 3, (r() - 0.5) * 8, rr, Math.round(rr * 1.6), rr * 0.22); }
    } else if (kind === 'watch') {
      // an open pocket watch: brass case, white enamel dial with hour marks, two hands, crown and bow, the chain trailing off
      g.strokeStyle = '#a88440'; g.lineWidth = 1.2; g.setLineDash([1.6, 0.9]); g.beginPath(); g.moveTo(-2, -13); g.bezierCurveTo(4, -18, 16, -4, 28, -8); g.stroke(); g.setLineDash([]);
      sh(); g.fillStyle = brass(-10, 0, 13); g.beginPath(); g.arc(-10, 0, 13, 0, 7); g.fill(); nosh();
      g.fillStyle = '#f4efe2'; g.beginPath(); g.arc(-10, 0, 10.5, 0, 7); g.fill();
      g.strokeStyle = '#2a2a2a'; for (let k = 0; k < 12; k++) { const a = k * 0.5236; g.lineWidth = k % 3 ? 0.4 : 0.8; g.beginPath(); g.moveTo(-10 + Math.cos(a) * 8.4, Math.sin(a) * 8.4); g.lineTo(-10 + Math.cos(a) * 9.8, Math.sin(a) * 9.8); g.stroke(); }
      const hh = r() * 6.28, mm = r() * 6.28; g.lineWidth = 0.9; g.beginPath(); g.moveTo(-10, 0); g.lineTo(-10 + Math.cos(hh) * 5, Math.sin(hh) * 5); g.stroke(); g.lineWidth = 0.6; g.beginPath(); g.moveTo(-10, 0); g.lineTo(-10 + Math.cos(mm) * 8, Math.sin(mm) * 8); g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.ellipse(-14, -4, 4, 2, -0.6, 0, 7); g.fill();
      g.fillStyle = brass(-10, -14.5, 2.4); g.beginPath(); g.arc(-10, -14.5, 2.2, 0, 7); g.fill();
      g.strokeStyle = '#c89a48'; g.lineWidth = 1; g.beginPath(); g.arc(-10, -17, 3, 3.6, 5.8); g.stroke();
    } else if (kind === 'goggles') {
      // brass goggles: two round brass eyecups with dark smoked lenses and a glint, a bridge, and a folded leather strap
      g.strokeStyle = '#5a3a20'; g.lineWidth = 4; g.beginPath(); g.moveTo(-30, 4); g.quadraticCurveTo(-28, -8, -22, -4); g.moveTo(22, -4); g.quadraticCurveTo(28, -8, 30, 4); g.stroke();
      for (const x of [-12, 12]) { sh(); g.fillStyle = brass(x, 0, 10); g.beginPath(); g.arc(x, 0, 10, 0, 7); g.fill(); nosh(); const lg = g.createRadialGradient(x - 2, -2, 0, x, 0, 7.5); lg.addColorStop(0, '#5a7060'); lg.addColorStop(1, '#141c18'); g.fillStyle = lg; g.beginPath(); g.arc(x, 0, 7.5, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.45)'; g.beginPath(); g.ellipse(x - 3, -3, 2.2, 1, -0.6, 0, 7); g.fill(); g.fillStyle = 'rgba(60,40,12,0.6)'; for (let k = 0; k < 8; k++) { const a = k * 0.785; g.beginPath(); g.arc(x + Math.cos(a) * 8.8, Math.sin(a) * 8.8, 0.45, 0, 7); g.fill(); } }
      g.strokeStyle = '#b08a40'; g.lineWidth = 2; g.beginPath(); g.moveTo(-2.5, -1); g.quadraticCurveTo(0, -3, 2.5, -1); g.stroke();
    } else if (kind === 'clockkey') {
      // a clock key: a brass bow with a hole, a round shank and a square socket end
      sh(); g.fillStyle = brass(-9, 0, 7); g.beginPath(); g.moveTo(-15, -6); g.quadraticCurveTo(-4, -8, -4, 0); g.quadraticCurveTo(-4, 8, -15, 6); g.quadraticCurveTo(-17, 0, -15, -6); g.fill();
      g.fillStyle = lin(-1.8, 1.8, '#f4d890', '#c89a48', '#6a4a1c'); g.fillRect(-4.5, -1.8, 18, 3.6); g.fillRect(12, -2.6, 4, 5.2); nosh();
      g.fillStyle = '#14223a'; g.beginPath(); g.arc(-10.5, 0, 1.8, 0, 7); g.fill();
    } else if (kind === 'spring') {
      // a coil spring of steel wire, lying on its side: overlapping loops, lit on the upper turns
      sh(); g.strokeStyle = '#7a8088'; g.lineWidth = 1.1; g.beginPath(); for (let t = 0; t <= 1; t += 0.005) { const a = t * 6.2832 * 7; g.lineTo(-18 + t * 36 + Math.cos(a) * 1.6, Math.sin(a) * 5); } g.stroke(); nosh();
      g.strokeStyle = 'rgba(240,244,250,0.7)'; g.lineWidth = 0.4; for (let k = 0; k < 7; k++) { const x = -18 + (k + 0.75) / 7 * 36; g.beginPath(); g.moveTo(x - 1.2, -4.6); g.lineTo(x + 0.4, -3.4); g.stroke(); }
    } else if (kind === 'dividers') {
      // drafting dividers: two steel legs hinged at a brass head, opened a little, points resting on the paper
      sh(); g.strokeStyle = lin(-1, 1, '#eef2f6', '#a8b0b8', '#5a626a'); g.lineWidth = 1.8;
      g.beginPath(); g.moveTo(-26, 0); g.lineTo(28, -5); g.moveTo(-26, 0); g.lineTo(28, 5); g.stroke(); nosh();
      g.fillStyle = brass(-26, 0, 4); g.beginPath(); g.arc(-26, 0, 4, 0, 7); g.fill(); g.fillStyle = '#6a4a1c'; g.beginPath(); g.arc(-26, 0, 1, 0, 7); g.fill();
    } else if (kind === 'pencil') {
      // a drafting pencil: hexagonal green-black cedar, a sharpened point of bare wood and graphite
      sh(); g.fillStyle = lin(-3, 3, '#3e6a4a', '#24402c', '#101c14'); g.fillRect(-38, -3, 62, 6); nosh();
      g.fillStyle = '#d8b484'; g.beginPath(); g.moveTo(24, -3); g.lineTo(36, -0.5); g.lineTo(36, 0.5); g.lineTo(24, 3); g.fill();
      g.fillStyle = '#2a2a2a'; g.beginPath(); g.moveTo(33, -1); g.lineTo(38, 0); g.lineTo(33, 1); g.fill();
      g.strokeStyle = 'rgba(200,230,200,0.25)'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(-38, -1); g.lineTo(24, -1); g.stroke();
      g.fillStyle = '#c89a48'; g.font = `${4}px serif`; g.fillText('HB', -30, 1.4);
    } else if (kind === 'monocle') {
      // a monocle: a thin brass rim round clear glass (the blueprint shows through, a little magnified and brighter), a silk cord
      g.strokeStyle = '#1a1a1a'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(9, 3); g.bezierCurveTo(14, 12, 20, -6, 23, 6); g.stroke();
      g.fillStyle = 'rgba(200,220,255,0.12)'; g.beginPath(); g.arc(0, 0, 9, 0, 7); g.fill();
      sh(); g.strokeStyle = brass(0, 0, 10); g.lineWidth = 1.6; g.beginPath(); g.arc(0, 0, 9, 0, 7); g.stroke(); nosh();
      g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 0.9; g.beginPath(); g.arc(0, 0, 6.5, 3.6, 4.6); g.stroke();
    } else if (kind === 'screwdriver') {
      // a watchmaker's screwdriver: a knurled brass handle, a swivel cap, a fine steel blade
      sh(); g.fillStyle = lin(-3, 3, '#f4d890', '#c89a48', '#6a4a1c'); g.fillRect(-34, -3, 30, 6); g.fillStyle = lin(-1, 1, '#eef2f6', '#a8b0b8', '#5a626a'); g.fillRect(-4, -1, 38, 2); nosh();
      g.strokeStyle = 'rgba(70,46,14,0.55)'; g.lineWidth = 0.4; for (let x = -32; x < -6; x += 1.4) { g.beginPath(); g.moveTo(x, -3); g.lineTo(x + 1, 3); g.stroke(); }
      g.fillStyle = brass(-35, 0, 3.4); g.beginPath(); g.arc(-35, 0, 3.4, 0, 7); g.fill();
    } else if (kind === 'wrench') {
      // a small spanner: forged steel, open jaw at one end, ring at the other, a little oil sheen
      sh(); g.fillStyle = lin(-2.5, 2.5, '#dfe4ea', '#9aa2aa', '#4e565e');
      g.fillRect(-20, -2.4, 40, 4.8);
      g.beginPath(); g.arc(-22, 0, 6.5, 0, 7); g.fill(); g.beginPath(); g.arc(22, 0, 6.5, 0, 7); g.fill(); nosh();
      g.fillStyle = '#14223a'; g.beginPath(); g.arc(-22, 0, 3.2, 0, 7); g.fill(); g.fillRect(22, -2.8, 8, 5.6);
    } else if (kind === 'tweezers') {
      // fine steel tweezers, the two blades meeting at the tips
      sh(); g.strokeStyle = lin(-1, 1, '#eef2f6', '#a8b0b8', '#5a626a'); g.lineWidth = 1.6;
      g.beginPath(); g.moveTo(-24, -3); g.lineTo(24, -0.3); g.moveTo(-24, 3); g.lineTo(24, 0.3); g.stroke(); nosh();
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
    const IMPL = ['screwdriver', 'wrench', 'tweezers'];   // implements turn up only about a quarter of the time each
    const list = Object.keys(ITEMS).filter(k => k !== 'cogs' && (!IMPL.includes(k) || r() < 0.25));
    for (let k = list.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [list[k], list[j]] = [list[j], list[k]]; }
    const cogCount = 4 + Math.floor(r() * 3);
    for (let k = 0; k < cogCount; k++) list.splice(Math.floor(r() * (list.length + 1)), 0, 'cogs');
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
  global.TFSteam = { copperWall, brassBand, blueprint, ivoryKey, steelPlate, bulb, strew, dressPages, ITEMS };
})(window);
