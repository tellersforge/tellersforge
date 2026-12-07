/* Teller's Forge skin textures: "Imperial Chartroom" (Mireth, Imperial industrial era).
 * The chartroom of an Imperial sky-ship: a varnished mahogany chart table,
 * a riveted iron bulkhead beam, ledger pages bound in bookcloth, japanned
 * (black lacquered) buttons with gilt lines, and a vitreous enamel dial plate.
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
  // a proper integer hash per screen pixel (mixes the bits, so no blocky pattern), -0.5..0.5
  const pxNoise = (X, Y, s) => { let n = Math.imul(X, 0x27d4eb2d) ^ Math.imul(Y + 0x9e37, 0x165667b1) ^ s; n ^= n >>> 15; n = Math.imul(n, 0x85ebca6b); n ^= n >>> 13; n = Math.imul(n, 0xc2b2ae35); n ^= n >>> 16; return (n >>> 0) / 4294967296 - 0.5; };
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  // =====================================================================
  // 1. MAHOGANY CHART TABLE
  //    The shared plank table (lodev wood rings, Danny's rules for knots,
  //    edges and grain) in a deep red-brown, close fine grain, no nails.
  //    Varnish sheen is laid on top in CSS.
  // =====================================================================
  function mahogany(W, H, seed, opt) {
    return T.oakTable(W, H, seed, Object.assign({ light: [140, 60, 36], dark: [50, 18, 10], ringDepth: 0.32, fibre: 0.4, size: 0.8 }, opt || {}));
  }

  // =====================================================================
  // 2. RIVETED IRON PLATE (header beam, painted at its own size)
  //    Dark iron with blue-brown mill scale: fBm blotches tinted toward
  //    blue or brown, a one-pixel grain, then rows of domed rivets along the
  //    top and bottom, lit from the top left, each with a faint rust halo.
  //    Rivet rows follow the Book of Shaders "Patterns" idea (one shape per
  //    tile); the dome is a lit height profile.
  // =====================================================================
  function ironPlate(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, base: '#3a3d41', blue: '#343a42', brown: '#44392f', pitch: 24, inset: 8 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc;
    const scale1 = Fbm(Math.max(3, Math.round(cw / 120)), 2, 5, r), scale2 = Fbm(Math.max(4, Math.round(cw / 60)), 3, 3, r);
    const B = hex(opt.base), BL = hex(opt.blue), BR = hex(opt.brown);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, u = X / W, v = Y / H;
      const s1 = scale1(u, v), s2 = scale2(u, v);
      let col = [lerp(B[0], BL[0], sstep(0.45, 0.7, s1)), lerp(B[1], BL[1], sstep(0.45, 0.7, s1)), lerp(B[2], BL[2], sstep(0.45, 0.7, s1))];
      const bt = sstep(0.55, 0.75, s2) * 0.6; col = [lerp(col[0], BR[0], bt), lerp(col[1], BR[1], bt), lerp(col[2], BR[2], bt)];
      const k = 1 + (s1 - 0.5) * 0.18 + pxNoise(X, Y, seed) * 0.06 - v * 0.12;
      d[i] = col[0] * k; d[i + 1] = col[1] * k; d[i + 2] = col[2] * k; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    g.save(); g.scale(sc, sc);
    for (const y of [opt.inset, ch - opt.inset]) for (let x = opt.pitch / 2; x < cw; x += opt.pitch) rivet(g, x, y, r);
    g.restore();
    return c;
  }
  function rivet(g, x, y, r) {
    const R = 3.4;
    const halo = g.createRadialGradient(x, y + 2, R, x, y + 3, R * 3.2);
    halo.addColorStop(0, `rgba(110,55,25,${lerp(0.10, 0.28, r())})`); halo.addColorStop(1, 'rgba(110,55,25,0)');
    g.fillStyle = halo; g.fillRect(x - R * 4, y - R * 3, R * 8, R * 8);
    g.fillStyle = 'rgba(0,0,0,.5)'; g.beginPath(); g.arc(x + 0.6, y + 0.9, R + 0.5, 0, 7); g.fill();
    const hg = g.createRadialGradient(x - 1.2, y - 1.3, 0.2, x, y, R);
    hg.addColorStop(0, '#9aa0a6'); hg.addColorStop(0.45, '#50565c'); hg.addColorStop(1, '#22262a');
    g.fillStyle = hg; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill();
  }

  // =====================================================================
  // 3. LEDGER PAGE BOUND IN BOOKCLOTH (painted at each panel's own size)
  //    Cream laid paper (soft fBm tone, one-pixel tooth), printed ledger
  //    ruling: faint blue lines across, a red double rule at the left margin
  //    and before the money column. Down the left edge, a strip of bookcloth:
  //    a plain weave after the Modo "Weave" procedural (rows and columns of
  //    round yarn going over and under, small gaps between).
  // =====================================================================
  function ledger(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, paper: '#eee4cb', cloth: '#2e4637', bind: 18, top: 58, rule: 28, money: 0.78 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc;
    const tone = Fbm(3, 3, 4, r), fox = Fbm(8, 8, 3, r);
    const P = hex(opt.paper), CL = hex(opt.cloth), yarn = 1.6; // yarn pitch in page px
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, px = (X + 0.5) / sc, py = (Y + 0.5) / sc, u = px / cw, v = py / ch;
      let col;
      if (px < opt.bind) {
        // plain weave: in each yarn cell either the warp (running down) or the
        // weft (running across) is on top, alternating like a checkerboard
        const cx = Math.floor(px / yarn), cy = Math.floor(py / yarn), fx = px / yarn - cx, fy = py / yarn - cy;
        const warpUp = ((cx + cy) & 1) === 0, t = warpUp ? fx : fy;
        const round = Math.sin(t * Math.PI);                // round yarn: bright in the middle
        const gap = warpUp ? sstep(0, 0.12, fx) * sstep(1, 0.88, fx) : sstep(0, 0.12, fy) * sstep(1, 0.88, fy);
        const k = (0.62 + round * 0.45) * (0.75 + gap * 0.25) * (1 + (tone(u, v) - 0.5) * 0.25) * (px > opt.bind - 1.5 ? 0.6 : 1);
        col = [CL[0] * k, CL[1] * k, CL[2] * k];
      } else {
        const k = 1 + (tone(u, v) - 0.5) * 0.08 + pxNoise(X, Y, seed) * 0.05 - (1 - sstep(0, 0.5, v)) * 0;
        const fx = sstep(0.62, 0.8, fox(u, v)) * 0.12; // faint age foxing
        col = [P[0] * k - fx * 30, P[1] * k - fx * 45, P[2] * k - fx * 70];
        // printed ruling, softened over about one screen pixel
        const line = (dist, w) => 1 - sstep(w * 0.5, w * 0.5 + 0.9 / sc, Math.abs(dist));
        if (py > opt.top) { const m = (py - opt.top) % opt.rule; const a = line(Math.min(m, opt.rule - m), 0.7) * 0.42; col = [lerp(col[0], 120, a), lerp(col[1], 150, a), lerp(col[2], 195, a)]; }
        const mx = opt.bind + 14, my = cw * opt.money;
        const red = Math.max(line(px - mx, 0.7), line(px - mx - 3, 0.7), py > opt.top - 8 ? Math.max(line(px - my, 0.7), line(px - my - 3, 0.7)) : 0) * 0.5;
        col = [lerp(col[0], 190, red), lerp(col[1], 80, red), lerp(col[2], 70, red)];
      }
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  // =====================================================================
  // 4. JAPANNED BUTTON (painted at each button's own size)
  //    Japanning: layers of black-brown lacquer baked onto iron, glossy, with
  //    a gilt line inset round the edge. Old lacquer crazes into a fine
  //    network of hairline cracks: drawn from cellular noise where F2 - F1 is
  //    small (the cell borders), as in POV-Ray's "crackle" pattern.
  // =====================================================================
  function japanned(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, base: '#1d1410', gilt: '#c9a24a', craze: 0.5 }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const cw = W / sc, ch = H / sc;
    const cells = Cells(Math.max(2, Math.round(cw / 14)), Math.max(1, Math.round(ch / 14)), 0.9, r), tone = Fbm(3, 2, 3, r);
    const B = hex(opt.base);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, u = X / W, v = Y / H, q = cells(u, v);
      const edge = q.f2 - q.f1, crack = (1 - sstep(0, 0.05, edge)) * opt.craze; // hairline along each cell border
      const k = 1 + (tone(u, v) - 0.5) * 0.25 + (0.35 - v) * 0.4;
      d[i] = B[0] * k + crack * 38; d[i + 1] = B[1] * k + crack * 30; d[i + 2] = B[2] * k + crack * 22; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    g.save(); g.scale(sc, sc);
    g.strokeStyle = opt.gilt; g.globalAlpha = 0.85; g.lineWidth = 1;
    g.strokeRect(3.5, 3.5, cw - 7, ch - 7);
    g.restore();
    return c;
  }

  // =====================================================================
  // 5. VITREOUS ENAMEL DIAL PLATE (hero card, painted at its own size)
  //    White glass fused on iron, as on gauge faces: an even, very slightly
  //    warm white, faintly darker toward the bezel, a one-pixel grain, and
  //    a few tiny dark specks (iron showing through bubbles in the glass).
  // =====================================================================
  function dial(W, H, seed, opt) {
    opt = Object.assign({ scale: 1, face: '#f2ede1' }, opt || {});
    const sc = opt.scale, r = mulberry32(seed), c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const F = hex(opt.face), tone = Fbm(3, 2, 3, r);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = (Y * W + X) * 4, u = X / W - 0.5, v = Y / H - 0.5;
      const k = 1 - Math.min(1, (u * u + v * v) * 1.6) * 0.1 + (tone(X / W, Y / H) - 0.5) * 0.03 + pxNoise(X, Y, seed) * 0.025;
      d[i] = F[0] * k; d[i + 1] = F[1] * k; d[i + 2] = F[2] * k; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    g.save(); g.scale(sc, sc);
    for (let n = 0; n < Math.round(W * H / sc / sc / 25000) + 2; n++) {
      g.fillStyle = `rgba(40,30,25,${lerp(0.25, 0.6, r())})`; g.beginPath(); g.arc(r() * W / sc, r() * H / sc, lerp(0.4, 0.9, r()), 0, 7); g.fill();
    }
    g.restore();
    return c;
  }

  global.TFImp = { mahogany, ironPlate, ledger, japanned, dial };
})(window);
