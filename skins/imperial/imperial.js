/* Teller's Forge skin textures: "Georgian Study" (18th century; first drawn for Mireth's Empire).
 * Danny: think 1700s English, with some Roman touches. So: a Georgian study.
 * The Georgians themselves borrowed from Rome, which gives the touches:
 * a mahogany writing desk, laid paper with deckled edges, a Portland stone
 * frieze cut with Roman capitals, Wedgwood-style jasper buttons with a white
 * classical bead border, and a green morocco leather writing inlay tooled
 * in gold for the hero card.
 * Uses the shared helpers in ../lib/textures.js. See SOURCES.md.
 * Every painter takes real screen pixels (W, H) plus opt.scale
 * (devicePixelRatio), so fine detail stays one screen pixel in size, and
 * anything that would show a repeat is painted at its own size.
 */
(function (global) {
  'use strict';
  const T = global.TFTex;
  const { mulberry32, Fbm, Cells } = T;
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const sstep = (e0, e1, x) => { const t = clamp01((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  // a proper integer hash per screen pixel (mixes the bits, so no blocky pattern), -0.5..0.5
  const pxNoise = (X, Y, s) => { let n = Math.imul(X, 0x27d4eb2d) ^ Math.imul(Y + 0x9e37, 0x165667b1) ^ s; n ^= n >>> 15; n = Math.imul(n, 0x85ebca6b); n ^= n >>> 13; n = Math.imul(n, 0xc2b2ae35); n ^= n >>> 16; return (n >>> 0) / 4294967296 - 0.5; };
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  // =====================================================================
  // 1. MAHOGANY WRITING DESK (whole screen)
  //    The shared plank table (lodev wood rings, all of Danny's wood rules)
  //    in Cuban mahogany's deep red-brown, close grain, no nails. French
  //    polish sheen is laid on in CSS.
  // =====================================================================
  function mahogany(W, H, seed, opt) {
    return T.oakTable(W, H, seed, Object.assign({ light: [132, 54, 30], dark: [46, 16, 9], ringDepth: 0.3, fibre: 0.38, size: 0.8 }, opt || {}));
  }

  // =====================================================================
  // 2. PORTLAND STONE FRIEZE (header, painted at its own size)
  //    The pale limestone of Georgian London. It is oolitic: made of tiny
  //    round grains, with scattered bits of fossil shell. Painted as a soft
  //    cream-grey tone (fBm), a one-pixel grain, small cells read as ooids,
  //    and a few brighter shell flecks; a lit fillet and a shadowed groove
  //    along the top and bottom mouldings. Lettering is cut in CSS.
  // =====================================================================
  function portland(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, base: '#d9d3c4', dark: '#b4ab98' }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc;
    const tone = Fbm(Math.max(3, Math.round(cw / 200)), 2, 5, r), ooid = Cells(Math.max(8, Math.round(cw / 1.6)), Math.max(4, Math.round(ch / 1.6)), 1, r);
    const B = hex(opt.base), D = hex(opt.dark);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      let col = mix(B, D, clamp01((tone(u, v) - 0.35) * 1.3));
      const q = ooid(u, v);
      let k = 1 + (0.25 - q.f1) * 0.08 + pxNoise(X, Y, seed) * 0.05;
      if (q.id > 0.985) k += 0.1 * (1 - sstep(0.2, 0.5, q.f1));     // a shell fleck
      const e = Math.min(py, ch - py);
      if (e < 2) k *= py < ch / 2 ? 1.1 : 0.72; else if (e < 4) k *= 0.84;
      d[i] = col[0] * k; d[i + 1] = col[1] * k; d[i + 2] = col[2] * k; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // =====================================================================
  // 3. LAID PAPER (painted at each sheet's own size)
  //    Hand-made rag paper of the 1700s: the mould's wires leave close
  //    "laid lines" across and wider-spaced "chain lines" down, seen as
  //    faint bands in the sheet. Soft fBm tone, age foxing, a one-pixel
  //    tooth. No printed ruling. The deckled edge is a clip-path.
  // =====================================================================
  function laidPaper(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, paper: '#ece2c8', chain: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc;
    const tone = Fbm(3, 3, 4, r), fox = Fbm(8, 8, 3, r), edge = Fbm(6, 6, 3, r);
    const P = hex(opt.paper), chainGap = lerp(88, 104, r()), chain0 = r() * chainGap;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const laid = Math.sin(py * Math.PI * 2 / 3.2) * 0.005;
      const cd = (((px - chain0) % chainGap) + chainGap) % chainGap, chain = (1 - sstep(0.5, 2.5, Math.min(cd, chainGap - cd))) * 0.012 * opt.chain;
      const k = 1 + (tone(u, v) - 0.5) * 0.1 + pxNoise(X, Y, seed) * 0.045 + laid - chain;
      const fx = sstep(0.62, 0.8, fox(u, v)) * 0.14;
      const rim = (1 - sstep(0, 14, Math.min(px, py, cw - px, ch - py))) * (0.06 + edge(u, v) * 0.06); // edges a touch darker with age
      d[i] = P[0] * (k - rim) - fx * 30; d[i + 1] = P[1] * (k - rim * 1.2) - fx * 48; d[i + 2] = P[2] * (k - rim * 1.6) - fx * 75; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }
  // a deckled edge: the soft, uneven edge of a hand-made sheet (small, frequent, shallow bites)
  function deckle(seed) {
    const r = mulberry32(seed), pts = [], nH = 90, nV = 70, bite = () => (r() * 1.6 + (r() < 0.15 ? r() * 1.4 : 0)).toFixed(1);
    for (let i = 0; i <= nH; i++) pts.push(`${(i / nH * 100).toFixed(2)}% ${bite()}px`);
    for (let i = 1; i <= nV; i++) pts.push(`calc(100% - ${bite()}px) ${(i / nV * 100).toFixed(2)}%`);
    for (let i = nH - 1; i >= 0; i--) pts.push(`${(i / nH * 100).toFixed(2)}% calc(100% - ${bite()}px)`);
    for (let i = nV - 1; i >= 1; i--) pts.push(`${bite()}px ${(i / nV * 100).toFixed(2)}%`);
    return `polygon(${pts.join(',')})`;
  }

  // =====================================================================
  // 4. JASPER BUTTON (each button, painted at its own size)
  //    Unglazed coloured stoneware, as Wedgwood made from the 1770s: a
  //    matte, fine, even body (one-pixel grain, very soft tone) in pale
  //    blue, with a border of small white relief beads all round, each bead
  //    lit from the top left (Book of Shaders "Shapes": one circle per tile).
  //    The lettering is white relief, set in CSS.
  // =====================================================================
  function jasper(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, body: '#7d97b8', relief: '#f4f1ea', bead: 4.2 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc, tone = Fbm(3, 2, 3, r), Bd = hex(opt.body);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, u = X / W, v = Y / H;
      const k = 1 + (tone(u, v) - 0.5) * 0.05 + pxNoise(X, Y, seed) * 0.05;
      d[i] = Bd[0] * k; d[i + 1] = Bd[1] * k; d[i + 2] = Bd[2] * k; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    g.save(); g.scale(sc, sc);
    const R = opt.bead / 2, m = 4.5;
    const beads = [];
    const nx = Math.max(2, Math.round((cw - 2 * m) / opt.bead)), ny = Math.max(1, Math.round((ch - 2 * m) / opt.bead));
    for (let k = 0; k <= nx; k++) { const x = m + k * (cw - 2 * m) / nx; beads.push([x, m], [x, ch - m]); }
    for (let k = 1; k < ny; k++) { const y = m + k * (ch - 2 * m) / ny; beads.push([m, y], [cw - m, y]); }
    for (const [x, y] of beads) {
      g.fillStyle = 'rgba(30,45,70,.35)'; g.beginPath(); g.arc(x + 0.4, y + 0.6, R * 0.85, 0, 7); g.fill();
      const bg = g.createRadialGradient(x - R * 0.35, y - R * 0.35, 0.1, x, y, R * 0.85);
      bg.addColorStop(0, '#ffffff'); bg.addColorStop(0.7, opt.relief); bg.addColorStop(1, '#cfd3d8');
      g.fillStyle = bg; g.beginPath(); g.arc(x, y, R * 0.8, 0, 7); g.fill();
    }
    // small white relief flourishes (Wedgwood's classical sprigs) in the free
    // space at each end, never under the lettering: opt.textW is the text width
    const free = opt.textW == null ? 0 : (cw - opt.textW) / 2 - m - R - 3;
    if (free >= 7) {
      const relief = (x, y, rx, ry, a) => {
        g.fillStyle = 'rgba(30,45,70,.3)'; g.beginPath(); g.ellipse(x + 0.35, y + 0.5, rx, ry, a, 0, 7); g.fill();
        const lg = g.createLinearGradient(x - rx, y - rx, x + rx, y + rx);
        lg.addColorStop(0, '#ffffff'); lg.addColorStop(0.6, opt.relief); lg.addColorStop(1, '#c9ced5');
        g.fillStyle = lg; g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, 7); g.fill();
      };
      const cy = ch / 2, rr = Math.min(3.6, (ch - 2 * m) / 2 - 4);
      for (const side of [-1, 1]) {
        const x0 = side < 0 ? m + R + 2 : cw - m - R - 2;       // outer edge of the free space
        const rx = x0 - side * (rr + 1);                          // rosette next to the bead border
        for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; relief(rx + Math.cos(a) * rr * 0.55, cy + Math.sin(a) * rr * 0.55, rr * 0.45, rr * 0.25, a); }
        relief(rx, cy, rr * 0.3, rr * 0.3, 0);
        if (free >= 22) {                                         // a short laurel sprig reaching toward the text
          const sx = rx - side * (rr + 1.5), len = Math.min(free - (2 * rr + 2.5) - 6, 13);
          g.strokeStyle = '#eef0f2'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(sx, cy); g.lineTo(sx - side * len, cy); g.stroke();
          for (let t = 0.25; t <= 0.8; t += 0.5) {
            const lx = sx - side * len * t;
            relief(lx - side * 1.1, cy - 1.5, 2.3, 0.9, side * 0.55); relief(lx - side * 1.1, cy + 1.5, 2.3, 0.9, -side * 0.55);
          }
        }
      }
    }
    g.restore();
    return c;
  }

  // =====================================================================
  // 5. TOOLED MOROCCO WRITING INLAY (hero card, painted at its own size)
  //    The shared leather (Worley cells, Maya Leather node) in a deep green,
  //    painted for this panel's size so nothing repeats, with a gold-tooled
  //    double fillet round the edge and a small dot at each corner, as a
  //    bookbinder or desk-maker would tool it.
  // =====================================================================
  function morocco(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, base: '#21402f', crease: '#0b1a12', gold: '#c7a04c' }, opt || {});
    const sc = opt.scale, S = Math.max(W, H);
    const lt = T.leather(S, seed, Object.assign({ base: opt.base, crease: opt.crease, cells: Math.max(20, Math.round(S / sc / 9)), emboss: 0.245, saturation: 0.85, brightness: 1.1, feather: 1 }, opt.leather || {}));
    const c = canvas(W, H), g = c.getContext('2d');
    g.drawImage(lt, 0, 0);
    g.save(); g.scale(sc, sc);
    const cw = W / sc, ch = H / sc;
    g.strokeStyle = opt.gold; g.globalAlpha = 0.9;
    g.lineWidth = 1.2; g.strokeRect(8, 8, cw - 16, ch - 16);
    g.lineWidth = 0.7; g.strokeRect(11.5, 11.5, cw - 23, ch - 23);
    g.fillStyle = opt.gold; for (const [x, y] of [[8, 8], [cw - 8, 8], [8, ch - 8], [cw - 8, ch - 8]]) { g.beginPath(); g.arc(x, y, 2, 0, 7); g.fill(); }
    g.restore();
    return c;
  }

  // =====================================================================
  // 6. RED MOROCCO SPINE LABEL (each button, painted at its own size)
  //    The small leather title labels pasted on Georgian book spines: the
  //    shared leather (Worley cells) in red, fine grain, soft emboss, with
  //    pared edges a touch darker, a gold double fillet inset, and a small
  //    gold dot at each end clear of the lettering (opt.textW). The
  //    lettering is gold leaf, set in CSS.
  // =====================================================================
  function spineLabel(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, base: '#7c2219', crease: '#2a0805', gold: '#c9a24e', blind: false }, opt || {});
    const sc = opt.scale, S = Math.max(W, H), cw = W / sc, ch = H / sc;
    const lt = T.leather(S, seed, Object.assign({ base: opt.base, crease: opt.crease, cells: Math.max(12, Math.round(S / sc / 3.2)), emboss: 0.2, saturation: 0.9, brightness: 1.1, feather: 1 }, opt.leather || {}));
    const c = canvas(W, H), g = c.getContext('2d');
    g.drawImage(lt, 0, 0);
    g.save(); g.scale(sc, sc);
    // pared edges: the leather thins and darkens toward its edge
    const e = 3.5;
    for (const [x, y, w, h, gx0, gy0, gx1, gy1] of [[0, 0, cw, e, 0, 0, 0, e], [0, ch - e, cw, e, 0, ch, 0, ch - e], [0, 0, e, ch, 0, 0, e, 0], [cw - e, 0, e, ch, cw, 0, cw - e, 0]]) {
      const lg = g.createLinearGradient(gx0, gy0, gx1, gy1); lg.addColorStop(0, 'rgba(20,3,1,.45)'); lg.addColorStop(1, 'rgba(20,3,1,0)');
      g.fillStyle = lg; g.fillRect(x, y, w, h);
    }
    // gold tooling: a light upper edge and dark lower edge make it read as pressed in
    const fillet = (x, y, w, h, lw) => {
      g.lineWidth = lw;
      g.strokeStyle = 'rgba(25,4,1,.6)'; g.strokeRect(x - 0.4, y - 0.5, w, h);   // pressed in: shadow on the upper-left rim
      g.strokeStyle = 'rgba(255,215,185,.22)'; g.strokeRect(x + 0.4, y + 0.5, w, h); // lit lower-right rim
      g.strokeStyle = opt.blind ? 'rgba(25,10,4,.32)' : opt.gold; g.strokeRect(x, y, w, h); // blind tooling: the pressed line is just darker leather
    };
    const small = ch < 36 || cw < 44;
    fillet(3.5, 3.5, cw - 7, ch - 7, 0.9);
    if (!small && !opt.blind) fillet(5.8, 5.8, cw - 11.6, ch - 11.6, 0.5);
    const free = opt.textW == null ? 0 : (cw - opt.textW) / 2 - 7;
    if (free >= 9 && !opt.blind) for (const x of [7 + free * 0.45, cw - 7 - free * 0.45]) {
      g.fillStyle = 'rgba(30,5,2,.5)'; g.beginPath(); g.arc(x + 0.3, ch / 2 + 0.5, 1.3, 0, 7); g.fill();
      g.fillStyle = opt.gold; g.beginPath(); g.arc(x, ch / 2, 1.3, 0, 7); g.fill();
    }
    g.restore();
    return c;
  }

  // =====================================================================
  // 7. WAX SEAL and SEAL STAIN (status marks, each painted at its own size)
  //    On: a blob of red sealing wax, its edge spread unevenly (a wobbly
  //    outline from a few random lobes), glossy, with a pressed matrix in
  //    the middle: a sunk disc with a raised ring and centre boss, lit from
  //    the top left. Off: where a seal had been: a faint grease stain in the
  //    same uneven outline, darker at its edge where the wax pooled, a ghost
  //    of the pressed ring, and a few red crumbs left behind.
  // =====================================================================
  function sealOutline(r, R, cx, cy) {
    const lobes = [], n = 5; for (let k = 0; k < n; k++) lobes.push([2 + (k % 4), r() * 6.283, 0.03 + r() * 0.07]);
    const pts = [];
    for (let i = 0; i < 64; i++) {
      const a = i / 64 * 6.283; let k = 1; for (const [f, p, amp] of lobes) k += amp * Math.sin(a * f + p);
      k += (r() - 0.5) * 0.05;
      k = Math.min(k, 1.18);                                       // never past the canvas
      pts.push([cx + Math.cos(a) * R * k, cy + Math.sin(a) * R * k]);
    }
    return pts;
  }
  function path(g, pts) { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); }
  // a silk ribbon tail from under the seal, with a V-cut end and a soft fold shade
  function ribbonTail(g, x0, y0, x1, y1, w, col, r) {
    const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, nx = -uy * w / 2, ny = ux * w / 2, v = w * 0.55;
    g.beginPath(); g.moveTo(x0 + nx, y0 + ny); g.lineTo(x1 + nx, y1 + ny); g.lineTo(x1 - ux * v, y1 - uy * v); g.lineTo(x1 - nx, y1 - ny); g.lineTo(x0 - nx, y0 - ny); g.closePath();
    g.save(); g.shadowColor = 'rgba(30,15,5,.45)'; g.shadowOffsetY = 0.7; g.shadowBlur = 1; g.fillStyle = col; g.fill(); g.restore();
    const sh = g.createLinearGradient(x0 + nx, y0 + ny, x0 - nx, y0 - ny);   // across the ribbon: silk catches light in the middle
    sh.addColorStop(0, 'rgba(0,0,0,.28)'); sh.addColorStop(0.45, 'rgba(255,255,255,.16)'); sh.addColorStop(1, 'rgba(0,0,0,.22)');
    g.fillStyle = sh; g.fill();
    const t = 0.45 + r() * 0.2, fx = x0 + dx * t, fy = y0 + dy * t;          // a fold across it
    g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(fx + nx, fy + ny); g.lineTo(fx - nx * 0.8 + ux, fy - ny * 0.8 + uy); g.stroke();
  }
  function waxSeal(w, h, seed, opt) {
    opt = Object.assign({ scale: 1, on: true, wax: '#9a1f16', ribbon: '#2c4a3a' }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(Math.round(w * sc), Math.round(h * sc)), g = c.getContext('2d');
    g.scale(sc, sc);
    const R = Math.min(w, h * 0.8) * 0.33, cx = w / 2, cy = R * 1.2 + 0.5, pts = sealOutline(r, R, cx, cy);
    if (opt.on) {
      ribbonTail(g, cx - 1, cy, cx - R * 0.95, h - 1, R * 0.5, opt.ribbon, r);
      ribbonTail(g, cx + 1, cy, cx + R * 0.75, h - 0.5, R * 0.5, opt.ribbon, r);
      g.save(); g.shadowColor = 'rgba(30,8,2,.5)'; g.shadowOffsetX = 0.4 * sc; g.shadowOffsetY = 0.8 * sc; g.shadowBlur = 1 * sc;
      path(g, pts); g.fillStyle = opt.wax; g.fill(); g.restore();
      const body = g.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R * 1.05);
      body.addColorStop(0, '#c8392a'); body.addColorStop(0.55, opt.wax); body.addColorStop(1, '#5a0c08');
      path(g, pts); g.fillStyle = body; g.fill();
      const m = R * 0.62;                                          // the pressed matrix: a sunk disc
      const sunk = g.createLinearGradient(cx - m, cy - m, cx + m, cy + m);
      sunk.addColorStop(0, '#5e0e09'); sunk.addColorStop(1, '#b52a1e');
      g.beginPath(); g.arc(cx, cy, m, 0, 7); g.fillStyle = sunk; g.fill();
      g.beginPath(); g.arc(cx, cy, m * 0.82, 0, 7); g.fillStyle = '#8a1a12'; g.fill();
      g.lineWidth = Math.max(0.6, m * 0.16);                       // raised ring, lit top-left
      g.strokeStyle = 'rgba(45,6,3,.7)'; g.beginPath(); g.arc(cx + 0.3, cy + 0.4, m * 0.55, 0, 7); g.stroke();
      g.strokeStyle = '#c23a2b'; g.beginPath(); g.arc(cx, cy, m * 0.55, 0, 7); g.stroke();
      const gl = g.createRadialGradient(cx - R * 0.5, cy - R * 0.55, 0, cx - R * 0.5, cy - R * 0.55, R * 0.45);
      gl.addColorStop(0, 'rgba(255,225,215,.55)'); gl.addColorStop(1, 'rgba(255,225,215,0)');
      path(g, pts); g.fillStyle = gl; g.fill();                   // gloss
    } else {
      const st = g.createRadialGradient(cx, cy, R * 0.2, cx, cy, R * 1.02);
      st.addColorStop(0, 'rgba(120,45,25,.07)'); st.addColorStop(0.8, 'rgba(120,45,25,.13)'); st.addColorStop(1, 'rgba(105,35,18,.3)');
      path(g, pts); g.fillStyle = st; g.fill();
      g.lineWidth = 0.5; g.strokeStyle = 'rgba(105,35,18,.14)'; path(g, pts); g.stroke();
      g.lineWidth = 0.7; g.strokeStyle = 'rgba(110,40,22,.08)'; g.beginPath(); g.arc(cx, cy, R * 0.62, 0.4 + r(), 4.6 + r()); g.stroke();
      for (let k = 0; k < 4; k++) {                                  // crumbs of wax left behind
        const a = r() * 6.283, d = R * (0.55 + r() * 0.45);
        g.fillStyle = `rgba(150,30,20,${0.45 + r() * 0.35})`; g.beginPath(); g.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 0.35 + r() * 0.45, 0, 7); g.fill();
      }
    }
    return c;
  }

  global.TFImp = { mahogany, portland, laidPaper, deckle, jasper, morocco, spineLabel, waxSeal };
})(window);
