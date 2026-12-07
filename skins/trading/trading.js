/* Teller's Forge skin textures: "Trading Post" (18th century, colonial).
 * Derived from the Georgian Study (../imperial/imperial.js): same laid paper,
 * deckled edges, wax seals and gold tooling, moved to a colonial trading
 * company's office in a hot country. New here: whitewashed lime plaster walls,
 * a pine tea-chest header with stencilled shipping marks, woven cane buttons
 * and a red lacquer hero panel, all a little faded by the sun.
 * Uses ../lib/textures.js (TFTex) and ../imperial/imperial.js (TFImp). See SOURCES.md.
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

  // 1. WHITEWASHED LIME PLASTER (whole screen). Lime plaster is laid on by
  //    trowel in broad overlapping sweeps, then limewashed: the wash is
  //    thin and uneven, so the warm plaster shows through in soft clouds,
  //    and in a few places the wash has flaked right off. A one-pixel tooth,
  //    a few hairline cracks (Worley cell borders, masked to patches).
  function limewash(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, wash: '#eee9dc', plaster: '#c9ab84', flakes: 1, cracks: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc, S = Math.max(cw, ch);
    const thin = Fbm(Math.max(3, Math.round(cw / 260)), Math.max(3, Math.round(ch / 260)), 5, r);
    const trowel = Fbm(Math.max(4, Math.round(cw / 120)), Math.max(4, Math.round(ch / 120)), 3, r);
    const flake = Fbm(Math.max(4, Math.round(cw / 90)), Math.max(4, Math.round(ch / 90)), 5, r);
    const crack = Cells(Math.max(4, Math.round(cw / 140)), Math.max(4, Math.round(ch / 140)), 1, r), crackMask = Fbm(4, 4, 3, r);
    const Wa = hex(opt.wash), Pl = hex(opt.plaster);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, u = X / W, v = Y / H;
      // trowel sweeps: soft ridges along one slant
      const sweep = Math.sin(((X + Y * 0.6) / sc) / 38 + trowel(u, v) * 9) * 0.025;
      let show = sstep(0.55, 0.85, thin(u, v)) * 0.35;                      // plaster showing through thin wash
      const fl = flake(u, v), off = sstep(0.74, 0.76, fl) * opt.flakes;                  // wash flaked off: crisp edge
      show = Math.max(show, off);
      const lip = off > 0 && off < 1 ? 0.06 : 0;
      const k = 1 + sweep + pxNoise(X, Y, seed) * 0.05 - lip;
      let R = lerp(Wa[0], Pl[0], show) * k, G = lerp(Wa[1], Pl[1], show) * k, B = lerp(Wa[2], Pl[2], show) * k;
      const q = crack(u, v), cl = (1 - sstep(0.004, 0.012, q.f2 - q.f1)) * sstep(0.6, 0.7, crackMask(u, v)) * opt.cracks;
      R *= 1 - cl * 0.35; G *= 1 - cl * 0.36; B *= 1 - cl * 0.38;
      d[i] = R; d[i + 1] = G; d[i + 2] = B; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // 1b. COLONIAL RED BRICK, FLEMISH BOND (whole screen), as in colonial Boston.
  //    Flemish bond: every course alternates a long brick (stretcher) and a
  //    brick end (header); the next course shifts so each header sits over
  //    the middle of a stretcher. Colonial builders often used darker,
  //    glazed headers (burnt in the hottest part of the kiln), which make the
  //    checkered look. Each brick gets its own colour, a soft fBm tone, a
  //    one-pixel tooth, a few pits, and softened, slightly chipped edges.
  //    The lime mortar is pale and sits a little back, so the top of each
  //    joint is in shadow (light from the top left).
  function brick(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, size: 1.3, glazed: 0.5, vary: 1 }, opt || {});
    const sc = opt.scale * opt.size, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const BL = 44, BH = 13, J = 2.4, HD = (BL - J) / 2;                     // stretcher, height, joint, header length
    const unit = BL + J + HD + J;                                            // one stretcher + one header
    const tone = Fbm(Math.max(4, Math.round(W / sc / 30)), Math.max(4, Math.round(H / sc / 30)), 4, r), mortarN = Fbm(Math.max(4, Math.round(W / sc / 20)), Math.max(4, Math.round(H / sc / 20)), 3, r);
    const pal = [[150, 62, 40], [164, 74, 46], [138, 56, 38], [172, 86, 56], [128, 50, 34], [158, 70, 50]], glaze = [[78, 62, 64], [92, 70, 68], [70, 56, 60]];
    const hash = (a, b) => { let n = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ seed; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = X / sc, py = Y / sc, u = X / W, v = Y / H;
      const row = Math.floor(py / (BH + J)), ly = py - row * (BH + J);
      const off = row % 2 ? BL / 2 + J + HD / 2 : 0;                        // each header sits over the middle of a stretcher
      const xx = px + off, cell = Math.floor(xx / unit), lu = xx - cell * unit;
      let isHeader, lx, len, id;
      if (lu < BL + J) { isHeader = false; lx = lu; len = BL; id = cell * 2; } else { isHeader = true; lx = lu - BL - J; len = HD; id = cell * 2 + 1; }
      const inX = lx < len, inY = ly < BH;
      if (!inX || !inY) {                                                     // mortar joint
        const m = 0.88 + (mortarN(u, v) - 0.5) * 0.18 + hash(X, Y) * 0.08 - 0.04;
        const sh = (!inY && ly - BH < J * 0.55) || (!inX && lx - len < J * 0.45) ? 0.72 : 1;   // shadow under the brick above / beside
        d[i] = 205 * m * sh; d[i + 1] = 196 * m * sh; d[i + 2] = 178 * m * sh; d[i + 3] = 255; continue;
      }
      const h1 = hash(id, row), h2 = hash(id + 7, row + 3);
      let col = isHeader && h1 < opt.glazed ? glaze[(h2 * glaze.length) | 0] : pal[(h1 * pal.length) | 0];
      if (opt.vary < 1) col = col.map((x, q) => lerp([152, 66, 44][q], x, opt.vary));
      const e = Math.min(lx, len - lx, ly, BH - ly);                          // distance to the brick's edge
      let k = 0.92 + (tone(u * 1.0, v) - 0.5) * 0.3 * opt.vary + (hash(X, Y) * 0.12 - 0.06) * opt.vary + (h2 - 0.5) * 0.1 * opt.vary;
      k *= 0.82 + 0.18 * sstep(0, 1.4, e);                                     // softened edges
      if (ly < 1.2) k *= 1.08; if (lx < 1.2) k *= 1.04;                        // lit top-left arris
      if (hash(X >> 1, Y >> 1) > 0.992) k *= 0.6;                              // small pits
      if (isHeader && h1 < opt.glazed) k *= 1 + Math.max(0, 0.18 - Math.abs(ly / BH - 0.3)) * 0.8;   // glaze sheen
      d[i] = col[0] * k; d[i + 1] = col[1] * k; d[i + 2] = col[2] * k; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // 1c. WHITEWASHED BRICK (whole screen): the Flemish-bond brick under a coat
  //    of limewash, as on many colonial interior walls. The wash is thick in
  //    most places, so the bricks only show as a faint relief (their light
  //    and shade carried through the wash) and as a warm tint where the wash
  //    is thin; in a few patches it has flaked off and the red brick shows.
  function washedBrick(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, wash: '#dbd2c0' }, opt || {});
    const sc = opt.scale, r = mulberry32(seed + 9), c = brick(W, H, seed, { scale: sc }), g = c.getContext('2d'), im = g.getImageData(0, 0, W, H), d = im.data;
    const cw = W / sc, ch = H / sc, Wa = hex(opt.wash);
    const thin = Fbm(Math.max(3, Math.round(cw / 220)), Math.max(3, Math.round(ch / 220)), 5, r), flake = Fbm(Math.max(4, Math.round(cw / 110)), Math.max(4, Math.round(ch / 110)), 5, r);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, u = X / W, v = Y / H;
      const lum = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 110;           // brick light and shade
      const fl = flake(u, v), off = sstep(0.75, 0.77, fl);
      const cover = (1 - off) * (0.9 - sstep(0.5, 0.85, thin(u, v)) * 0.32);
      const k = 0.86 + 0.14 * Math.min(1.4, lum) + pxNoise(X, Y, seed + 4) * 0.04 - (off > 0 && off < 1 ? 0.08 : 0);
      for (let q = 0; q < 3; q++) d[i + q] = lerp(d[i + q], Wa[q] * k, cover);
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // 1d. OLD PLASTER WITH FALLEN PATCHES (whole screen), Danny's idea: a lime
  //    plaster wall where a few patches have fallen away and the red brick
  //    shows through. The patches come from a slow fBm threshold with a
  //    crumbly edge (fine noise). The plaster is a thick layer, so it casts a
  //    shadow onto the brick along the patch edges that face away from the
  //    light (top left), and its broken edge catches a thin light lip on the
  //    lit side. Crumbs of plaster and mortar cling to the brick near the edge.
  function fallenPlaster(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, amount: 0.25 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed + 21), cw = W / sc, ch = H / sc;
    const P = limewash(W, H, seed + 1, { scale: sc, wash: '#e2d8c4', plaster: '#c8b293', flakes: 0, cracks: 0.35 }), Bk = brick(W, H, seed, { scale: sc, size: 2, glazed: 0, vary: 0.5 });
    const pd = P.getContext('2d').getImageData(0, 0, W, H).data, c = Bk, g = c.getContext('2d'), im = g.getImageData(0, 0, W, H), d = im.data;
    const big = Fbm(Math.max(3, Math.round(cw / 220)), Math.max(3, Math.round(ch / 220)), 5, r), crumbly = Fbm(Math.max(8, Math.round(cw / 9)), Math.max(8, Math.round(ch / 9)), 2, r);
    const th = 1 - opt.amount * 1.6 + 0.12;                                  // higher = fewer patches
    const fallen = (px, py) => big(px / cw, py / ch) + (crumbly(px / cw, py / ch) - 0.5) * 0.05 > th ? 1 : 0;
    const L = 3.2;                                                           // plaster thickness in page px (shadow length)
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = X / sc, py = Y / sc;
      const f = fallen(px, py);
      if (!f) {
        // plaster: the broken edge is dark where it faces away from the light (top-left rim of a hole) and lit where it faces the light (bottom-right rim)
        const lip = fallen(px + 1.2, py + 1.2) ? 0.8 : fallen(px - 1.2, py - 1.2) ? 1.12 : 1;
        d[i] = pd[i] * lip; d[i + 1] = pd[i + 1] * lip; d[i + 2] = pd[i + 2] * lip; continue;
      }
      // brick: in the plaster's shadow just below-right of an edge, crumbs near any edge
      let sh = 1;
      for (let s2 = 1; s2 <= 3; s2++) if (!fallen(px - L * s2 / 3, py - L * s2 / 3)) { sh = 0.55 + 0.12 * s2; break; }
      let near = 0; for (const [ox, oy] of [[3, 0], [-3, 0], [0, 3], [0, -3]]) if (!fallen(px + ox, py + oy)) near = 1;
      const crumb = near && crumbly(px / cw * 1.7 + 0.3, py / ch * 1.7) > 0.62 ? 0.75 : 0;
      for (let q = 0; q < 3; q++) d[i + q] = lerp(d[i + q] * sh, pd[i + q] * 0.92, crumb);
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // 1e. TIMBER FRAME WITH BRICK FILL (whole screen), Danny's idea: a
  //    half-timbered wall. Hewn oak posts, rails and a few diagonal braces
  //    make the frame; each panel between them is filled with brick
  //    (nogging) and plastered over, and the plaster has fallen away in
  //    places to show the brick (the fallenPlaster painter). The timbers stand
  //    a little proud of the plaster, so they cast a short shadow onto it on
  //    the side away from the light (light from the top left), and the
  //    plaster has shrunk back from the wood in a thin dark crack. Timber:
  //    weathered oak, grain and colour streaks along each member, a few long
  //    drying checks, adze-hewn edges that wander a pixel or two, lit arris
  //    on the edge facing the light, darker arris on the other.
  function timberFrame(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, bay: 600, row: 450, amount: 0.25, oak: '#6e5640', oakDark: '#3e2e20' }, opt || {});
    const sc = opt.scale, r = mulberry32(seed + 77), cw = W / sc, ch = H / sc;
    const c = fallenPlaster(W, H, seed, { scale: sc, amount: opt.amount }), g = c.getContext('2d'), im = g.getImageData(0, 0, W, H), d = im.data;
    const OAK = hex(opt.oak), DARK = hex(opt.oakDark);
    // --- layout in page px: members are segments with a half width
    const M = [], nb = Math.max(2, Math.round(cw / opt.bay)), nr = Math.max(1, Math.round(ch / opt.row));
    const off = (r() - 0.5) * opt.bay * 0.4, bw = cw / nb;
    const xs = []; for (let i = -1; i <= nb + 1; i++) xs.push(i * bw + off + (r() - 0.5) * 18);
    const ys = []; for (let j = 0; j <= nr; j++) ys.push(j === 0 ? -40 : j === nr ? ch + 40 : j * ch / nr + (r() - 0.5) * 30);
    const add = (x0, y0, x1, y1, hw, kind) => M.push({ x0, y0, x1, y1, hw, kind, len: Math.hypot(x1 - x0, y1 - y0),
      s: Fbm(6, 2, 4, r), w: Fbm(8, 1, 3, r), fib: Fbm(40, 24, 3, r), checks: [0, 1, 2].map(() => ({ v: (r() - 0.5) * 1.3, a: r(), b: r(), on: r() < 0.6 })), tone: 0.85 + r() * 0.3 });
    // braces first (posts and rails cut over their ends), then rails, then posts
    for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < ys.length - 1; j++) {
      if (r() > 0.32) continue;
      const lx = xs[i] + 19, rx = xs[i + 1] - 19, ty = j === 0 ? -30 : ys[j] + 16, by = j + 1 === ys.length - 1 ? ch + 30 : ys[j + 1] - 16;
      if (by - ty < 120) continue;
      if (r() < 0.5) add(lx, by, rx, ty, 13, 2); else add(lx, ty, rx, by, 13, 2);
    }
    for (let j = 1; j < ys.length - 1; j++) add(-20, ys[j], cw + 20, ys[j] + (r() - 0.5) * 6, 16, 1);
    for (let i = 0; i < xs.length; i++) add(xs[i], -20, xs[i] + (r() - 0.5) * 6, ch + 20, 19, 0);
    for (const m of M) { const p = m.hw + 4; m.bx0 = Math.min(m.x0, m.x1) - p; m.bx1 = Math.max(m.x0, m.x1) + p; m.by0 = Math.min(m.y0, m.y1) - p; m.by1 = Math.max(m.y0, m.y1) + p;
      m.ux = (m.x1 - m.x0) / m.len; m.uy = (m.y1 - m.y0) / m.len; m.lit = (-m.uy) * -1 + m.ux * -1 > 0 ? 1 : -1; }   // which side faces the top-left light
    // --- mask: index of the top member covering each physical pixel, plus its (u, v)
    const id = new Int16Array(W * H).fill(-1), U = new Float32Array(W * H), V = new Float32Array(W * H);
    const inside = (m, px, py) => { const dx = px - m.x0, dy = py - m.y0, u = dx * m.ux + dy * m.uy, v = -dx * m.uy + dy * m.ux;
      if (u < 0 || u > m.len) return null; const hw = m.hw + (m.w(u / m.len, 0.3) - 0.5) * 2.6 + (m.w(u / m.len, 0.7) - 0.5) * 1.2 * Math.sign(v);
      return Math.abs(v) <= hw ? [u, v, hw] : null; };
    const HW = new Float32Array(W * H);
    M.forEach((m, k) => {
      const X0 = Math.max(0, Math.floor(m.bx0 * sc)), X1 = Math.min(W - 1, Math.ceil(m.bx1 * sc)), Y0 = Math.max(0, Math.floor(m.by0 * sc)), Y1 = Math.min(H - 1, Math.ceil(m.by1 * sc));
      for (let Y = Y0; Y <= Y1; Y++) for (let X = X0; X <= X1; X++) {
        const q = inside(m, X / sc, Y / sc); if (!q) continue;
        const i = Y * W + X; id[i] = k; U[i] = q[0]; V[i] = q[1]; HW[i] = q[2];
      }
    });
    const sh = Math.round(2.6 * sc), gap = Math.max(1, Math.round(0.9 * sc));
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = Y * W + X, o = i * 4, k = id[i];
      if (k < 0) {
        // plaster or brick beside the frame: shrinkage crack, then the timber's shadow
        let f = 1;
        for (const [ox, oy] of [[gap, 0], [-gap, 0], [0, gap], [0, -gap]]) { const xx = X + ox, yy = Y + oy; if (xx >= 0 && yy >= 0 && xx < W && yy < H && id[yy * W + xx] >= 0) { f = 0.5; break; } }
        if (f === 1) for (let s2 = 1; s2 <= sh; s2++) { const xx = X - s2, yy = Y - s2; if (xx >= 0 && yy >= 0 && id[yy * W + xx] >= 0) { f = 0.62 + 0.3 * s2 / sh; break; } }
        if (f < 1) { d[o] *= f; d[o + 1] *= f; d[o + 2] *= f; }
        continue;
      }
      const m = M[k], u = U[i], v = V[i], hw = HW[i], vn = v / hw;
      const streak = m.s(u / 900, (vn + 1) * 0.5), fine = m.s(u / 160 + 0.37, (vn + 1) * 0.5 * 3);
      let t = clamp01(0.35 + (streak - 0.5) * 1.4 + (fine - 0.5) * 0.6) ;
      let col = [lerp(DARK[0], OAK[0], t), lerp(DARK[1], OAK[1], t), lerp(DARK[2], OAK[2], t)];
      let kf = m.tone * (1 + pxNoise(X, Y, seed) * 0.12 + pxNoise(X >> 1, (u * 0.3) | 0, seed + k) * 0.06);
      // grain lines along the length
      const vv = v + (m.s(u / 500, 0.5) - 0.5) * 10;                         // grain drifts slowly across the member
      const fib = m.fib((u / 900) % 1, ((vv / 60) % 1 + 1) % 1);               // long fibres: stretched along, fine across
      kf *= 1 + (fib - 0.5) * 0.5;
      const gl = Math.sin(vv * 1.3 + fib * 4); kf *= 1 - sstep(0.7, 1, gl) * 0.16;
      // drying checks: long thin dark splits along the grain
      for (const ck of m.checks) if (ck.on) { const cu = u / m.len, a = Math.min(ck.a, ck.b), b = Math.max(ck.a, ck.b);
        if (cu > a && cu < b && Math.abs(v - ck.v * hw) < 0.55 + 0.4 * sstep(0, 0.1, Math.min(cu - a, b - cu))) kf *= 0.45; }
      // rounded hewn arris: lit on the side facing the light, dark on the other
      const e = hw - Math.abs(v), side = Math.sign(v) === m.lit ? 1 : -1;
      if (e < 2.2) kf *= side > 0 ? 1 + (1 - e / 2.2) * 0.32 : 1 - (1 - e / 2.2) * 0.45;
      d[o] = col[0] * kf; d[o + 1] = col[1] * kf; d[o + 2] = col[2] * kf;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // 2b. SLATE LINTEL (header, its own size): New England slate, the stone
  //    Boston's carvers cut their lettering into in the 1700s. Dark blue-grey,
  //    split along its cleavage, so the face shows long, faint, wavy layers
  //    running lengthwise and a few low ridges where a layer broke off; a fine
  //    one-pixel tooth, a little rusty iron staining here and there, and a
  //    rare bright mica speck. The edges are dressed: a lit bevel along the top
  //    and a dark one along the bottom. The title is V-cut into it in CSS.
  function slate(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, base: '#3f454c', dark: '#2b3036', rust: '#5a4636' }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc;
    const tone = Fbm(Math.max(3, Math.round(cw / 240)), 2, 5, r), layer = Fbm(Math.max(4, Math.round(cw / 90)), 3, 4, r), warp = Fbm(Math.max(3, Math.round(cw / 300)), 2, 3, r), rust = Fbm(Math.max(3, Math.round(cw / 160)), 3, 4, r);
    const B = hex(opt.base), D = hex(opt.dark), R = hex(opt.rust);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const t = clamp01((tone(u, v) - 0.3) * 1.5);
      let col = [lerp(B[0], D[0], t), lerp(B[1], D[1], t), lerp(B[2], D[2], t)];
      // cleavage layers: thin lengthwise bands that wander
      const lv = py + (warp(u, v) - 0.5) * 10, band = layer(u, ((lv / 5) % 3 + 3) % 3 / 3);
      let k = 1 + (band - 0.5) * 0.14 + pxNoise(X, Y, seed) * 0.06;
      const step = Math.sin(lv * 0.9 + band * 3);                           // a low ridge where a layer broke off
      k *= 1 + sstep(0.92, 0.99, step) * 0.07 - sstep(0.92, 0.99, -step) * 0.05;
      const rs = sstep(0.66, 0.85, rust(u, v)) * 0.35;
      col = [lerp(col[0], R[0], rs), lerp(col[1], R[1], rs), lerp(col[2], R[2], rs)];
      if (pxNoise(X, Y, seed + 7) > 0.4985) k *= 1.6;                        // mica
      const e = Math.min(py, ch - py);
      if (e < 2) k *= py < ch / 2 ? 1.35 : 0.6; else if (e < 4) k *= py < ch / 2 ? 1.12 : 0.82;
      d[i] = col[0] * k; d[i + 1] = col[1] * k; d[i + 2] = col[2] * k; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // 2c. SOLID OAK SIGNBOARD (header, its own size), Danny's idea: one solid
  //    board of oak, the shop's name board, not crate planks. The shared plank
  //    wood as a single board (oakTable opt.oneBoard) in a warm, oiled oak,
  //    with a moulded edge: a rounded lit arris along the top and left, a dark
  //    one along the bottom and right, and a routed groove set in from the
  //    edge. The title is carved in and gilded in CSS (the .gilt gold).
  function signboard(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, cw = W / sc, ch = H / sc;
    const c = T.oakTable(W, H, seed, { scale: sc, oneBoard: true, light: [150, 110, 70], dark: [84, 56, 33], ringDepth: 0.42, fibre: 0.45, size: 0.8 });
    const g = c.getContext('2d'), im = g.getImageData(0, 0, W, H), d = im.data;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc;
      const top = py, bot = ch - py, lef = px, rig = cw - px, e = Math.min(top, bot, lef, rig);
      let k = 1;
      if (e < 3.5) { const lit = (e === top || e === lef) ? 1 : -1, t = 1 - e / 3.5; k *= lit > 0 ? 1 + t * 0.35 : 1 - t * 0.5; }
      // routed groove 7 px in: dark on its upper-left wall, lit on its lower-right wall
      const gIn = 7, gW = 1.6, gt = Math.min(top - gIn, bot - gIn, lef - gIn, rig - gIn);
      if (Math.abs(gt) < gW) { const upperLeft = Math.min(top, lef) - gIn === gt; const s = gt / gW; k *= (s < 0) === upperLeft ? 0.6 : 1.18; }
      d[i] *= k; d[i + 1] *= k; d[i + 2] *= k;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // 2. TEA-CHEST HEADER (its own size): the side of a pine tea chest, pale
  //    deal boards (the shared plank wood in light pine), dusty. The shipping
  //    marks are stencilled in CSS and worn with a noise mask (stencilMask).
  function teaChest(W, H, seed, opt) {
    return T.oakTable(W, H, seed, Object.assign({ light: [200, 174, 136], dark: [138, 110, 76], ringDepth: 0.38, fibre: 0.4, size: 0.8 }, opt || {}));
  }
  // a worn-stencil mask: mostly opaque, with patchy dry-brush gaps and specks
  function stencilMask(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const n = Fbm(Math.max(4, Math.round(W / sc / 40)), Math.max(2, Math.round(H / sc / 40)), 4, r);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, a = sstep(0.3, 0.42, n(X / W, Y / H) + pxNoise(X, Y, seed) * 0.25);
      d[i] = d[i + 1] = d[i + 2] = 0; d[i + 3] = 255 * (0.35 + 0.65 * a);
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // 3. WOVEN CANE BUTTON (each button, its own size): chair cane, the flat
  //    glossy strips of rattan bark woven over and under. Drawn as two sets
  //    of flat strips (across and down) in a plain weave; each strip is lit
  //    where it comes up over its neighbour and shaded where it dives under
  //    (the Modo weave procedural idea), with a fine gloss streak along it
  //    and dark gaps between. A plain band behind the lettering keeps the
  //    words readable (opt.textW): the weave fades to a smooth sanded patch.
  function cane(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, cane: '#d2ad6c', gap: '#4a3218', textW: null }, opt || {});
    const sc = opt.scale, c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc, P = 8, Cn = hex(opt.cane), Gp = hex(opt.gap);
    const tx0 = opt.textW == null ? cw / 2 : (cw - opt.textW) / 2 - 3, tx1 = cw - tx0;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = X / sc, py = Y / sc;
      const ix = Math.floor(px / P), iy = Math.floor(py / P), fx = px / P - ix, fy = py / P - iy;
      const overH = (ix + iy) % 2 === 0;                                   // which strip is on top here
      const inH = fy > 0.05 && fy < 0.95, inV = fx > 0.05 && fx < 0.95;   // tight weave: only a hairline between strips   // inside a strip (gaps between)
      let k, col = Cn;
      if (inH && (overH || !inV)) {         // across strip on top
        const dive = Math.sin(((px / P) % 2) / 2 * Math.PI);              // rises and dives along its length
        k = 0.9 + 0.1 * (overH ? dive : 0.4) + Math.max(0, 1 - Math.abs(fy - 0.35) * 6) * 0.05;
      } else if (inV) {                     // down strip on top
        const dive = Math.sin(((py / P) % 2) / 2 * Math.PI);
        k = 0.86 + 0.1 * (!overH ? dive : 0.4) + Math.max(0, 1 - Math.abs(fx - 0.35) * 6) * 0.05;
      } else { k = 0.75; }                                                  // hairline shadow, same cane colour
      k += pxNoise(X, Y, seed) * 0.02;
      // smooth band behind the words
      const band = opt.textW == null ? 0 : sstep(0, 3, Math.min(px - tx0, tx1 - px)) * sstep(0, 3, Math.min(py - ch * 0.2, ch * 0.8 - py));
      const R = lerp(col[0] * k, Cn[0] * 1.02, band), G2 = lerp(col[1] * k, Cn[1] * 1.02, band), B = lerp(col[2] * k, Cn[2] * 1.02, band);
      d[i] = R; d[i + 1] = G2; d[i + 2] = B; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // 3b. MILK-PAINTED PINE BUTTON (each button, its own size). Milk paint
  //    (milk protein, lime and earth pigment) dries flat and chalky, slightly
  //    uneven, with faint brush marks along the board. Worn through to the
  //    pine only near the rim where hands rub it, sparse, never under the
  //    lettering (opt.textW), as on Danny's Wildlands buttons.
  function milkPaint(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, paint: '#2f4a6b', textW: null }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = teaChest(W, H, seed, { scale: sc, size: 0.6 }), g = c.getContext('2d'), im = g.getImageData(0, 0, W, H), d = im.data;
    const cw = W / sc, ch = H / sc, P = hex(opt.paint);
    const wear = Fbm(Math.max(4, Math.round(cw / 10)), Math.max(2, Math.round(ch / 10)), 4, r), cloud = Fbm(Math.max(3, Math.round(cw / 40)), 2, 3, r);
    const tx0 = opt.textW == null ? cw : (cw - opt.textW) / 2 - 4, tx1 = cw - tx0;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = X / sc, py = Y / sc, u = X / W, v = Y / H;
      const rim = Math.min(px, py, cw - px, ch - py);
      const underText = px > tx0 && px < tx1 && py > ch * 0.2 && py < ch * 0.8;
      let worn = underText ? 0 : (1 - sstep(1, 4, rim)) * sstep(0.6, 0.66, wear(u, v));   // sparse
      const cover = 1 - worn;
      const brush = pxNoise((X / (4 * sc)) | 0, Y, seed) * 0.05;               // faint brush marks along the board
      const k = 0.94 + (cloud(u, v) - 0.5) * 0.14 + brush + pxNoise(X, Y, seed + 3) * 0.03;
      const lip = worn > 0.05 && worn < 0.95 ? 1.12 : 1;                       // chalky lip where the paint film ends
      for (let q = 0; q < 3; q++) d[i + q] = lerp(d[i + q], P[q] * k * lip, cover);
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // 3c. PEWTER PLATE (each button, its own size). Pewter is a soft tin alloy:
  //    dull grey, its polish soft rather than mirror-bright, faintly mottled,
  //    and it darkens with age where hands do not rub it, so the rim is
  //    darker than the middle. The shared brass painter (speckle and a short
  //    motion blur) in grey, very gentle, then the rim darkening and a few
  //    soft dents near the edge, never under the lettering (opt.textW).
  function pewter(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, textW: null }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = T.brass(W, H, seed, { stroke: Math.max(1, Math.round(5 * sc)), strength: 0.07, hi: '#cfcfc9', lo: '#77786f', tarnish: '#56574f', tarnishAmt: 0.18 });
    const g = c.getContext('2d'), im = g.getImageData(0, 0, W, H), d = im.data, cw = W / sc, ch = H / sc;
    const mott = Fbm(Math.max(3, Math.round(cw / 25)), 2, 4, r), dents = Cells(Math.max(3, Math.round(cw / 14)), 2, 1, r);
    const tx0 = opt.textW == null ? cw : (cw - opt.textW) / 2 - 4, tx1 = cw - tx0;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = X / sc, py = Y / sc, u = X / W, v = Y / H;
      const rim = Math.min(px, py, cw - px, ch - py), underText = px > tx0 && px < tx1 && py > ch * 0.2 && py < ch * 0.8;
      let k = 1 + (mott(u, v) - 0.5) * 0.1 - (1 - sstep(0, 6, rim)) * 0.22;   // aged, darker rim
      const q = dents(u, v);
      if (!underText && q.id > 0.8) k -= (1 - sstep(0.04, 0.11, q.f1)) * 0.1;  // a soft dent here and there
      d[i] *= k; d[i + 1] *= k; d[i + 2] *= k;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // 4. RED LACQUER PANEL (hero card, its own size): the lacquered lid of a
  //    tea or document box from the East India trade. Deep red, glossy but
  //    sun-faded toward one corner, with fine age crazing (hairlines along
  //    Worley cell borders, faint) and one worn gilt line round the edge.
  function lacquer(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, red: '#4e140e', faded: '#6e3324', gold: '#c7a04c' }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc;
    const craze = Cells(Math.max(6, Math.round(cw / 26)), Math.max(4, Math.round(ch / 26)), 1, r), tone = Fbm(3, 3, 4, r);
    const Rd = hex(opt.red), Fd = hex(opt.faded), fa = r() * 6.283, fx = Math.cos(fa), fy = Math.sin(fa);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, u = X / W, v = Y / H;
      const sun = clamp01(((u - 0.5) * fx + (v - 0.5) * fy) * 1.2 + 0.3) * 0.55 + (tone(u, v) - 0.5) * 0.2;
      const q = craze(u, v), cr = (1 - sstep(0.006, 0.02, q.f2 - q.f1)) * 0.22;
      const k = 1 + pxNoise(X, Y, seed) * 0.03 - cr;
      for (let ch2 = 0; ch2 < 3; ch2++) d[i + ch2] = lerp(Rd[ch2], Fd[ch2], clamp01(sun)) * k;
      d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    g.save(); g.scale(sc, sc);
    g.setLineDash([]); g.lineWidth = 1;
    g.strokeStyle = 'rgba(25,4,1,.5)'; g.strokeRect(9.6, 9.5, cw - 19, ch - 19);
    g.strokeStyle = opt.gold; g.globalAlpha = 0.85; g.strokeRect(10, 10, cw - 19, ch - 19);
    g.restore();
    return c;
  }

  global.TFTrade = { limewash, brick, washedBrick, fallenPlaster, timberFrame, slate, signboard, teaChest, stencilMask, cane, milkPaint, pewter, lacquer, ledger: I.laidPaper, deckle: I.deckle, waxSeal: I.waxSeal };
})(window);
