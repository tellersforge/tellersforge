/* Tavern Table page decor (fantasy tavern, adventurers at the table).
 * Things left lying on the parchment: a bone d20, a goose quill, an iron
 * key, a gold ring with a garnet, a small potion vial, a tallow candle stub,
 * hop cones from the brewer, a wooden tankard of ale seen from above with
 * its foam head running over the rim into a spilt puddle (each once, random page); coins of copper,
 * silver and gold several times; a dagger and a clay pipe only about a
 * quarter of the time each. Drawn by skins/lib/decor.js (TFDecor.dress).
 */
(function (global) {
  'use strict';
  const ITEMS = { die: { L: 26, T: 26 }, quill: { L: 84, T: 16 }, key: { L: 46, T: 16 }, ring: { L: 18, T: 18 }, vial: { L: 40, T: 14 }, candle: { L: 26, T: 18 }, hops: { L: 36, T: 26 }, coins: { L: 30, T: 18 }, dagger: { L: 84, T: 14 }, pipe: { L: 62, T: 14 }, ale: { L: 62, T: 44 } };
  // Danny: the decor reads better larger; the ale tankard 3-4 times its first size
  const SIZE = { die: 1.6, quill: 1.5, key: 1.6, ring: 1.4, vial: 1.6, candle: 1.7, hops: 1.6, coins: 1.4, dagger: 1.4, pipe: 1.5, ale: 3.4 };
  for (const k in ITEMS) { ITEMS[k].L *= SIZE[k] || 1; ITEMS[k].T *= SIZE[k] || 1; }
  function strew(g, kind, r) { const s = SIZE[kind] || 1; g.save(); g.scale(s, s); paint(g, kind, r); g.restore(); }
  function paint(g, kind, r) {
    const sc = g.__sc || 1;
    const sh = () => { g.shadowColor = 'rgba(50,28,8,0.45)'; g.shadowOffsetX = 1.4 * sc; g.shadowOffsetY = 1.8 * sc; g.shadowBlur = 2.2 * sc; };
    const nosh = () => { g.shadowColor = 'rgba(0,0,0,0)'; };
    const rad = (x, y, rr, c0, c1, c2) => { const q = g.createRadialGradient(x - rr * 0.4, y - rr * 0.4, 0, x, y, rr); q.addColorStop(0, c0); q.addColorStop(0.5, c1); q.addColorStop(1, c2); return q; };
    const lin = (y0, y1, c0, c1, c2) => { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, c0); q.addColorStop(0.55, c1); q.addColorStop(1, c2); return q; };
    g.lineCap = 'round'; g.lineJoin = 'round';
    if (kind === 'coins') {
      // one to three coins: copper, silver or gold, a raised rim and a worn stamped mark (lit top-left)
      const n = 1 + Math.floor(r() * 3), metals = [['#f8e2a0', '#d4a640', '#7a5414'], ['#f4f4f0', '#b8b8b4', '#5e5e5a'], ['#f0b890', '#b06a3a', '#5a2e14']];
      for (let q = 0; q < n; q++) {
        const m = metals[Math.floor(r() * 3)], x = (q - (n - 1) / 2) * 9 + (r() - 0.5) * 3, y = (r() - 0.5) * 5, rr = 5 + r() * 1.5;
        sh(); g.fillStyle = rad(x, y, rr, m[0], m[1], m[2]); g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); nosh();
        g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 0.5; g.beginPath(); g.arc(x, y, rr - 1.2, 0.8, 3.9); g.stroke();
        g.strokeStyle = 'rgba(255,255,255,0.4)'; g.beginPath(); g.arc(x, y, rr - 1.2, 3.9, 7.1); g.stroke();
        g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(x - 1.6, y - 1.6); g.lineTo(x + 1.6, y + 1.6); g.moveTo(x + 1.6, y - 1.6); g.lineTo(x - 1.6, y + 1.6); g.stroke();
      }
    } else if (kind === 'die') {
      // a bone d20 seen from above: a pentagon-ish outline of facets round a top triangle, ivory with dark inked numbers worn faint
      const R = 11; sh(); g.fillStyle = rad(0, 0, R, '#fbf2dc', '#e4d2a8', '#a88c5c'); g.beginPath(); for (let k = 0; k < 6; k++) { const a = k * 1.0472 - 1.5708; g.lineTo(Math.cos(a) * R, Math.sin(a) * R); } g.closePath(); g.fill(); nosh();
      const T = [[0, -6.8], [5.9, 3.4], [-5.9, 3.4]];
      g.strokeStyle = 'rgba(110,84,50,0.55)'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(T[0][0], T[0][1]); g.lineTo(T[1][0], T[1][1]); g.lineTo(T[2][0], T[2][1]); g.closePath(); g.stroke();
      for (let k = 0; k < 6; k++) { const a = k * 1.0472 - 1.5708, t = T[[0, 1, 1, 2, 2, 0][k]]; g.beginPath(); g.moveTo(Math.cos(a) * R, Math.sin(a) * R); g.lineTo(t[0], t[1]); g.stroke(); }
      g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.moveTo(T[0][0], T[0][1]); g.lineTo(T[2][0], T[2][1]); g.lineTo(-9.5, -5.5); g.closePath(); g.fill();
      g.fillStyle = '#3a2410'; g.font = 'bold 5px serif'; g.textAlign = 'center'; g.fillText('20', 0, 1.6);
    } else if (kind === 'quill') {
      // a goose quill: a pale hollow shaft cut to a nib with an ink-dark tip, the vane in fine grey-white barbs
      sh(); g.strokeStyle = '#e8e0cc'; g.lineWidth = 1; g.beginPath(); g.moveTo(-42, 1); g.quadraticCurveTo(0, -1.5, 42, -2); g.stroke(); nosh();
      g.strokeStyle = '#1e1810'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(-42, 1); g.lineTo(-38, 0.8); g.stroke();
      for (let x = -22; x < 40; x += 0.8) { const t = (x + 22) / 62, w = 7 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.1)); for (const side of [-1, 1]) { if (r() < 0.04) continue; g.strokeStyle = side < 0 ? `rgba(${226 + r() * 20 | 0},${222 + r() * 20 | 0},${214 + r() * 20 | 0},0.9)` : `rgba(${186 + r() * 20 | 0},${182 + r() * 20 | 0},${172 + r() * 20 | 0},0.9)`; g.lineWidth = 0.6; g.beginPath(); g.moveTo(x, -1 - t * 0.5); g.lineTo(x + w * 0.5, -1 + side * w * (side < 0 ? 0.8 : 1)); g.stroke(); } }
    } else if (kind === 'key') {
      // a hand-forged iron key: ring bow, round shank, a toothed bit; dark iron, faint rust
      sh(); g.strokeStyle = '#3a3634'; g.lineWidth = 2.4; g.beginPath(); g.arc(-16, 0, 5.4, 0, 7); g.stroke(); g.lineWidth = 2.2; g.beginPath(); g.moveTo(-10.6, 0); g.lineTo(20, 0); g.stroke();
      g.fillStyle = '#3a3634'; g.fillRect(14, 0, 7, 6); nosh(); g.fillStyle = 'rgba(30,26,24,1)'; g.fillRect(16.4, 3, 2, 3);
      g.strokeStyle = 'rgba(200,200,200,0.35)'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(-10, -0.7); g.lineTo(19, -0.7); g.stroke();
      g.fillStyle = 'rgba(140,70,30,0.35)'; g.beginPath(); g.arc(2, 0.3, 1.6, 0, 7); g.fill();
    } else if (kind === 'ring') {
      // a gold ring with a small cabochon garnet, lying flat
      sh(); g.strokeStyle = '#c89a38'; g.lineWidth = 2.2; g.beginPath(); g.arc(0, 0, 6, 0, 7); g.stroke(); nosh();
      g.strokeStyle = 'rgba(255,240,180,0.8)'; g.lineWidth = 0.7; g.beginPath(); g.arc(0, 0, 6.4, 3.4, 4.9); g.stroke();
      g.fillStyle = rad(0, -6.5, 2.6, '#ff8a7a', '#a01822', '#40060a'); g.beginPath(); g.arc(0, -6.5, 2.6, 0, 7); g.fill();
    } else if (kind === 'vial') {
      // a small stoppered vial of red potion lying on its side: clear glass, liquid settled along the low side, a cork
      sh(); g.fillStyle = 'rgba(220,236,230,0.35)'; g.beginPath(); g.roundRect(-16, -5, 28, 10, 5); g.fill(); nosh();
      g.fillStyle = 'rgba(176,24,30,0.85)'; g.beginPath(); g.roundRect(-15, -1, 26, 5, 3); g.fill();
      g.fillStyle = '#b08a5a'; g.fillRect(12, -3.4, 6, 6.8); g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(-12, -3.6, 20, 0.9);
      g.strokeStyle = 'rgba(120,140,130,0.6)'; g.lineWidth = 0.5; g.beginPath(); g.roundRect(-16, -5, 28, 10, 5); g.stroke();
    } else if (kind === 'candle') {
      // a tallow candle stub, burnt low, with a black wick and a drip run down one side
      sh(); g.fillStyle = lin(-7, 7, '#fbf0d0', '#e6d2a4', '#b49a6a'); g.beginPath(); g.roundRect(-8, -6.5, 14, 13, 2); g.fill(); nosh();
      g.fillStyle = '#f4e6c0'; g.beginPath(); g.ellipse(6, 0, 2.2, 6.4, 0, 0, 7); g.fill();
      g.strokeStyle = '#1a1410'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(7, 0); g.lineTo(10.5, 1); g.stroke();
      g.fillStyle = '#efe0b8'; g.beginPath(); g.ellipse(-3, -7.4, 2.4, 1.4, 0, 0, 7); g.fill();
    } else if (kind === 'hops') {
      // two hop cones from the brewer: pale green papery bracts overlapping like scales, a short stem
      for (const [cx, cy] of [[-6, 0], [7, 2]]) {
        g.save(); g.translate(cx, cy); g.rotate((r() - 0.5) * 0.8);
        for (let k = 0; k < 9; k++) { const y = -5 + k * 1.2, w = 4.6 * Math.sin(Math.PI * (k + 0.5) / 9); sh(); g.fillStyle = `rgb(${150 + r() * 20 | 0},${178 + r() * 16 | 0},${96 + r() * 16 | 0})`; g.beginPath(); g.ellipse(0, y * 0.9, w, 1.8, 0, 0, 7); g.fill(); nosh(); g.strokeStyle = 'rgba(90,110,50,0.5)'; g.lineWidth = 0.3; g.beginPath(); g.ellipse(0, y * 0.9, w, 1.8, 0, 0.2, 2.9); g.stroke(); }
        g.strokeStyle = '#6a7a3a'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(0, -5.6); g.lineTo(0.6, -8); g.stroke();
        g.restore();
      }
    } else if (kind === 'ale') {
      // a wooden tankard of ale seen from above: a spilt puddle of beer beside it (wet amber, darker meniscus edge,
      // a glint, a few foam bubbles), then the tankard: oak stave rim with an iron hoop, a handle loop, and a foam
      // head of packed bubbles that bulges over the rim on the puddle side and runs down into it
      const mx = -11, my = 0, R = 14;
      const blob = (cx, cy, rr, k, ph) => { g.beginPath(); for (let a = 0; a <= 6.3; a += 0.12) { const q = rr * (1 + k * (0.5 * Math.sin(a * 2 + ph) + 0.3 * Math.sin(a * 3 + ph * 1.7) + 0.2 * Math.sin(a * 5 + ph * 2.3))); g.lineTo(cx + Math.cos(a) * q * 1.15, cy + Math.sin(a) * q * 0.85); } g.closePath(); };
      const ph = r() * 6;
      // puddle: a lobe joined to the tankard foot, and a stray drop
      g.fillStyle = 'rgba(150,80,14,0.6)'; blob(13, 2, 10.5, 0.22, ph); g.fill(); blob(3, 1, 6, 0.2, ph + 1); g.fill();
      g.beginPath(); g.arc(25, -9, 1.6, 0, 7); g.fill();
      g.strokeStyle = 'rgba(110,58,10,0.55)'; g.lineWidth = 0.7; blob(13, 2, 10.5, 0.22, ph); g.stroke(); g.beginPath(); g.arc(25, -9, 1.6, 0, 7); g.stroke();
      g.strokeStyle = 'rgba(255,246,220,0.75)'; g.lineWidth = 0.8; g.beginPath(); g.arc(11, 0, 6, 3.6, 4.4); g.stroke();
      g.beginPath(); g.arc(24.6, -9.4, 0.7, 3.4, 4.6); g.stroke();
      for (let k = 0; k < 9; k++) { const bx = 4 + r() * 12, by = -3 + r() * 9, br = 0.4 + r() * 0.9; g.fillStyle = 'rgba(250,240,214,0.8)'; g.beginPath(); g.arc(bx, by, br, 0, 7); g.fill(); }
      // handle loop (behind the rim, toward the top of the item)
      sh(); g.strokeStyle = '#5a3a1c'; g.lineWidth = 3.2; g.beginPath(); g.moveTo(mx - 6, my - R + 1); g.bezierCurveTo(mx - 7, my - R - 8, mx + 7, my - R - 8, mx + 6, my - R + 1); g.stroke(); nosh();
      g.strokeStyle = 'rgba(200,150,96,0.5)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(mx - 5, my - R - 2); g.bezierCurveTo(mx - 4, my - R - 6.5, mx + 3, my - R - 6.8, mx + 5, my - R - 3); g.stroke();
      // rim: oak staves (end grain), lit top-left, with an iron hoop round the outside
      sh(); g.fillStyle = '#2e2622'; g.beginPath(); g.arc(mx, my, R + 1.2, 0, 7); g.fill(); nosh();
      g.fillStyle = rad(mx, my, R, '#b8864e', '#8a5a2c', '#4e3018'); g.beginPath(); g.arc(mx, my, R, 0, 7); g.fill();
      g.strokeStyle = 'rgba(40,22,8,0.6)'; g.lineWidth = 0.5; for (let k = 0; k < 14; k++) { const a = k * 0.4488 + 0.2; g.beginPath(); g.moveTo(mx + Math.cos(a) * (R - 3), my + Math.sin(a) * (R - 3)); g.lineTo(mx + Math.cos(a) * R, my + Math.sin(a) * R); g.stroke(); }
      g.strokeStyle = 'rgba(160,160,156,0.5)'; g.lineWidth = 0.6; g.beginPath(); g.arc(mx, my, R + 0.8, 3.3, 4.9); g.stroke();
      // foam head: packed bubbles, cream, slightly domed, overflowing on the puddle side
      g.fillStyle = '#e8dcbc'; g.beginPath(); g.arc(mx, my, R - 2.6, 0, 7); g.fill();
      g.beginPath(); g.ellipse(mx + R - 1, my + 1, 4.2, 3.4, 0, 0, 7); g.fill();
      g.beginPath(); g.ellipse(mx + R + 3.4, my + 1.6, 2.6, 2, 0, 0, 7); g.fill();
      const foam = []; for (let k = 0; k < 300; k++) { const a = r() * 6.283, d = Math.sqrt(r()) * (R - 3), big = d > R - 6 && r() < 0.25; foam.push([mx + Math.cos(a) * d, my + Math.sin(a) * d, big ? 0.8 + r() * 0.6 : 0.3 + r() * 0.5]); }
      for (let k = 0; k < 30; k++) foam.push([mx + R - 2 + r() * 7, my - 1.5 + r() * 5, 0.3 + r() * 0.6]);
      for (const [bx, by, br] of foam) {
        const lift = 1 - Math.hypot(bx - mx + 3, by - my + 3) / (R * 1.4);
        g.fillStyle = `rgba(${170 + 50 * lift | 0},${140 + 46 * lift | 0},${90 + 40 * lift | 0},0.28)`; g.beginPath(); g.arc(bx + 0.25, by + 0.3, br, 0, 7); g.fill();
        g.fillStyle = `rgb(${236 + 18 * lift | 0},${226 + 22 * lift | 0},${198 + 30 * lift | 0})`; g.beginPath(); g.arc(bx, by, br * 0.82, 0, 7); g.fill();
        if (br > 0.75) { g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.arc(bx - br * 0.3, by - br * 0.3, br * 0.25, 0, 7); g.fill(); }
      }
      // a dark gap where the foam has sunk a little, showing amber ale beneath
      g.fillStyle = 'rgba(150,88,22,0.55)'; g.beginPath(); g.ellipse(mx - 4 + r() * 3, my + 4 + r() * 2, 2.2, 1.3, r() * 3, 0, 7); g.fill();
    } else if (kind === 'dagger') {
      // a plain dagger: a steel blade with a fuller, an iron crossguard, a leather-wrapped grip and a round pommel
      sh(); g.fillStyle = lin(-3, 3, '#f0f2f4', '#a8acb0', '#5a5e62'); g.beginPath(); g.moveTo(-6, -3); g.lineTo(34, -1); g.lineTo(40, 0); g.lineTo(34, 1); g.lineTo(-6, 3); g.closePath(); g.fill();
      g.fillStyle = '#3a3634'; g.fillRect(-9, -7, 3.6, 14); g.fillStyle = '#4a2c16'; g.fillRect(-28, -2.4, 19, 4.8); g.fillStyle = rad(-31, 0, 3.6, '#7a7676', '#4a4644', '#1e1c1a'); g.beginPath(); g.arc(-31, 0, 3.6, 0, 7); g.fill(); nosh();
      g.strokeStyle = 'rgba(60,64,68,0.5)'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(-4, 0); g.lineTo(28, 0); g.stroke();
      g.strokeStyle = 'rgba(20,10,4,0.6)'; g.lineWidth = 0.4; for (let x = -27; x < -9; x += 2) { g.beginPath(); g.moveTo(x, -2.4); g.lineTo(x + 1.4, 2.4); g.stroke(); }
    } else if (kind === 'pipe') {
      // a long clay pipe: a thin white stem and a small bowl with a burnt rim
      sh(); g.strokeStyle = '#ece6da'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(-30, 1); g.quadraticCurveTo(0, -1, 22, 0); g.stroke();
      g.fillStyle = lin(-5, 5, '#f6f0e4', '#ddd4c2', '#a89e8a'); g.beginPath(); g.moveTo(20, -1); g.lineTo(31, -5); g.lineTo(32, 3); g.lineTo(22, 2); g.closePath(); g.fill(); nosh();
      g.fillStyle = '#3a2a1c'; g.beginPath(); g.ellipse(31.5, -1, 1.4, 4, 0, 0, 7); g.fill();
    }
  }
  global.TFTavernDecor = { items: ITEMS, strew, repeat: 'coins', rare: ['dagger', 'pipe'], block: '.paper,.sheet' };
})(window);
