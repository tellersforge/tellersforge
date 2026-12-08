/* Teller's Forge skin textures: "Gothic Manor" (Victorian gothic horror).
 * Mood only (the classic Victorian gothic novels and the old horror films made
 * from them); no look, names, lettering or art is copied. The library of a
 * Gothic Revival manor at night, the house in mourning: dark fumed oak
 * linenfold panelling, a carved oak cornice with a black crepe mourning
 * ribbon, black-bordered mourning paper, polished Whitby-style jet buttons,
 * an old foxed mirror in an ebonised frame for the hero, and small oil lamp
 * flames for status.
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
  // fumed oak: straight grain running along v (or u), ray flecks, dark and warm
  function oakColour(gr, fl, tone, X, Y, seed) {
    let col = [92, 62, 38].map(q => q * (0.85 + (tone - 0.5) * 0.4));
    col = col.map(q => q * (0.88 + 0.24 * gr));
    if (fl > 0.8) col = mix(col, [112, 82, 50], sstep(0.8, 0.88, fl) * 0.25);   // medullary ray flecks
    return col.map(q => q + pxNoise(X, Y, seed) * 3);
  }

  // ---------------------------------------------------------------------
  // 1. LINENFOLD PANELLING (whole screen). Dark fumed oak wainscot: stiles
  //    and rails framing panels, each panel its own width, carved in
  //    linenfold (vertical folds of "cloth" with sharp ridges, ending top
  //    and bottom in curled-over fold ends). Lit from a height map so the
  //    folds read in the light from the top left; frames moulded and
  //    proud of the panels. The fold count and fold shape are rolled per
  //    panel, so no two panels match.
  // ---------------------------------------------------------------------
  function linenfold(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc, ST = 26;                                   // stile / rail width
    const grain = Fbm(Math.max(20, Math.round(cw / 4)), Math.max(3, Math.round(ch / 300)), 3, r), fleck = Fbm(Math.max(20, Math.round(cw / 6)), Math.max(30, Math.round(ch / 14)), 2, r), tone = Fbm(Math.max(4, Math.round(cw / 150)), Math.max(4, Math.round(ch / 150)), 4, r);
    const grainH = Fbm(Math.max(3, Math.round(cw / 300)), Math.max(20, Math.round(ch / 4)), 3, r);
    // Oak grain, read along each member: close dark lines of earlywood pores, each line its own spacing and
    // strength, drifting slowly (they never cross), with the pores showing as short dark dashes on the lines.
    const gWarp = Fbm(Math.max(3, Math.round(cw / 220)), Math.max(3, Math.round(ch / 220)), 4, r), gStr = Fbm(Math.max(6, Math.round(cw / 30)), Math.max(6, Math.round(ch / 30)), 3, r);
    const oakGrain = (across, along, X, Y) => {
      const t = across / 4.6 + (gWarp(across / cw * 0.15, along / ch) - 0.5) * 9, n = Math.floor(t), f = t - n;
      const w = 0.16 + (pxNoise(n, 7, seed) + 0.5) * 0.14, ctr = 0.5 + pxNoise(n, 3, seed) * 0.3;
      const line = 1 - sstep(w * 0.4, w, Math.abs(f - ctr));                  // soft 1-2 px line
      const strength = 0.35 + (pxNoise(n, 11, seed) + 0.5) * 0.45 + (gStr(across / cw, along / ch) - 0.5) * 0.4;
      const pore = pxNoise(n, Math.floor(along / 2.5), seed + 5) > 0.1 ? 1 : 0.55;
      return 1 - clamp01(line * strength * pore) * 0.75 + pxNoise(X, Y, seed + 9) * 0.06;   // 1 = plain wood, lower = grain line
    };
    // Joinery is made to a pattern: every panel the same size and every fold the same pitch (a fold is never
    // stretched or squeezed to fit). The run of panels is centred on the wall; whatever is left over at
    // the ends is taken up by a wider end stile, and at the bottom by a plain base rail, as a joiner would.
    const pitch = 22, nF = 4, PW = nF * pitch + ST, PH = 268;                 // panel cell incl. one stile/rail width
    const cols = Math.max(1, Math.floor((cw - ST) / PW)), x0 = (cw - cols * PW) / 2;
    const top = Math.min(100, ch * 0.1), rowsN = Math.max(1, Math.floor((ch - top - ST) / PH)), y0 = top + ST / 2;   // the run starts below the header; a frieze rail above it, a base rail below
    const curl = []; for (let k = 0; k < cols * rowsN; k++) curl.push({ curl: 0.1 + r() * 0.03, ph: 0, sharp: 0.7 + r() * 0.1 });
    const hgt = new Float32Array(W * H), kind = new Uint8Array(W * H);
    for (let Y = 0; Y < H; Y++) {
      const py = (Y + 0.5) / sc, ry = Math.floor((py - y0) / PH), ly = py - y0 - ry * PH;
      for (let X = 0; X < W; X++) {
        const k = Y * W + X, px = (X + 0.5) / sc, cx = Math.floor((px - x0) / PW), lx = px - x0 - cx * PW;
        const inGrid = cx >= 0 && cx < cols && ry >= 0 && ry < rowsN;
        // inside a cell the panel sits from ST/2 .. PW-ST/2 (half a stile on each side, so neighbours share a full stile)
        const ex = inGrid ? Math.min(lx, PW - lx) : -1, ey = inGrid ? Math.min(ly, PH - ly) : -1;
        if (!inGrid || Math.min(ex, ey) < ST / 2) {
          // frame: stile, rail, wide end stile or base rail; the moulded ovolo runs only round the panel openings
          if (!inGrid) { hgt[k] = 10.6; kind[k] = 1; continue; }             // end stile / base rail: plain, flush with the frame face
          const t = Math.min(ex, ey) / (ST / 2);
          hgt[k] = 10 + Math.sin(t * Math.PI) * 1.5 - sstep(0.75, 1, t) * 3; kind[k] = ex < ey ? 1 : 2;
        } else {
          const c = curl[ry * cols + cx], pw = PW - ST, ph2 = PH - ST, u = (lx - ST / 2) / pw, v = (ly - ST / 2) / ph2;
          const f = ((lx - ST / 2) / pitch + c.ph) % 1, fold = Math.pow(Math.abs(Math.sin(f * Math.PI)), c.sharp);
          const endT = Math.min(v, 1 - v), cut = c.curl * (0.6 + 0.4 * Math.abs(Math.cos(f * Math.PI)));
          let hh = 4 + fold * 11;
          if (endT < cut) hh = lerp(1.5, hh, sstep(cut * 0.55, cut, endT));
          const sunk = Math.min(ex, ey) - ST / 2; hh -= sstep(4, 0, sunk) * 2;
          hgt[k] = hh; kind[k] = 0; void u;
        }
      }
    }
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const k = Y * W + X, i = k * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const X0 = Math.max(0, X - 1), X1 = Math.min(W - 1, X + 1), Y0 = Math.max(0, Y - 1), Y1 = Math.min(H - 1, Y + 1);
      const sx = (hgt[Y * W + X1] - hgt[Y * W + X0]) * sc * 0.5, sy = (hgt[Y1 * W + X] - hgt[Y0 * W + X]) * sc * 0.5;
      const lit = clamp01(0.55 - (sx * 0.7 + sy * 0.7) * 0.9);
      const gl = kind[k] === 2 ? oakGrain(py, px, X, Y) : oakGrain(px, py, X, Y);
      let col = oakColour((kind[k] === 2 ? grainH(u, v) : grain(u, v)) * 0.5 + 0.25, fleck(u, v), tone(u, v), X, Y, seed).map(q => q * (0.72 + 0.28 * gl));
      col = col.map(q => q * (0.4 + lit * 1.25) * (kind[k] === 0 ? 0.95 : 1));
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 2. CORNICE WITH MOURNING CREPE (header, its own size). A carved oak
  //    cornice (stacked mouldings: a lit ovolo, a dark cove, a bead), and a
  //    swag of black silk crepe hung along it for the house in mourning:
  //    the crepe's crinkled, matte texture and its sagging scallops between
  //    the points where it is pinned.
  // ---------------------------------------------------------------------
  function cornice(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc, grain = Fbm(Math.max(3, Math.round(cw / 300)), Math.max(10, Math.round(ch / 4)), 3, r), fleck = Fbm(Math.max(10, Math.round(cw / 14)), Math.max(10, Math.round(ch / 6)), 2, r), tone = Fbm(4, 2, 3, r);
    const crinkle = Fbm(Math.max(20, Math.round(cw / 3)), Math.max(10, Math.round(ch / 3)), 3, r, 0.6), span = 150 + r() * 40, drop = 12, top0 = ch - 22;
    const pebble = Fbm(Math.max(40, Math.round(cw / 1.6)), Math.max(8, Math.round(ch / 1.6)), 2, r), drapeN = Fbm(Math.max(8, Math.round(cw / 30)), 3, 3, r);
    const hemW = px => (drapeN(px / cw, 0.7) - 0.5) * 3;
    const crepeH = (px, py) => {
      const s = (px % span) / span, sag = Math.sin(s * Math.PI) * drop, topE = top0 - 4 - sag * 0.15, bot = top0 + 8 + sag;
      const dep = clamp01((py - topE) / (bot - topE));
      // a swag hung from two pins falls in folds that run sideways, each following the sag curve, stacked
      // top to bottom; they crowd together toward the pins where the band narrows. Each span has its own count.
      const nf = 3 + Math.floor((Math.floor(px / span) * 7 + seed) % 2);
      const folds = 0.5 + 0.5 * Math.sin(dep * nf * Math.PI * 2 + (drapeN(px / cw, dep) - 0.5) * 1.6);
      return folds * 0.75 + pebble(px / cw, py / ch) * 0.45;
    };
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      let col = oakColour(grain(u, v), fleck(u, v), tone(u, v), X, Y, seed);
      // mouldings (fractions of the height): ovolo, fillet, cove, bead
      const t = py / ch; let k = 1;
      if (t < 0.12) k = 1.35 - t * 2; else if (t < 0.16) k = 0.6; else if (t < 0.5) k = 0.75 + 0.35 * Math.sin((t - 0.16) / 0.34 * Math.PI); else if (t < 0.55) k = 0.5; else if (t < 0.66) k = 0.7 + 0.6 * Math.sin((t - 0.55) / 0.11 * Math.PI) * (t < 0.6 ? 1 : 0.5); else k = 0.85;
      col = col.map(q => q * k);
      // crepe swag along the foot, pinned every span. Two scales of texture:
      //  - the drape: soft folds running sideways along the sag, stacked down the swag;
      //  - the crepe itself: a fine, pebbly crinkle (hard-twist silk), matte, its peaks a dull grey.
      // Both go into one height map, lit from the top left; nothing is drawn as an outline.
      const s = (px % span) / span, sag = Math.sin(s * Math.PI) * drop, topE = top0 - 4 - sag * 0.15, bottom = top0 + 8 + sag + hemW(px);
      if (py > topE && py < bottom) {
        const hL = crepeH(px - 0.5 / sc, py - 0.5 / sc), hR = crepeH(px + 0.5 / sc, py + 0.5 / sc), h0 = crepeH(px, py);
        const lit = (hR - hL) * 1.6 * sc;                                      // >0 where the cloth faces the top left
        const depth = (py - topE) / (bottom - topE);
        let L = 0.75 + Math.max(-0.5, Math.min(0.7, lit)) + (h0 - 0.5) * 0.35;
        L *= 0.85 + 0.15 * Math.sin(depth * Math.PI);                          // the swag rounds forward in the middle
        col = [22, 20, 23].map(q => q * L + pxNoise(X, Y, seed + 1) * 2);
        if (bottom - py < 1.2) col = col.map(q => q * 0.7);                    // the hem turns under
        if (py - topE < 1.5) col = col.map(q => q * 0.6);
      } else if (py >= bottom && py < bottom + 5) col = col.map(q => q * (0.5 + 0.5 * (py - bottom) / 5));   // its shadow on the wood
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    // jet pins holding the crepe at each point
    for (let x = span; x < cw; x += span) { const pg = g.createRadialGradient((x - 1.2) * sc, (top0 - 1.5) * sc, 0, x * sc, top0 * sc, 4 * sc); pg.addColorStop(0, '#9a9aa2'); pg.addColorStop(0.3, '#202024'); pg.addColorStop(1, '#050506'); g.fillStyle = pg; g.beginPath(); g.arc(x * sc, top0 * sc, 3.6 * sc, 0, 7); g.fill(); }
    return c;
  }

  // ---------------------------------------------------------------------
  // 3. MOURNING PAPER (each page, its own size). Cream laid writing paper
  //    with the black mourning border printed round its edge (the width
  //    told how recent the loss), a fine tooth, faint foxing, edges a
  //    little toned; the border ink is not perfectly even.
  // ---------------------------------------------------------------------
  function mourningPaper(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, border: 7 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc, tone = Fbm(4, 4, 4, r), tooth = Fbm(Math.max(10, Math.round(cw / 4)), Math.max(10, Math.round(ch / 4)), 2, r), ink = Fbm(Math.max(6, Math.round(cw / 20)), Math.max(6, Math.round(ch / 20)), 3, r), fox = Fbm(Math.max(10, Math.round(cw / 8)), Math.max(10, Math.round(ch / 8)), 2, r), foxOn = Fbm(3, 3, 3, r);
    const B = opt.border, m = 3;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const e = Math.min(px, py, cw - px, ch - py), a = clamp01(e * sc);
      let col = [238, 230, 212].map(q => q * (0.96 + (tone(u, v) - 0.5) * 0.06) * (0.98 + (tooth(u, v) - 0.5) * 0.06) + pxNoise(X, Y, seed) * 3);
      col = mix(col, [204, 180, 140], (1 - sstep(0, 22, e)) * 0.3);
      if (sstep(0.55, 0.7, foxOn(u, v)) > 0 && fox(u, v) > 0.74) col = mix(col, [176, 132, 90], sstep(0.74, 0.8, fox(u, v)) * 0.25 * sstep(0.55, 0.7, foxOn(u, v)));
      // the black border, set in from the very edge
      if (e > m && e < m + B) { const ed = Math.min(e - m, m + B - e), k = clamp01(ed * sc + 0.3); col = mix(col, [20, 18, 20].map(q => q + (ink(u, v) - 0.5) * 14), k * (0.94 + (ink(u + 0.5, v) - 0.5) * 0.1)); }
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * a;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 4. JET BUTTON (each button, its own size). Polished jet (fossil wood,
  //    deep black with a brown cast): a flat table with a wide bevelled
  //    border cut all round, so each bevel facet catches the room's light
  //    differently (the top-left facets bright, lower-right dark), and a
  //    mirror-like gloss with a soft window reflection. No outline: the
  //    edge shows by the facets and a soft cast shadow.
  // ---------------------------------------------------------------------
  function jet(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc, m = 3, bev = 6, x0 = m, y0 = m - 1, x1 = cw - m, y1 = ch - m - 1;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc;
      const eL = px - x0, eR = x1 - px, eT = py - y0, eB = y1 - py, e = Math.min(eL, eR, eT, eB), a = clamp01(e * sc + 0.5);
      const shA = 0.55 * clamp01((Math.min(px - x0 - 1.4, x1 + 1.4 - px + 2.8, py - y0 - 2.4, y1 + 2.4 - py + 4.8) + 3) / 4);
      if (a <= 0) { d[i] = 6; d[i + 1] = 4; d[i + 2] = 4; d[i + 3] = 255 * clamp01(shA); continue; }
      let col;
      if (e < bev) {
        // which facet: the nearest edge decides; facets facing the top left catch the light
        const k = e === eT ? 1.0 : e === eL ? 0.7 : e === eB ? 0.12 : 0.22;
        col = mix([22, 18, 18], [150, 146, 150], k * 0.55 * (0.85 + 0.15 * (e / bev)));
        if (e < 0.9) col = col.map(q => q * 0.6);
      } else {
        const u = (px - x0) / (x1 - x0), v = (py - y0) / (y1 - y0);
        col = [16, 13, 13].map(q => q + pxNoise(X, Y, seed) * 1.5);
        const refl = sstep(0.32, 0.26, v + u * 0.15) * 0.6 * sstep(0.02, 0.12, u);           // a soft window reflection along the top
        col = mix(col, [120, 118, 126], refl * 0.35);
      }
      const oa = a + clamp01(shA) * (1 - a), f = a / oa;
      d[i] = lerp(6, col[0], f); d[i + 1] = lerp(4, col[1], f); d[i + 2] = lerp(4, col[2], f); d[i + 3] = 255 * oa;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 5. FOXED MIRROR (hero card, its own size). An old looking-glass whose
  //    silvering has gone dark and spotty: grey-black glass with a cold
  //    reflection, bloom patches where the silver has failed (brown-black
  //    with pale rims), most toward the edges, in an ebonised frame with a
  //    gilt slip on its inner edge.
  // ---------------------------------------------------------------------
  function mirror(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, fr: 14 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc, fr = opt.fr, cloud = Fbm(3, 3, 4, r), spot = Fbm(Math.max(8, Math.round(cw / 14)), Math.max(8, Math.round(ch / 14)), 3, r), spotOn = Fbm(4, 4, 3, r);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const e = Math.min(px, py, cw - px, ch - py), a = clamp01(e * sc + 0.5), inner = e - fr;
      let col;
      if (inner < 0) {
        const upperLeft = Math.min(px, py) < Math.min(cw - px, ch - py), t = e / fr;
        col = [22, 18, 16].map(q => q * (1 + Math.sin(t * Math.PI) * (upperLeft ? 0.9 : 0.3)) + pxNoise(X, Y, seed) * 3);   // ebonised, rounded profile
        if (inner > -3) col = mix([200, 160, 80], [110, 80, 30], upperLeft ? 0.2 : 0.7).map(q => q * (0.85 + pxNoise(X >> 1, Y >> 1, seed + 2) * 0.3));   // gilt slip
      } else {
        col = [44, 48, 52].map(q => q * (0.85 + (cloud(u, v) - 0.5) * 0.5));
        col = mix(col, [120, 128, 136], sstep(0.45, 0.2, u * 0.6 + v) * 0.3);   // cold reflection from the top left
        const edgeF = 1 - sstep(0, 60, inner), sp = spot(u, v) + edgeF * 0.25 + (spotOn(u, v) - 0.5) * 0.3;
        if (sp > 0.72) { const k = sstep(0.72, 0.8, sp); col = mix(col, [34, 26, 20], k * 0.85); if (sp < 0.76) col = mix(col, [140, 132, 116], 0.25 * (1 - Math.abs(sp - 0.74) / 0.02)); }
        if (inner < 4) col = col.map(q => q * (0.5 + 0.5 * inner / 4));
        col = col.map(q => q + pxNoise(X, Y, seed + 5) * 2);
      }
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * a;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 6. OIL LAMP FLAME (status marks, 30 x 32). A small brass burner with a
  //    wick. On: a teardrop flame, blue at its root, yellow-white in the
  //    middle, orange at the tip, with a warm glow. Off: a charred wick on
  //    the burner, a thin wisp of smoke.
  // ---------------------------------------------------------------------
  function flame(w, h, seed, opt) {
    opt = Object.assign({ scale: 1, on: false }, opt || {});
    const sc = opt.scale, W = Math.round(w * sc), H = Math.round(h * sc), c = canvas(W, H), g = c.getContext('2d'), r = mulberry32(seed);
    g.scale(sc, sc);
    const cx = w / 2, by = h - 7;
    if (opt.on) {
      const hg = g.createRadialGradient(cx, by - 9, 1, cx, by - 9, 14); hg.addColorStop(0, 'rgba(255,190,90,.5)'); hg.addColorStop(1, 'rgba(255,140,40,0)'); g.fillStyle = hg; g.fillRect(0, 0, w, h);
      const lean = (r() - 0.5) * 1.5;
      g.beginPath(); g.moveTo(cx, by - 1); g.bezierCurveTo(cx + 5, by - 4, cx + 3 + lean, by - 12, cx + lean, by - 20); g.bezierCurveTo(cx - 3 + lean, by - 12, cx - 5, by - 4, cx, by - 1); g.closePath();
      const fg = g.createLinearGradient(0, by, 0, by - 20); fg.addColorStop(0, '#4a6cff'); fg.addColorStop(0.15, '#fff6d0'); fg.addColorStop(0.55, '#ffd060'); fg.addColorStop(1, '#ff7a20'); g.fillStyle = fg; g.shadowColor = '#ffb050'; g.shadowBlur = 5; g.fill(); g.shadowBlur = 0;
    } else {
      g.strokeStyle = 'rgba(160,160,160,.35)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(cx, by - 2); g.bezierCurveTo(cx + 3, by - 7, cx - 3, by - 11, cx + 1, by - 17); g.stroke();
    }
    g.fillStyle = '#1a1210'; g.fillRect(cx - 1, by - 2, 2, 3);           // wick
    const bg = g.createLinearGradient(cx - 6, 0, cx + 6, 0); [[0, '#5a4214'], [0.3, '#ecd38a'], [0.7, '#8a6624'], [1, '#3a2a0c']].forEach(([o, cc]) => bg.addColorStop(o, cc));
    g.fillStyle = bg; g.beginPath(); g.moveTo(cx - 6, by + 1); g.lineTo(cx + 6, by + 1); g.lineTo(cx + 4.5, by + 5); g.lineTo(cx - 4.5, by + 5); g.closePath(); g.fill();
    return c;
  }

  global.TFManor = { linenfold, cornice, mourningPaper, jet, mirror, flame };
})(window);
