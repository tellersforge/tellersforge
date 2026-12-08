/* Trading Post page decor (a colonial Boston trading-house office).
 * Things left lying on the ledger pages, each drawn from the view that reads
 * at a glance: a tied hand of half-cured tobacco leaves, a long clay pipe on its side, a brass
 * pocket watch with its chain, a folded letter under a red wax seal, a cow
 * powder horn with its stopper and thong (each once, random page); Spanish
 * silver dollars and copper coins several times (flat, each its own turn);
 * a horn penknife only about a quarter of the time. Drawn by
 * skins/lib/decor.js (TFDecor.dress; round parts by TFDecor.tube).
 */
(function (global) {
  'use strict';
  const ITEMS = { tobacco: { L: 84, T: 64 }, pipe: { L: 104, T: 22 }, watch: { L: 52, T: 32 }, letter: { L: 46, T: 32 }, horn: { L: 84, T: 28 }, coin: { L: 18, T: 18 }, knife: { L: 50, T: 10 } };
  const SIZE = { tobacco: 1.1, pipe: 1.15, watch: 1.5, letter: 1.5, horn: 1.5, coin: 1.5, knife: 1.5 };
  for (const k in ITEMS) { ITEMS[k].L *= SIZE[k] || 1; ITEMS[k].T *= SIZE[k] || 1; }
  const tube = (...a) => global.TFDecor.tube(...a);
  function strew(g, kind, r) { const s = SIZE[kind] || 1; g.save(); g.scale(s, s); paint(g, kind, r); g.restore(); }
  // Tobacco hand, painted per pixel (see the 'tobacco' case in paint()).
  function hand(g, r) {
    const T = g.getTransform(), px = Math.hypot(T.a, T.b) || 1, rot = Math.atan2(T.b, T.a);
    const hs = (i, j) => { let q = Math.imul(i * 374761393 + j * 668265263 + 977, 1274126177); q ^= q >>> 13; q = Math.imul(q, 1103515245); return ((q ^ (q >>> 16)) >>> 0) / 4294967296; };
    const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy); return (hs(i, j) * (1 - ux) + hs(i + 1, j) * ux) * (1 - uy) + (hs(i, j + 1) * (1 - ux) + hs(i + 1, j + 1) * ux) * uy; };
    const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    const N = 8 + Math.floor(r() * 3), off = r() * 300, leaves = [];
    for (let i = 0; i < N; i++) {
      const th = -0.4 + i / (N - 1) * 0.8 + (r() - 0.5) * 0.14;
      leaves.push({ th, c: Math.cos(th), s: Math.sin(th), len: 60 + r() * 16, W: 11 + r() * 3.5, bend: (r() - 0.5) * 0.3 + th * 0.25,
        bx: -25 + r() * 2, by: (r() - 0.5) * 1.6, ph: r() * 6.28, ph2: r() * 6.28, cure: r(), wav: 0.4 + r() * 0.25 });
    }
    leaves.sort((a, b) => Math.abs(b.th) - Math.abs(a.th) + (r() - 0.5) * 0.25);   // outer leaves underneath, the middle ones on top
    // leaf i at local point: returns {s,u,w} or null
    const at = (L, x, y) => {
      const dx = x - L.bx, dy = y - L.by, a = dx * L.c + dy * L.s, b = -dx * L.s + dy * L.c, s = a / L.len;
      if (s <= 0 || s >= 1) return null;
      const cy = L.bend * s * s * L.len;
      let w = L.W * Math.pow(Math.sin(Math.PI * Math.pow(s, 1.05)), 0.8);
      w *= 1 + 0.06 * Math.sin(s * L.len * L.wav * 0.5 + L.ph) + 0.03 * Math.sin(s * L.len * 0.9 + L.ph2);
      w = Math.max(w, 1.3 * (1 - s));                           // the stalk near the tie
      const u = (b - cy) / w; if (Math.abs(u) >= 1) return null;
      return { s, u, w };
    };
    const BX0 = -36, BX1 = -22, BR = x => 3.7 + 0.35 * Math.sin(x * 0.9);
    const inBinder = (x, y) => x > BX0 && x < BX1 && Math.abs(y) < BR(x);
    const top = (x, y) => { if (inBinder(x, y)) return N; for (let i = N - 1; i >= 0; i--) if (at(leaves[i], x, y)) return i; return -1; };
    const x0 = -38, x1 = 56, y0 = -44, y1 = 44, W = Math.ceil((x1 - x0) * px), H = Math.ceil((y1 - y0) * px);
    const idx = new Int8Array(W * H).fill(-1), hb = new Float32Array(W * H), col = new Float32Array(W * H * 3);
    const Lw = [-0.45, -0.6, 0.66], cr = Math.cos(-rot), sr = Math.sin(-rot), Lm = Math.hypot(...Lw);
    const L = [(Lw[0] * cr - Lw[1] * sr) / Lm, (Lw[0] * sr + Lw[1] * cr) / Lm, Lw[2] / Lm], sd = Math.hypot(L[0], L[1]), SX = -L[0] / sd, SY = -L[1] / sd;
    const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    const OCH = [204, 150, 62], SAGE = [136, 148, 70], AMB = [172, 92, 34], RIB = [226, 214, 156], LEM = [232, 206, 116], TAN = [190, 154, 104];
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const x = x0 + (X + 0.5) / px, y = y0 + (Y + 0.5) / px, p = Y * W + X, i = top(x, y);
      idx[p] = i; if (i < 0) continue;
      let h, c;
      if (i === N) {   // the binder: a leaf wrapped round the stems, a short cylinder, cut stem ends at the butt
        const R = BR(x), v = y / R, nz = Math.sqrt(Math.max(0, 1 - v * v));
        const wrap = 0.5 + 0.5 * Math.sin((x + v * 3.2) * 2.1 + off), ridge = Math.pow(wrap, 6);
        h = 2.6 * nz + 0.25 * ridge;
        c = mix([158, 96, 40], [120, 70, 28], 0.5 * (1 - wrap));
        c = mix(c, [196, 150, 80], 0.35 * ridge);
        if (x < BX0 + 1.6) { const e = vn(x * 2.5 + off, y * 2.5); c = mix([214, 194, 132], [150, 120, 60], e > 0.6 ? 0.8 : 0.15); h = 2.6 * nz; }
      } else {
        const Lf = leaves[i], q = at(Lf, x, y), s = q.s, u = q.u, au = Math.abs(u), wu = au * q.w;
        // ground and curing colours
        c = OCH.slice();
        const green = Math.exp(-au * 1.5) * Math.pow(1 - s, 0.8) * (0.75 + 0.7 * (1 - Lf.cure)) * (0.7 + 0.6 * vn(x * 0.2 + off + 50, y * 0.2));
        c = mix(c, SAGE, Math.min(0.85, green));
        const amb = (sst(0.45, 1, s) * 0.7 + sst(0.5, 1, au) * 0.5) * (0.6 + 0.6 * Lf.cure) * (0.75 + 0.5 * vn(x * 0.25 + off, y * 0.25));
        c = mix(c, AMB, Math.min(0.85, amb));
        const m = 0.45 * vn(x * 1.1 + off + i * 17, y * 1.1) + 0.55 * vn(x * 2.6 + i * 5, y * 2.6 + off), m2 = hs(X + i * 7, Y);
        c = mix(c, LEM, 0.32 * sst(0.6, 0.78, m));
        c = mix(c, TAN, 0.3 * (1 - sst(0.22, 0.38, m)));
        c = mix(c, m2 < 0.5 ? [120, 80, 30] : [236, 210, 140], 0.06 * m2);
        // midrib: thick, fleshy, creamy yellow-green, tapering to the tip
        const rw = 1.25 * (1 - s) + 0.25, rib = Math.exp(-Math.pow(wu / rw, 2) * 1.5);
        // lateral veins: sweep out and forward from the midrib, soft-edged, sunk in the damp leaf
        const vsp = 6.5 + 1.5 * Math.sin(s * 9 + Lf.ph2), vq = (s * Lf.len - wu * 0.7 + 1.2 * Math.sin(wu * 0.5 + Lf.ph)) / vsp + Lf.ph, vd = Math.abs(vq - Math.round(vq)) * vsp, vein = Math.exp(-vd * vd * 1.4) * sst(0.02, 0.15, au) * (1 - sst(0.75, 1, au)) * (1 - rib);
        c = mix(c, mix(RIB, OCH, 0.4), vein * 0.25);
        c = mix(c, mix(RIB, SAGE, 0.25 * (1 - s)), rib * 0.85);
        // height: a gentle rise across the leaf, broad shallow undulations, soft folds, the drooping tip, the rib
        h = 1.6 * (1 - au * au) * (1 - 0.7 * sst(0.7, 1, s))
          + 0.9 * Math.sin(s * Lf.len * 0.16 + Lf.ph) * (0.4 + 0.6 * au) * (1 - au * au * 0.5)
          + 0.5 * Math.sin(u * 2.2 + s * 6 + Lf.ph2) * (1 - au * au)
          + 0.7 * rib * (1 - s * 0.6) + 0.06 * vein;
      }
      hb[p] = h; col[p * 3] = c[0]; col[p * 3 + 1] = c[1]; col[p * 3 + 2] = c[2];
    }
    const oc = document.createElement('canvas'); oc.width = W; oc.height = H;
    const og = oc.getContext('2d'), im = og.createImageData(W, H), dd = im.data;
    // shadow test: is point p (in units) covered by something above layer i when looked at back toward the light
    const shade = (x, y, i, ks) => { let n = 0; for (const k of ks) { const j = top(x - SX * k, y - SY * k); if (j > i) n++; } return n / ks.length; };
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const p = Y * W + X, i = idx[p], x = x0 + (X + 0.5) / px, y = y0 + (Y + 0.5) / px, o = p * 4;
      if (i < 0) {   // the page: tight dark contact shadow at the edge, feathered further out
        const a = 0.5 * shade(x, y, -1, [0.35, 0.7]) + 0.22 * shade(x, y, -1, [1.2, 1.8, 2.5]);
        if (a > 0) { dd[o] = 46; dd[o + 1] = 30; dd[o + 2] = 12; dd[o + 3] = Math.round(a * 255); }
        continue;
      }
      const same = (q) => idx[q] === i ? hb[q] : hb[p];
      const hx = (same(X < W - 1 ? p + 1 : p) - same(X > 0 ? p - 1 : p)) * 0.5 * px, hy = (same(Y < H - 1 ? p + W : p) - same(Y > 0 ? p - W : p)) * 0.5 * px;
      const nl = Math.hypot(hx, hy, 1), nx = -hx / nl, ny = -hy / nl, nz = 1 / nl;
      const dif = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]);
      const hv = [L[0], L[1], L[2] + 1], hm = Math.hypot(...hv), spec = Math.pow(Math.max(0, (nx * hv[0] + ny * hv[1] + nz * hv[2]) / hm), 9) * 0.16;
      // leaf-on-leaf shadow: tight under an overlapping edge, softer a little further out
      const sh = i < N ? 0.38 * shade(x, y, i, [0.3, 0.6]) + 0.16 * shade(x, y, i, [1.1, 1.7]) : 0;
      const k = (0.5 + 0.62 * dif) * (1 - sh);
      dd[o] = Math.min(255, col[p * 3] * k + 255 * spec); dd[o + 1] = Math.min(255, col[p * 3 + 1] * k + 240 * spec); dd[o + 2] = Math.min(255, col[p * 3 + 2] * k + 200 * spec); dd[o + 3] = 255;
    }
    // soften the outline by one pixel so the leaf edge isn't jagged
    og.putImageData(im, 0, 0);
    g.drawImage(oc, x0, y0, x1 - x0, y1 - y0);
  }

  function paint(g, kind, r) {
    const sc = g.__sc || 1;
    const sh = () => { g.shadowColor = 'rgba(40,26,10,0.45)'; g.shadowOffsetX = 1.3 * sc; g.shadowOffsetY = 1.7 * sc; g.shadowBlur = 2.2 * sc; };
    const nosh = () => { g.shadowColor = 'rgba(0,0,0,0)'; };
    const lin = (y0, y1, ...cs) => { const q = g.createLinearGradient(0, y0, 0, y1); cs.forEach((c, i) => q.addColorStop(i / (cs.length - 1), c)); return q; };
    g.lineCap = 'round'; g.lineJoin = 'round';
    // a flat coin (no centre hot spot, which reads as a ball): even field with one broad diagonal sheen, a raised
    // rim lit upper-left and shaded lower-right, a worn cross or shield struck in low relief, each turned its own way.
    // Cobs (pieces of eight, doubloons) were cut by hand, so the outline is a little uneven.
    const coin = (x, y, R, m) => {
      const spin = r() * 6.283, wob = [0, 1, 2, 3, 4, 5, 6, 7].map(() => 1 + (r() - 0.5) * 0.12);
      const edge = () => { g.beginPath(); for (let k = 0; k <= 48; k++) { const a = k / 48 * 6.283, f = k / 6, i = Math.floor(f) % 8, j = (i + 1) % 8, t = f - Math.floor(f), w = wob[i] * (1 - t) + wob[j] * t; g.lineTo(x + Math.cos(a) * R * w, y + Math.sin(a) * R * w); } g.closePath(); };
      sh(); g.fillStyle = m[1]; edge(); g.fill(); nosh();
      const q = g.createLinearGradient(x - R, y - R, x + R, y + R); q.addColorStop(0, m[0]); q.addColorStop(0.42, m[1]); q.addColorStop(0.55, m[2]); q.addColorStop(0.68, m[1]); q.addColorStop(1, m[3]);
      g.save(); edge(); g.clip(); g.fillStyle = q; g.fillRect(x - R * 1.2, y - R * 1.2, R * 2.4, R * 2.4);
      g.lineWidth = 1; g.strokeStyle = 'rgba(255,250,225,0.75)'; g.beginPath(); g.arc(x, y, R - 0.9, 2.8, 5.9); g.stroke();
      g.strokeStyle = `rgba(${m[4]},0.65)`; g.beginPath(); g.arc(x, y, R - 0.9, -0.4, 2.8); g.stroke();
      // a cross with arms ending in small balls (the cob's cross side), raised: lit edge up-left, dark edge down-right
      // a worn shield with a small crown over it, struck in low relief (a cross read as a screw head)
      const cross = () => { g.save(); g.translate(x, y); g.rotate(spin); g.beginPath(); g.moveTo(-R * 0.36, -R * 0.22); g.lineTo(R * 0.36, -R * 0.22); g.lineTo(R * 0.36, R * 0.18); g.quadraticCurveTo(R * 0.34, R * 0.5, 0, R * 0.6); g.quadraticCurveTo(-R * 0.34, R * 0.5, -R * 0.36, R * 0.18); g.closePath(); g.moveTo(-R * 0.3, -R * 0.34); g.lineTo(-R * 0.3, -R * 0.56); g.lineTo(-R * 0.1, -R * 0.42); g.lineTo(0, -R * 0.62); g.lineTo(R * 0.1, -R * 0.42); g.lineTo(R * 0.3, -R * 0.56); g.lineTo(R * 0.3, -R * 0.34); g.closePath(); g.restore(); };
      g.fillStyle = 'rgba(255,250,225,0.35)'; g.save(); g.translate(-0.3, -0.3); cross(); g.fill(); g.restore();
      g.fillStyle = `rgba(${m[4]},0.4)`; g.save(); g.translate(0.3, 0.3); cross(); g.fill(); g.restore();
      g.fillStyle = m[1]; cross(); g.fill();
      g.restore();
    };
    const GOLD = ['#e2b85a', '#d4a646', '#e8c878', '#b4862c', '110,70,15'], SILVER = ['#dcdcd6', '#bcbcb4', '#ecece6', '#8e8e86', '70,70,66'];
    const COPPER = ['#c8865a', '#a8683e', '#d49a70', '#7a4628', '70,34,14'];
    // a domed metal disc painted per pixel (the watch case): a metal shows what it reflects, so the reflected view
    // samples a room (bright band above a hard horizon, dark floor), tinted brass; a sun glint; light from the top left
    const disc = (R, tint) => {
      const T = g.getTransform(), px = Math.hypot(T.a, T.b) || 1, rot = Math.atan2(T.b, T.a), N = Math.ceil(2 * R * px), oc = document.createElement('canvas'); oc.width = N; oc.height = N;
      const og = oc.getContext('2d'), im = og.createImageData(N, N), dd = im.data, Lw = [-0.45, -0.6, 0.66], c = Math.cos(-rot), s = Math.sin(-rot), Lm = Math.hypot(...Lw), L = [(Lw[0] * c - Lw[1] * s) / Lm, (Lw[0] * s + Lw[1] * c) / Lm, Lw[2] / Lm];
      for (let Y = 0; Y < N; Y++) for (let X = 0; X < N; X++) {
        const x = (X + 0.5) / px - R, y = (Y + 0.5) / px - R, d = Math.hypot(x, y) / R; if (d > 1) continue;
        const e = Math.min(1, Math.max(0, (d - 0.55) / 0.45)), k = Math.sin(e * Math.PI / 2) * 0.9;     // flat-ish middle, rolled edge
        let nx = x / (d * R || 1) * k, ny = y / (d * R || 1) * k, nz = Math.sqrt(Math.max(0, 1 - k * k));
        const ry = 2 * nz * ny, rz = 2 * nz * nz - 1, rx = 2 * nz * nx, lit = -(rx * L[0] + ry * L[1]) * 0.5 + 0.5, hor = ry + 0.15 * rz;
        let E = hor < -0.25 ? 1.1 - 0.4 * Math.min(1, (-hor - 0.25) / 0.6) : hor < -0.15 ? 1.1 - (hor + 0.25) / 0.1 * 0.95 : 0.15 + 0.2 * Math.max(0, Math.min(1, hor * 1.5));
        if (e === 0) E = 0.55 + 0.25 * (-(x * L[0] + y * L[1]) / R);                       // the flat middle reflects the ceiling evenly
        E = E * (0.55 + 0.65 * lit) + 0.04;
        const hz = L[2] + 1, hm = Math.hypot(L[0], L[1], hz); E += Math.pow(Math.max(0, (nx * L[0] + ny * L[1] + nz * hz) / hm), 60) * 0.9;
        const o = (Y * N + X) * 4, aa = Math.min(1, (1 - d) * R * px); dd[o] = Math.min(255, tint[0] * E); dd[o + 1] = Math.min(255, tint[1] * E); dd[o + 2] = Math.min(255, tint[2] * E); dd[o + 3] = 255 * aa;
      }
      og.putImageData(im, 0, 0); sh(); g.drawImage(oc, -R, -R, 2 * R, 2 * R); nosh();
    };
    if (kind === 'coin') {
      const cu = r() < 0.5; coin(0, 0, cu ? 7 : 7.4, cu ? COPPER : SILVER);
    } else if (kind === 'pipe') {
      // a long white clay churchwarden pipe lying on its side (Danny couldn't read it from straight above): the slim
      // stem curving a little, the bowl in profile, a tapered cup leaning forward from the stem with the small heel
      // spur under it, its mouth showing as a dark charred ellipse; matte white clay, a soft lit top edge, a stained mouthpiece
      sh(); g.strokeStyle = '#ece6da'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(-50, 1); g.quadraticCurveTo(0, -1.5, 34, 1); g.stroke(); nosh();
      const bowl = () => { g.beginPath(); g.moveTo(31, -0.2); g.bezierCurveTo(35, -1.5, 37, -6, 38.5, -13); g.lineTo(48.5, -13.5); g.bezierCurveTo(48, -6, 44, 1, 38, 2.6); g.lineTo(36.5, 4.4); g.lineTo(34.6, 2.6); g.quadraticCurveTo(32.5, 2.4, 31, 2.2); g.closePath(); };
      sh(); g.fillStyle = '#e8e2d4'; bowl(); g.fill(); nosh();
      g.save(); bowl(); g.clip();
      const q = g.createLinearGradient(36, 0, 49, 0); q.addColorStop(0, 'rgba(255,255,250,0.5)'); q.addColorStop(0.35, 'rgba(255,255,250,0.1)'); q.addColorStop(1, 'rgba(120,108,90,0.35)'); g.fillStyle = q; g.fillRect(28, -16, 24, 22);
      g.restore();
      g.fillStyle = '#3a2e26'; g.beginPath(); g.ellipse(43.5, -13.2, 5, 1.4, -0.03, 0, 7); g.fill();
      g.strokeStyle = 'rgba(90,70,56,0.5)'; g.lineWidth = 0.5; g.beginPath(); g.ellipse(43.5, -13.2, 5.2, 1.6, -0.03, 0, 7); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(-48, 0.3); g.quadraticCurveTo(0, -2.6, 32, 0); g.stroke();
      g.strokeStyle = 'rgba(120,96,70,0.6)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-50, 1); g.lineTo(-47, 0.8); g.stroke();   // stained mouthpiece
    } else if (kind === 'snuff') {
      // a snuff box, seen from above: an oblong box with rounded corners in a polished silver mount, the lid panel
      // of tortoiseshell (deep translucent amber with soft dark-brown flames and streaks, not spots), the hinge
      // along the back edge and a small thumb-lift at the front, a glassy highlight across the lid
      const W = 16, H = 10.5;
      sh(); g.fillStyle = lin(-H, H, '#f2f2ee', '#b4b2ac', '#66645e'); g.beginPath(); g.roundRect(-W - 1.6, -H - 1.6, 2 * W + 3.2, 2 * H + 3.2, 4.5); g.fill(); nosh();
      g.save(); g.beginPath(); g.roundRect(-W, -H, 2 * W, 2 * H, 3); g.clip();
      g.fillStyle = '#b06a22'; g.fillRect(-W, -H, 2 * W, 2 * H);
      g.filter = `blur(${0.9 * sc}px)`;
      for (let k = 0; k < 14; k++) { const x = (r() - 0.5) * 2.2 * W, y = (r() - 0.5) * 2.2 * H, a = 0.5 + (r() - 0.5) * 0.6, L = 4 + r() * 9, T = 1 + r() * 2.4; g.fillStyle = `rgba(${48 + r() * 24 | 0},${20 + r() * 12 | 0},6,${0.6 + r() * 0.35})`; g.beginPath(); g.ellipse(x, y, L, T, a, 0, 7); g.fill(); }
      for (let k = 0; k < 6; k++) { const x = (r() - 0.5) * 2 * W, y = (r() - 0.5) * 2 * H; g.fillStyle = `rgba(236,${170 + r() * 30 | 0},70,0.45)`; g.beginPath(); g.ellipse(x, y, 2 + r() * 3, 0.8 + r(), 0.5, 0, 7); g.fill(); }
      g.filter = 'none';
      const hl = g.createLinearGradient(-W, -H, W, H); hl.addColorStop(0, 'rgba(255,240,215,0)'); hl.addColorStop(0.28, 'rgba(255,240,215,0.38)'); hl.addColorStop(0.36, 'rgba(255,240,215,0)'); g.fillStyle = hl; g.fillRect(-W, -H, 2 * W, 2 * H);
      g.restore();
      g.strokeStyle = 'rgba(60,58,54,0.7)'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(-W + 2, -H - 0.8); g.lineTo(W - 2, -H - 0.8); g.stroke();       // the hinge seam along the back
      g.fillStyle = lin(H, H + 3, '#f4f4f0', '#b8b6b0', '#6a6862'); g.beginPath(); g.ellipse(0, H + 1.4, 3.2, 1.3, 0, 0, 7); g.fill();                  // thumb-lift
      g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 0.5; g.beginPath(); g.roundRect(-W - 1.1, -H - 1.1, 2 * W + 2.2, 2 * H + 2.2, 4); g.stroke();
    } else if (kind === 'knife') {
      // a small penknife for cutting quills: a polished steel blade, a horn handle with brass bolsters
      sh(); g.fillStyle = lin(-3, 3, '#e4e6e8', '#a8acb0', '#62666a'); g.beginPath(); g.moveTo(-2, -2.2); g.lineTo(18, -2.2); g.quadraticCurveTo(24, -1.2, 25, 1); g.lineTo(-2, 2); g.closePath(); g.fill();
      g.fillStyle = lin(-3.4, 3.4, '#6a5440', '#3e2e20', '#1e140c'); g.beginPath(); g.roundRect(-25, -3.4, 23, 6.8, 3); g.fill(); nosh();
      g.fillStyle = 'rgba(180,150,110,0.25)'; for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(-21 + k * 4.3 + r(), -0.5 + (r() - 0.5) * 2, 1.6, 0.6, 0.2, 0, 7); g.fill(); }
      g.fillStyle = lin(-3.4, 3.4, '#f0d890', '#c09a44', '#6e5418'); g.fillRect(-3.6, -3.4, 2.2, 6.8); g.fillRect(-25.4, -3.2, 1.6, 6.4);
      g.strokeStyle = 'rgba(255,255,255,0.65)'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(0, -1.4); g.lineTo(18, -1.4); g.stroke();
    } else if (kind === 'tobacco') {
      // a "hand" of tobacco half way through curing (Danny's painting method, 2026-12-08): 8-10 heavy, supple leaves
      // tied at the stems by a wrapped binder leaf, lying flat and fanned out across the page. Painted per pixel:
      // each leaf has a soft ovate outline with a gently rippled margin and drooping tip, a warm golden-ochre ground,
      // sage green left near the thick midrib and stem, amber at the tips and edges (curing runs from the edge in),
      // lemon and tan mottling, a thick creamy midrib, soft lateral veins sunk in the leaf, broad shallow undulations,
      // a faint waxy sheen on the crests, tight contact shadows feathering outward, and leaf-on-leaf shadows.
      hand(g, r);
    } else if (kind === 'watch') {
      // a brass pocket watch from above: a domed case reflecting the room, a white enamel dial with hour marks and
      // two blued hands, a crystal glint, the bow and crown at the top, and a length of fine chain curling away
      g.save(); g.translate(-8, 0);
      // the chain: small oval links alternating flat and edge-on
      const ch = []; for (let k = 0; k < 26; k++) { const t = k / 25; ch.push([13 + t * 30, -3 + Math.sin(t * 5 + 1) * 6 + t * 4]); }
      ch.forEach(([x, y], k) => { g.strokeStyle = k % 2 ? '#8a6a2a' : '#d6b060'; g.lineWidth = 0.5; g.beginPath(); if (k % 2) { g.moveTo(x - 0.9, y); g.lineTo(x + 0.9, y); } else g.ellipse(x, y, 1.1, 0.7, 0.3, 0, 7); g.stroke(); });
      g.fillStyle = '#c9a050'; g.beginPath(); g.arc(13, -1.4, 1.6, 0, 7); g.fill();
      disc(12.5, [255, 214, 136]);
      g.fillStyle = '#f6f1e6'; g.beginPath(); g.arc(0, 0, 9.4, 0, 7); g.fill();
      g.strokeStyle = 'rgba(30,24,20,0.8)'; for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283; g.lineWidth = k % 3 ? 0.35 : 0.7; g.beginPath(); g.moveTo(Math.cos(a) * 8.6, Math.sin(a) * 8.6); g.lineTo(Math.cos(a) * (k % 3 ? 7.6 : 7), Math.sin(a) * (k % 3 ? 7.6 : 7)); g.stroke(); }
      const ah = r() * 6.283, am = r() * 6.283; g.strokeStyle = '#26304a'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(ah) * 4.6, Math.sin(ah) * 4.6); g.stroke(); g.lineWidth = 0.4; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(am) * 7, Math.sin(am) * 7); g.stroke();
      g.fillStyle = '#26304a'; g.beginPath(); g.arc(0, 0, 0.6, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.45)'; g.beginPath(); g.ellipse(-3.4, -4, 4.6, 1.6, -0.7, 0, 7); g.fill();
      g.strokeStyle = 'rgba(60,40,10,0.5)'; g.lineWidth = 0.35; g.beginPath(); g.arc(0, 0, 9.4, 0, 7); g.stroke();
      // the crown and bow, toward the chain
      g.fillStyle = lin(-2, 2, '#f2dc98', '#a07428'); g.beginPath(); g.roundRect(12, -1.8, 3, 3.6, 0.8); g.fill();
      g.strokeStyle = '#c9a050'; g.lineWidth = 0.8; g.beginPath(); g.ellipse(16, 0, 1.8, 2.8, 0, 0, 7); g.stroke();
      g.restore();
    } else if (kind === 'letter') {
      // a folded letter: thick laid paper folded into a packet (the fold flaps shade toward the light), a line of
      // address in faded ink, sealed with a red wax seal pressed with a simple device
      const W2 = 20, H2 = 13;
      sh(); g.fillStyle = '#efe6d0'; g.fillRect(-W2, -H2, 2 * W2, 2 * H2); nosh();
      g.fillStyle = 'rgba(120,100,70,0.16)'; g.beginPath(); g.moveTo(-W2, -H2); g.lineTo(0, -1); g.lineTo(W2, -H2); g.closePath(); g.fill();   // the top flap, folded down
      g.strokeStyle = 'rgba(110,90,60,0.45)'; g.lineWidth = 0.35; g.beginPath(); g.moveTo(-W2, -H2); g.lineTo(0, -1); g.lineTo(W2, -H2); g.moveTo(-W2 + 0.5, 4); g.lineTo(W2 - 0.5, 4); g.stroke();
      g.strokeStyle = 'rgba(255,252,240,0.7)'; g.beginPath(); g.moveTo(-W2 + 0.5, 4.5); g.lineTo(W2 - 0.5, 4.5); g.stroke();
      g.strokeStyle = 'rgba(50,36,24,0.55)'; g.lineWidth = 0.45; g.beginPath(); g.moveTo(-12, 7.5); g.bezierCurveTo(-8, 6, -4, 9, 0, 7.2); g.bezierCurveTo(3, 6, 6, 8.6, 10, 7.4); g.moveTo(-8, 10.4); g.bezierCurveTo(-4, 9.6, 0, 11.2, 5, 10.2); g.stroke();
      // the seal: a puddle of red wax, its pressed disc, a simple anchor-free device (a ring and a dot), a drip
      sh(); g.fillStyle = '#9a1e16'; g.beginPath(); for (let k = 0; k <= 16; k++) { const a = k / 16 * 6.283, rr = 4.6 + (r() - 0.5) * 1.1; g.lineTo(Math.cos(a) * rr, -1 + Math.sin(a) * rr); } g.closePath(); g.fill(); nosh();
      g.fillStyle = lin(-4, 2, '#c8382c', '#8a160e'); g.beginPath(); g.arc(0, -1, 3.4, 0, 7); g.fill();
      g.strokeStyle = 'rgba(255,170,150,0.55)'; g.lineWidth = 0.35; g.beginPath(); g.arc(0, -1, 2.2, 2.6, 5.4); g.stroke(); g.strokeStyle = 'rgba(60,4,2,0.55)'; g.beginPath(); g.arc(0, -1, 2.2, -0.6, 2.4); g.stroke();
      g.fillStyle = 'rgba(60,4,2,0.5)'; g.beginPath(); g.arc(0, -1, 0.7, 0, 7); g.fill();
    } else if (kind === 'horn') {
      // a cow powder horn: the curved horn (creamy at the wide end, amber toward the tip, dark streaks along it),
      // a turned wooden plug in the wide end with a brass tack, a wooden stopper at the tip, a leather thong between them
      const pts = []; for (let k = 0; k <= 24; k++) { const t = k / 24; pts.push([-34 + t * 64, 4 - Math.sin(t * Math.PI * 0.9) * 9 + t * 3]); }
      g.save(); g.strokeStyle = 'rgba(30,18,8,0.4)'; g.lineWidth = 1.6; g.translate(0.6, 0.9); g.beginPath(); g.moveTo(-32, 6); g.bezierCurveTo(-20, 14, 10, 14, 30, 7); g.stroke(); g.restore();
      tube(g, pts, t => 7.2 * Math.pow(1 - t, 0.85) + 1.1, 'horn', r, { tipAt: 0 });
      tube(g, [[-36.5, 4], [-34.2, 4]], () => 7.4, 'walnut', r, { flat: 0.5, shadow: false });
      g.fillStyle = '#d8b460'; g.beginPath(); g.arc(-36.6, 4, 0.9, 0, 7); g.fill();
      tube(g, [[30, 7], [33.5, 7.4]], () => 1.2, 'walnut', r, { shadow: false });
      g.strokeStyle = '#5a3a1e'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(-32, 6); g.bezierCurveTo(-20, 14, 10, 14, 30, 7); g.stroke();
      g.strokeStyle = 'rgba(200,150,100,0.35)'; g.lineWidth = 0.35; g.beginPath(); g.moveTo(-32, 5.6); g.bezierCurveTo(-20, 13.6, 10, 13.6, 30, 6.6); g.stroke();
    }
  }
  global.TFTradingDecor = { items: ITEMS, strew, repeat: 'coin', repeatN: [3, 5], rare: ['knife'], prefer: { tobacco: { page: 0, x0: 0.72, x1: 0.8, y0: 0.3, y1: 0.4, ang: 0.5 }, pipe: { page: 1, x0: 0.4, x1: 0.95, y0: 0.03, y1: 0.12, ang: 0.06 }, horn: { page: 2, x0: 0.5, x1: 0.98, y0: 0.02, y1: 0.2, ang: 0.15 }, watch: { page: 0, x0: 0.62, x1: 0.98, y0: 0.08, y1: 0.22, ang: 0.15 }, letter: { page: 0, x0: 0.6, x1: 0.98, y0: 0.64, y1: 0.76, ang: 0.15 }, knife: { page: 1, x0: 0.6, x1: 0.97, y0: 0.44, y1: 0.58, ang: 0.6 } }, areaPer: 80000, block: '.display,.hero,.keys' };
})(window);
