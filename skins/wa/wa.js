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
    // fusuma: here and there a pair of opaque sliding panels (black lacquered frame, warm paper) stands among the shoji,
    // one ink-wash landscape (suibokuga) running across both panels of a pair
    const groups = [];
    for (let k = 1 + Math.floor(r() * 2); k + 1 < screens.length; k += 4 + Math.floor(r() * 2)) {
      const gp = { x0: screens[k].x, x1: screens[k + 1].x + screens[k + 1].w, ridge: [Fbm(3, 1, 3, r), Fbm(4, 1, 3, r), Fbm(5, 1, 3, r)], near: Fbm(3, 1, 2, r), cun: Fbm(Math.max(8, Math.round((screens[k].w * 2) / 10)), 10, 3, r), bleed: Fbm(Math.max(20, Math.round(screens[k].w / 2)), 40, 2, r), shift: r() };
      screens[k].fus = screens[k + 1].fus = gp; screens[k].hand = 1; screens[k + 1].hand = -1; groups.push(gp);
    }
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
        if (s.fus) {
          const fs = 9;   // frame width
          const inF = lx < fs || lx > s.w - fs || ly < fs || ly > ih - fs;
          if (inF) {
            // black lacquered frame: a soft gloss, lit on the upper-left faces, darker on the lower-right
            col = [30, 24, 20].map(q => q * (0.92 + (woodN(u, v) - 0.5) * 0.15) + pxNoise(X, Y, seed) * 2);
            const ex = Math.min(lx, s.w - lx), ey = Math.min(ly, ih - ly);
            if (ex < 0.8) col = col.map(q => q * 0.5);
            else if ((lx < fs && lx < 2.2) || (ly < fs && ly < 2.2 && ex > 0.8)) col = col.map(q => q + 26);
            else if ((s.w - lx < fs && s.w - lx > fs - 1.4) || (ly < fs && ly > fs - 1.4)) col = col.map(q => q * 0.6);
            else if ((lx < fs && lx > fs - 1.4) || (ih - ly < fs && ih - ly > fs - 1.4)) col = col.map(q => q + 16);
            if (ey >= fs) col = col.map((q, k) => q + sstep(0.6, 0.2, v) * 10);   // broad soft sheen on the upper stiles
          } else {
            // warm torinoko paper (not lit through), with the ink landscape painted on it
            const gp = s.fus, gx = (px - gp.x0) / (gp.x1 - gp.x0), gv = (ly - fs) / (ih - 2 * fs);
            let L = 0.97 + (form(u, v) - 0.5) * 0.06 + (fib(u, v) - 0.5) * 0.04;
            let paper = [232, 220, 192].map(q => q * L);
            // three ranges, far to near: peaks dark at the top, dissolving downward into mist; bleed at the edges; texture strokes (cun)
            const layers = [[0.30, 0.20, 0.2, 0.16], [0.52, 0.22, 0.4, 0.13], [0.8, 0.14, 0.75, 0.1]];
            let ink = 0;
            for (let k = 0; k < 3; k++) {
              const [base, amp, tone, mist] = layers[k];
              const n = gp.ridge[k](gx * 0.7 + gp.shift * 0.25, 0.5);
              let ridge = base - amp * Math.pow(clamp01((n - 0.3) / 0.45), 1.6) + (gp.bleed(gx, gv) - 0.5) * 0.012;
              if (k === 2) ridge += sstep(0.62, 0.38, gp.near(gx * 0.7 + gp.shift * 0.25, 0.5)) * 0.3;   // the foreground rocks rise on only part of the width, sloping down to open water
              if (gv < ridge) continue;
              const dep = gv - ridge;
              let dk = tone * (1 - sstep(0, mist, dep)) * (0.7 + 0.6 * (gp.cun(gx, gv) - 0.5));
              dk *= sstep(0, 0.006, dep) * 0.6 + 0.4 + 0.25 * (1 - sstep(0, 0.012, dep));   // the edge of the wash a touch darker (ink pools at the edge)
              ink = ink * (1 - clamp01(dk * 1.3)) + clamp01(dk);   // nearer washes lie over the farther ones
            }
            ink = clamp01(ink) * 0.82;
            col = mix(paper, [40, 38, 36], ink).map(q => q + pxNoise(X, Y, seed + 9) * 2);
            glow = 0.32 * L;
          }
        } else if (inStile || inRail) {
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
    // on each fusuma: a few pines on the nearer ridges (soft ink dots and short strokes) and a round recessed bronze pull
    for (const s of screens) {
      if (!s.fus) continue;
      const fs = 9, ih = kick - topRail, gp = s.fus;
      g.save(); g.scale(sc, sc); g.beginPath(); g.rect(s.x + fs, topRail + fs, s.w - 2 * fs, ih - 2 * fs); g.clip();
      const tr = mulberry32(Math.floor(gp.shift * 1e6) + Math.floor(s.x));
      for (let t = 0; t < 4; t++) {
        const k = t < 2 ? 2 : 1, gx = (s.x + fs + tr() * (s.w - 2 * fs) - gp.x0) / (gp.x1 - gp.x0);
        const [base, amp] = [[0.30, 0.20], [0.50, 0.22], [0.78, 0.16]][k];
        const n = gp.ridge[k](gx * 0.7 + gp.shift * 0.25, 0.5);
        const ridge = base - amp * Math.pow(clamp01((n - 0.3) / 0.45), 1.6);
        if (k === 2 && gp.near(gx * 0.7 + gp.shift * 0.25, 0.5) < 0.6) continue;   // no trees standing on open water
        const tx = gp.x0 + gx * (gp.x1 - gp.x0), ty = topRail + fs + ridge * (ih - 2 * fs) + 2, th = (k === 2 ? 26 : 15) * (0.8 + tr() * 0.4), a = k === 2 ? 0.75 : 0.45;
        g.strokeStyle = `rgba(40,38,36,${a})`; g.lineCap = 'round'; g.lineWidth = k === 2 ? 1.6 : 1; g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo(tx + (tr() - 0.5) * 4, ty - th / 2, tx + (tr() - 0.5) * 3, ty - th); g.stroke();
        for (let q = 0; q < 4; q++) {   // foliage: flat soft ink pads, layered, wider low down
          const fy = ty - th * (0.35 + q * 0.2), fw = (k === 2 ? 9 : 5.5) * (1.1 - q * 0.22);
          const rg = g.createRadialGradient(tx, fy, 0, tx, fy, fw); rg.addColorStop(0, `rgba(40,38,36,${a * 0.85})`); rg.addColorStop(0.7, `rgba(40,38,36,${a * 0.5})`); rg.addColorStop(1, 'rgba(40,38,36,0)');
          g.fillStyle = rg; g.beginPath(); g.ellipse(tx + (tr() - 0.5) * 3, fy, fw, fw * 0.38, (tr() - 0.5) * 0.3, 0, 7); g.fill();
        }
      }
      g.restore();
      // hikite: a round bronze pull set into the paper near the panel's outer edge, recessed (dark top-left rim, lit lower-right)
      const hx = s.hand > 0 ? s.x + 26 : s.x + s.w - 26, hy = topRail + ih * 0.52, hr = 8;
      g.save(); g.scale(sc, sc);
      const rim = g.createLinearGradient(hx - hr, hy - hr, hx + hr, hy + hr); rim.addColorStop(0, '#3a2a16'); rim.addColorStop(1, '#c49a58');
      g.fillStyle = rim; g.beginPath(); g.arc(hx, hy, hr, 0, 7); g.fill();
      const well = g.createRadialGradient(hx + 1.5, hy + 1.5, 0, hx, hy, hr - 1.6); well.addColorStop(0, '#6e5230'); well.addColorStop(1, '#2a1e10');
      g.fillStyle = well; g.beginPath(); g.arc(hx, hy, hr - 1.6, 0, 7); g.fill();
      g.restore();
    }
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


  // ---------------------------------------------------------------------
  // 7. PAGE DECOR. Small ink paintings (suibokuga) brushed onto the washi
  //    in free spots: bamboo, plum branch, pine, orchid. Each is used once,
  //    on a random page. Loose plum petals lie on the pages several times;
  //    a brush and an ink stick turn up only now and then (about a quarter
  //    of the time each). Never over text or buttons.
  // ---------------------------------------------------------------------
  const INK = 1.5, ITEMS = { bamboo: { L: 96, T: 66 }, plum: { L: 108, T: 66 }, pine: { L: 90, T: 57 }, orchid: { L: 108, T: 54 }, maple: { L: 36, T: 34 }, petals: { L: 30, T: 20 }, brush: { L: 92, T: 10 }, inkstick: { L: 48, T: 14 } };
  function strew(g, kind, r) {
    const sc = g.__sc || 1;
    const sh = () => { g.shadowColor = 'rgba(40,28,14,0.4)'; g.shadowOffsetX = 1.2 * sc; g.shadowOffsetY = 1.6 * sc; g.shadowBlur = 2 * sc; };
    const nosh = () => { g.shadowColor = 'rgba(0,0,0,0)'; };
    const ink = a => `rgba(30,28,27,${a})`;
    // a brush stroke along a quadratic path: wide where pressed, tapering at both ends; ink soaked into the paper (multiply)
    const stroke = (x0, y0, cx, cy, x1, y1, w, a, taper) => {
      // one filled outline: sample the path, offset each side by the half-width, so the ink is even inside the stroke
      const n = 40, L = [], R = [];
      for (let q = 0; q <= n; q++) {
        const t = q / n, mt = 1 - t, x = mt * mt * x0 + 2 * mt * t * cx + t * t * x1, y = mt * mt * y0 + 2 * mt * t * cy + t * t * y1;
        const dx = 2 * mt * (cx - x0) + 2 * t * (x1 - cx), dy = 2 * mt * (cy - y0) + 2 * t * (y1 - cy), dl = Math.hypot(dx, dy) || 1;
        const ww = w * (taper ? Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.92 + 0.04)), 0.8) : 1 - t * 0.35) / 2;
        L.push([x - dy / dl * ww, y + dx / dl * ww]); R.push([x + dy / dl * ww, y - dx / dl * ww]);
      }
      g.fillStyle = ink(a); g.beginPath(); g.moveTo(L[0][0], L[0][1]); for (const p of L) g.lineTo(p[0], p[1]); for (let q = R.length - 1; q >= 0; q--) g.lineTo(R[q][0], R[q][1]); g.closePath(); g.fill();
    };
    g.lineCap = 'round'; g.lineJoin = 'round';
    if (kind === 'bamboo' || kind === 'plum' || kind === 'pine' || kind === 'orchid') {
      g.save(); g.globalCompositeOperation = 'multiply'; g.scale(INK, INK); g.filter = `blur(${0.25 * sc}px)`;   // a touch of bleed into the fibres
      if (kind === 'bamboo') {
        // a slanting culm in two segments (pale wash, darker node marks), and a spray of dark tapered leaves off one node
        const L = 30;
        for (const [a0, a1] of [[-L, -1.2], [1.2, L]]) stroke(a0, 0, (a0 + a1) / 2, -0.3, a1, 0, 3.6, 0.3, false);
        stroke(-1.5, -2.4, -0.5, 0, -1.5, 2.4, 1.4, 0.8, false);
        const nl = 4 + Math.floor(r() * 2);   // leaves hang down and away from the node
        for (let q = 0; q < nl; q++) { const an = 0.15 + q * 0.38 + (r() - 0.5) * 0.25, l = 16 + r() * 8; stroke(0, -1, Math.cos(an) * l * 0.5, Math.sin(an) * l * 0.5 - 2, Math.cos(an) * l, Math.sin(an) * l, 3.8, 0.75, true); }
      } else if (kind === 'plum') {
        // an angular old branch in dry brush (broken streaks), a twig off it, and a few blossoms: five pale petals round a dark dot
        const pts = [[-34, 6], [-12, 2], [4, -6], [30, -4]];
        for (let k = 0; k < 3; k++) for (let b = 0; b < 4; b++) { const o = (b - 1.5) * 0.9; stroke(pts[k][0], pts[k][1] + o, (pts[k][0] + pts[k + 1][0]) / 2, (pts[k][1] + pts[k + 1][1]) / 2 + o + (r() - 0.5), pts[k + 1][0], pts[k + 1][1] + o, 1.1, 0.4 + r() * 0.3, false); }
        stroke(4, -6, 10, -14, 14, -20, 1.4, 0.6, true);
        const bl = [[-10, -1], [16, -8], [14, -20], [30, -9], [-24, 9]];
        for (const [bx, by] of bl) {
          if (r() < 0.2) continue;
          for (let k = 0; k < 5; k++) { const an = k * 1.2566 + r() * 0.3; g.fillStyle = 'rgba(70,60,58,0.22)'; g.beginPath(); g.arc(bx + Math.cos(an) * 2.4, by + Math.sin(an) * 2.4, 2, 0, 7); g.fill(); }
          g.fillStyle = ink(0.85); g.beginPath(); g.arc(bx, by, 0.7, 0, 7); g.fill();
        }
      } else if (kind === 'pine') {
        // a short branch with two or three fans of needles: fine strokes radiating from a point, dark at the base
        stroke(-28, 6, -6, 4, 22, -4, 2.2, 0.6, true);
        const fans = [[-10, 4], [8, 0], [22, -4]];
        for (const [fx, fy] of fans) for (let q = 0; q < 14; q++) { const an = -Math.PI + q / 13 * Math.PI + (r() - 0.5) * 0.15, l = 9 + r() * 4; stroke(fx, fy, fx + Math.cos(an) * l * 0.5, fy + Math.sin(an) * l * 0.5, fx + Math.cos(an) * l, fy + Math.sin(an) * l, 0.7, 0.7, true); }
      } else {
        // orchid: three or four long thin leaves that swell and twist as they sweep, one crossing the others, and a small flower
        const nl = 3 + Math.floor(r() * 2);
        for (let q = 0; q < nl; q++) { const ex = 20 + r() * 16, ey = -10 + q * 6 + (r() - 0.5) * 4; stroke(-32, 6, -6 + (r() - 0.5) * 10, -14 + q * 5, ex, ey, 2.2, 0.8, true); }
        for (let k = 0; k < 4; k++) { const an = -2.4 + k * 0.6; stroke(-6, -4, -6 + Math.cos(an) * 3, -4 + Math.sin(an) * 3, -6 + Math.cos(an) * 6, -4 + Math.sin(an) * 6, 2.2, 0.28, true); }
        g.fillStyle = ink(0.85); g.beginPath(); g.arc(-6, -4, 0.8, 0, 7); g.fill();
      }
      g.restore();
    } else if (kind === 'petals') {
      // two to four loose plum petals: pale pink, rounded with a small notch at the tip, curling a touch (lit edge, faint vein)
      const n = 2 + Math.floor(r() * 3);
      for (let q = 0; q < n; q++) {
        g.save(); g.translate((r() - 0.5) * 20, (r() - 0.5) * 10); g.rotate(r() * 6.28);
        sh(); const pg = g.createRadialGradient(-1, -1, 0, 0, 0, 4); pg.addColorStop(0, '#fbeef0'); pg.addColorStop(1, '#e8b8c2'); g.fillStyle = pg;
        g.beginPath(); g.moveTo(0, 3.6); g.bezierCurveTo(-4.6, 2, -4, -3.6, -0.8, -3.4); g.lineTo(0, -2.6); g.lineTo(0.8, -3.4); g.bezierCurveTo(4, -3.6, 4.6, 2, 0, 3.6); g.fill(); nosh();
        g.strokeStyle = 'rgba(200,140,150,0.5)'; g.lineWidth = 0.3; g.beginPath(); g.moveTo(0, 3); g.lineTo(0, -1.8); g.stroke();
        g.restore();
      }
    } else if (kind === 'maple') {
      // one fallen maple leaf: seven pointed lobes, deep red going to orange, fine veins, a short stalk
      g.scale(1.4, 1.4);
      sh(); g.fillStyle = '#b0381e'; g.beginPath();
      for (let k = 0; k < 7; k++) { const an = -Math.PI / 2 + (k - 3) * 0.62, l = 10 - Math.abs(k - 3) * 1.6; const a2 = an + 0.31; g.lineTo(Math.cos(an) * l, Math.sin(an) * l + 2); g.lineTo(Math.cos(a2) * l * 0.42, Math.sin(a2) * l * 0.42 + 2); }
      g.closePath(); g.fill(); nosh();
      const mg = g.createRadialGradient(0, 2, 0, 0, 2, 10); mg.addColorStop(0, 'rgba(230,120,40,0.55)'); mg.addColorStop(1, 'rgba(230,120,40,0)'); g.fillStyle = mg; g.fill();
      g.strokeStyle = 'rgba(110,24,12,0.6)'; g.lineWidth = 0.35;
      for (let k = 0; k < 7; k++) { const an = -Math.PI / 2 + (k - 3) * 0.62, l = 9 - Math.abs(k - 3) * 1.6; g.beginPath(); g.moveTo(0, 2); g.lineTo(Math.cos(an) * l, Math.sin(an) * l + 2); g.stroke(); }
      g.strokeStyle = '#7a2a14'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(0, 2); g.quadraticCurveTo(1, 7, 3, 10); g.stroke();
    } else if (kind === 'brush') {
      // a writing brush (fude): a bamboo handle with node marks, a dark band, and a tapering black hair tip still glossy with ink
      sh(); const hg = g.createLinearGradient(0, -2.4, 0, 2.4); hg.addColorStop(0, '#e2c890'); hg.addColorStop(0.5, '#c8a466'); hg.addColorStop(1, '#8a6a3a'); g.fillStyle = hg;
      g.beginPath(); g.roundRect(-46, -2.2, 72, 4.4, 2); g.fill();
      g.fillStyle = '#1e1a16'; g.beginPath(); g.moveTo(26, -2.6); g.quadraticCurveTo(40, -2.6, 46, 0); g.quadraticCurveTo(40, 2.6, 26, 2.6); g.fill(); nosh();
      g.fillStyle = '#3a2412'; g.fillRect(22, -2.4, 4, 4.8);
      g.strokeStyle = 'rgba(110,80,40,0.6)'; g.lineWidth = 0.5; for (const x of [-30, -6]) { g.beginPath(); g.moveTo(x, -2.2); g.lineTo(x, 2.2); g.stroke(); }
      g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(29, -1.4); g.quadraticCurveTo(38, -1.6, 43, -0.3); g.stroke();
    } else if (kind === 'inkstick') {
      // an ink stick (sumi): a black pressed bar, worn at an angle at one end from grinding, a thin gold line round its face
      sh(); g.fillStyle = '#1c1a19'; g.beginPath(); g.moveTo(-23, -5.5); g.lineTo(21, -5.5); g.lineTo(24, 5.5); g.lineTo(-23, 5.5); g.closePath(); g.fill(); nosh();
      const sg = g.createLinearGradient(0, -5.5, 0, 5.5); sg.addColorStop(0, 'rgba(255,255,255,0.12)'); sg.addColorStop(0.4, 'rgba(255,255,255,0)'); g.fillStyle = sg; g.fill();
      g.strokeStyle = 'rgba(214,176,96,0.8)'; g.lineWidth = 0.5; g.strokeRect(-20, -3, 36, 6);
      g.fillStyle = 'rgba(60,58,56,0.9)'; g.beginPath(); g.moveTo(21, -5.5); g.lineTo(24, 5.5); g.lineTo(22.5, 5.5); g.lineTo(20, -5.5); g.fill();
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
    const IMPL = ['brush', 'inkstick'];   // implements turn up only about a quarter of the time each
    const list = Object.keys(ITEMS).filter(k => k !== 'petals' && (!IMPL.includes(k) || r() < 0.25));
    for (let k = list.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [list[k], list[j]] = [list[j], list[k]]; }
    const petalCount = 4 + Math.floor(r() * 3);
    for (let k = 0; k < petalCount; k++) list.splice(Math.floor(r() * (list.length + 1)), 0, 'petals');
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
  global.TFWa = { shoji, beam, washi, negoro, makie, indigo, andon, strew, dressPages, ITEMS };
})(window);
