/* Deep Hauler page decor (worn far-future cargo freighter).
 * Crew leavings lying on the aluminium console panels: a cargo tag with a
 * barcode on a cut cable tie, a data card, a foil-wrapped ration bar, a
 * glass cartridge fuse, a black rubber O-ring, a steel crew mug of coffee
 * seen from above (each once, random panel); loose socket-head cap screws
 * several times; an open-end spanner and a hex key only about a quarter of
 * the time each. Drawn by skins/lib/decor.js (TFDecor.dress). Sizes in CSS px.
 * Light from the top left; shadows cool and dark, as on the panels.
 */
(function (global) {
  'use strict';
  const ITEMS = { screw: { L: 34, T: 34 }, tag: { L: 64, T: 30 }, card: { L: 40, T: 30 }, bar: { L: 66, T: 24 }, fuse: { L: 46, T: 14 }, oring: { L: 30, T: 30 },
    mug: { L: 70, T: 62 }, spanner: { L: 104, T: 22 }, hexkey: { L: 60, T: 26 } };
  function strew(g, kind, r) {
    const sc = g.__sc || 1;
    const sh = (k) => { k = k || 1; g.shadowColor = 'rgba(0,4,8,0.55)'; g.shadowOffsetX = 1.5 * sc * k; g.shadowOffsetY = 2 * sc * k; g.shadowBlur = 2.6 * sc * k; };
    const nosh = () => { g.shadowColor = 'rgba(0,0,0,0)'; };
    const rad = (x, y, rr, c0, c1, c2) => { const q = g.createRadialGradient(x - rr * 0.4, y - rr * 0.4, 0, x, y, rr); q.addColorStop(0, c0); q.addColorStop(0.5, c1); q.addColorStop(1, c2); return q; };
    const lin = (y0, y1, stops) => { const q = g.createLinearGradient(0, y0, 0, y1); stops.forEach(([o, c]) => q.addColorStop(o, c)); return q; };
    g.lineCap = 'round'; g.lineJoin = 'round';
    if (kind === 'screw') {
      // a loose socket-head cap screw lying on its side at its own angle: knurled round head with a hex socket end, threaded shank
      g.save(); g.rotate(r() * Math.PI * 2); g.scale(1.6, 1.6);
      const steel = lin(-4, 4, [[0, '#4a5258'], [0.2, '#e8eef0'], [0.38, '#a8b2b8'], [0.5, '#5c666c'], [0.8, '#8a949a'], [1, '#3a4248']]);
      sh(); g.fillStyle = steel; g.beginPath(); g.roundRect(-10, -4, 7, 8, 1.2); g.fill();
      g.fillStyle = lin(-2.4, 2.4, [[0, '#3e464c'], [0.25, '#d4dce0'], [0.5, '#6a747a'], [1, '#30383e']]); g.fillRect(-3.2, -2.4, 13.5, 4.8); nosh();
      g.strokeStyle = 'rgba(20,26,30,0.55)'; g.lineWidth = 0.45; for (let x = -2.4; x < 10; x += 1.1) { g.beginPath(); g.moveTo(x, -2.4); g.lineTo(x + 0.6, 2.4); g.stroke(); }
      g.strokeStyle = 'rgba(30,36,40,0.5)'; g.lineWidth = 0.35; for (let y = -3.4; y < 4; y += 0.9) { g.beginPath(); g.moveTo(-9.6, y); g.lineTo(-3.6, y); g.stroke(); }
      g.restore();
    } else if (kind === 'tag') {
      // a scuffed orange polymer cargo tag: rounded, a punched hole with a cut black cable tie through it, a printed barcode and a stripe
      g.save(); g.translate(4, 0);
      sh(); g.fillStyle = lin(-11, 11, [[0, '#f2a050'], [0.5, '#e07a24'], [1, '#a44e10']]); g.beginPath(); g.roundRect(-22, -11, 44, 22, 3); g.fill(); nosh();
      g.fillStyle = '#1c2024'; g.beginPath(); g.arc(-17, 0, 2.2, 0, 7); g.fill();
      g.fillStyle = 'rgba(250,244,230,0.92)'; g.fillRect(-11, -7, 28, 12);
      let x = -9.5; while (x < 15) { const w = r() < 0.5 ? 0.6 : 1.3; g.fillStyle = '#16181a'; g.fillRect(x, -5.5, w, 8.5); x += w + 0.5 + r() * 1.1; }
      g.fillStyle = '#16181a'; g.fillRect(-11, 7, 28, 1.6);
      g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(-21, -10, 42, 2);
      g.strokeStyle = 'rgba(80,30,0,0.35)'; g.lineWidth = 0.4; for (let k = 0; k < 6; k++) { const sx = -20 + r() * 40, sy = -9 + r() * 18; g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + 3 + r() * 6, sy + (r() - 0.5) * 2); g.stroke(); }
      g.restore();
      sh(0.6); g.strokeStyle = '#1e2226'; g.lineWidth = 2; g.beginPath(); g.moveTo(-13, 0); g.bezierCurveTo(-20, -8, -30, -6, -31, 2); g.stroke(); nosh();
      g.fillStyle = '#1e2226'; g.fillRect(-33, 1, 4, 4);
    } else if (kind === 'card') {
      // a data card: a black rigid card with a gold contact strip and a small grey label, its corner clipped
      sh(); g.fillStyle = lin(-12, 12, [[0, '#3a4046'], [0.4, '#1e2226'], [1, '#101316']]); g.beginPath(); g.moveTo(-16, -12); g.lineTo(12, -12); g.lineTo(16, -8); g.lineTo(16, 12); g.lineTo(-16, 12); g.closePath(); g.fill(); nosh();
      for (let k = 0; k < 7; k++) { g.fillStyle = lin(-10, -4, [[0, '#f4dc8a'], [0.5, '#c89a3a'], [1, '#8a6a20']]); g.fillRect(-13 + k * 3.6, -10, 2.4, 6); }
      g.fillStyle = '#8e969c'; g.fillRect(-12, 1, 20, 8); g.fillStyle = '#5a6268'; g.fillRect(-10, 3, 12, 1); g.fillRect(-10, 5.6, 8, 1);
      g.strokeStyle = 'rgba(255,255,255,0.22)'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(-15.5, -11.5); g.lineTo(11.6, -11.5); g.stroke();
    } else if (kind === 'bar') {
      // a ration bar in a foil wrapper: crimped silver ends, an olive printed band, creases in the foil
      const body = lin(-8, 8, [[0, '#6a7478'], [0.18, '#eef2f4'], [0.4, '#a6b0b4'], [0.55, '#5e686c'], [0.85, '#9aa4a8'], [1, '#4a5458']]);
      sh(); g.fillStyle = body; g.beginPath(); g.roundRect(-26, -8, 52, 16, 2); g.fill();
      for (const sx of [-1, 1]) { g.beginPath(); for (let k = 0; k <= 8; k++) g.lineTo(sx * (26 + (k % 2 ? 4 : 2.5)), -8 + k * 2); g.lineTo(sx * 25, 8); g.lineTo(sx * 25, -8); g.closePath(); g.fill(); } nosh();
      g.strokeStyle = 'rgba(40,46,50,0.45)'; g.lineWidth = 0.4; for (const sx of [-1, 1]) for (let k = 0; k < 7; k++) { g.beginPath(); g.moveTo(sx * 25.5, -7 + k * 2.2); g.lineTo(sx * 29, -7 + k * 2.2); g.stroke(); }
      g.fillStyle = 'rgba(86,98,58,0.92)'; g.fillRect(-12, -8, 22, 16);
      g.fillStyle = 'rgba(230,226,200,0.85)'; g.fillRect(-9, -2.6, 14, 1.4); g.fillRect(-9, 0.4, 9, 1.2);
      g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 0.4; for (let k = 0; k < 4; k++) { const cx = -22 + r() * 44; g.beginPath(); g.moveTo(cx, -8); g.lineTo(cx + (r() - 0.5) * 6, 8); g.stroke(); }
    } else if (kind === 'fuse') {
      // a glass cartridge fuse: clear tube with a thin wire filament, nickel end caps
      const cap = lin(-3.6, 3.6, [[0, '#5a6268'], [0.25, '#f0f4f6'], [0.5, '#9aa4aa'], [1, '#3e464c']]);
      sh(); g.fillStyle = 'rgba(200,220,226,0.35)'; g.fillRect(-12, -3, 24, 6); g.fillStyle = cap; g.fillRect(-19, -3.6, 7, 7.2); g.fillRect(12, -3.6, 7, 7.2); nosh();
      g.strokeStyle = '#4a4e50'; g.lineWidth = 0.4; g.beginPath(); g.moveTo(-12, 0); for (let x = -12; x <= 12; x += 2) g.lineTo(x, Math.sin(x * 0.6) * 0.5); g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.75)'; g.fillRect(-11, -2.4, 22, 0.8); g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(-11, 1.8, 22, 0.8);
    } else if (kind === 'oring') {
      // a black rubber O-ring lying flat: a dull ring with a soft highlight on its upper-left side
      sh(); g.strokeStyle = '#16191b'; g.lineWidth = 3.4; g.beginPath(); g.ellipse(0, 0, 10, 9.4, r(), 0, 7); g.stroke(); nosh();
      g.strokeStyle = 'rgba(160,170,176,0.4)'; g.lineWidth = 0.9; g.beginPath(); g.arc(-0.5, -0.5, 10.4, 3.5, 4.9); g.stroke();
      g.strokeStyle = 'rgba(120,128,132,0.25)'; g.beginPath(); g.arc(0.5, 0.5, 8.6, 0.4, 1.8); g.stroke();
    } else if (kind === 'mug') {
      // a dented brushed-steel crew mug seen from above: rolled rim, black coffee inside with a pale ring and the lamp's reflection, a handle
      g.save(); g.translate(-4, 0);
      sh(); g.strokeStyle = '#7e888e'; g.lineWidth = 4.6; g.beginPath(); g.moveTo(17, -7); g.bezierCurveTo(30, -8, 30, 8, 17, 7); g.stroke(); nosh();
      g.strokeStyle = 'rgba(230,236,240,0.6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(18, -8.5); g.bezierCurveTo(27, -9, 29, -2, 28.5, 1); g.stroke();
      sh(); g.fillStyle = rad(0, 0, 21, '#e4eaee', '#9aa4aa', '#4a5258'); g.beginPath(); g.arc(0, 0, 20, 0, 7); g.fill(); nosh();
      g.strokeStyle = 'rgba(40,46,50,0.35)'; g.lineWidth = 0.3; for (let k = 0; k < 60; k++) { const a = r() * 6.28; g.beginPath(); g.arc(0, 0, 17.2 + r() * 2.6, a, a + 0.25 + r() * 0.4); g.stroke(); }
      g.fillStyle = 'rgba(30,36,40,0.5)'; g.beginPath(); g.arc(0, 0, 16.6, 0, 7); g.fill();
      g.fillStyle = rad(-2, -2, 16, '#3a2414', '#24140a', '#120a04'); g.beginPath(); g.arc(0.4, 0.6, 15.8, 0, 7); g.fill();
      g.strokeStyle = 'rgba(150,104,60,0.55)'; g.lineWidth = 1.1; g.beginPath(); g.arc(0.4, 0.6, 15, 0, 7); g.stroke();
      g.fillStyle = 'rgba(255,250,240,0.55)'; g.beginPath(); g.ellipse(-6, -6, 3.4, 1.4, -0.7, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,250,240,0.2)'; g.beginPath(); g.ellipse(-3, -3, 7, 2.6, -0.7, 0, 7); g.fill();
      g.fillStyle = 'rgba(30,36,40,0.35)'; g.beginPath(); g.ellipse(12, 12, 4, 2, 0.8, 0, 7); g.fill();
      g.restore();
    } else if (kind === 'spanner') {
      // an open-end spanner: forged steel, a flat shaft with a recessed panel, an open jaw at each end, worn bright on the edges
      const st = lin(-5, 5, [[0, '#5a6268'], [0.2, '#e6ecee'], [0.45, '#a0aab0'], [0.55, '#6a7478'], [1, '#3a4248']]);
      sh(); g.fillStyle = st; g.beginPath(); g.roundRect(-34, -4, 68, 8, 3); g.fill();
      for (const [cx, s] of [[-40, 7.6], [40, 6.4]]) { g.beginPath(); g.arc(cx, 0, s + 2, 0, Math.PI * 2); g.fill(); } nosh();
      g.globalCompositeOperation = 'destination-out';
      for (const [cx, s, d] of [[-40, 7.6, -1], [40, 6.4, 1]]) { g.beginPath(); g.moveTo(cx - d * 2, -s * 0.55); g.lineTo(cx + d * (s + 4), -s * 0.75); g.lineTo(cx + d * (s + 4), s * 0.75); g.lineTo(cx - d * 2, s * 0.55); g.closePath(); g.fill(); }
      g.globalCompositeOperation = 'source-over';
      g.fillStyle = 'rgba(40,46,50,0.35)'; g.beginPath(); g.roundRect(-24, -2, 48, 4, 2); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.45)'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(-30, -3.4); g.lineTo(30, -3.4); g.stroke();
    } else if (kind === 'hexkey') {
      // an L-shaped hex key: black oxide steel, the short arm bent at a right angle, the ends cut bright
      const st = lin(-2, 2, [[0, '#101214'], [0.3, '#6a7076'], [0.55, '#26292c'], [1, '#0c0e10']]);
      sh(); g.fillStyle = st; g.beginPath(); g.roundRect(-24, -2, 40, 4, 1.4); g.fill();
      g.save(); g.translate(16, 0); g.rotate(Math.PI / 2); g.beginPath(); g.roundRect(-2, -2, 14, 4, 1.4); g.fill(); g.restore(); nosh();
      g.fillStyle = '#b8c0c6'; g.fillRect(-24.4, -2, 1, 4); g.fillRect(14, 11, 4, 1);
      g.strokeStyle = 'rgba(200,210,216,0.35)'; g.lineWidth = 0.45; g.beginPath(); g.moveTo(-22, -1); g.lineTo(14, -1); g.stroke();
    }
  }
  global.TFHaulDecor = { items: ITEMS, strew, repeat: 'screw', rare: ['spanner', 'hexkey'], block: '.display,.hero,.keys,.cockpit' };
})(window);
