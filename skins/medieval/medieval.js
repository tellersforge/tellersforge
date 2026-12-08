/* Teller's Forge skin textures: "Medieval Hall" (high and late Middle Ages).
 * A great hall or scriptorium: coursed rubble-stone walls, an oak beam
 * bound with forged iron straps, vellum sheets, forged iron buttons, a wool
 * tapestry hero panel and wax seals. Reuses ../lib/textures.js (TFTex) and the
 * Georgian Study's laid paper, deckle and wax seals (../imperial/imperial.js).
 * Every painter takes real screen pixels (W, H) plus opt.scale (devicePixelRatio).
 */
(function (global) {
  'use strict';
  const T = global.TFTex, I = global.TFImp;
  const { mulberry32, Fbm, Cells } = T;
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const sstep = (e0, e1, x) => { const t = clamp01((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const pxNoise = (X, Y, s) => { let n = Math.imul(X, 0x27d4eb2d) ^ Math.imul(Y + 0x9e37, 0x165667b1) ^ s; n ^= n >>> 15; n = Math.imul(n, 0x85ebca6b); n ^= n >>> 13; n = Math.imul(n, 0xc2b2ae35); n ^= n >>> 16; return (n >>> 0) / 4294967296 - 0.5; };
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  // Shared: FORGED IRON colour at a point. Hand-forged iron is beaten into
  //    small flat facets, each tilted a little differently, so each catches
  //    the light its own way (a Worley cell with its own brightness), with a
  //    faint ridge where two facets meet. Over that: patchy blue-black mill
  //    scale, fine pitting, a few rust specks, and the odd facet rubbed bright.
  function ironColour(px, py, X, Y, seed, facets, scale, rust, u, v) {
    const q = facets(u, v);
    let k = 0.92 + (q.id - 0.5) * 0.16;                                        // facet tilt, subtle
    if (q.f2 - q.f1 < 0.05) k *= 0.94;                                         // faint ridge between facets
    const m = scale(u, v);
    k *= 0.82 + m * 0.36 + pxNoise(X, Y, seed + 11) * 0.09;
    if (pxNoise(X, Y, seed + 12) > 0.485) k *= 0.6;                            // pits
    let c = [58 * k, 58 * k, 60 * k * (1.04 - m * 0.06)];
    if (q.id > 0.93) c = c.map(x => x * 1.18);                                 // a facet rubbed bright
    const rs = sstep(0.72, 0.9, rust(u, v)) * 0.55;
    return [lerp(c[0], 92 * k, rs), lerp(c[1], 50 * k, rs), lerp(c[2], 28 * k, rs)];
  }
  // a rose-head nail or rivet: hammered to four facets, the two toward the light lit
  function roseHead(dx, dy, rad) {                                          // a domed hand-set rivet head
    const rr = Math.sqrt(dx * dx + dy * dy);
    if (rr > rad) {                                                           // a soft cast shadow, deepest close in, thrown to the lower right (Danny: more shadow)
      const so = Math.hypot(dx - rad * 0.32, dy - rad * 0.4) - rad;
      if (so > 2.2) return rr > rad + 0.8 ? 1 : 0.8;
      return (0.3 + 0.7 * sstep(0, 2.2, so)) * (rr < rad + 0.8 ? 0.85 : 1);
    }
    const nx = dx / rad, ny = dy / rad;
    return 1.08 - (nx + ny) * 0.55 + (nx * nx + ny * ny < 0.12 && nx < 0 && ny < 0 ? 0.4 : 0);
  }

  // 1. COURSED RUBBLE WALL (whole screen): roughly squared field stones laid
  //    in rough courses with thick lime mortar, as in castle and church walls.
  //    Each course has its own height and each stone its own length; a stone
  //    is a rounded block whose edge wanders (low noise), set in a little and
  //    nudged up or down so the mortar beds vary. Height map: the stone domes
  //    up from the mortar, its face split and pitted at several scales, and
  //    each stone sits at its own slight tilt so no two catch the light alike.
  //    Lime mortar: pale, gritty, recessed, darker where it meets the stone.
  function rubble(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, stones: ['#9d968a', '#948e83', '#a39c8f', '#8d8880', '#98917f'], mortar: '#c7bda6' }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc, ST = opt.stones.map(hex), MO = hex(opt.mortar);
    const wob = Fbm(Math.max(6, Math.round(cw / 30)), Math.max(6, Math.round(ch / 30)), 3, r);
    const face = Fbm(Math.max(6, Math.round(cw / 45)), Math.max(6, Math.round(ch / 45)), 4, r), fine = Fbm(Math.max(16, Math.round(cw / 7)), Math.max(16, Math.round(ch / 7)), 2, r);
    const mott = Fbm(Math.max(6, Math.round(cw / 28)), Math.max(6, Math.round(ch / 28)), 4, r), grit = Fbm(Math.max(16, Math.round(cw / 4)), Math.max(16, Math.round(ch / 4)), 1, r);
    // SAND in the lime mortar (Danny): lime mortar is about three parts sharp sand
    // to one of lime, so its face is a field of grains, each about one screen
    // pixel, with the odd small pebble. Grains are bumps in the height map, so
    // they catch the top-left light; each grain also gets its own tint.
    const pebCell = 7;
    const sandH = (X, Y, px, py) => {
      let h = (pxNoise(X, Y, seed + 21) + 0.5) * 0.45;                         // halved (Danny: soften a touch)                           // grain per physical pixel
      const gx = Math.floor(px / pebCell), gy = Math.floor(py / pebCell);
      for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {       // small pebbles
        const cx = gx + ox, cy = gy + oy;
        if (pxNoise(cx, cy, seed + 22) < 0.15) continue;                        // about 1 cell in 3 holds one
        const pr = 0.8 + (pxNoise(cx, cy, seed + 23) + 0.5) * 1.3;
        const ppx = (cx + 0.5 + pxNoise(cx, cy, seed + 24) * 0.8) * pebCell, ppy = (cy + 0.5 + pxNoise(cx, cy, seed + 25) * 0.8) * pebCell;
        const q = Math.hypot(px - ppx, py - ppy) / pr;
        if (q < 1) h = Math.max(h, 0.8 * Math.sqrt(1 - q * q));
      }
      return h;
    };
    const sandTint = (X, Y) => {                                                 // each grain its own shade: quartz, ochre, dark flint
      const t = pxNoise(X, Y, seed + 26);
      return t > 0.38 ? [1.06, 1.05, 1.03] : t < -0.4 ? [0.86, 0.86, 0.87] : t < -0.3 ? [1.01, 0.97, 0.9] : [1, 1, 1];
    };
    // courses and stones
    const rows = []; for (let y = -r() * 30; y < ch + 60; ) { const h = 28 + r() * 38; const stones = []; for (let x = -r() * 120; x < cw + 140; ) { const L = Math.max(36, Math.min(140, h * (0.9 + r() * 1.9))); stones.push({ x, L, dy: (r() - 0.5) * 5, sh: r() * 6, id: r(), tx: (r() - 0.5) * 0.12, ty: (r() - 0.5) * 0.12, rad: 3 + r() * 12 }); x += L; } rows.push({ y, h, stones }); y += h; }
    const Hm = new Float32Array(W * H), Sid = new Float32Array(W * H), E = new Float32Array(W * H);
    let ri = 0;
    for (let Y = 0; Y < H; Y++) {
      const py = (Y + 0.5) / sc; while (ri < rows.length - 1 && rows[ri + 1].y <= py) ri++;
      const row = rows[ri]; let si = 0;
      for (let X = 0; X < W; X++) {
        const i = Y * W + X, px = (X + 0.5) / sc, u = px / cw, v = py / ch;
        while (si < row.stones.length - 1 && row.stones[si + 1].x <= px) si++;
        const st = row.stones[si];
        // rounded-rectangle distance, stone set in by the mortar and nudged
        const hx = st.L / 2, hy = (row.h - st.sh) / 2, cx = st.x + hx, cy = row.y + row.h / 2 + st.dy;
        const qx = Math.abs(px - cx) - (hx - st.rad), qy = Math.abs(py - cy) - (hy - st.rad);
        const sd = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - st.rad;
        const e = -sd - 2.6 + (wob(u, v) - 0.5) * 13 + (wob(u * 3.1 + 0.3, v * 3.1) - 0.5) * 4;   // edges wander at two scales: no neat outlines
        E[i] = e;
        if (e < 0) { const sink = sstep(0, 2, -e); Hm[i] = -3 * sink + ((grit(u, v) - 0.5) * 1.2 + sandH(X, Y, px, py)) * (0.35 + 0.65 * sink); Sid[i] = -1; continue; }   // mortar packed up against the stone: no step, so no drawn outline
        const dome = sstep(-0.5, 7, e);
        Hm[i] = dome * (4 + (face(u, v) - 0.5) * 10 + (fine(u, v) - 0.5) * 2.2) + ((px - cx) * st.tx + (py - cy) * st.ty) * dome;   // tilt fades to nothing at the edge, so the mortar meets the stone with no step
        Sid[i] = st.id;
      }
    }
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = Y * W + X, o = i * 4, id = Sid[i], u = (X + 0.5) / sc / cw, v = (Y + 0.5) / sc / ch;
      const hx = (Hm[i] - Hm[Y * W + Math.max(0, X - 1)]) * sc, hy = (Hm[i] - Hm[Math.max(0, Y - 1) * W + X]) * sc;
      const lit = clamp01(0.72 + (hx + hy) * 0.32);
      // mortar and stone colours; edges show only by the change in colour, grain and
      // light (Danny: no cartoon outline), blended over about one screen pixel
      const mortarCol = () => {
        const ao = 0.94;
        const mk = (0.86 + (grit(u, v) - 0.5) * 0.25 + pxNoise(X, Y, seed) * 0.06) * (0.62 + 0.5 * lit) * ao;
        const t = sandTint(X, Y); return [MO[0] * t[0] * mk, MO[1] * t[1] * mk, MO[2] * t[2] * mk];
      };
      const stoneCol = sid => {
        const a = ST[Math.floor(sid * ST.length) % ST.length];
        const m = mott(u + sid * 3.1, v + sid * 1.7);
        let cc = [a[0] * (0.9 + m * 0.2), a[1] * (0.9 + m * 0.2), a[2] * (0.88 + m * 0.2)];
        if (sid > 0.9) cc = [cc[0] * 1.02, cc[1] * 0.98, cc[2] * 0.93];          // a warmer, iron-stained stone
        let sk = (0.5 + 0.62 * lit) * (1 + pxNoise(X, Y, seed + 1) * 0.11);
        if (pxNoise(X, Y, seed + 2) > 0.488) sk *= 0.72;                         // pits in the face
        return [cc[0] * sk, cc[1] * sk, cc[2] * sk];
      };
      let col, k = 1;
      if (id < 0) col = mortarCol();
      else {
        col = stoneCol(id);
        const t = clamp01(E[i] * sc + 0.5);                                      // partly covered edge pixel
        if (t < 1) { const mc = mortarCol(); col = [lerp(mc[0], col[0], t), lerp(mc[1], col[1], t), lerp(mc[2], col[2], t)]; }
      }
      d[o] = col[0] * k; d[o + 1] = col[1] * k; d[o + 2] = col[2] * k; d[o + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // 2. OAK BEAM WITH IRON STRAPS (header, its own size): one adzed oak beam
  //    (oakTable opt.oneBoard, dark aged oak) bound every so often by hand-
  //    forged iron straps: each strap's width wanders, its face is beaten
  //    iron (ironColour), its left edge catches the light, and two rose-head
  //    nails hold it. It casts a shadow onto the wood to the right.
  function beam(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, gap: 340 }, opt || {});
    const sc = opt.scale, cw = W / sc, ch = H / sc, r = mulberry32(seed + 5);
    const c = T.oakTable(W, H, seed, { scale: sc, oneBoard: true, light: [112, 82, 54], dark: [52, 36, 22], ringDepth: 0.5, fibre: 0.55, size: 0.8 });
    const g = c.getContext('2d'), im = g.getImageData(0, 0, W, H), d = im.data;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {                  // beam edges: lit top arris, dark bottom
      const i = (Y * W + X) * 4, py = (Y + 0.5) / sc, e = Math.min(py, ch - py);
      if (e < 3) { const k = py < ch / 2 ? 1.2 : 0.6; d[i] *= k; d[i + 1] *= k; d[i + 2] *= k; }
    }
    g.putImageData(im, 0, 0);
    // straps: the same beaten-iron painter as the buttons (Danny), stood on end and
    // run past the beam's top and bottom as if wrapped round it; two rivets each
    const over = 6;
    for (let x = opt.gap * (0.6 + r() * 0.3); x < cw - 30; x += opt.gap * (0.85 + r() * 0.3)) {
      const sw = 26 + r() * 5, sh = ch + over * 2;
      const strap = ironPlate(Math.round(sw * sc), Math.round(sh * sc), seed * 7 + Math.round(x), {
        scale: sc, rivetR: 3.4, rivets: [[sw / 2, over + ch * (0.24 + r() * 0.08)], [sw / 2, over + ch * (0.68 + r() * 0.08)]] });
      g.drawImage(strap, Math.round((x - sw / 2) * sc), Math.round(-over * sc));
    }
    return c;
  }

  // 3. FORGED IRON BUTTON (each button, its own size): a hand-forged iron
  //    plate: beaten facets (ironColour), mill scale, pits, a few rust specks,
  //    a hammered edge that wanders a pixel and catches the light on the top
  //    and left, and a rose-head rivet at each end clear of the words.
  function ironPlate(W, H, seed, opt) {
    // Beaten wrought iron (Danny): edges never straight, face pitted and dented.
    // Built as a height map, then lit from the top left. Outside the beaten
    // outline the canvas is clear, with a soft cast shadow to the lower right.
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc;
    const facets = Cells(Math.max(3, Math.round(cw / 6)), Math.max(2, Math.round(ch / 6)), 1, r), scl = Fbm(Math.max(3, Math.round(cw / 16)), Math.max(2, Math.round(ch / 16)), 4, r), rust = Fbm(Math.max(3, Math.round(cw / 9)), Math.max(2, Math.round(ch / 9)), 3, r);
    const edgeA = Fbm(Math.max(4, Math.round(cw / 14)), Math.max(3, Math.round(ch / 14)), 2, r), edgeB = Fbm(Math.max(6, Math.round(cw / 4)), Math.max(4, Math.round(ch / 4)), 2, r);
    const free = opt.textW == null ? 0 : (cw - opt.textW) / 2 - 4, rivets = opt.rivets || (free >= 12 ? [[5 + free * 0.45, ch / 2], [cw - 5 - free * 0.45, ch / 2]] : []);
    const tx0 = opt.textW == null ? cw : (cw - opt.textW) / 2, tx1 = cw - tx0;
    const heads = rivets.map(() => {   // each rivet head beaten by hand: a few flat hammer faces, an uneven outline, a dent or two
      const fac = [], nf = 5 + Math.floor(r() * 3);
      for (let k = 0; k < nf; k++) { const a = k / nf * 6.283 + r() * 0.6, d = 0.45 + r() * 0.3, x = Math.cos(a) * d, y = Math.sin(a) * d, z = Math.sqrt(Math.max(0.05, 1 - x * x - y * y)) + r() * 0.2; fac.push({ x, y, nx: x * 0.9, ny: y * 0.9, nz: z, lit: 0.6 + r() * 0.4 }); }
      fac.push({ x: (r() - 0.5) * 0.2, y: (r() - 0.5) * 0.2, nx: (r() - 0.5) * 0.3, ny: (r() - 0.5) * 0.3, nz: 1, lit: 1 });
      const lob = [[2, r() * 6.3, 0.06 * r()], [3, r() * 6.3, 0.07 * r()], [5, r() * 6.3, 0.04 * r()]];
      const dents = []; for (let k = 0, n = 1 + Math.floor(r() * 2); k < n; k++) dents.push({ x: (r() - 0.5) * 1.1, y: (r() - 0.5) * 1.1, r: 0.22 + r() * 0.2 });
      return { fac, lob, dents };
    });
    // hammer dents: shallow round hollows, fewer and gentler under the words
    const dents = [], nd = Math.round(cw * ch / 120);
    for (let k = 0; k < nd; k++) {
      const x = r() * cw, y = r() * ch, under = x > tx0 - 2 && x < tx1 + 2 && y > ch * 0.25 && y < ch * 0.75;
      if (under && r() < 0.6) continue;
      dents.push({ x, y, rad: 2.5 + r() * 5, dep: (under ? 0.5 : 1) * (0.6 + r() * 0.9) });
    }
    const pits = [];
    for (let k = 0, n = Math.round(cw * ch / 70); k < n; k++) pits.push({ x: r() * cw, y: r() * ch, rad: 0.5 + r() * 1.1 });
    const m = 3.2;                                                               // margin left for the ragged edge + shadow
    const inset = (px, py) => {                                                 // signed distance inside the beaten outline
      const u = px / cw, v = py / ch, w = ((edgeA(u, v) - 0.5) * 3.2 + (edgeB(u, v) - 0.5) * 1.3) / 3;   // Danny: edges taken 2/3 of the way to straight
      const dx = Math.min(px, cw - px) - m - w, dy = Math.min(py, ch - py) - m - w;
      const rc = 2.5;                                                          // rounded, hammered corners
      if (dx < rc && dy < rc) return rc - Math.hypot(rc - dx, rc - dy);
      return Math.min(dx, dy);
    };
    const Hm = new Float32Array(W * H), In = new Float32Array(W * H);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const j = Y * W + X, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, e = inset(px, py);
      In[j] = e;
      let h = Math.min(1, Math.max(0, e) / 3.5) * 2.2;                         // edge drawn thin by the hammer
      for (const t of dents) { const q = Math.hypot(px - t.x, py - t.y) / t.rad; if (q < 1) h -= 0.5 * t.dep * (1 - q * q); }   // dents and pits at half depth (Danny)
      for (const t of pits) { const q = Math.hypot(px - t.x, py - t.y) / t.rad; if (q < 1) h -= 0.45 * (1 - q); }
      Hm[j] = h;
    }
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const j = Y * W + X, i = j * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, e = In[j];
      const sA = 0.5 * clamp01((inset(px - 1.3, py - 1.7) + 1.6) / 2.4);       // soft cast shadow, lower right, under the plate
      const a = clamp01(e + 0.5);                                              // 1 px soft outline
      if (a <= 0) { d[i] = 12; d[i + 1] = 8; d[i + 2] = 4; d[i + 3] = 255 * sA; continue; }
      const hx = (Hm[j] - Hm[j - (X > 0 ? 1 : 0)]) * sc, hy = (Hm[j] - Hm[j - (Y > 0 ? W : 0)]) * sc;
      const lit = clamp01(0.62 + (hx + hy) * 0.38);
      const col = ironColour(px, py, X, Y, seed, facets, scl, rust, px / cw, py / ch);
      let k = (0.45 + 0.85 * lit) / 0.98;
      // oiled, hand-rubbed finish: the high points between dents lose their scale and
      // show grey metal with a soft satin gleam; hollows and pits stay dark and matte
      const high = sstep(1.4, 2.2, Hm[j]) * (0.6 + 0.4 * scl(px / cw * 1.7, py / ch * 1.3));
      // broad satin band: a soft diagonal glow across the upper-left of the plate (the
      // metal look is carried by a sheen gradient, as on the Tavern brass), only on high ground
      const diag = (px / cw) * 0.35 + (py / ch) * 0.65, band = Math.exp(-((diag - 0.5) * (diag - 0.5)) / 0.03);
      // small sharp glints on slopes that face the light (dent rims, edges)
      const glint = Math.pow(sstep(0.72, 1, lit), 2);
      const sh = Math.min(0.75, high * band * 0.42 + glint * 0.55 + high * sstep(0.55, 0.85, lit) * 0.15);
      for (const [rx, ry] of rivets) { const q = Math.hypot(px - rx, py - ry); if (q > (opt.rivetR || 3.2)) k *= roseHead(px - rx, py - ry, opt.rivetR || 3.2); }   // outside the head only: its cast shadow on the plate
      // Danny: halfway between the earlier faint sheen (shA, grey 150) and the stronger one (sh, grey-silver 168)
      const shA = sstep(1.55, 2.2, Hm[j]) * (0.55 + 0.45 * scl(px / cw * 1.7, py / ch * 1.3)) * sstep(0.55, 0.85, lit) * 0.3;
      const mix = (cv, a, b) => (lerp(cv * k, a, shA) + lerp(cv * k, b, sh)) / 2 / k;
      col[0] = mix(col[0], 150, 168); col[1] = mix(col[1], 152, 171); col[2] = mix(col[2], 158, 178);
      // the steel look (Danny, from the Inventor's Workshop plate): a cool grey cast, a broad soft reflection of the room's
      // light across the plate from the top left with a soft darker dip after it (large soft areas only), and short
      // staggered hairlines from the file and the drawing-out, about 6 px long; strongest on high ground, faint in hollows
      const lift = 0.35 + 0.65 * sstep(0.4, 2.0, Hm[j]);
      { const t = (px / cw) * 0.55 + (py / ch) * 0.45, lobe = Math.exp(-((t - 0.5) * (t - 0.5)) / 0.012), dip = Math.exp(-((t - 0.72) * (t - 0.72)) / 0.02);   // sheen across the middle of the bar (Danny)
        const AL = ch > cw * 1.5 ? Y : X, RW = ch > cw * 1.5 ? X : Y;   // hairlines run along the bar's length
        const sx = (AL + ((pxNoise(7, RW, seed + 23) + 0.5) * 64 | 0)) / sc, hair = pxNoise(sx / 6 | 0, RW, seed + 22) * 0.75 + pxNoise(sx / 3 | 0, RW, seed + 24) * 0.25;
        const grey = (col[0] + col[1] + col[2]) / 3;
        for (let q = 0; q < 3; q++) col[q] = lerp(col[q], grey * [0.96, 1.0, 1.08][q], 0.3) * (1 - dip * 0.1) + (lobe * [30, 33, 38][q] * lift + hair * 15 * (0.6 + 0.4 * lift)) / k; }
      // rivet heads are separate pieces of iron: painted on their own (own colour, own dome light, own glint), never
      // carrying the plate's dents, hairlines or sheen
      { const RR = opt.rivetR || 3.2;
        for (let ri = 0; ri < rivets.length; ri++) { const [rx, ry] = rivets[ri], hd = heads[ri], dx = px - rx, dy = py - ry, q = Math.hypot(dx, dy), an = Math.atan2(dy, dx);
          const edgeR = RR * (1 + hd.lob.reduce((acc, [f, ph, am]) => acc + am * Math.sin(an * f + ph), 0));   // hammered head: not a true circle
          if (q > edgeR) continue;
          // beaten, faceted dome: each pixel takes the flat face of its nearest hammer blow, blended a little with the dome
          let best = 1e9, fn = null; for (const fc of hd.fac) { const e = (dx / RR - fc.x) ** 2 + (dy / RR - fc.y) ** 2; if (e < best) { best = e; fn = fc; } }
          const dnx = dx / edgeR, dny = dy / edgeR, dnz = Math.sqrt(Math.max(0, 1 - dnx * dnx - dny * dny));
          let nx = lerp(dnx, fn.nx, 0.7), ny = lerp(dny, fn.ny, 0.7), nz = lerp(dnz, fn.nz, 0.7); const nl = Math.hypot(nx, ny, nz); nx /= nl; ny /= nl; nz /= nl;
          let L = clamp01((-nx - ny) * 0.55 + nz * 0.6);
          for (const dt of hd.dents) { const e = Math.hypot(dx / RR - dt.x, dy / RR - dt.y) / dt.r; if (e < 1) L *= 1 - 0.35 * (1 - e) * clamp01((dx / RR - dt.x + dy / RR - dt.y) * -2 + 0.5); }
          const spec = 0.6 * fn.lit * Math.pow(clamp01((-nx - ny) * 0.7 + nz * 0.4 - 0.55) / 0.45, 2);
          const base = [46, 44, 46].map(v => v + pxNoise(X, Y, seed + 77) * 6);
          for (let q2 = 0; q2 < 3; q2++) col[q2] = (base[q2] * (0.45 + 1.05 * L) + spec * [150, 152, 158][q2]) / k;
          } }
      const oa = a + sA * (1 - a), f = a / oa;                                 // plate over its shadow
      d[i] = lerp(12, col[0] * k, f); d[i + 1] = lerp(8, col[1] * k, f); d[i + 2] = lerp(4, col[2] * k, f); d[i + 3] = 255 * oa;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // 4. WOOL TAPESTRY PANEL (hero card, its own size): a woven wool hanging.
  //    Tapestry is weft-faced: the packed weft shows as fine ribs along the
  //    warp (vertical here), each weft pass a hair different, with a fuzzy
  //    wool speckle. One even woad blue field (Danny: only the light, fine
  //    texture; no blotches), a madder red border with an ochre stripe.
  function tapestry(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, field: '#2a3b60', border: '#7a2a20', stripe: '#b08a3e' }, opt || {});
    const sc = opt.scale, c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc, F = hex(opt.field), B = hex(opt.border), S = hex(opt.stripe);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, e = Math.min(px, py, cw - px, ch - py);
      const col = e < 10 ? ((e > 3.5 && e < 5.5) ? S : B) : F;
      const rib = Math.sin(px * Math.PI * 2 / 2.2) * 0.07;                       // warp ribs, about 2 px apart
      const pass = pxNoise(0, Math.floor(py * 1.6), seed + 4) * 0.05;               // each weft pass a hair different
      const k = 1 + rib + pass + pxNoise(X, Y, seed) * 0.1;
      d[i] = col[0] * k; d[i + 1] = col[1] * k; d[i + 2] = col[2] * k; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  global.TFMed = { rubble, beam, ironPlate, tapestry, paper: I.laidPaper, deckle: I.deckle, waxSeal: I.waxSeal };
})(window);
