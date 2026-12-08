/* Baroque Court page decor (a Saxon court, Dresden, c. 1710-60).
 * Things left lying on the court's papers, each drawn from the view that reads at a glance: an open painted fan
 * on ivory sticks, a gilt masquerade half-mask with silk ribbons, a red rose lying on its side, two playing cards
 * (each once, random page); loose rose petals several times; a gilt hand mirror only about a quarter of the time.
 * Painted per pixel by skins/lib/decor.js (TFDecor.layers): every curved or folded part has its own height field,
 * so it is lit from the top left and casts tight shadows on the page and on what lies under it.
 */
(function (global) {
  'use strict';
  const ITEMS = { fan: { L: 72, T: 40 }, mask: { L: 84, T: 34 }, rose: { L: 86, T: 34 }, cards: { L: 46, T: 44 }, petal: { L: 12, T: 11 }, mirror: { L: 62, T: 30 } };
  const SIZE = { fan: 1.3, mask: 1.2, rose: 1.25, cards: 1.2, petal: 1.5, mirror: 1.25 };
  for (const k in ITEMS) { ITEMS[k].L *= SIZE[k] || 1; ITEMS[k].T *= SIZE[k] || 1; }
  const lay = (...a) => global.TFDecor.layers(...a);
  const hs = (i, j) => { let q = Math.imul(i * 374761393 + j * 668265263 + 977, 1274126177); q ^= q >>> 13; q = Math.imul(q, 1103515245); return ((q ^ (q >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy); return (hs(i, j) * (1 - ux) + hs(i + 1, j) * ux) * (1 - uy) + (hs(i, j + 1) * (1 - ux) + hs(i + 1, j + 1) * ux) * uy; };
  const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const GOLD = [255, 212, 128];

  function strew(g, kind, r) { const s = SIZE[kind] || 1; g.save(); g.scale(s, s); paint(g, kind, r); g.restore(); }

  function paint(g, kind, r) {
    const off = r() * 300;
    if (kind === 'fan') {
      // an open folding fan: a pleated silk leaf painted with a flower garland and a gilt edge, on ivory sticks that
      // show below the leaf with page between them, heavier guard sticks at each side, a gilt rivet at the pivot
      const PX = 0, PY = 16, R = 36, R0 = 15, A0 = -Math.PI * 0.92, A1 = -Math.PI * 0.08, NS = 15, span = A1 - A0;
      const polar = (x, y) => { const dx = x - PX, dy = y - PY; return [Math.hypot(dx, dy), Math.atan2(dy, dx)]; };
      const stickAt = (a) => { const f = (a - A0) / span * (NS - 1); return f - Math.round(f); };   // -0.5..0.5 between sticks
      const ivory = (x, y, t, w) => mix([238, 226, 196], [214, 196, 156], 0.5 * vn(x * 0.6 + off, y * 2)).map(v => v * (1 - 0.15 * Math.pow(t / w, 2)));
      const flowers = []; for (let k = 0; k < 13; k++) { const fa = A0 + 0.08 + (k + r() * 0.6) / 13 * (span - 0.16), fr = R0 + (R - R0) * (0.45 + (r() - 0.5) * 0.3), big = k % 3 === 0;
        flowers.push([PX + Math.cos(fa) * fr, PY + Math.sin(fa) * fr, big ? 2.1 : 1.3, big ? [208, 92, 112] : (k % 3 === 1 ? [118, 148, 204] : [228, 150, 160]), fa + Math.PI / 2]); }
      const sticks = (x, y) => {
        const [d, a] = polar(x, y); if (d > R0 + 1.5 || a < A0 - 0.05 || a > A1 + 0.05) return null;
        const t = Math.abs(stickAt(a)) * span / (NS - 1) * d, w = 1.1 + d * 0.035; if (t > w) return null;
        return { c: ivory(x, y, t, w), h: 0.6 * Math.sqrt(1 - (t / w) ** 2), sp: 0.25, sx: 14 };
      };
      const leaf = (x, y) => {
        const [d, a] = polar(x, y); if (d < R0 || d > R || a < A0 || a > A1) return null;
        const f = (a - A0) / span * (NS - 1) * 2, pl = Math.abs(f - 2 * Math.floor(f / 2) - 1);   // pleats: a fold every half stick
        const h = 0.7 * (1 - pl) + 0.3 * sst(R - 3, R, d);
        const rr = (d - R0) / (R - R0);
        let c = [242, 232, 210];
        c = mix(c, [226, 214, 190], 0.4 * vn(x * 0.3 + off, y * 0.3));
        // the painted garland: small roses and forget-me-nots with paired leaves, dotted along a band (watercolour)
        for (const F of flowers) { const fx = x - F[0], fy = y - F[1], fd = Math.hypot(fx, fy);
          if (fd < F[2]) { const pa = Math.atan2(fy, fx), pr = F[2] * (0.75 + 0.25 * Math.cos(pa * 5)); if (fd < pr) { c = mix(c, F[3], 0.75 * (1 - 0.4 * fd / pr)); if (fd < pr * 0.3) c = mix(c, [232, 200, 110], 0.6); } break; }
          for (const sg of [-1, 1]) { const lx = fx - Math.cos(F[4] + sg * 0.9) * F[2] * 1.5, ly = fy - Math.sin(F[4] + sg * 0.9) * F[2] * 1.5, ca = Math.cos(F[4] + sg * 0.9), sa = Math.sin(F[4] + sg * 0.9), lu = lx * ca + ly * sa, lv = -lx * sa + ly * ca;
            if ((lu / (F[2] * 0.9)) ** 2 + (lv / (F[2] * 0.4)) ** 2 < 1) c = mix(c, [120, 146, 96], 0.6); } }
        // a small painted scene: a pale sky wash toward the top
        c = mix(c, [206, 220, 232], 0.25 * sst(0.75, 0.95, rr));
        if (d > R - 2.2) return { c: GOLD, h: 0.25 * (1 - pl) + 0.6 + 0.4 * sst(R - 2.2, R - 1, d), m: 'gold' };
        if (Math.abs(rr - 0.06) < 0.03) return { c: GOLD.map(v => v * 0.9), h: 0.25 * (1 - pl), m: 'gold' };
        return { c, h, sp: 0.06, sx: 6 };
      };
      const guards = (x, y) => {
        const [d, a] = polar(x, y); if (d > R + 1) return null;
        for (const ga of [A0 - 0.03, A1 + 0.03]) { const t = Math.abs(Math.sin(a - ga)) * d, w = 1.5 + d * 0.02; if (t < w && Math.cos(a - ga) > 0) return { c: ivory(x, y, t, w).map(v => v * 0.96), h: 1.6 + 0.8 * Math.sqrt(1 - (t / w) ** 2), sp: 0.3, sx: 16 }; }
        return null;
      };
      const rivet = (x, y) => { const d = Math.hypot(x - PX, y - PY); return d < 2.4 ? { c: GOLD, h: 2.6 + 1.6 * Math.sqrt(1 - (d / 2.4) ** 2), m: 'gold' } : null; };
      lay(g, -40, -24, 40, 22, [sticks, leaf, guards, rivet]);
    } else if (kind === 'mask') {
      // a Colombina half-mask in gilt leather: a dome across the face, raised brows with a scroll worked into the
      // gilding, almond eye holes (the page shows through, in the mask's shadow), and crimson silk ribbons trailing
      const topE = x => -10 + 4.5 * (x / 27) ** 2 + 2.2 * Math.exp(-((x / 4) ** 2)), botE = x => 10 - 7 * (x / 27) ** 2 - 5.5 * Math.exp(-((x / 4.5) ** 2));
      const eye = (x, y) => { const sx = x < 0 ? -1 : 1, ex = (x - sx * 11) * sx, ey = y + 1 + ex * 0.12, w = 6.5, h0 = 3.6 * Math.max(0, 1 - (ex / w) ** 2); return { ex, ey, w, h0, inside: Math.abs(ex) < w && Math.abs(ey) < h0 }; };
      const mask = (x, y) => {
        if (Math.abs(x) > 28) return null; const t = topE(x), b = botE(x); if (y < t || y > b) return null;
        const e = (x / 28) ** 2 + ((y - (t + b) / 2) / ((b - t) / 2 + 0.01)) ** 8; if (e > 1) return null;
        const E = eye(x, y); if (E.inside) return null;
        const rim = Math.max(0, 1 - (Math.hypot(E.ex / E.w, E.ey / Math.max(1.2, E.h0)) - 1) * 5);
        const brow = Math.exp(-Math.pow((y - (t + 3.2)) / 1.6, 2)) * (Math.abs(x) > 3 ? 1 : 0.3);
        const scroll = Math.max(0, Math.sin(Math.abs(x) * 0.9 + Math.cos(y * 0.8) * 2)) ** 6 * sst(-3, -8, y);
        const h = 3.2 * (1 - (x / 30) ** 2) + 0.9 * brow + 0.5 * rim + 0.15 * scroll - 0.6 * sst(0.85, 1, e);
        const wear = vn(x * 0.5 + off, y * 0.5);
        return { c: mix(GOLD, [200, 150, 80], 0.25 * sst(0.6, 0.85, wear)), h, m: 'gold' };
      };
      const rib = (side) => {   // a silk ribbon from the mask's side, lying in loose S-curves on the page
        const pts = []; for (let k = 0; k <= 30; k++) { const t = k / 30; pts.push([side * (26 + t * 16), 2 + t * 10 + Math.sin(t * 7 + side) * 3.5]); }
        return (x, y) => {
          if (x * side < 24) return null; let best = 1e9, bt = 0;
          for (let k = 0; k < 30; k++) { const [ax, ay] = pts[k], bx = pts[k + 1][0] - ax, by = pts[k + 1][1] - ay, l2 = bx * bx + by * by; let tt = ((x - ax) * bx + (y - ay) * by) / l2; tt = Math.max(0, Math.min(1, tt)); const d = (x - ax - bx * tt) ** 2 + (y - ay - by * tt) ** 2; if (d < best) { best = d; bt = (k + tt) / 30; } }
          const w = 1.9; if (best > w * w) return null; const u = Math.sqrt(best) / w;
          return { c: [150, 18, 34], h: 0.5 * Math.sqrt(1 - u * u) + 0.6 * Math.sin(bt * 22), sp: 0.5, sx: 18 };
        };
      };
      lay(g, -44, -14, 44, 22, [rib(-1), rib(1), mask]);
    } else if (kind === 'rose') {
      // a red rose lying on its side: the bloom seen in profile (a cup of petals opening to the left, rolled lips
      // catching the light, darker deep inside), green sepals under it, a thorned stem and two serrated leaves
      // the bloom in profile, base at x = 0, opening to the left: petals as arches standing in a cup, back/inner
      // ones taller and peeking over the front/outer ones; each top edge curls back into a lit lip
      const P = [[0, 17, 3.2], [-3.2, 15.5, 6.5], [3.4, 15, 6.5], [-2.4, 13, 8], [3, 12.5, 8], [-4.2, 10, 8.5], [4.6, 9.4, 8], [0.4, 8, 9]]
        .map(([b0, A, w], k) => ({ b0: (b0 + (r() - 0.5) * 0.8) * 1.25, A: (A + (r() - 0.5) * 1.2) * 1.25, w: w * 1.25, k }));
      const cupW = a => 2.6 + 10.2 * Math.sqrt(Math.max(0, a) / 21);
      const petal = (Q) => (x, y) => {
        const a = -x, b = y; if (a < 0 || a > Q.A + 1 || Math.abs(b) > cupW(a)) return null;
        const db = b - Q.b0, wa = Q.w * (0.5 + 0.5 * sst(0, Q.A * 0.6, a)); if (Math.abs(db) > wa) return null;
        const top = Q.A - db * db * (Q.A * 0.42) / (Q.w * Q.w); if (a > top) return null;
        const e = top - a, lip = sst(1.4, 0.2, e), under = Math.exp(-Math.pow((e - 1.9) / 0.6, 2)), across = db / wa;
        let c = mix([176, 20, 40], [84, 4, 18], 0.55 * sst(Q.A * 0.6, 0, a) + 0.15 * Q.k / 7 * 0);
        if (Q.k === 0) c = mix(c, [110, 8, 24], 0.5);
        c = mix(c, [222, 70, 88], 0.6 * lip); c = mix(c, [90, 6, 20], 0.35 * under);
        c = mix(c, [140, 12, 30], 0.2 * vn(x * 1.3 + off, y * 1.3 + Q.k * 5));
        return { c, h: 1.6 * Math.sqrt(Math.max(0, 1 - across * across)) + 1.1 * lip - 0.4 * under + Q.k * 0.8, sp: 0.2, sx: 10 };
      };
      const petals = P.map(petal);
      const sepal = (x, y) => { for (const sg of [-1, 1]) { const dx = x - 1.5, dy = y - sg * (3.2 + (-dx) * 0.35); const u = -dx / 8, v = dy / (1.6 * Math.max(0, 1 - u)); if (u > 0 && u < 1 && Math.abs(v) < 1) return { c: [62, 96, 44], h: 0.6 * (1 - v * v) + 12, sp: 0.1 }; } return null; };
      const stemPts = []; for (let k = 0; k <= 24; k++) { const t = k / 24; stemPts.push([1 + t * 60, 0.6 + Math.sin(t * 2.4) * 2.6]); }
      const stem = (x, y) => {
        if (x < -1 || x > 63) return null; let best = 1e9, bt = 0;
        for (let k = 0; k < 24; k++) { const [ax, ay] = stemPts[k], bx = stemPts[k + 1][0] - ax, by = stemPts[k + 1][1] - ay, l2 = bx * bx + by * by; let tt = ((x - ax) * bx + (y - ay) * by) / l2; tt = Math.max(0, Math.min(1, tt)); const d = (x - ax - bx * tt) ** 2 + (y - ay - by * tt) ** 2; if (d < best) { best = d; bt = (k + tt) / 24; } }
        const w = bt < 0.05 ? 2.2 - bt * 16 : 1.35, d = Math.sqrt(best);
        // thorns: small hooked triangles on alternate sides
        for (const [tp, sg] of [[0.22, -1], [0.41, 1], [0.63, -1], [0.82, 1]]) { const k = Math.floor(tp * 24), [ax, ay] = stemPts[k]; const lx = x - ax, ly = (y - ay) * sg; if (ly > 0 && ly < 3.2 && Math.abs(lx + ly * 0.5) < 1.3 * (1 - ly / 3.2)) return { c: [150, 92, 60], h: 1.2, sp: 0.2 }; }
        if (d > w) return null; const u = d / w;
        return { c: mix([70, 112, 48], [96, 130, 62], vn(bt * 40 + off, 1)), h: 1.3 * Math.sqrt(1 - u * u), sp: 0.25, sx: 14 };
      };
      const leaf = (bx, by, ang, len, wd) => (x, y) => {
        const c0 = Math.cos(ang), s0 = Math.sin(ang), dx = x - bx, dy = y - by, a = (dx * c0 + dy * s0) / len, b = -dx * s0 + dy * c0;
        if (a < 0 || a > 1) return null; let w = wd * Math.pow(Math.sin(Math.PI * Math.pow(a, 0.85)), 0.8);
        const tooth = 1 - 0.09 * Math.abs(Math.sin(a * len * 2.2)); w *= tooth; if (Math.abs(b) > w) return null; const u = b / Math.max(0.01, w);
        const vein = Math.exp(-Math.pow(Math.abs(b) / 0.35, 2)), lat = Math.exp(-Math.pow(((a * len - Math.abs(b) * 0.8) % 3.2) - 1.6, 2) * 3) * 0.3;
        return { c: mix(mix([52, 92, 40], [84, 118, 56], 0.5 * vn(x * 0.5 + off, y * 0.5)), [130, 156, 92], 0.6 * vein + lat), h: 1 * (1 - u * u) + 0.4 * vein - 0.2 * lat, sp: 0.2, sx: 12 };
      };
      const shapes = [leaf(26, 1.5, -1.05, 15, 5), leaf(44, 3, 0.95, 13, 4.4), stem, ...petals, sepal];
      lay(g, -25, -18, 66, 22, shapes);
    } else if (kind === 'cards') {
      // two playing cards, one over the other: the seven of hearts under the ace of spades, plain aged pasteboard
      // with rounded corners, the printing flat on the card, each card bowed a little so it catches the light
      const tex = (rank, suit, red) => {
        const S = 8, c = document.createElement('canvas'); c.width = 24 * S; c.height = 34 * S; const q = c.getContext('2d');
        q.fillStyle = '#fff'; q.fillRect(0, 0, c.width, c.height); q.fillStyle = red ? '#b4142a' : '#1c1a1a';
        q.font = `bold ${5 * S}px Georgia, serif`; q.textAlign = 'center'; q.textBaseline = 'middle';
        q.fillText(rank, 3.3 * S, 4.2 * S); q.save(); q.translate(20.7 * S, 29.8 * S); q.rotate(Math.PI); q.fillText(rank, 0, 0); q.restore();
        const pip = (x, y, s, flip) => { q.save(); q.translate(x * S, y * S); q.scale(s * S, s * S); if (flip) q.rotate(Math.PI);
          q.beginPath(); if (suit === 'h') { q.moveTo(0, 1); q.bezierCurveTo(-1.6, -0.1, -1, -1.3, 0, -0.5); q.bezierCurveTo(1, -1.3, 1.6, -0.1, 0, 1); }
          else { q.moveTo(0, -1.1); q.bezierCurveTo(1.6, 0.1, 1, 1.2, 0.1, 0.5); q.lineTo(0.35, 1.1); q.lineTo(-0.35, 1.1); q.lineTo(-0.1, 0.5); q.bezierCurveTo(-1, 1.2, -1.6, 0.1, 0, -1.1); }
          q.fill(); q.restore(); };
        pip(3.3, 8, 1.3); pip(20.7, 26, 1.3, true);
        if (rank === 'A') pip(12, 17, 4.6);
        else [[8, 8], [16, 8], [12, 12.5], [8, 17], [16, 17], [8, 26], [16, 26]].forEach(([x, y]) => pip(x, y, 2.1, y > 20));
        return q.getImageData(0, 0, c.width, c.height);
      };
      const card = (cx, cy, ang, im) => (x, y) => {
        const c0 = Math.cos(ang), s0 = Math.sin(ang), dx = x - cx, dy = y - cy, u = dx * c0 + dy * s0, v = -dx * s0 + dy * c0;
        if (Math.abs(u) > 12 || Math.abs(v) > 17) return null;
        const ex = Math.max(0, Math.abs(u) - 9.5), ey = Math.max(0, Math.abs(v) - 14.5); if (ex * ex + ey * ey > 6.25) return null;
        const X = Math.min(im.width - 1, Math.max(0, Math.floor((u + 12) / 24 * im.width))), Y = Math.min(im.height - 1, Math.max(0, Math.floor((v + 17) / 34 * im.height))), o = (Y * im.width + X) * 4;
        const ink = 1 - im.data[o + 1] / 255, base = mix([246, 240, 224], [226, 214, 186], 0.5 * vn(x * 0.4 + off, y * 0.4) + 0.4 * sst(9, 12, Math.max(Math.abs(u), Math.abs(v) * 0.7)));
        const pr = [im.data[o], im.data[o + 1], im.data[o + 2]];
        return { c: mix(base, pr, ink * 0.92), h: 0.8 * (1 - (u / 12) ** 2), sp: 0.12, sx: 8 };
      };
      lay(g, -24, -24, 24, 24, [card(-5, 2, -0.22, tex('7', 'h', true)), card(6, -2, 0.18, tex('A', 's', false))], { lift: 0.6 });
    } else if (kind === 'petal') {
      // one loose rose petal: a broad rounded petal, cupped, its rim curled up and catching the light, paler and
      // a little yellow at the base where it held the flower
      const a0 = r() * 6.28, sq = 0.85 + r() * 0.2;
      const pet = (x, y) => {
        // u runs from the broad top (-1) to the narrow base (+1); a shallow notch in the middle of the top edge
        const u = x / 5.2, v = y / (6 * sq); if (u < -1 || u > 1) return null;
        const hw = Math.sqrt(Math.max(0, 1 - u * u)) * (1 - 0.45 * sst(0, 1, u)) + 0.12 * (1 - u * u);
        const notch = u < -0.9 + 0.07 * Math.exp(-((v / 0.25) ** 2)); if (notch) return null;
        const av = Math.abs(v) / Math.max(0.01, hw); if (av > 1) return null;
        const rim = Math.max(sst(0.7, 1, av), sst(-0.6, -0.95, u));
        let c = mix([196, 26, 48], [150, 12, 34], 0.5 * vn(x * 0.9 + a0, y * 0.9));
        c = mix(c, [232, 196, 170], 0.65 * sst(0.5, 1, u)); c = mix(c, [226, 70, 90], 0.4 * rim);
        const vein = 0.08 * Math.max(0, Math.sin((v * 6 + u * 0.5) * 3)) * (1 - av);
        return { c: c.map(q => q * (1 - vein)), h: 1.1 * rim + 0.6 * av * av, sp: 0.22, sx: 12 };
      };
      g.rotate(a0); lay(g, -7, -7, 7, 7, [pet]);
    } else if (kind === 'mirror') {
      // a gilt hand mirror: an oval glass polished to a mirror (it shows the room: a hard bright window band across
      // it, dark elsewhere, Danny's flat polished steel rule), in a rolled gilt frame with a bead ring, on a turned
      // gilt baluster handle
      const CX = -16, RX = 13, RY = 11;
      const frame = (x, y) => {
        const e = Math.hypot((x - CX) / (RX + 3), y / (RY + 3)); if (e > 1) return null;
        const ei = Math.hypot((x - CX) / RX, y / RY);
        if (ei < 1) { const band = (x - CX) * 0.55 + y * 0.83, inW = band > -4 && band < 1.5, edge = sst(0.92, 1, ei);
          const c = inW ? mix([226, 232, 236], [190, 200, 206], (band + 4) / 5.5) : mix([58, 54, 50], [92, 84, 74], sst(-14, 14, band));
          return { c: mix(c, [40, 32, 24], 0.5 * edge), h: 1.2, m: 'raw' }; }
        const t = (e * (RX + 3) - RX) / 3, roll = Math.sin(Math.PI * Math.min(1, Math.max(0, t))), ang = Math.atan2(y, x - CX), bead = Math.pow(Math.max(0, Math.cos(ang * 18)), 2) * sst(0.6, 0.8, t);
        return { c: GOLD, h: 1.2 + 1.4 * roll + 0.6 * bead, m: 'gold' };
      };
      const handle = (x, y) => {
        if (x < CX + RX + 1 || x > 30) return null; const t = (x - (CX + RX + 1)) / (30 - CX - RX - 1);
        const w = 2.1 + 1.3 * Math.exp(-(((t - 0.15) / 0.07) ** 2)) + 1.1 * Math.exp(-(((t - 0.55) / 0.12) ** 2)) + 1.6 * Math.exp(-(((t - 0.97) / 0.05) ** 2)) - 0.5 * Math.exp(-(((t - 0.35) / 0.06) ** 2));
        if (Math.abs(y) > w) return null; const u = y / w;
        return { c: GOLD, h: 2.2 * Math.sqrt(1 - u * u), m: 'gold' };
      };
      lay(g, -32, -16, 34, 16, [handle, frame]);
    }
  }

  global.TFBaroqueDecor = { items: ITEMS, strew, repeat: 'petal', repeatN: [4, 6], rare: [], prefer: { fan: { page: 0, x0: 0.72, x1: 0.82, y0: 0.22, y1: 0.36, ang: 0.4 }, rose: { page: 1, x0: 0.45, x1: 0.95, y0: 0.02, y1: 0.12, ang: 0.1 }, mask: { page: 0, x0: 0.5, x1: 0.95, y0: 0.66, y1: 0.78, ang: 0.15 }, cards: { page: 2, x0: 0.6, x1: 0.95, y0: 0.03, y1: 0.25, ang: 0.4 }, mirror: { page: 1, x0: 0.55, x1: 0.97, y0: 0.47, y1: 0.58, ang: 0.3 } }, areaPer: 80000, block: '.display,.hero,.keys,.console' };
})(window);
