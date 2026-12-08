/* Teller's Forge skin: "Tea House" (Japan, Edo period).
 * The guest room of a tea house in Edo: a wall of shoji screens lit from
 * behind by daylight (paper in a pale wooden lattice, a few panes patched
 * with newer paper), a dark cedar beam for the header with bronze nail
 * covers, washi paper pages with long kozo fibres, red negoro lacquer
 * buttons worn through to black at the rims, an indigo-dyed cotton panel
 * with white running stitches (sashiko) for the hero, and small paper
 * lamps (andon) for status.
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
  const sdRound = (px, py, w, h, rr) => { const qx = Math.abs(px - w / 2) - (w / 2 - rr), qy = Math.abs(py - h / 2) - (h / 2 - rr); return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - rr; };

  // pale wood (hinoki), shared by the lattice and the lamp frames
  function hinoki(u, v, n, X, Y, seed) { return [196, 166, 124].map(q => q * (0.92 + (n - 0.5) * 0.16) + pxNoise(X, Y, seed) * 3); }

  // ---------------------------------------------------------------------
  // 1. SHOJI WALL (whole screen). Sliding screens, each its own width: a
  //    pale hinoki frame (stiles and rails) holding a lattice (kumiko) of
  //    thin bars, washi paper pasted on the far side and lit from behind by
  //    daylight (brightest high in the middle). A few panes carry a patch of
  //    newer, whiter paper. Below runs a dark wooden kick rail. The paper
  //    light also goes on a clear layer (c.glow) laid over the room's
  //    darkening, so the screens glow. Bars stand in front of the paper:
  //    lit on top, darker underneath (raised).
  // ---------------------------------------------------------------------
  function shoji(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, glow: 0.78 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const gl = canvas(W, H), gg = gl.getContext('2d'), gim = gg.createImageData(W, H), gd = gim.data;
    const form = Fbm(Math.max(10, Math.round(cw / 14)), Math.max(10, Math.round(ch / 14)), 4, r), fib = Fbm(Math.max(30, Math.round(cw / 3)), Math.max(30, Math.round(ch / 3)), 2, r);
    const woodN = Fbm(Math.max(4, Math.round(cw / 60)), Math.max(30, Math.round(ch / 3)), 3, r), woodH = Fbm(Math.max(30, Math.round(cw / 3)), Math.max(4, Math.round(ch / 60)), 3, r), stain = Fbm(Math.max(3, Math.round(cw / 200)), Math.max(3, Math.round(ch / 200)), 4, r);
    const kick = ch - (46 + r() * 10), topRail = -4;
    const screens = []; let x = -r() * 140; while (x < cw) { const w = 170 + r() * 50; const cols = Math.max(2, Math.round((w - 20) / 34)), rows = Math.max(4, Math.round((kick - topRail - 20) / 46)); screens.push({ x, w, cols, rows, patches: [] }); x += w; }
    for (const s of screens) for (let n = 0; n < (r() < 0.6 ? 1 : 0) + (r() < 0.25 ? 1 : 0); n++) s.patches.push([Math.floor(r() * s.cols), Math.floor(r() * s.rows)]);
    const stile = 10, rail = 10, bar = 2.6;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      let col, glow = 0;
      if (py >= kick) {
        // kick rail: dark stained wood, its top edge lit (it stands proud)
        col = [70, 48, 32].map(q => q * (0.9 + (woodH(u, v) - 0.5) * 0.3) + pxNoise(X, Y, seed) * 3);
        if (py < kick + 2) col = col.map(q => q * 1.4); else if (py > ch - 3) col = col.map(q => q * 0.7);
      } else {
        let si = 0; while (si < screens.length - 1 && px >= screens[si + 1].x) si++;
        const s = screens[si], lx = px - s.x, ly = py - topRail, ih = kick - topRail;
        const inStile = lx < stile || lx > s.w - stile, inRail = ly < rail || ly > ih - rail;
        if (inStile || inRail) {
          col = hinoki(u, v, inStile ? woodN(u, v) : woodH(u, v), X, Y, seed);
          // frame edges: lit on the upper-left faces, dark on the lower-right faces (raised); a dark meeting line between screens
          const el = inStile ? Math.min(lx, s.w - lx) : 99;
          if (inStile && (lx < 0.8 || s.w - lx < 0.8)) col = col.map(q => q * 0.5);
          else if (inStile && lx > stile - 1.2 && lx < stile) col = col.map(q => q * 0.72);
          else if (inStile && s.w - lx > stile - 1.2 && s.w - lx < stile + 0.01) col = col.map(q => q * 1.12);
          else if (inRail && ly > rail - 1.2 && ly < rail && !inStile) col = col.map(q => q * 0.72);
          else if (inRail && ih - ly > rail - 1.2 && ih - ly < rail && !inStile) col = col.map(q => q * 1.12);
          void el;
        } else {
          const gx = (lx - stile) / ((s.w - 2 * stile) / s.cols), gy = (ly - rail) / ((ih - 2 * rail) / s.rows);
          const cx = Math.floor(gx), cy = Math.floor(gy), fx = (gx - cx) * (s.w - 2 * stile) / s.cols, fy = (gy - cy) * (ih - 2 * rail) / s.rows;
          const cwid = (s.w - 2 * stile) / s.cols, chei = (ih - 2 * rail) / s.rows;
          const bx = Math.min(fx, cwid - fx), by = Math.min(fy, chei - fy);
          if (bx < bar / 2 || by < bar / 2) {
            const vert = bx < by;
            col = hinoki(u, v, vert ? woodN(u, v) : woodH(u, v), X, Y, seed).map(q => q * 0.96);
            // a bar's light side faces up-left: the half nearer the top (or left) is lit, the far half shaded
            const side = vert ? (fx < cwid / 2 ? -1 : 1) : (fy < chei / 2 ? -1 : 1), t = (vert ? bx : by) / (bar / 2);
            col = col.map(q => q * (1 + (side > 0 ? 0.12 : -0.18) * (1 - t)));
          } else {
            // the paper: bright, lit from behind; faint formation and fibres; the bars throw a soft shadow down-right on it
            const patched = s.patches.some(([a, b]) => a === cx && b === cy);
            let L = 0.82 + 0.18 * Math.exp(-((u - 0.5) * (u - 0.5) * 2.5 + (v - 0.35) * (v - 0.35) * 4));
            L *= 0.98 + (form(u, v) - 0.5) * 0.05 + (fib(u, v) - 0.5) * 0.05;
            L *= 1 - sstep(0.55, 0.85, stain(u, v)) * 0.12;                     // age: faint yellowing in patches
            if (patched) L *= 1.06;
            const shd = (Math.min(bx, by) < bar / 2 + 2.2 && (fx - bar / 2 < 2.2 || fy - bar / 2 < 2.2)) ? 0.92 : 1;
            const tint = patched ? [246, 244, 236] : mix([244, 236, 214], [230, 214, 178], sstep(0.55, 0.85, stain(u, v)) * 0.6);
            col = tint.map(q => q * L * shd * 0.8 + pxNoise(X, Y, seed + 5) * 2);
            glow = opt.glow * L * shd;
          }
        }
      }
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
      if (glow > 0) { gd[i] = col[0] * 1.15; gd[i + 1] = col[1] * 1.12; gd[i + 2] = col[2] * 1.05; gd[i + 3] = 255 * glow; }
    }
    g.putImageData(im, 0, 0); gg.putImageData(gim, 0, 0);
    c.glow = gl;
    return c;
  }

  // ---------------------------------------------------------------------
  // 2. CEDAR BEAM (header, its own size). A dark-stained sugi (cedar)
  //    beam: straight grain, a soft oiled sheen, its lower edge in shadow,
  //    and a row of bronze nail covers (kugikakushi), plain rounded
  //    squares with a raised rim, spaced along it (never behind the title,
  //    which sits at the left). The title is painted in shell white (CSS).
  // ---------------------------------------------------------------------
  function beam(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, clearLeft: 640 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const wood = T.oakTable(W, H, seed + 2, { scale: sc, oneBoard: true, light: [92, 62, 40], dark: [44, 28, 18], ringDepth: 0.45, fibre: 0.5, size: 0.7 });
    const wd = wood.getContext('2d').getImageData(0, 0, W, H).data, c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const covers = []; let x = opt.clearLeft + 40 + r() * 40; while (x < cw - 300) { covers.push(x); x += 260 + r() * 60; }
    const cy = ch / 2, cs = 13;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc;
      let col = [wd[i], wd[i + 1], wd[i + 2]];
      col = col.map(q => q * (1 + sstep(0.5, 0.15, py / ch) * 0.12));
      if (py < 2) col = col.map(q => q * 1.3); else if (py > ch - 6) col = col.map(q => q * (0.85 - (py - ch + 6) * 0.05));
      for (const cx of covers) {
        const sd = sdRound(px - cx + cs, py - cy + cs, cs * 2, cs * 2, 5);
        if (sd < 0) {
          const e = -sd, gx = sdRound(px - cx + cs + 0.5, py - cy + cs, cs * 2, cs * 2, 5) - sdRound(px - cx + cs - 0.5, py - cy + cs, cs * 2, cs * 2, 5), gy = sdRound(px - cx + cs, py - cy + cs + 0.5, cs * 2, cs * 2, 5) - sdRound(px - cx + cs, py - cy + cs - 0.5, cs * 2, cs * 2, 5);
          let b = [150, 112, 60].map(q => q * (0.9 + pxNoise(X >> 1, Y >> 1, seed + 3) * 0.12));
          b = mix(b, [70, 96, 74], sstep(0.2, 0.5, pxNoise(Math.floor(px / 3), Math.floor(py / 3), seed + 8) + 0.5) * 0.25);   // a little patina
          const face = (gx + gy);
          if (e < 2.5) b = b.map(q => q * (1 - face * 0.4));                 // raised rim: bright facing top-left
          else if (e < 4.5) b = b.map(q => q * (1 + face * 0.25));           // inside the rim the face dips: dark under the upper-left rim
          else { const dx = px - cx, dy = py - cy; b = b.map(q => q * (1 - (dx + dy) / (cs * 4))); }
          col = mix(col, b, clamp01(e * sc + 0.5));
        } else if (sd < 3) col = col.map(q => q * (1 - 0.35 * (1 - sd / 3) * clamp01((px - cx + py - cy) / cs + 0.6)));   // cast shadow down-right
      }
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 3. WASHI (each page, its own size). Handmade kozo paper: warm white,
  //    soft cloudy formation, long thin bark fibres lying every which way
  //    (some paler, some darker), a soft deckle edge.
  // ---------------------------------------------------------------------
  function washi(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const form = Fbm(Math.max(8, Math.round(cw / 10)), Math.max(8, Math.round(ch / 10)), 4, r), tone = Fbm(3, 3, 4, r), edgeN = Fbm(Math.max(8, Math.round(cw / 5)), Math.max(8, Math.round(ch / 5)), 3, r);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const e = Math.min(px, py, cw - px, ch - py), a = clamp01((e - 1.5 - (edgeN(u, v) - 0.5) * 3) * sc * 0.6 + 0.5);
      if (a <= 0) { d[i + 3] = 0; continue; }
      const col = [238, 230, 212].map(q => q * (0.96 + (form(u, v) - 0.5) * 0.08 + (tone(u, v) - 0.5) * 0.05) + pxNoise(X, Y, seed) * 3);
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * a;
    }
    g.putImageData(im, 0, 0);
    // fibres: thin curved strands, 1 screen px wide
    g.save(); g.lineWidth = Math.max(0.6, sc * 0.5); g.lineCap = 'round';
    const n = Math.round(cw * ch / 420);
    for (let k = 0; k < n; k++) {
      let x = r() * cw, y = r() * ch, ang = r() * Math.PI * 2; const len = 8 + r() * 26, dark = r() < 0.35;
      if (Math.min(x, y, cw - x, ch - y) < 4) continue;
      g.strokeStyle = dark ? `rgba(150,120,80,${0.08 + r() * 0.1})` : `rgba(255,252,244,${0.25 + r() * 0.3})`;
      g.beginPath(); g.moveTo(x * sc, y * sc);
      for (let s = 0; s < len; s += 2) { ang += (r() - 0.5) * 0.5; x += Math.cos(ang) * 2; y += Math.sin(ang) * 2; g.lineTo(x * sc, y * sc); }
      g.stroke();
    }
    g.restore();
    return c;
  }

  // ---------------------------------------------------------------------
  // 4. NEGORO LACQUER (each button, its own size). Red cinnabar urushi over
  //    a black undercoat on a wooden tablet with rounded edges. Hands have
  //    worn the red through to black along the rim and at the corners (the
  //    high spots), never in the middle under the text. A soft gloss; the
  //    tablet is raised: lit on top, dark below.
  // ---------------------------------------------------------------------
  function negoro(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, textW: 60 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const wearN = Fbm(Math.max(8, Math.round(cw / 4)), Math.max(5, Math.round(ch / 4)), 4, r), tone = Fbm(Math.max(3, Math.round(cw / 40)), 3, 3, r);
    const m = 3, rr = 6, tw = opt.textW;
    const red = [168, 46, 30], black = [24, 16, 14];
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const sd = sdRound(px - m, py - m, cw - 2 * m, ch - 2 * m, rr), e = -sd;
      if (sd > 0) { const sh = 0.5 * clamp01((rr + 2 - sdRound(px - m - 1, py - m - 2, cw - 2 * m, ch - 2 * m, rr) - rr) / 3.5); d[i] = 8; d[i + 1] = 4; d[i + 2] = 2; d[i + 3] = 255 * sh; continue; }
      const a = clamp01(e * sc + 0.5);
      // wear: strong at the rim, a little more at the corners, nothing over the text
      const corner = Math.min(px, cw - px) < 14 && Math.min(py, ch - py) < 14 ? 0.18 : 0;
      const textZone = Math.abs(px - cw / 2) < tw / 2 + 8 && e > 6 ? 1 : 0;
      const wearAmt = (1 - sstep(0.5, 4, e)) * 0.5 + corner - textZone;
      const worn = sstep(0.6, 0.7, wearN(u, v) + wearAmt * 0.45) * 0.92;   // red thinned to black, a soft worn edge
      let col = mix(red.map(q => q * (0.94 + (tone(u, v) - 0.5) * 0.12)), black, worn);
      // raised edge
      const gx = sdRound(px - m + 0.5, py - m, cw - 2 * m, ch - 2 * m, rr) - sdRound(px - m - 0.5, py - m, cw - 2 * m, ch - 2 * m, rr);
      const gy = sdRound(px - m, py - m + 0.5, cw - 2 * m, ch - 2 * m, rr) - sdRound(px - m, py - m - 0.5, cw - 2 * m, ch - 2 * m, rr);
      const face = (gx + gy) * (1 - sstep(0, 3, e));
      col = col.map(q => q * (1 - face * 0.4));
      // gloss: a soft band near the top
      const gl = sstep(0.45, 0.12, v) * sstep(0, 0.25, v) * (0.6 + 0.4 * (1 - u));
      col = col.map(q => q + gl * 34 + pxNoise(X, Y, seed) * 2.5);
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * a;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // 4b. BLACK URUSHI WITH GOLD MAKI-E (buttons, each its own size). Deep
  //     glossy black lacquer on a rounded wooden tablet: a thin sprinkled-gold
  //     line set in from the rim, a cloud of fine gold dust (nashiji) thickest
  //     in the end corners and fading toward the middle, never under the text,
  //     and a broad soft reflection of the lit shoji across the top half.
  function makie(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, textW: 60 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const tone = Fbm(Math.max(3, Math.round(cw / 30)), 3, 3, r), dust = Fbm(Math.max(6, Math.round(cw / 10)), Math.max(4, Math.round(ch / 10)), 3, r);
    const m = 3, rr = 6, tw = opt.textW, inset = 5.5;
    const black = [20, 15, 13], gold = [232, 190, 100];
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const sd = sdRound(px - m, py - m, cw - 2 * m, ch - 2 * m, rr), e = -sd;
      if (sd > 0) { const sh = 0.5 * clamp01((rr + 2 - sdRound(px - m - 1, py - m - 2, cw - 2 * m, ch - 2 * m, rr) - rr) / 3.5); d[i] = 8; d[i + 1] = 4; d[i + 2] = 2; d[i + 3] = 255 * sh; continue; }
      const a = clamp01(e * sc + 0.5);
      let col = black.map(q => q * (0.9 + (tone(u, v) - 0.5) * 0.2));
      // gold: the inset line, then dust that thickens toward the end corners, kept off the text
      const line = Math.max(0, 1 - Math.abs(e - inset) * sc / 0.9) * (0.75 + pxNoise(X, Y, seed + 3) * 0.5);
      const clearText = Math.abs(px - cw / 2) < tw / 2 + 12 ? 0 : 1;
      const endW = Math.max(0, (Math.abs(px - cw / 2) - tw / 2 - 12) / Math.max(1, cw / 2 - tw / 2 - 12));
      const dens = clamp01(endW * 1.1 + (dust(u, v) - 0.5) * 0.6) * clamp01((e - inset - 1.5) / 2) * clearText;
      const fleck = ((pxNoise(X, Y, seed + 11) + 1) / 2) > 1 - dens * 0.22 ? 0.85 : 0;
      const gk = Math.max(line, fleck);
      col = mix(col, gold.map(q => q * (0.85 + pxNoise(X, Y, seed + 5) * 0.15)), gk);
      // raised edge: lit on top, dark below
      const gx = sdRound(px - m + 0.5, py - m, cw - 2 * m, ch - 2 * m, rr) - sdRound(px - m - 0.5, py - m, cw - 2 * m, ch - 2 * m, rr);
      const gy = sdRound(px - m, py - m + 0.5, cw - 2 * m, ch - 2 * m, rr) - sdRound(px - m, py - m - 0.5, cw - 2 * m, ch - 2 * m, rr);
      const rim = 1 - sstep(0, 3, e);
      col = col.map(q => q + rim * (-(gx + gy)) * 40);
      // gloss: a broad, soft reflection of the lit paper screens across the upper half (a large soft area, no streaks)
      const gl = sstep(0.62, 0.18, v) * sstep(0.02, 0.2, v) * (0.55 + 0.45 * (1 - u));
      col = col.map((q, k) => q + gl * [58, 56, 50][k] + pxNoise(X, Y, seed) * 1.5);
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * a;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------------
  // 5. INDIGO CLOTH (hero card, its own size). Hand-dyed cotton (aizome):
  //    deep indigo, uneven where the dye took, plain weave with slubby
  //    threads, the edge turned under, and a border of white running
  //    stitches (sashiko): each stitch one straight line, even gaps.
  // ---------------------------------------------------------------------
  function indigo(W, H, seed, opt) {
    opt = Object.assign({ scale: 1 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), cw = W / sc, ch = H / sc;
    const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const dye = Fbm(Math.max(3, Math.round(cw / 60)), Math.max(3, Math.round(ch / 60)), 4, r), slubW = Fbm(Math.max(3, Math.round(cw / 40)), Math.max(40, Math.round(ch / 1.5)), 2, r), slubF = Fbm(Math.max(40, Math.round(cw / 1.5)), Math.max(3, Math.round(ch / 40)), 2, r);
    const pitch = 1.6;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      const e = Math.min(px, py, cw - px, ch - py), a = clamp01(e * sc + 0.5);
      let col = mix([22, 34, 66], [44, 64, 104], clamp01((dye(u, v) - 0.3) * 1.3));
      // plain weave: warp and weft alternate over and under
      const wx = Math.floor(px / pitch), wy = Math.floor(py / pitch), over = (wx + wy) % 2 === 0;
      const th = over ? (0.94 + (slubW(u, v) - 0.5) * 0.3) : (0.86 + (slubF(u, v) - 0.5) * 0.3);
      col = col.map(q => q * th + pxNoise(X, Y, seed) * 3);
      // turned-under edge: a soft roll, lit on the upper-left
      const upperLeft = Math.min(px, py) < Math.min(cw - px, ch - py);
      if (e < 4) col = col.map(q => q * (upperLeft ? 1.25 - e * 0.05 : 0.7 + e * 0.06));
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255 * a;
    }
    g.putImageData(im, 0, 0);
    // sashiko border: straight stitches 4 px long, 2.5 px gaps, 9 px in from the edge
    const inset = 9, len = 4, gap = 2.5;
    g.save(); g.lineCap = 'round';
    const run = (x0, y0, x1, y1) => {
      const L = Math.hypot(x1 - x0, y1 - y0), n = Math.floor(L / (len + gap)), off = (L - n * (len + gap) + gap) / 2;
      for (let k = 0; k < n; k++) {
        const t0 = (off + k * (len + gap)) / L, t1 = (off + k * (len + gap) + len) / L;
        const ax = lerp(x0, x1, t0), ay = lerp(y0, y1, t0), bx = lerp(x0, x1, t1), by = lerp(y0, y1, t1);
        g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1.6 * sc; g.beginPath(); g.moveTo((ax + 0.4) * sc, (ay + 0.6) * sc); g.lineTo((bx + 0.4) * sc, (by + 0.6) * sc); g.stroke();
        g.strokeStyle = `rgb(${228 + r() * 14 | 0},${226 + r() * 12 | 0},${214 + r() * 10 | 0})`; g.lineWidth = 1.3 * sc; g.beginPath(); g.moveTo(ax * sc, ay * sc); g.lineTo(bx * sc, by * sc); g.stroke();
      }
    };
    run(inset, inset, cw - inset, inset); run(cw - inset, inset, cw - inset, ch - inset); run(cw - inset, ch - inset, inset, ch - inset); run(inset, ch - inset, inset, inset);
    g.restore();
    return c;
  }

  // ---------------------------------------------------------------------
  // 6. PAPER LAMP (status marks, 30 x 32). A small andon seen from the
  //    front: a pale wooden frame with a top rail, paper panes. On: the
  //    paper glows warm from a flame inside (hot at the centre, soft
  //    falloff) with a faint halo. Off: grey-white paper, unlit.
  // ---------------------------------------------------------------------
  function andon(w, h, seed, opt) {
    opt = Object.assign({ scale: 1, on: false }, opt || {});
    const sc = opt.scale, W = Math.round(w * sc), H = Math.round(h * sc), r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const x0 = 8, x1 = 22, y0 = 6, y1 = 27, fr = 1.6;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, x = (X + 0.5) / sc, y = (Y + 0.5) / sc;
      const inBox = x >= x0 && x < x1 && y >= y0 && y < y1;
      if (!inBox) {
        const sh = 0.45 * clamp01(1 - Math.max(x0 + 1.5 - x, x - x1 - 1.5, y0 + 2 - y, y - y1 - 2) / 2.5) * (x > x0 && y > y0 ? 1 : 0);
        const halo = opt.on ? clamp01(1 - Math.hypot(x - 15, y - 17) / 15) * 0.5 : 0;
        if (halo > 0.01) { d[i] = 255; d[i + 1] = 196; d[i + 2] = 110; d[i + 3] = 255 * halo * halo; }
        else { d[i] = 10; d[i + 1] = 6; d[i + 2] = 4; d[i + 3] = 255 * sh; }
        continue;
      }
      const ex = Math.min(x - x0, x1 - x), ey = Math.min(y - y0, y1 - y), midBar = Math.abs(y - (y0 + 2.6)) < 0.8;
      let col;
      if (ex < fr || ey < fr || midBar || Math.abs(x - 15) < 0.5) {
        col = hinoki(0, 0, 0.4, X, Y, seed).map(q => q * (opt.on ? 0.75 : 0.6));
        if ((ex < fr && x < 15) || (ey < fr && y < 16) || (midBar && y < y0 + 2.6)) col = col.map(q => q * 1.2); else col = col.map(q => q * 0.85);
      } else {
        const dd = Math.hypot(x - 15, (y - 18) * 0.8);
        col = opt.on ? mix([255, 238, 190], [214, 128, 48], sstep(1, 9, dd)) : [176, 172, 160].map(q => q * (0.95 - (x - x0 + y - y0) / 120));
      }
      col = col.map(q => q + pxNoise(X, Y, seed) * 3);
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  global.TFWa = { shoji, beam, washi, negoro, makie, indigo, andon };
})(window);
