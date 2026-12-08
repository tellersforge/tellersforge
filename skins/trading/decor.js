/* Trading Post page decor (a colonial Boston trading-house office).
 * Things left lying on the ledger pages, each drawn from the view that reads
 * at a glance: a dried tobacco leaf, a long clay pipe on its side, a brass
 * pocket watch with its chain, a folded letter under a red wax seal, a cow
 * powder horn with its stopper and thong (each once, random page); Spanish
 * silver dollars and copper coins several times (flat, each its own turn);
 * a horn penknife only about a quarter of the time. Drawn by
 * skins/lib/decor.js (TFDecor.dress; round parts by TFDecor.tube).
 */
(function (global) {
  'use strict';
  const ITEMS = { tobacco: { L: 62, T: 28 }, pipe: { L: 104, T: 22 }, watch: { L: 52, T: 32 }, letter: { L: 46, T: 32 }, horn: { L: 84, T: 28 }, coin: { L: 18, T: 18 }, knife: { L: 50, T: 10 } };
  const SIZE = { tobacco: 1.6, pipe: 1.15, watch: 1.5, letter: 1.5, horn: 1.5, coin: 1.5, knife: 1.5 };
  for (const k in ITEMS) { ITEMS[k].L *= SIZE[k] || 1; ITEMS[k].T *= SIZE[k] || 1; }
  const tube = (...a) => global.TFDecor.tube(...a);
  function strew(g, kind, r) { const s = SIZE[kind] || 1; g.save(); g.scale(s, s); paint(g, kind, r); g.restore(); }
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
      // a dried tobacco leaf: a long pointed leaf, cured brown with darker and golden patches, a pale midrib and
      // side veins running out to the edge, crinkled (small light and dark ripples), the stalk end cut
      const leaf = () => { g.beginPath(); g.moveTo(-30, 0); g.bezierCurveTo(-18, -14, 14, -14, 30, -1); g.bezierCurveTo(14, 12, -18, 13, -30, 0); g.closePath(); };
      sh(); g.fillStyle = '#8a5a2a'; leaf(); g.fill(); nosh();
      g.save(); leaf(); g.clip();
      for (let k = 0; k < 40; k++) { const x = -30 + r() * 60, y = (r() - 0.5) * 24, rr = 2 + r() * 6; g.fillStyle = r() < 0.5 ? `rgba(70,40,14,${0.15 + r() * 0.25})` : `rgba(200,150,70,${0.12 + r() * 0.2})`; g.beginPath(); g.ellipse(x, y, rr, rr * 0.6, r() * 3, 0, 7); g.fill(); }
      for (let k = 0; k < 120; k++) { const x = -30 + r() * 60, y = (r() - 0.5) * 24; g.strokeStyle = r() < 0.5 ? 'rgba(255,220,160,0.18)' : 'rgba(40,20,6,0.22)'; g.lineWidth = 0.3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 1 + r() * 2, y + (r() - 0.5)); g.stroke(); }
      for (let k = 0; k < 9; k++) { const x = -22 + k * 6, s2 = k % 2 ? 1 : -1; for (const sd of [-1, 1]) { g.strokeStyle = 'rgba(214,170,110,0.5)'; g.lineWidth = 0.4; g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + 4, sd * 5, x + 7 + s2, sd * 11); g.stroke(); } }
      g.restore();
      g.strokeStyle = '#d2a868'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(-34, 0.4); g.quadraticCurveTo(0, -1, 29, -1); g.stroke();
      g.strokeStyle = 'rgba(90,56,20,0.6)'; g.lineWidth = 0.3; g.beginPath(); g.moveTo(-34, 0.9); g.quadraticCurveTo(0, -0.5, 29, -0.6); g.stroke();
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
  global.TFTradingDecor = { items: ITEMS, strew, repeat: 'coin', repeatN: [3, 5], rare: [], prefer: { pipe: { page: 1, x0: 0.4, x1: 0.95, y0: 0.03, y1: 0.12, ang: 0.06 }, horn: { page: 2, x0: 0.5, x1: 0.98, y0: 0.02, y1: 0.2, ang: 0.15 }, watch: { page: 0, x0: 0.62, x1: 0.98, y0: 0.08, y1: 0.22, ang: 0.15 }, letter: { page: 0, x0: 0.6, x1: 0.98, y0: 0.28, y1: 0.45, ang: 0.3 }, knife: { page: 1, x0: 0.6, x1: 0.97, y0: 0.44, y1: 0.58, ang: 0.6 }, tobacco: { page: 0, x0: 0.35, x1: 0.98, y0: 0.66, y1: 0.76, ang: 0.2 } }, areaPer: 80000, block: '.display,.hero,.keys' };
})(window);
