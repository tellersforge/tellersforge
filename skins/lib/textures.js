/* Teller's Forge skin textures: "Tavern Table" (fantasy era).
 * Every texture is painted in code at load time. No picture files.
 *
 * Sources this file follows (see SOURCES.md for what came from where):
 *  - Value noise + turbulence, marble and wood-ring formulas:
 *      Lode Vandevenne, "Texture Generation using Random Noise", https://lodev.org/cgtutor/randomnoise.html
 *  - Fractal sums of noise (fBm): Inigo Quilez, "fBm", https://iquilezles.org/articles/fbm
 *  - Domain warping (bending the noise with more noise): Inigo Quilez, https://iquilezles.org/articles/warp
 *  - Cellular (Worley / Voronoi) noise, F1 and F2: The Book of Shaders ch. 12, https://thebookofshaders.com/12/
 *      and S. Worley, "A Cellular Texture Basis Function" (SIGGRAPH 1996)
 *  - Leather as cells + creases (cell size, randomness, spottyness, creases):
 *      Autodesk Maya "Leather" texture node, https://download.autodesk.com/us/maya/2011help/files/Shading_Nodes_Leather.htm
 *  - Parchment mottles, grain, torn edges: Danny's own parchment.js recipe (project thread, 2026-12-05)
 */
(function (global) {
  'use strict';

  // ---------- Seeded random numbers ----------
  // mulberry32: a tiny generator. Same seed in, same numbers out, every time.
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = t => t * t * (3 - 2 * t);
  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const hash = (n) => { n = (n ^ 61) ^ (n >>> 16); n = Math.imul(n, 9); n ^= n >>> 4; n = Math.imul(n, 0x27d4eb2d); n ^= n >>> 15; return (n >>> 0) / 4294967296; };
  const sstep = (e0, e1, x) => { const t = clamp01((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };
  const logUniform = (r, lo, hi) => Math.exp(lerp(Math.log(lo), Math.log(hi), r()));

  // ---------- Value noise on a wrapping grid (lodev "smoothNoise") ----------
  // A grid of random numbers, cx wide and cy tall, that wraps at the edges so
  // the finished picture tiles with no seam. Unequal cx and cy give streaks.
  function Grid(cx, cy, rand) {
    const v = new Float32Array(cx * cy);
    for (let i = 0; i < v.length; i++) v[i] = rand();
    return function (u, w) { // u, w in 0..1 (wrap)
      let x = u * cx, y = w * cy;
      x -= Math.floor(x / cx) * cx; y -= Math.floor(y / cy) * cy;
      const x0 = x | 0, y0 = y | 0, x1 = (x0 + 1) % cx, y1 = (y0 + 1) % cy;
      const fx = smooth(x - x0), fy = smooth(y - y0);
      const a = v[y0 * cx + x0], b = v[y0 * cx + x1], c = v[y1 * cx + x0], d = v[y1 * cx + x1];
      return lerp(lerp(a, b, fx), lerp(c, d, fx), fy);
    };
  }
  // fBm (Quilez): add octaves, each twice as fine and half as strong. Result 0..1.
  function Fbm(cx, cy, octaves, rand, gain) {
    gain = gain || 0.5;
    const gs = [];
    for (let o = 0; o < octaves; o++) gs.push(Grid(cx << o, cy << o, rand));
    let norm = 0; for (let o = 0, a = 1; o < octaves; o++, a *= gain) norm += a;
    return function (u, w) {
      let s = 0, a = 1;
      for (let o = 0; o < octaves; o++, a *= gain) s += gs[o](u, w) * a;
      return s / norm;
    };
  }

  // ---------- Cellular noise (Worley / Book of Shaders ch. 12) ----------
  // One jittered point per grid cell, wrapping. Returns F1 (distance to the
  // nearest point) and F2 (second nearest), in cell units.
  function Cells(nx, ny, randomness, rand) {
    const px = new Float32Array(nx * ny), py = new Float32Array(nx * ny), id = new Float32Array(nx * ny);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i;
      px[k] = 0.5 + (rand() - 0.5) * randomness;
      py[k] = 0.5 + (rand() - 0.5) * randomness;
      id[k] = rand();
    }
    const out = { f1: 0, f2: 0, id: 0 };
    return function (u, w) {
      const x = u * nx, y = w * ny, ix = Math.floor(x), iy = Math.floor(y);
      let f1 = 9, f2 = 9, best = 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        const cx = ix + di, cy = iy + dj;
        const k = (((cy % ny) + ny) % ny) * nx + (((cx % nx) + nx) % nx);
        const dx = cx + px[k] - x, dy = cy + py[k] - y;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d < f1) { f2 = f1; f1 = d; best = id[k]; } else if (d < f2) f2 = d;
      }
      out.f1 = f1; out.f2 = f2; out.id = best; return out;
    };
  }

  const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

  // Height map -> lit colour. Light comes from the top left, like a lamp.
  function shade(h, w, ht, k, x, y) {
    const xl = (x - 1 + w) % w, xr = (x + 1) % w, yu = (y - 1 + ht) % ht, yd = (y + 1) % ht;
    const dx = h[y * w + xr] - h[y * w + xl], dy = h[yd * w + x] - h[yu * w + x];
    return 1 + k * (dx + dy); // slopes facing up-left catch the light
  }

  // =====================================================================
  // 1. PARCHMENT (port of the parchment.js recipe)
  // =====================================================================
  function parchmentSheet(size, seed) {
    const r = mulberry32(seed), c = canvas(size, size), g = c.getContext('2d');
    const S = size / 1280; // recipe numbers are for a 1280 px sheet
    g.fillStyle = '#e7d9b4'; g.fillRect(0, 0, size, size);
    function blob(x, y, rad, dark, op) {
      const ang = r() * Math.PI, sq = lerp(0.45, 1.35, r()), mid = lerp(0.55, 0.85, r());
      const col = dark ? '150,128,92' : '248,238,210';
      for (const ox of [-size, 0, size]) for (const oy of [-size, 0, size]) {
        const X = x + ox, Y = y + oy; // seamless wrap: copies that reach the sheet
        if (X + rad < 0 || X - rad > size || Y + rad < 0 || Y - rad > size) continue;
        g.save(); g.translate(X, Y); g.rotate(ang); g.scale(1, sq);
        const gr = g.createRadialGradient(0, 0, 0, 0, 0, rad);
        gr.addColorStop(0, `rgba(${col},${op})`);
        gr.addColorStop(mid, `rgba(${col},${op * 0.6})`);
        gr.addColorStop(1, `rgba(${col},0)`);
        g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rad, 0, 7); g.fill(); g.restore();
      }
    }
    const clusters = 26 + (r() * 14 | 0);
    for (let i = 0; i < clusters; i++) {
      const cx = r() * size, cy = r() * size, spread = lerp(40, 340, r()) * S, n = 8 + (r() * 50 | 0), dark = r() < 0.5;
      for (let j = 0; j < n; j++) {
        const d = spread * Math.pow(r(), 0.7), a = r() * 6.283;
        blob(cx + Math.cos(a) * d, cy + Math.sin(a) * d, logUniform(r, 7, 230) * S, r() < 0.8 ? dark : !dark, lerp(0.02, 0.08, r()));
      }
    }
    for (let i = 0; i < 220; i++) blob(r() * size, r() * size, logUniform(r, 5, 160) * S, r() < 0.5, lerp(0.015, 0.065, r()));
    return c;
  }
  function grain(size, seed, strength) {
    const r = mulberry32(seed), c = canvas(size, size), g = c.getContext('2d'), im = g.createImageData(size, size), d = im.data;
    for (let i = 0; i < d.length; i += 4) {
      const v = r() < 0.5 ? 60 : 255; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = r() * (strength || 26);
    }
    g.putImageData(im, 0, 0); return c;
  }
  // Torn edge as a CSS clip-path. Bites are in pixels, spacing in percent.
  function tornEdge(seed, big) {
    const r = mulberry32(seed), nH = big ? 70 : 38, nV = big ? 60 : 22, pts = [];
    const bite = () => r() < 0.06 ? lerp(3, 7, r()) : r() * 2.4;
    for (let i = 0; i <= nH; i++) pts.push(`${(i / nH * 100).toFixed(2)}% ${bite().toFixed(1)}px`);
    for (let i = 1; i <= nV; i++) pts.push(`calc(100% - ${bite().toFixed(1)}px) ${(i / nV * 100).toFixed(2)}%`);
    for (let i = nH - 1; i >= 0; i--) pts.push(`${(i / nH * 100).toFixed(2)}% calc(100% - ${bite().toFixed(1)}px)`);
    for (let i = nV - 1; i >= 1; i--) pts.push(`${bite().toFixed(1)}px ${(i / nV * 100).toFixed(2)}%`);
    return `polygon(${pts.join(',')})`;
  }

  // =====================================================================
  // 2. OAK PLANK TABLE
  //    Plain-sawn "cathedral" figure = lodev's wood rings seen from the side:
  //    ring distance with x squeezed ~25x, bent by turbulence. Long fibres =
  //    value noise stretched along the board. Knots push the rings aside.
  // =====================================================================
  function oakTable(W, H, seed, opt) {
    opt = Object.assign({ light: [74, 46, 25], dark: [26, 14, 6], ringDepth: 0.5, fibre: 0.55 }, opt || {});
    // W, H are real screen pixels; all sizes below are in page (CSS) pixels.
    // opt.scale = screen pixels per page pixel (devicePixelRatio), so the
    // wood is painted at full screen resolution and never stretched.
    // opt.size shrinks (or grows) the whole wood on screen: boards, grain, gaps, nails
    const sc = (opt.scale || 1) * (opt.size || 1), PW = W, PH = H;
    const r = mulberry32(seed), c = canvas(PW, PH), g = c.getContext('2d'), im = g.createImageData(PW, PH), d = im.data;
    W = PW / sc; H = PH / sc;
    // rows of planks
    const rows = []; let y = -r() * 120;
    if (opt.oneBoard) rows.push({ top: -1, h: H + 2 });                    // one solid board filling the canvas (a signboard)
    else while (y < H) { const h = lerp(150, 240, r()); rows.push({ top: y, h }); y += h; }
    for (const row of rows) {
      row.boards = []; let x = opt.oneBoard ? -2 : -r() * 900;
      if (opt.oneBoard) { row.boards.push(mkBoard(x, W + 4, row)); continue; }
      while (x < W) { const L = lerp(700, 2300, r()); row.boards.push(mkBoard(x, L, row)); x += L; }
    }
    function mkBoard(x0, L, row) {
      const rr = mulberry32((r() * 1e9) | 0);
      const b = {
        x0, x1: x0 + L, hue: lerp(0.85, 1.15, rr()), // colour shift per board
        cx: x0 + lerp(0.2, 0.8, rr()) * L, cy: row.h * lerp(0.35, 1.3, rr()) * (rr() < 0.5 ? -1 : 1) + row.h / 2,
        squeeze: lerp(9, 16, rr()), spacing: lerp(6, 11, rr()),
        bend: Fbm(3, 1, 3, rr), turb: Fbm(6, 2, 4, rr),
        // fibre sizes are set in SCREEN pixels: the finest fibre is about 1 screen
        // pixels across, never thinner, or the lines beat against the pixel grid (moire)
        fib: Grid(6, Math.max(8, Math.min(70, Math.round(row.h * sc / 2))), rr), fib2: Grid(30, Math.max(16, Math.min(300, Math.round(row.h * sc / 0.9))), rr),
        tarS: opt.pitch ? Fbm(10, 3, 4, rr) : null, tarD: opt.pitch ? Cells(14, 3, 1, rr) : null,
        crack: opt.cracks ? Grid(3, 26, rr) : null, crackMask: opt.cracks ? Fbm(4, 2, 3, rr) : null,
        knots: []
      };
      if (rr() < 0.6) b.knots.push({ x: x0 + lerp(0.15, 0.85, rr()) * L, y: row.h * lerp(0.25, 0.75, rr()), R: lerp(5, 11, rr()) });
      if (b.knots.length && rr() < 0.3) b.knots.push({ x: x0 + lerp(0.15, 0.85, rr()) * L, y: row.h * lerp(0.25, 0.75, rr()), R: lerp(4, 8, rr()) });
      // the cathedral arches' tip lines up with the knot, side to side, so the
      // grain's "eye" and the knot sit at the same spot along the board
      if (b.knots.length) b.cx = b.knots[0].x;
      // each long edge has its own shape: cut straight, or warped on its own.
      // Edges only bend inward, so two neighbours never mirror each other and
      // the gap between them changes width along the board
      for (const side of ['eT', 'eB']) {
        const warped = rr() < 0.55;
        b[side] = { w: Grid(lerp(2, 6, rr()) | 0 || 2, 1, rr), amp: warped ? lerp(1.2, 3.5, rr()) : lerp(0, 0.4, rr()), tilt: (rr() - 0.5) * (warped ? 2.4 : 1.2) };
      }
      // frayed edges (opt.fray): adapted from Substance Designer's edge damage
      // (Adobe "Create edge damage"): take the distance to the board's edge and
      // subtract a noise; Slope Blur / directional warp stretches the damage, here
      // along the grain, so the bites are long thin splinters, not round chips.
      // Each long edge and each end gets its own noise
      if (opt.fray) b.fr = { T: new Map(), B: new Map(), L: Grid(1, Math.max(4, Math.round(row.h / 9)), rr), R: Grid(1, Math.max(4, Math.round(row.h / 9)), rr), seed: (rr() * 1e6) | 0, wear: Grid(Math.max(3, Math.round(L / 120)), 1, rr) };
      return b;
    }
    const L = opt.light, D = opt.dark;
    const GAP = [13, 6, 2];
    // opt.pitch: ship deck seams caulked with oakum (opt.gap = half width in page px)
    // The seam is packed with oakum: hemp fibre soaked in tar, twisted into a
    // strand and driven in. It shows as a near-black glossy filling, the twist
    // and fibres faint under the tar, sunk a little below the boards
    // (shadowed next to each board edge), with small hard gloss on each twist.
    const GW = opt.gap || 1.25, OAK = [30, 22, 15], TARHI = [150, 135, 112], hseed = (seed * 2654435761) | 0;
    const fibre = (a, b) => { let n = Math.imul(a, 0x27d4eb2d) ^ Math.imul(b + 0x9e37, 0x165667b1) ^ hseed; n ^= n >>> 15; n = Math.imul(n, 0x85ebca6b); n ^= n >>> 13; return (n >>> 0) / 4294967296 - 0.5; };
    const seamCol = (e, along, across, side) => {
      const t = clamp01(e / GW);                                   // 0 = middle of the seam, 1 = board edge
      const tw = ((along + side * t * GW * 0.9) / (GW * 1.6) + 8) % 1;  // twist of the strand: one slant across the whole seam, about one seam width per turn
      // soaked in tar: nearly black, the twist and fibres only faintly showing,
      // and glossy, so the round top of each twist catches a small hard highlight
      const sw = Math.sin(tw * Math.PI);
      let k = 0.8 + 0.3 * sw + fibre(Math.floor(along * sc / 4), Math.floor(across * sc)) * 0.18;
      k *= 1 - sstep(0.55, 1, t) * 0.6;                            // sunk below the board edge
      const gloss = sstep(0.82, 0.97, sw) * (1 - sstep(0.1, 0.6, t)) * 0.55 + (1 - sstep(0, 0.15, t)) * 0.12;
      return [lerp(OAK[0] * k, TARHI[0], gloss), lerp(OAK[1] * k, TARHI[1], gloss), lerp(OAK[2] * k, TARHI[2], gloss)];
    };
    // the grain at any point of a board (page pixels: px across the page, gl down from the row top)
    function grainAt(b, row, px, gl) {
      const u = (px - b.x0) / 2400, v = gl / row.h;
      // grain coordinate: y bent by one shared field (lines never cross)
      let gy = gl + (b.bend(u, 0.3) - 0.5) * 40;
      for (const k of b.knots) { // grain flows around a knot like water round a rock
        // read the grain from closer to the knot's centre line, so each line
        // shows up further out: lines part around the knot and crowd at its rim
        // k.g = the knot's height measured the way the grain measures it
        // (with the board's bend), so the parting is centred on the knot
        if (k.g === undefined) k.g = k.y + (b.bend((k.x - b.x0) / 2400, 0.3) - 0.5) * 40;
        const dx = (px - k.x) / 3.2, dy = gy - k.g, d2 = dx * dx + dy * dy;
        gy = k.g + dy * (1 - 0.85 * Math.exp(-d2 / (k.R * k.R * 6)));
      }
      // lodev wood rings, squeezed sideways -> cathedral arches
      const rx = (px - b.cx) / b.squeeze, ry = gy - b.cy;
      const dist = Math.sqrt(rx * rx + ry * ry) + (b.turb(u, v * 0.3) - 0.5) * 34;
      const ring = dist / b.spacing; const fr = ring - Math.floor(ring);
      // late wood: a sharp dark band at the end of each year ring
      // the band's sharp back edge is softened over at least one screen pixel (no moire)
      const ew = Math.min(0.3, Math.max(0.08, 0.35 / (b.spacing * sc)));
      const late = sstep(0.55, 1 - ew, fr) * (1 - sstep(1 - ew, 1.0, fr));
      // (old note: fibres followed only the bend, so they crossed the arched ring lines)
      // fibres run along the year rings themselves (read from the ring distance),
      // so fine lines and ring lines are one family and never cross each other
      const fv = dist / row.h;
      const fib = b.fib(u, fv) * 0.6 + b.fib2(u, fv) * 0.4;
      return { u, v, gy, late, fib, fv };
    }
    // Weathered edges (opt.fray). Weather wears soft early wood away faster than
    // the hard, dense late wood (the dark ring lines), so a worn edge is eaten
    // back between the grain lines and the hard lines are left sticking out as
    // points. Fray points therefore sit where grain lines meet the edge: on the
    // board ends (end grain) and wherever an arch of the figure runs out of a
    // long edge. Walk in from the edge until the wood is hard enough to stop the
    // wear; deeper in, it takes softer wood to keep wearing.
    const hardAt = (b, row, px, gl) => { const q = grainAt(b, row, px, gl); return clamp01(q.late * 1.3 + (0.5 - q.fib) * 1.1 + 0.25); };
    function wornDepth(b, row, side, key, x0, y0, dx, dy, maxD) {
      const m = b.fr[side]; let dpt = m.get(key); if (dpt !== undefined) return dpt;
      // the weather has a fixed budget at each spot; hard wood uses it up fast,
      // soft wood slowly, so teeth taper instead of ending in square steps
      dpt = 0; let budget = maxD * 0.3; const st = 0.25;
      for (let s = 0; s < maxD; s += st) {
        const h = hardAt(b, row, x0 + dx * s, y0 + dy * s), cost = st * (0.15 + 1.6 * h * h);
        if (cost >= budget) { dpt = s + st * budget / cost; break; }
        budget -= cost; dpt = s + st;
      }
      m.set(key, dpt); return dpt;
    }
    for (let Y = 0; Y < PH; Y++) {
      for (let X = 0; X < PW; X++) {
        const i = (Y * PW + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc;
        let row = rows[0]; for (const rw of rows) if (py >= rw.top) row = rw;
        const ly = py - row.top, aa = 0.5 / sc;
        let b = row.boards[0]; for (const bb of row.boards) if (px >= bb.x0) b = bb;
        const lx = px - b.x0, len = b.x1 - b.x0;
        // this board's own top and bottom edge (see mkBoard): how far in each edge sits here
        const ef = (e) => { const t = lx / len; return e.amp * e.w(t, 0) + Math.max(0, e.tilt * (e.tilt > 0 ? t : t - 1)); };
        let eT = ly - ef(b.eT), eB = row.h - ly - ef(b.eB), fx = 0;
        if (b.fr && (ly < 10 || row.h - ly < 10 || lx < 8 || len - lx < 8)) {
          const F = opt.fray, w = lerp(0.45, 1, b.fr.wear(lx / len, 0)); // wear comes and goes along a board
          if (ly < 10) { const y0 = ef(b.eT) + 1.25; eT -= wornDepth(b, row, 'T', X, px, y0, 0, 1, 3.5 * F * w); }
          if (row.h - ly < 10) { const y0 = row.h - ef(b.eB) - 1.25; eB -= wornDepth(b, row, 'B', X, px, y0, 0, -1, 3.5 * F * w); }
          // board ends: the earlier ragged end (Danny liked it): a slow wobble down
          // the end plus a fixed one-pixel nudge per screen row
          if (lx < 8 || len - lx < 8) {
            const hy = hash(Math.floor(py * sc) * 13 + b.fr.seed);
            fx = F * (1.8 * Math.pow((lx < len / 2 ? b.fr.L : b.fr.R)(0, ly / row.h), 3) + 0.6 * hy);
          }
        }
        // gaps between boards: blended over one screen pixel, so edges are smooth, not stair-stepped
        const edY = Math.min(eT, eB);
        if (edY < GW - aa) { const q = opt.pitch ? seamCol(edY, px, py, eT < eB ? 1 : -1) : GAP; d[i] = q[0]; d[i + 1] = q[1]; d[i + 2] = q[2]; d[i + 3] = 255; continue; }
        const edX = Math.min(lx, len - lx) - fx;
        if (edX < GW - aa) { const q = opt.pitch ? seamCol(edX, py, px, lx < len / 2 ? 1 : -1) : GAP; d[i] = q[0]; d[i + 1] = q[1]; d[i + 2] = q[2]; d[i + 3] = 255; continue; }
        const gapMix = 1 - Math.min(sstep(GW - aa, GW + aa, edY), sstep(GW - aa, GW + aa, edX));
        // gl = height in the board, ignoring the edge shapes: an edge is
        // just where the saw cut, so it cuts across the grain; the grain must
        // not copy the edge's shape (each board's grain is its own)
        const gl = py - row.top;
        const { u, v, gy, late, fib, fv } = grainAt(b, row, px, gl);
        let t = 0.66 - late * opt.ringDepth + (fib - 0.5) * opt.fibre * 2 + (b.turb(u * 0.5, v) - 0.5) * 0.25;
        // knots: dark rings at the heart
        for (const k of b.knots) {
          const dx = (px - k.x) / 1.35, dy = gl - k.y, kd = Math.sqrt(dx * dx + dy * dy) / k.R;
          if (kd < 2.2) { const kr = Math.sin(kd * 9) * 0.5 + 0.5; t -= (1 - sstep(0.2, 2.2, kd)) * (0.45 + kr * 0.25); }
        }
        // drying cracks (weathered wood): a thin dark line wherever a slow
        // noise along the grain crosses its middle value, only in patches
        if (b.crack) {
          const cv = Math.abs(b.crack(u, fv) - 0.5), line = 1 - sstep(0, 0.012 * opt.cracks, cv);
          t -= line * sstep(0.5, 0.68, b.crackMask(u, v)) * 0.55;
        }
        // board is slightly rounded: darker near its long edges
        const edge = Math.min(ly, row.h - ly) / row.h; t -= (1 - sstep(0, 0.18, edge)) * 0.18;
        // dirt soaked into the rough ends
        const endD = Math.min(lx, len - lx); t -= (1 - sstep(0, 40, endD)) * 0.3;
        t = clamp01(t);
        let R = lerp(D[0], L[0], t) * b.hue, G = lerp(D[1], L[1], t) * b.hue, B = lerp(D[2], L[2], t);
        // tar stains beside the seams (opt.pitch): hot pitch spilled and smeared
        // when the seams were payed, then scraped off, leaving a dark, warm stain
        // soaked into the wood: patchy along the seam, fading away from it, with
        // the odd drop a little further out
        if (b.tarS) {
          const sd = Math.min(eT, eB) - GW, su = lx / len, sv = ly / row.h;
          const smear = sstep(0.38, 0.6, b.tarS(su, sv)) * (1 - sstep(0, 10 + 12 * b.tarS(su * 3, 0.5), sd));
          const dr = b.tarD(su, sv), drop = (1 - sstep(0.06, 0.09, dr.f1)) * (dr.id > 0.72 ? 1 : 0) * (1 - sstep(6, 26, sd));
          const ta = Math.min(0.8, smear * 0.7 + drop * 0.7);
          if (ta > 0) { R = lerp(R, 34, ta); G = lerp(G, 24, ta); B = lerp(B, 14, ta); }
        }
        // bevel: lit top edge, shaded bottom edge
        if (eT < 3.2) { R += 26; G += 17; B += 10; }
        if (eB < 3.2) { R *= 0.5; G *= 0.5; B *= 0.5; }
        if (lx < 3.2) { R += 14; G += 9; B += 5; }
        if (lx > len - 3.2) { R *= 0.55; G *= 0.55; B *= 0.55; }
        const n = (r() - 0.5) * 8;
        d[i] = lerp(R + n, GAP[0], gapMix); d[i + 1] = lerp(G + n, GAP[1], gapMix); d[i + 2] = lerp(B + n, GAP[2], gapMix); d[i + 3] = 255;
      }
    }
    g.putImageData(im, 0, 0);
    g.save(); g.scale(sc, sc);
    // nails: two heads near each board end, dark iron with a rust halo
    if (opt.nails) for (const row of rows) for (const b of row.boards) for (const nx of [b.x0 + 20, b.x1 - 20]) for (const f of [0.3, 0.7]) {
      const x = nx + (r() - 0.5) * 6, y = row.top + row.h * f + (r() - 0.5) * 8;
      const halo = g.createRadialGradient(x, y + 3, 1, x, y + 6, 22);
      halo.addColorStop(0, 'rgba(110,52,18,.35)'); halo.addColorStop(1, 'rgba(110,52,18,0)');
      g.fillStyle = halo; g.fillRect(x - 24, y - 20, 48, 52);
      const hd = g.createRadialGradient(x - 1.2, y - 1.2, 0.3, x, y, 4.2);
      hd.addColorStop(0, '#8a7a68'); hd.addColorStop(0.5, '#3b3129'); hd.addColorStop(1, '#14100c');
      g.fillStyle = hd; g.beginPath(); g.arc(x, y, 4.2, 0, 7); g.fill();
    }
    g.restore();
    // vignette: warm light in the middle, dark at the edges
    // vignette over the whole canvas in real pixels (PW x PH), so no hard-edged box shows on zoomed screens
    const vg = g.createRadialGradient(PW / 2, PH / 2, Math.min(PW, PH) * 0.15, PW / 2, PH / 2, Math.max(PW, PH) * 0.72);
    vg.addColorStop(0, 'rgba(255,200,140,0.06)'); vg.addColorStop(1, 'rgba(0,0,0,0.5)');
    g.fillStyle = vg; g.fillRect(0, 0, PW, PH);
    return c;
  }

  // =====================================================================
  // 3. TOOLED LEATHER (tileable)
  //    Maya's leather node idea built from Worley cells: small pebbled cells
  //    (F2-F1 gives the crease between them), big soft creases from a second,
  //    larger cell layer, colour "spottyness" from fBm, lit from a height map.
  // =====================================================================
  function leather(size, seed, opt) {
    opt = Object.assign({ base: '#4a2516', crease: '#1c0c06', cells: 46, randomness: 0.85, spotty: 0.35, emboss: 0.45, saturation: 0.7, brightness: 1.1, feather: 1, bigCrease: 1 }, opt || {});
    const r = mulberry32(seed), c = canvas(size, size), g = c.getContext('2d'), im = g.createImageData(size, size), d = im.data;
    const small = Cells(opt.cells, opt.cells, opt.randomness, r), big = Cells(7, 7, 1, r);
    const tone = Fbm(4, 4, 5, r), warp = Fbm(3, 3, 3, r), wrinkle = Fbm(2, 16, 3, r);
    const h = new Float32Array(size * size), sp = new Float32Array(size * size);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      let u = x / size, w = y / size;
      // domain warp (Quilez): bend the cell grid a little so it isn't regular
      u += (warp(u, w) - 0.5) * 0.04; w += (warp(w + 0.37, u + 0.11) - 0.5) * 0.04;
      const s = small(u, w), ss = sstep(0.0, 0.24, s.f2 - s.f1), sid = s.id;
      const bg = big(u, w), bc = (1 - sstep(0.0, 0.05, bg.f2 - bg.f1)) * opt.bigCrease; // opt.bigCrease fades the large creases
      const wr = wrinkle(u, w);
      const k = y * size + x;
      h[k] = ss * 0.55 + Math.sqrt(Math.max(0, 1 - s.f1)) * 0.25 - bc * 0.6 - Math.abs(wr - 0.5) * 0.25;
      sp[k] = (tone(u, w) - 0.5) * 2 * opt.spotty + (sid - 0.5) * 0.12 - bc * 0.4 + (1 - ss) * -0.35;
    }
    // feather: soften the height map by 1 px (3x3 blur, wrapping) so the
    // emboss shading has soft edges instead of hard steps
    if (opt.feather) {
      const t2 = new Float32Array(h.length);
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
        let sum = 0;
        for (let j = -1; j <= 1; j++) for (let q = -1; q <= 1; q++) sum += h[((y + j + size) % size) * size + (x + q + size) % size];
        t2[y * size + x] = sum / 9;
      }
      h.set(t2);
    }
    const B = hex(opt.base), C = hex(opt.crease);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const k = y * size + x, i = k * 4;
      const t = clamp01(0.75 + sp[k]);
      const l = shade(h, size, size, opt.emboss, x, y);
      const n = (r() - 0.5) * 6;
      const R = lerp(C[0], B[0], t) * l + n, G = lerp(C[1], B[1], t) * l + n, Bl = lerp(C[2], B[2], t) * l + n;
      const Y = 0.299 * R + 0.587 * G + 0.114 * Bl; // grey value; saturation pulls colour toward it
      const k2 = opt.brightness;
      d[i] = lerp(Y, R, opt.saturation) * k2; d[i + 1] = lerp(Y, G, opt.saturation) * k2; d[i + 2] = lerp(Y, Bl, opt.saturation) * k2;
      d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0); return c;
  }

  // =====================================================================
  // 4. AGED BRASS (tileable)
  //    Brushed metal is thousands of hair-thin parallel scratches, so the
  //    detail lives in single-pixel rows, not soft waves (soft waves read as
  //    wood). Each row gets its own brightness, and fine noise stretched ~100x
  //    along the row makes scratches start and stop. The metal look comes
  //    mostly from the light: a bright sheen band and dark falloff, added in
  //    CSS on top so it follows each button's shape. Colour is a pale,
  //    greenish gold with low saturation. Tarnish: small dull spots only.
  // =====================================================================
  // Brushed field: the classic "add noise, then motion blur" method.
  // Random speckle per pixel, then a sideways blur `len` px long (wrapping,
  // two passes so the strokes taper at the ends). Short len = sanded, short
  // strokes; long len = long brushed lines. Contrast is put back afterwards,
  // since blurring averages it away (by about the square root of len).
  function brushedField(W, H, len, r) {
    let a = new Float32Array(W * H), b = new Float32Array(W * H);
    for (let k = 0; k < a.length; k++) a[k] = r() - 0.5;
    const n = Math.max(1, len | 0);
    for (let pass = 0; pass < 2; pass++) {
      for (let y = 0; y < H; y++) {
        const o = y * W; let sum = 0;
        for (let k = -(n >> 1); k < n - (n >> 1); k++) sum += a[o + ((k % W) + W) % W];
        for (let x = 0; x < W; x++) {
          b[o + x] = sum / n;
          sum += a[o + (x + n - (n >> 1)) % W] - a[o + ((x - (n >> 1)) % W + W) % W];
        }
      }
      const t = a; a = b; b = t;
    }
    const gain = Math.sqrt(n) * 1.6;
    for (let k = 0; k < a.length; k++) a[k] *= gain;
    return a;
  }

  function brass(W, H, seed, opt) {
    opt = Object.assign({ hi: '#f6dc7e', lo: '#8a6a22', tarnish: '#4e4526', tarnishAmt: 0.35, stroke: 14, strength: 0.22 }, opt || {});
    const r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const field = brushedField(W, H, opt.stroke, r), drift = Grid(2, 4, r);
    const spots = Cells(14, 7, 1, r), spotTone = Fbm(6, 3, 3, r);
    const Hi = hex(opt.hi), Lo = hex(opt.lo), T = hex(opt.tarnish);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const u = x / W, v = y / H, k = y * W + x, i = k * 4;
      const t = clamp01(0.55 + field[k] * opt.strength + (drift(u, v) - 0.5) * 0.3);
      const sp = spots(u, v), ta = (1 - sstep(0.02, 0.12, sp.f1)) * sstep(0.55, 0.75, spotTone(u, v)) * opt.tarnishAmt;
      for (let ch = 0; ch < 3; ch++) d[i + ch] = lerp(lerp(Lo[ch], Hi[ch], t), T[ch], ta);
      d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0); return c;
  }

  // Metal sheen: polished metal mirrors the room, so its light changes sharply.
  // A bright band, a hard drop to dark just below it, then a soft rise.
  const SHEEN = [[0, 'rgba(255,250,225,.50)'], [0.38, 'rgba(255,246,205,.35)'], [0.47, 'rgba(255,240,190,.05)'],
    [0.53, 'rgba(35,22,0,.40)'], [0.75, 'rgba(35,22,0,.15)'], [1, 'rgba(255,235,170,.20)']];
  function sheenOn(cv) {
    const g = cv.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, cv.height);
    for (const [o, col] of SHEEN) gr.addColorStop(o, col);
    g.fillStyle = gr; g.fillRect(0, 0, cv.width, cv.height);
  }
  // =====================================================================
  // STAINS on paper: water, ink or aged blood. Painted on a transparent
  // canvas laid over a page (under its text). Shapes are circles bent by
  // fBm (domain warping) so no two match.
  //   water: a faint wash with a darker "tide line" where the drying edge
  //          left its dirt (the coffee-ring effect)
  //   ink:   a dense blue-black blot whose edge feathers into the paper
  //          fibres, plus splatter drops
  //   blood: old blood turns brown; drops dry darker at the rim, with
  //          smaller drops and one short smear
  // =====================================================================
  function stain(type, size, seed, scale) {
    scale = scale || 1;
    const N = Math.round(size * scale), r = mulberry32(seed), c = canvas(N, N), g = c.getContext('2d'), im = g.createImageData(N, N), d = im.data;
    const warp = Fbm(4, 4, 4, r), fib = Fbm(40, 40, 2, r), tone = Fbm(6, 6, 3, r);
    const blobs = [];
    // splashes and smears reach about 2x the main drop, so ink and blood use a smaller drop to stay inside the canvas
    const R0 = N * lerp(0.26, 0.36, r()) * (type === 'water' ? 1 : 0.58);
    blobs.push([N / 2, N / 2, R0]);
    if (type === 'ink') for (let k = 0; k < 6 + (r() * 10 | 0); k++) { const a = r() * 6.28, q = R0 * lerp(1.15, 1.9, r()); blobs.push([N / 2 + Math.cos(a) * q, N / 2 + Math.sin(a) * q, R0 * lerp(0.03, 0.12, r())]); }
    if (type === 'blood') {
      for (let k = 0; k < 3 + (r() * 4 | 0); k++) { const a = r() * 6.28, q = R0 * lerp(0.9, 1.6, r()); blobs.push([N / 2 + Math.cos(a) * q, N / 2 + Math.sin(a) * q, R0 * lerp(0.08, 0.3, r())]); }
    }
    const sa = r() * 6.28; // smear direction (blood)
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = x / N, v = y / N, i = (y * N + x) * 4;
      let dmin = 9;
      for (const [bx, by, br] of blobs) {
        let dx = x - bx, dy = y - by;
        if (type === 'blood' && br === R0) { // stretch the main drop into a short smear
          const al = dx * Math.cos(sa) + dy * Math.sin(sa), pe = -dx * Math.sin(sa) + dy * Math.cos(sa);
          dx = al / (al > 0 ? 1.8 : 1); dy = pe;
        }
        const dd = Math.sqrt(dx * dx + dy * dy) / br + (warp(u, v) - 0.5) * (br === R0 ? 0.5 : 0.25);
        if (dd < dmin) dmin = dd;
      }
      let a = 0, col;
      if (type === 'water') {
        a = (1 - sstep(0.96, 1.0, dmin)) * 0.07 + sstep(0.8, 0.97, dmin) * (1 - sstep(0.97, 1.03, dmin)) * 0.32;
        col = [112, 82, 42];
      } else if (type === 'ink') {
        const e = dmin + (fib(u, v) - 0.5) * 0.22;
        a = (1 - sstep(0.82, 1.04, e)) * lerp(0.45, 0.65, tone(u, v)); // kept see-through so text on top stays readable
        col = [22, 28, 52];
      } else {
        a = (1 - sstep(0.95, 1.02, dmin)) * (0.42 + sstep(0.7, 0.98, dmin) * 0.3) * lerp(0.8, 1, tone(u, v));
        col = mix3(hex('#6a2414'), hex('#3f160c'), sstep(0.7, 0.98, dmin));
      }
      // safety fade near the canvas edge: a stain must never end in a straight cut
      const ed = Math.min(x, y, N - 1 - x, N - 1 - y) / N;
      a *= sstep(0, 0.06, ed);
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = Math.round(clamp01(a) * 255);
    }
    g.putImageData(im, 0, 0); return c;
  }


  // Danny's rule: text never runs outside its frame or into its neighbour. fitText() first shrinks a row's text (down
  // to 70%), and if it still has no room lets the row wrap (the value drops below its label, a long heading breaks onto
  // a second line); the rows grow to fit. Run it before painting, since a taller row makes a taller card.
  function fitText(sel) {
    if (!document.getElementById('tf-fit-css')) { const st = document.createElement('style'); st.id = 'tf-fit-css';
      st.textContent = '.tf-wrap{flex-wrap:wrap!important;gap:2px 14px}.tf-wrap.hd{padding-top:20px!important}.tf-wrap>*{white-space:normal!important;overflow:visible!important;text-overflow:clip!important}.tf-wrap>:last-child:not(:only-child){margin-left:auto;text-align:right}'; document.head.appendChild(st); }
    const fits = cell => { if (cell.scrollWidth > cell.clientWidth + 0.5) return false; const kids = [...cell.children];
      const cs = getComputedStyle(cell), cr = cell.getBoundingClientRect(), L = cr.left + parseFloat(cs.paddingLeft), R = cr.right - parseFloat(cs.paddingRight);
      for (let i = 0; i < kids.length; i++) { const k = kids[i], r = k.getBoundingClientRect(); if (k.scrollWidth > k.clientWidth + 0.5 || r.left < L - 0.5 || r.right > R + 0.5) return false;
        if (i && r.left < kids[i - 1].getBoundingClientRect().right + 8) return false; }
      return true; };
    // every row of one card keeps the same size; the heading is sized on its own
    const groups = new Map();
    document.querySelectorAll(sel || '.console > .cell').forEach(cell => { cell.classList.remove('tf-wrap'); [...cell.children].forEach(k => { k.style.fontSize = ''; });
      const key = cell.classList.contains('hd') ? cell : cell.parentNode; if (!groups.has(key)) groups.set(key, []); groups.get(key).push(cell); });
    groups.forEach(cells => {
      const kids = cells.flatMap(c => [...c.children]), base = kids.map(k => parseFloat(getComputedStyle(k).fontSize));
      const set = f => kids.forEach((k, i) => { k.style.fontSize = (base[i] * f).toFixed(1) + 'px'; });
      let f = 1; while (f > 0.7 && !cells.every(fits)) { f = Math.max(0.7, f - 0.05); set(f); }
      cells.forEach(c => { if (!fits(c)) c.classList.add('tf-wrap'); });
      // a single word still too wide for its line (it never breaks inside a word): shrink that row further
      cells.forEach(c => { if (!c.classList.contains('tf-wrap')) return; const ks = [...c.children];
        for (let g = f; g > 0.45 && ks.some(k => k.scrollWidth > k.clientWidth + 0.5 || k.getBoundingClientRect().right > c.getBoundingClientRect().right - parseFloat(getComputedStyle(c).paddingRight) + 0.5); ) { g -= 0.05; ks.forEach(k => { k.style.fontSize = (base[kids.indexOf(k)] * g).toFixed(1) + 'px'; }); } });
    });
  }
  global.TFTex = { fitText, stain, sheenOn, SHEEN, brushedField, mulberry32, Grid, Fbm, Cells, parchmentSheet, grain, tornEdge, oakTable, leather, brass };
})(window);
