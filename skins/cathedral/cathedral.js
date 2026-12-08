/* Teller's Forge skin textures: "Cathedral Ship" (grimdark future fantasy).
 * Mood only (the big grimdark science-fantasy wargames and books); no look,
 * names, symbols, lettering or art is copied from them, and none of their
 * signature icons (skulls, eagles, cogs) appear. The chapel deck of a vast
 * old warship built like a cathedral: dark stone bays with tall pointed
 * windows of stained glass lit from outside, a blackened iron band with
 * brass strips, aged parchment pages in iron frames with brass corners,
 * worn brass plate buttons, a green phosphor screen in a brass bezel, and
 * wax seals with parchment prayer strips.
 * Uses ../lib/textures.js, ../imperial/imperial.js and ../medieval/medieval.js
 * (its beaten wrought-iron painter, so all iron follows Danny's wrought-iron rules:
 * beaten into shape, edges never straight, pitted and dented, a slight satin
 * sheen only on the lit high points). See SOURCES.md.
 * Every painter takes real screen pixels (W, H) plus opt.scale
 * (devicePixelRatio); light from the top left; nothing repeats: bay
 * widths, glass, stone and wear are rolled per bay, page and plate.
 */
(function (global) {
  'use strict';
  const T = global.TFTex, I = global.TFImp, M = global.TFMed;
  const { mulberry32, Fbm, Cells } = T;
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const sstep = (e0, e1, x) => { const t = clamp01((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const pxNoise = (X, Y, s) => { let n = Math.imul(X, 0x27d4eb2d) ^ Math.imul(Y + 0x9e37, 0x165667b1) ^ s; n ^= n >>> 15; n = Math.imul(n, 0x85ebca6b); n ^= n >>> 13; n = Math.imul(n, 0xc2b2ae35); n ^= n >>> 16; return (n >>> 0) / 4294967296 - 0.5; };
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  const chamferBox = (px, py, w, h, ch) => Math.min(px, py, w - px, h - py, (Math.min(px, w - px) + Math.min(py, h - py) - ch) * 0.7071);

  // distance to an equilateral pointed (lancet) arch window: half width a,
  // springing line ys, sill yb; each arc is centred on the opposite springing
  // point with radius 2a. Negative inside.
  function sdLancet(x, y, cx, a, ys, yb) {
    let d = Math.max(Math.abs(x - cx) - a, y - yb);
    if (y < ys) d = Math.max(Math.hypot(x - (cx - a), y - ys) - 2 * a, Math.hypot(x - (cx + a), y - ys) - 2 * a, y - yb);
    return d;
  }

  // ---------------------------------------------------------------------
  // 1. NAVE WALL (whole screen). Bays of dark coursed stone, each with its
  //    own width. A round pier stands at the left of every bay (lit on its
  //    left, shaded right, with fluting). In each bay a tall pointed window:
  //    wide bays get two lancets and a round oculus above under one arch.
  //    The glass is pieced from a warped cell field (one colour per piece,
  //    from deep ruby, cobalt, amber, green and pale gold), each piece a
  //    little brighter or darker, held in dark lead cames, crossed by iron
  //    saddle bars. Light comes from outside, so the glass also goes on a
  //    separate clear layer (c.glow) that the page lays over its darkening.
  //    The glass throws a faint coloured light onto the stone near it.
  // ---------------------------------------------------------------------
  // medieval glass is mostly deep blue and ruby, with amber, green, pale gold and a little purple
const GLASS = [[22, 40, 128], [30, 54, 150], [18, 34, 110], [140, 18, 22], [160, 26, 24], [190, 120, 26], [28, 96, 54], [214, 190, 118], [104, 28, 96]];
  const GLASS_W = [0.2, 0.16, 0.1, 0.17, 0.12, 0.09, 0.07, 0.06, 0.03];
  const pickGlass = t => { let a = 0; for (let k = 0; k < GLASS.length; k++) { a += GLASS_W[k]; if (t < a) return k; } return 0; };
  function nave(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const gl = canvas(W, H), gg = gl.getContext('2d'), gim = gg.createImageData(W, H), gd = gim.data;
    const cw = W / sc, ch = H / sc;
    const tone = Fbm(Math.max(4, Math.round(cw / 160)), Math.max(4, Math.round(ch / 160)), 4, r), soot = Fbm(Math.max(3, Math.round(cw / 300)), Math.max(3, Math.round(ch / 300)), 3, r);
    const glassCells = Cells(Math.max(6, Math.round(cw / 26)), Math.max(6, Math.round(ch / 26)), 1, r), warp = Fbm(Math.max(6, Math.round(cw / 60)), Math.max(6, Math.round(ch / 60)), 2, r);
    const pieceTone = Fbm(Math.max(6, Math.round(cw / 40)), Math.max(6, Math.round(ch / 40)), 2, r);
    // bays
    const bays = []; let x = -r() * 150;
    while (x < cw) { const bw = 230 + r() * 120, pier = 34 + r() * 8; bays.push({ x0: x, x1: x + bw, pier, twin: bw - pier > 250, top: ch * (0.1 + r() * 0.05), sill: ch * (0.86 + r() * 0.04), pal: Math.floor(r() * 8) }); x += bw; }
    // Easter egg (Danny): one plain d20 (no numbers) hidden in the glass of one medallion,
    // in a window fully on screen. Drawn as ten facets of pale glass in lead, seen point-on.
    { const vis = bays.filter(q => q.x0 > 0 && q.x1 < cw); const q = vis.length ? vis[Math.floor(r() * vis.length)] : bays[Math.floor(r() * bays.length)];
      const bw = q.x1 - q.x0, wl = q.pier + 14, wr = bw - 14, wc = (wl + wr) / 2, wa = (wr - wl) / 2, ys = q.top + wa * 1.75;
      const side = r() < 0.5 ? -1 : 1, lc = q.twin ? wc + side * ((wa - 5) / 2 + 2.5) : wc, mr = q.twin ? (wa - 5) / 2 - 3 : wa - 6;
      const nMax = Math.max(0, Math.floor((q.sill - mr - ys) / (mr * 2.3))), n = Math.floor(r() * (nMax + 1));
      const Rd = mr * 0.78, H = [], In = [];
      for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + k * Math.PI / 3; H.push([Math.cos(a) * Rd, Math.sin(a) * Rd]); }
      for (let k = 0; k < 3; k++) { const a = -Math.PI / 2 + k * 2 * Math.PI / 3; In.push([Math.cos(a) * Rd * 0.5, Math.sin(a) * Rd * 0.5]); }
      const tris = [[In[0], In[1], In[2]], [In[0], In[1], H[1]], [In[1], In[2], H[3]], [In[2], In[0], H[5]], [In[0], H[0], H[1]], [In[0], H[5], H[0]], [In[1], H[1], H[2]], [In[1], H[2], H[3]], [In[2], H[3], H[4]], [In[2], H[4], H[5]]];
      q.d20 = { x: lc, y: ys + n * mr * 2.3, R: Rd, tris, shade: [1.15, 0.95, 0.8, 1.0, 1.05, 1.2, 0.85, 0.7, 0.62, 0.9] }; }
    const segD = (px, py, a, b) => { const vx = b[0] - a[0], vy = b[1] - a[1], t = clamp01(((px - a[0]) * vx + (py - a[1]) * vy) / (vx * vx + vy * vy)); return Math.hypot(px - a[0] - vx * t, py - a[1] - vy * t); };
    const inTri = (px, py, t) => { const s = (a, b) => (b[0] - a[0]) * (py - a[1]) - (b[1] - a[1]) * (px - a[0]); const d1 = s(t[0], t[1]), d2 = s(t[1], t[2]), d3 = s(t[2], t[0]); return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0)); };
    // stone courses (shared heights so courses run across bays, as built)
    const courses = []; let y = -r() * 30; while (y < ch) { const hgt = 34 + r() * 20; courses.push([y, y + hgt]); y += hgt; }
    const course = py => { for (let k = 0; k < courses.length; k++) if (py < courses[k][1]) return k; return courses.length - 1; };
    for (let Y = 0; Y < H; Y++) {
      const py = (Y + 0.5) / sc, ci = course(py), cy0 = courses[ci][0], cy1 = courses[ci][1];
      for (let X = 0; X < W; X++) {
        const i = (Y * W + X) * 4, px = (X + 0.5) / sc, u = px / cw, v = py / ch;
        let b = bays[0]; for (const q of bays) if (px >= q.x0 && px < q.x1) { b = q; break; }
        const lx = px - b.x0, bw = b.x1 - b.x0;
        let col, glow = 0, gcol = null;
        // stone: coursed blocks, hairline joints, each block its own tone
        const blockW = 70 + ((ci * 37) % 5) * 9, bx = Math.floor((px + ci * 31.7) / blockW), jx = ((px + ci * 31.7) % blockW + blockW) % blockW;
        const bt = pxNoise(bx, ci, seed + 4) * 0.16;
        let k = (0.82 + 0.3 * tone(u, v) + bt) * (1 - 0.35 * sstep(0.45, 0.8, soot(u, v))) * (1 + pxNoise(X, Y, seed) * 0.06);
        if (py - cy0 < 1.2 || jx < 1.2) k *= 0.45; else if (py - cy0 < 2.4 || jx < 2.4) k *= 1.12;
        col = [74 * k, 68 * k, 62 * k];
        // window
        const wl = b.pier + 14, wr = bw - 14, wc = (wl + wr) / 2, wa = (wr - wl) / 2, ys = b.top + wa * 1.75;
        const dOut = sdLancet(lx, py, wc, wa, ys, b.sill);
        if (dOut < 6) {
          if (dOut > 0) col = col.map(q => q * (0.55 + 0.45 * sstep(0, 6, dOut)));                       // deep splayed reveal
          else {
            // tracery: plate tracery cut from the same stone as the wall. Twin windows: two
            // lancets with a large oculus filling the head. Openings show by a soft chamfer:
            // the rim facing the light (lower right of a hole) is lit, the upper-left rim shaded.
            let stone = dOut > -4, inner = dOut, ig = null;
            if (b.twin) {
              const ia = (wa - 5) / 2, lc = wc - ia - 2.5, rc = wc + ia + 2.5, iys = ys + wa * 0.12;
              const oy = b.top + wa * 0.62, orr = wa * 0.34;
              const f = (x, y) => Math.min(sdLancet(x, y, lc, ia, iys, b.sill - 1), sdLancet(x, y, rc, ia, iys, b.sill - 1), Math.hypot(x - wc, y - oy) - orr);
              inner = f(lx, py); if (inner > -0.5) stone = true;
              if (inner > -0.5 && inner < 3) ig = [f(lx + 0.5, py) - f(lx - 0.5, py), f(lx, py + 0.5) - f(lx, py - 0.5)];
            }
            if (stone) {
              let k = 0.88;
              if (dOut > -4) k *= 0.8 + 0.25 * sstep(-4, 0, dOut) * 0 + 0.1;                 // outer reveal
              if (ig) k *= 1 - (ig[0] + ig[1]) * 0.35 * (1 - sstep(0, 3, inner));            // chamfer: gradient points out of the hole
              col = col.map(q => q * k);
            }
            else {
              const wu = u + (warp(u, v) - 0.5) * 0.012, wv = v + (warp(u + 0.3, v) - 0.5) * 0.012, cl = glassCells(wu, wv);
              const lead = clamp01(1 - (cl.f2 - cl.f1) * 26 / 1.6 * 0.5);
              // medallions: each lancet is a column of round panels; inside a medallion the colours run
              // ruby/gold/pale, between them a blue ground, ringed by a pale border, as in real windows
              const lc0 = b.twin ? (lx < wc ? wc - (wa - 5) / 2 - 2.5 : wc + (wa - 5) / 2 + 2.5) : wc, mr = b.twin ? (wa - 5) / 2 - 3 : wa - 6;
              const my = Math.round((py - ys) / (mr * 2.3)) * mr * 2.3 + ys, md = Math.hypot(lx - lc0, py - my);
              const inMed = md < mr * 0.92, ring = Math.abs(md - mr * 0.92) < 2.2;
              let gi = pickGlass(cl.id);
              if (inMed) gi = [3, 4, 5, 7, 6, 1][Math.floor(cl.id * 6)]; else if (gi > 2 && cl.id < 0.85) gi = Math.floor(cl.id * 3);
              if (ring) gi = 7;
              const pal = GLASS[gi]; let gcol0;
              const bright = 0.75 + 0.35 * pieceTone(u, v) + (cl.id - 0.5) * 0.25;
              const bar = Math.abs(((py - b.top) % 46) - 23) > 22 ? 1 : 0;                              // iron saddle bars
              const opaque = gi < 0 ? Math.max(lead2, bar) : Math.max(sstep(0.35, 0.6, lead), bar, ring && Math.abs(md - mr * 0.92) > 1.4 ? 1 : 0);
              let lead2 = 0;
              if (b.d20) { const dx = lx - b.d20.x, dy = py - b.d20.y;
                if (Math.hypot(dx, dy) < b.d20.R * 1.02) for (let t = 0; t < 10; t++) { const tr = b.d20.tris[t]; if (inTri(dx, dy, tr)) {
                  gi = -1; gcol = [214, 190, 118].map(q => q * b.d20.shade[t]);
                  lead2 = Math.min(segD(dx, dy, tr[0], tr[1]), segD(dx, dy, tr[1], tr[2]), segD(dx, dy, tr[2], tr[0])) < 1.3 ? 1 : 0; break; } } }
              if (gi >= 0) gcol = pal.map(q => q * bright);
              gcol = mix(gcol, [70, 62, 70], 0.3);                    // softened toward the room (Danny: lower contrast)
              glow = 1 - opaque;
              col = mix(gcol, [22, 19, 17], opaque * 0.85);
            }
          }
        }
        // round pier at the left of the bay
        if (lx < b.pier) {
          const t = lx / b.pier, nrm = Math.cos(Math.PI * (t - 0.5)), lit = 0.55 + 0.6 * (1 - t) * nrm;
          const flute = 0.9 + 0.1 * Math.cos(t * Math.PI * 10);
          col = [88 * lit * flute, 80 * lit * flute, 72 * lit * flute];
          col = col.map(q => q * (0.9 + 0.2 * tone(u, v)) * (1 + pxNoise(X, Y, seed + 2) * 0.05));
        } else if (!glow && dOut > 0) {
          // faint coloured light from the glass onto the stone beside it
          const sp = Math.exp(-dOut / 40) * 0.12; col = mix(col, GLASS[b.pal], sp);
        }
        d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
        if (glow > 0) { gd[i] = gcol[0]; gd[i + 1] = gcol[1]; gd[i + 2] = gcol[2]; gd[i + 3] = 255 * glow * 0.72; }
      }
    }
    g.putImageData(im, 0, 0);
    const sharp = canvas(W, H); sharp.getContext('2d').putImageData(gim, 0, 0);
    gg.filter = `blur(${Math.round(6 * sc)}px)`; gg.globalAlpha = 0.35; gg.drawImage(sharp, 0, 0);
    gg.filter = 'none'; gg.globalAlpha = 1; gg.drawImage(sharp, 0, 0);
    c.glow = gl;
    return c;
  }

  // ---------------------------------------------------------------------
  // 2. IRON BAND (header, its own size). Blackened forged iron: dark scale
  //    with pits and a little rust in the low spots, a faint satin sheen on
  //    the high points, edged top and bottom with worn brass strips set with
  //    domed brass rivets.
  // ---------------------------------------------------------------------
  function ironBand(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, strip: 7 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc, st = opt.strip, scale = Fbm(Math.max(4, Math.round(cw / 30)), Math.max(2, Math.round(ch / 30)), 4, r), rust = Fbm(Math.max(4, Math.round(cw / 14)), Math.max(2, Math.round(ch / 14)), 3, r);
    const pitc = Cells(Math.max(8, Math.round(cw / 7)), Math.max(3, Math.round(ch / 7)), 1, r), wear = Fbm(Math.max(4, Math.round(cw / 90)), 2, 3, r);
    const rivGap = 64 + r() * 20, rivOff = r() * rivGap;
    const bt = T.brass(W, H, seed + 21, { stroke: Math.round(14 * sc), strength: 0.22, tarnishAmt: 0.4 }).getContext('2d').getImageData(0, 0, W, H).data;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      let col;
      const inStrip = py < st || py > ch - st;
      if (inStrip) {
        const sy = py < st ? py / st : (ch - py) / st, lit = py < st ? 1 - sy : sy;
        // the Tavern Table brass grain, shaded by the strip's rounded profile
        const sh = 0.62 + 0.5 * Math.sin(Math.PI * sy) * (py < st ? 1 : 0.75) + (wear(u, v) - 0.5) * 0.2;
        col = [bt[i] * sh, bt[i + 1] * sh, bt[i + 2] * sh].map(q => Math.min(255, q));
        if (sy < 0.12) col = col.map(q => q * (py < st ? 1.2 : 0.5));
        // domed rivets along the strip
        const rx = ((px - rivOff) % rivGap + rivGap) % rivGap - rivGap / 2, ry = py < st ? py - st / 2 : py - (ch - st / 2), rr = Math.hypot(rx, ry);
        if (rr < 3.2) { const lt = clamp01(0.55 - (rx + ry) / 4.5); col = mix([90, 64, 24], [255, 232, 160], lt); }
        else if (rr < 4) col = col.map(q => q * 0.55);
      } else {
        const pit = pitc(u, v), pd = 1 - sstep(0.02, 0.09, pit.f1) * 1;
        let k = 0.75 + 0.5 * scale(u, v) + pxNoise(X, Y, seed) * 0.08;
        const pitDark = (pit.id > 0.7 ? 1 - sstep(0.0, 0.07, pit.f1) : 0);
        k *= 1 - 0.5 * pitDark;
        let base = [34 * k, 32 * k, 31 * k];
        base = mix(base, [92, 46, 22], pitDark * 0.6 * sstep(0.5, 0.75, rust(u, v)));
        const sheen = sstep(0.62, 0.85, scale(u, v)) * 0.18 * (1 - v * 0.6); base = mix(base, [150, 150, 152], sheen);
        if (py - st < 3) base = base.map(q => q * 0.6);                                     // shadow under the brass strip
        col = base.map(q => q * 0.5);                                                       // backing, mostly hidden by the plate
      }
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    // the band itself: beaten wrought iron (Medieval painter), fitted between the brass strips
    const ih = Math.round((ch - 2 * st + 4) * sc), S = Math.round(st * sc), strips = canvas(W, H);
    strips.getContext('2d').drawImage(c, 0, 0);
    // forged in separate plates (each its own beaten outline), riveted where they meet; then blackened
    for (let x0 = -4, k = 0; x0 < cw; k++) {
      const pw = 240 + r() * 140, ph = ih / sc, P = M.ironPlate(Math.round((pw + 6) * sc), ih, seed + 9 + k * 17, { scale: sc, rivets: [[9, ph / 2], [pw - 3, ph / 2]] });
      g.drawImage(P, Math.round(x0 * sc), Math.round((st - 2) * sc)); x0 += pw;
    }
    g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = 'rgb(120,114,108)'; g.fillRect(0, S, W, H - 2 * S); g.restore();
    // brass strips back on top of the plate's ragged edge, so they read as clamping it
    g.drawImage(strips, 0, 0, W, S, 0, 0, W, S); g.drawImage(strips, 0, H - S, W, S, 0, H - S, W, S);
    return c;
  }

  // ---------------------------------------------------------------------
  // 3. PARCHMENT PAGE IN AN IRON FRAME (pages, each its own size). Aged
  //    parchment from the shared library sheet, toned darker and browner,
  //    with smoke-darkened edges, held in a blackened iron frame (same scale
  //    and pits as the band) with a worn brass cap at each corner, lit from
  //    the top left. Clear outside so the corners can be cut.
  // ---------------------------------------------------------------------
  function page(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, fw: 11 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d');
    const cw = W / sc, ch = H / sc, fw = opt.fw;
    const S = Math.max(W, H), sheet = T.parchmentSheet(Math.min(2048, S), seed + 1);
    g.drawImage(sheet, 0, 0, S, S);
    const im = g.getImageData(0, 0, W, H), d = im.data;
    const scale = Fbm(Math.max(4, Math.round(cw / 30)), Math.max(4, Math.round(ch / 30)), 4, r), pitc = Cells(Math.max(8, Math.round(cw / 7)), Math.max(8, Math.round(ch / 7)), 1, r);
    const smoke = Fbm(Math.max(4, Math.round(cw / 70)), Math.max(4, Math.round(ch / 70)), 3, r);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const e = chamferBox(px, py, cw, ch, 10), a = clamp01(e * sc);
      if (a <= 0) { d[i + 3] = 0; continue; }
      let col;
      const tl = Math.min(px, py) < Math.min(cw - px, ch - py);
      if (false) {
      } else {
        const p = [d[i], d[i + 1], d[i + 2]];
        const ed = Math.max(0, e - fw), burn = (1 - sstep(0, 26, ed)) * 0.55 + sstep(0.62, 0.85, smoke(u, v)) * 0.18;
        col = [p[0] * 0.88, p[1] * 0.8, p[2] * 0.66];
        col = mix(col, [70, 44, 22], burn);
      }
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * a;
    }
    g.clearRect(0, 0, W, H); g.putImageData(im, 0, 0);
    // the frame: four bars of beaten wrought iron (Medieval painter: ragged edges, dents, pits,
    // satin only on the high points), riveted, then blackened; each casts its own soft shadow
    const bar = (x, y, w, h, k) => {
      const riv = []; if (w > h) for (let t = 26; t < w - 20; t += 70 + r() * 30) riv.push([t, h / 2]); else for (let t = 26; t < h - 20; t += 70 + r() * 30) riv.push([w / 2, t]);
      const P = M.ironPlate(Math.round(w * sc), Math.round(h * sc), seed + 31 + k * 7, { scale: sc, rivets: riv, rivetR: 2.6 });
      const pg = P.getContext('2d'); pg.globalCompositeOperation = 'source-atop'; pg.fillStyle = 'rgba(20,16,12,.38)'; pg.fillRect(0, 0, P.width, P.height);
      g.drawImage(P, Math.round(x * sc), Math.round(y * sc));
    };
    const bw = fw + 6;
    bar(-3, 4, bw, ch - 8, 0); bar(cw - bw + 3, 4, bw, ch - 8, 1); bar(4, -3, cw - 8, bw, 2); bar(4, ch - bw + 3, cw - 8, bw, 3);
    // cast brass corner caps, lit from the top left, with a rivet; no outline
    const capTex = T.brass(Math.round(40 * sc), Math.round(40 * sc), seed + 77, { stroke: Math.round(14 * sc), strength: 0.22, tarnishAmt: 0.45 }), capPat = g.createPattern(capTex, 'repeat');
    capPat.setTransform(new DOMMatrix([1 / sc, 0, 0, 1 / sc, 0, 0]));
    g.save(); g.scale(sc, sc);
    for (const [fx, fy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      g.save(); g.translate(fx ? cw : 0, fy ? ch : 0); g.scale(fx ? -1 : 1, fy ? -1 : 1);
      const path = () => { g.beginPath(); g.moveTo(10, 0); g.lineTo(32, 0); g.lineTo(32, 6); g.lineTo(6, 32); g.lineTo(0, 32); g.lineTo(0, 10); g.closePath(); };
      g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 2.5 * sc; g.shadowOffsetX = (fx ? -1.2 : 1.2) * sc; g.shadowOffsetY = (fy ? -1.8 : 1.8) * sc;
      // the Tavern Table brass grain, then light from the top left laid over it
      path(); g.fillStyle = capPat; g.fill(); g.shadowColor = 'transparent';
      const gr = g.createLinearGradient(fx ? 32 : 0, fy ? 32 : 0, fx ? 0 : 32, fy ? 0 : 32);
      gr.addColorStop(0, 'rgba(255,244,210,.28)'); gr.addColorStop(0.45, 'rgba(255,244,210,0)'); gr.addColorStop(0.55, 'rgba(40,24,0,0)'); gr.addColorStop(1, 'rgba(40,24,0,.45)');
      path(); g.fillStyle = gr; g.fill();
      const rg = g.createRadialGradient(10.5, 10.5, 0.3, 12, 12, 3.4); rg.addColorStop(0, '#fff0c0'); rg.addColorStop(1, '#6a4c18');
      g.beginPath(); g.arc(12, 12, 3.2, 0, 7); g.fillStyle = rg; g.fill();
      g.restore();
    }
    g.restore();
    return c;
  }

  // ---------------------------------------------------------------------
  // 4. BRASS PLATE BUTTONS (each button, its own size). Worn cast brass
  //    from the shared brass painter (short-stroke noise, tarnish in the
  //    low spots), cut to a plate with clipped corners, a lit top-left rim
  //    and a dark lower-right rim, set in a black recess. The face is
  //    polished brighter at the middle where hands press it; a domed rivet
  //    at each end where the plate is long enough, never under the text.
  // ---------------------------------------------------------------------
  function brassPlate(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, textW: 0 }, opt || {});
    const sc = opt.scale, c = canvas(W, H), g = c.getContext('2d');
    const cw = W / sc, ch = H / sc;
    g.drawImage(T.brass(W, H, seed, { tarnishAmt: 0.45, stroke: Math.round(14 * sc), strength: 0.22 }), 0, 0);
    const im = g.getImageData(0, 0, W, H), d = im.data;
    // Danny: no cartoon outlines. The plate's edge shows only by its bevel (lit from the
    // top left, from the slope of a height ramp) and a soft shadow it casts, never a line.
    const room = (cw - opt.textW) / 2, riv = room > 30 ? [[16, ch / 2], [cw - 16, ch / 2]] : [], m = 2.5;
    const inside = (px, py) => chamferBox(px - m * 0.5, py - m * 0.5, cw - m * 2, ch - m * 2, 7);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc;
      const e = inside(px, py), a = clamp01(e * sc + 0.5);
      const sA = 0.45 * clamp01((inside(px - 1.2, py - 1.8) + 2) / 3);
      if (a <= 0) { d[i] = 10; d[i + 1] = 7; d[i + 2] = 3; d[i + 3] = 255 * sA; continue; }
      let col = [d[i], d[i + 1], d[i + 2]];
      if (e < 4.5) {
        const hx = sstep(0, 4.5, inside(px + 0.5, py)) - sstep(0, 4.5, inside(px - 0.5, py)), hy = sstep(0, 4.5, inside(px, py + 0.5)) - sstep(0, 4.5, inside(px, py - 0.5));
        const k = 1 + (hx + hy) * 1.6;                                           // slopes facing the top left are lit
        col = col.map(q => Math.min(255, q * k));
      } else { const cxn = (px / cw - 0.5) * 2, cyn = (py / ch - 0.5) * 2, pol = Math.exp(-(cxn * cxn * 1.2 + cyn * cyn * 1.6)) * 0.18; col = col.map(q => Math.min(255, q * (1 + pol))); }
      for (const [rx0, ry0] of riv) { const rx = px - rx0, ry = py - ry0, rr = Math.hypot(rx, ry), rs = Math.hypot(rx - 0.8, ry - 1.1); if (rr < 4.2) col = mix(col, mix([80, 56, 18], [255, 232, 160], clamp01(0.55 - (rx + ry) / 6)), clamp01((4.2 - rr) * sc)); else if (rs < 5.2) col = col.map(q => q * (0.7 + 0.3 * sstep(3.6, 5.2, rs))); }
      const oa = a + sA * (1 - a), f = a / oa;
      d[i] = lerp(10, col[0], f); d[i + 1] = lerp(7, col[1], f); d[i + 2] = lerp(3, col[2], f); d[i + 3] = 255 * oa;
    }
    g.clearRect(0, 0, W, H); g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 5. PHOSPHOR SCREEN (hero card, its own size). An old green phosphor
  //    tube behind thick curved glass, in a heavy brass bezel: near-black
  //    green at the edges, a soft glow toward the middle, darker rounded
  //    corners where the tube curves away, a faint window reflection at the
  //    top left. No scanlines or other repeating pattern.
  // ---------------------------------------------------------------------
  function phosphor(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, bz: 12 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d');
    const cw = W / sc, ch = H / sc, bz = opt.bz;
    g.drawImage(T.brass(W, H, seed + 3, { tarnishAmt: 0.5, stroke: Math.round(14 * sc), strength: 0.22 }), 0, 0);
    const im = g.getImageData(0, 0, W, H), d = im.data, cloud = Fbm(3, 3, 3, r);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const e = chamferBox(px, py, cw, ch, 12), a = clamp01(e * sc);
      if (a <= 0) { d[i + 3] = 0; continue; }
      let col = [d[i], d[i + 1], d[i + 2]];
      const tl = Math.min(px, py) < Math.min(cw - px, ch - py);
      if (e < bz) { if (e < 2) col = col.map(q => q * (tl ? 1.3 : 0.5)); else if (e > bz - 2.5) col = col.map(q => q * (tl ? 0.4 : 1.25)); }
      else {
        // tube face: rounded rectangle inside the bezel, corners fall off
        const sx = (px - cw / 2) / (cw / 2 - bz), sy = (py - ch / 2) / (ch / 2 - bz);
        const edge = Math.pow(Math.pow(Math.abs(sx), 6) + Math.pow(Math.abs(sy), 6), 1 / 6);
        const glow = Math.exp(-(sx * sx * 0.8 + sy * sy * 0.8)) * 0.6 + 0.12 * cloud(u, v);
        let k = (1 - sstep(0.88, 1.0, edge)) * glow;
        col = [6 + 20 * k, 12 + 64 * k, 8 + 30 * k];
        col = col.map(q => q + sstep(0.6, 0, u * 0.7 + v) * 10 + pxNoise(X, Y, seed) * 2);
        if (e < bz + 3) col = col.map(q => q * (0.4 + 0.6 * (e - bz) / 3));
      }
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * a;
    }
    g.clearRect(0, 0, W, H); g.putImageData(im, 0, 0);
    return c;
  }

  // wax seal with parchment prayer strips (status marks and decoration)
  function seal(w, h, seed, opt) { return I.waxSeal(w, h, seed, Object.assign({ wax: '#8e1a12', ribbon: '#d6c49a' }, opt || {})); }

  global.TFCath = { nave, ironBand, page, brassPlate, phosphor, seal };
})(window);
