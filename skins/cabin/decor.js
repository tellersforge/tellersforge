/* Captain's Cabin page decor (a pirate captain's cabin, tropical seas).
 * Things left lying on the sea charts, each drawn from the view that reads
 * at a glance (Danny: only things a player recognises): a brass spyglass on
 * its side, a brass pocket compass from above, a dark green rum bottle lying
 * on its side, a scallop shell, a loose string of pearls, an iron chest key
 * (each once, random page); gold doubloons and silver pieces of eight
 * several times (flat coins, each its own turn); a flintlock pistol only
 * about a quarter of the time. Drawn by skins/lib/decor.js (TFDecor.dress).
 */
(function (global) {
  'use strict';
  const ITEMS = { spyglass: { L: 112, T: 18 }, compass: { L: 34, T: 34 }, rum: { L: 74, T: 30 }, shell: { L: 30, T: 30 }, pearls: { L: 50, T: 30 }, key: { L: 50, T: 18 }, coin: { L: 18, T: 18 }, pistol: { L: 96, T: 30 } };
  const SIZE = { spyglass: 1.6, compass: 1.6, rum: 1.6, shell: 1.6, pearls: 1.5, key: 1.5, coin: 1.5, pistol: 1.5 };
  for (const k in ITEMS) { ITEMS[k].L *= SIZE[k] || 1; ITEMS[k].T *= SIZE[k] || 1; }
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
    if (kind === 'coin') {
      const g1 = r() < 0.45; coin(0, 0, g1 ? 6.6 : 7.2, g1 ? GOLD : SILVER);
    } else if (kind === 'spyglass') {
      // a brass spyglass lying on its side, drawn out: the wide barrel wrapped in dark leather, then two narrower
      // polished draw tubes, a ring at each joint, the eyepiece cap; the big objective lens shows at the wide end
      const tube = (x0, x1, h, cols) => { g.fillStyle = lin(-h, h, ...cols); g.fillRect(x0, -h, x1 - x0, 2 * h); };
      const BR = ['#7a5a1e', '#f6e2a0', '#d6aa4a', '#9a7426', '#5a3e10'];
      sh(); tube(-12, 22, 4, BR); tube(-38, -10, 5, BR); tube(20, 52, 7, ['#2a1a10', '#6a4a30', '#4a3020', '#2a1a10', '#180e08']); nosh();
      tube(-54, -36, 3.2, BR);                                                               // eyepiece tube
      tube(48, 56, 8, BR); tube(18, 22, 7.6, BR); tube(-12, -9, 5.6, BR); tube(-38, -35, 5.6, BR);   // rings at the joints
      g.fillStyle = lin(-3.6, 3.6, '#6a4a16', '#e8d08a', '#8a6620'); g.beginPath(); g.roundRect(-57, -3.6, 4, 7.2, 1.2); g.fill();
      g.fillStyle = 'rgba(120,170,190,0.55)'; g.beginPath(); g.ellipse(56.4, 0, 1.2, 6.6, 0, 0, 7); g.fill();       // the objective lens glints
      g.strokeStyle = 'rgba(30,20,10,0.35)'; g.lineWidth = 0.4; for (let x = 24; x < 48; x += 3) { g.beginPath(); g.moveTo(x, -7); g.lineTo(x + 1.5, 7); g.stroke(); }   // stitched leather seams
    } else if (kind === 'compass') {
      // a brass pocket compass from above: a round case (Tavern brass colour), a cream card with N S E W points,
      // a blued needle with a red north end, a glass glint, a little hinge ring
      const R = 15;
      sh(); g.fillStyle = lin(-R, R, '#f2dc98', '#cf9f42', '#8a6420'); g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill(); nosh();
      g.fillStyle = lin(-3, 3, '#f2dc98', '#a07428'); g.beginPath(); g.arc(0, -R - 2, 2.6, 0, 7); g.fill(); g.fillStyle = 'rgba(60,40,10,0.6)'; g.beginPath(); g.arc(0, -R - 2, 1.3, 0, 7); g.fill();
      g.fillStyle = '#f0e6cc'; g.beginPath(); g.arc(0, 0, R - 3, 0, 7); g.fill();
      g.strokeStyle = 'rgba(60,40,20,0.7)'; g.lineWidth = 0.4; for (let k = 0; k < 32; k++) { const a = k / 32 * 6.283, l = k % 8 === 0 ? 3 : k % 4 === 0 ? 2 : 1; g.beginPath(); g.moveTo(Math.cos(a) * (R - 3.4), Math.sin(a) * (R - 3.4)); g.lineTo(Math.cos(a) * (R - 3.4 - l), Math.sin(a) * (R - 3.4 - l)); g.stroke(); }
      g.fillStyle = '#3a2614'; g.font = 'bold 3.4px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('N', 0, -R + 8.4); g.fillText('S', 0, R - 8.4); g.fillText('E', R - 8.4, 0); g.fillText('W', -R + 8.4, 0);
      const na = -0.3 + (r() - 0.5) * 0.3; g.save(); g.rotate(na);
      g.fillStyle = '#b02a20'; g.beginPath(); g.moveTo(0, -9); g.lineTo(1.3, 0); g.lineTo(-1.3, 0); g.closePath(); g.fill();
      g.fillStyle = '#2a3440'; g.beginPath(); g.moveTo(0, 9); g.lineTo(1.3, 0); g.lineTo(-1.3, 0); g.closePath(); g.fill(); g.restore();
      g.fillStyle = '#c9a050'; g.beginPath(); g.arc(0, 0, 1.1, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.3)'; g.beginPath(); g.ellipse(-4, -5, 6, 2.4, -0.7, 0, 7); g.fill();
    } else if (kind === 'rum') {
      // a squat dark green glass rum bottle lying on its side (an "onion" bottle): round body, short neck, a cork,
      // a highlight along the glass, a little rum pooled from the neck
      g.fillStyle = 'rgba(150,80,20,0.35)'; g.beginPath(); g.ellipse(36, 6, 6, 3, 0.2, 0, 7); g.fill();
      sh(); g.fillStyle = lin(-14, 14, '#4a6a34', '#1e3a18', '#122812', '#0a1a0a'); g.beginPath(); g.ellipse(-8, 0, 22, 14, 0, 0, 7); g.fill();
      g.beginPath(); g.moveTo(10, -6); g.quadraticCurveTo(18, -4, 22, -3.4); g.lineTo(30, -3.4); g.lineTo(30, 3.4); g.lineTo(22, 3.4); g.quadraticCurveTo(18, 4, 10, 6); g.closePath(); g.fill(); nosh();
      g.fillStyle = lin(-4.4, 4.4, '#2e4a22', '#14281a'); g.fillRect(27, -4.4, 3, 8.8);   // the lip ring
      g.fillStyle = lin(-3, 3, '#c8a274', '#a47c4c', '#6e4e2c'); g.beginPath(); g.roundRect(30, -2.8, 6, 5.6, 1.4); g.fill();
      g.fillStyle = 'rgba(200,240,190,0.35)'; g.beginPath(); g.ellipse(-10, -8, 14, 2.6, -0.05, 0, 7); g.fill();
      g.fillStyle = 'rgba(220,255,210,0.5)'; g.beginPath(); g.ellipse(-16, -8.6, 4, 1, -0.05, 0, 7); g.fill();
      g.fillStyle = 'rgba(120,70,20,0.35)'; g.beginPath(); g.ellipse(-8, 6, 18, 6, 0, 0, 3.14); g.fill();      // rum inside, along the low side
    } else if (kind === 'shell') {
      // a scallop shell from above: a fan of ribs from the hinge, two small ears at the hinge, cream to coral
      sh(); g.fillStyle = lin(-12, 12, '#f6dcc4', '#e6a888', '#c87a5a'); g.beginPath(); g.moveTo(0, 10); g.lineTo(-13, -3); g.quadraticCurveTo(-12, -13, 0, -13.6); g.quadraticCurveTo(12, -13, 13, -3); g.closePath(); g.fill(); nosh();
      g.fillStyle = '#e2b496'; g.beginPath(); g.moveTo(0, 10); g.lineTo(-5, 7); g.lineTo(-5, 11); g.closePath(); g.fill(); g.beginPath(); g.moveTo(0, 10); g.lineTo(5, 7); g.lineTo(5, 11); g.closePath(); g.fill();
      g.save(); g.beginPath(); g.moveTo(0, 10); g.lineTo(-13, -3); g.quadraticCurveTo(-12, -13, 0, -13.6); g.quadraticCurveTo(12, -13, 13, -3); g.closePath(); g.clip();
      for (let k = 0; k < 11; k++) { const a = -2.6 + k * 0.205, x = Math.cos(a) * 13.4, y = 10 + Math.sin(a) * 23; g.strokeStyle = 'rgba(150,80,50,0.45)'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(0, 10); g.lineTo(x, Math.max(-13, y)); g.stroke(); g.strokeStyle = 'rgba(255,240,225,0.6)'; g.lineWidth = 0.4; g.beginPath(); g.moveTo(-0.5, 9); g.lineTo(x - 0.8, Math.max(-12.6, y)); g.stroke(); }
      for (const rr of [8, 14, 19]) { g.strokeStyle = 'rgba(170,90,60,0.25)'; g.lineWidth = 0.5; g.beginPath(); g.arc(0, 10, rr, -2.55, -0.6); g.stroke(); }
      g.restore();
    } else if (kind === 'pearls') {
      // a loose string of pearls lying in a lazy curve: each pearl its own small round with a soft sheen and a pink cast
      const n = 34, pts = [], ph = r() * 6.283; for (let k = 0; k < n; k++) { const t = k / n * 5.6 + ph; pts.push([Math.cos(t) * 20 * (1 + 0.12 * Math.sin(t * 2)), Math.sin(t) * 10 * (1 + 0.15 * Math.cos(t * 3))]); }   // a necklace dropped in an open loop
      g.strokeStyle = 'rgba(160,140,120,0.6)'; g.lineWidth = 0.4; g.beginPath(); pts.forEach(p => g.lineTo(p[0], p[1])); g.stroke();
      for (const [x, y] of pts) { sh(); const q = g.createRadialGradient(x - 0.6, y - 0.7, 0, x, y, 2.2); q.addColorStop(0, '#ffffff'); q.addColorStop(0.45, '#f2e8e2'); q.addColorStop(1, '#b8a8a4'); g.fillStyle = q; g.beginPath(); g.arc(x, y, 2.1, 0, 7); g.fill(); nosh(); }
      g.fillStyle = lin(-2, 2, '#f2dc98', '#a07428'); g.beginPath(); g.arc(pts[n - 1][0] + 2.6, pts[n - 1][1], 1.4, 0, 7); g.fill();   // the clasp
    } else if (kind === 'key') {
      // a big iron chest key: a ring bow, a long round shank, a toothed bit; dark iron, a little rust
      sh(); g.strokeStyle = '#3a3634'; g.lineWidth = 2.6; g.beginPath(); g.arc(-17, 0, 6, 0, 7); g.stroke(); g.lineWidth = 2.4; g.beginPath(); g.moveTo(-11, 0); g.lineTo(22, 0); g.stroke();
      g.fillStyle = '#3a3634'; g.fillRect(15, 0, 8, 7); nosh(); g.fillStyle = 'rgba(28,24,22,1)'; g.fillRect(17.5, 3.4, 2.2, 3.6);
      g.strokeStyle = 'rgba(200,200,200,0.35)'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(-10, -0.8); g.lineTo(21, -0.8); g.stroke();
      g.fillStyle = 'rgba(140,70,30,0.4)'; g.beginPath(); g.arc(3, 0.3, 1.8, 0, 7); g.fill(); g.beginPath(); g.arc(-19, 4.6, 1.3, 0, 7); g.fill();
    } else if (kind === 'pistol') {
      // a flintlock pistol on its side: a walnut stock curving down to a ball butt with a brass cap, a long iron
      // barrel with a brass muzzle band, the lock plate with the cock (hammer) and frizzen, a trigger in its guard
      sh();
      g.fillStyle = lin(-6, 12, '#7a4a26', '#5a3418', '#3a200c'); g.beginPath(); g.moveTo(-6, -4); g.lineTo(18, -4); g.lineTo(18, 2); g.lineTo(-4, 2.6); g.quadraticCurveTo(-16, 4, -26, 12); g.quadraticCurveTo(-34, 14, -36, 8); g.quadraticCurveTo(-30, 2, -20, -3); g.closePath(); g.fill();
      g.fillStyle = lin(-3.4, 1.4, '#8a8e92', '#4a4e52', '#2a2c30'); g.beginPath(); g.roundRect(-6, -4.6, 54, 4.2, 1.2); g.fill(); nosh();
      g.fillStyle = lin(-5, 0, '#f0d890', '#b08a38', '#6e5418'); g.fillRect(44, -5, 3.4, 5); g.beginPath(); g.ellipse(-33, 9.4, 4, 3.6, -0.6, 0, 7); g.fill();
      g.fillStyle = lin(-4, 3, '#9a9ea2', '#5a5e62'); g.beginPath(); g.roundRect(-10, -3, 14, 5, 1.5); g.fill();                   // lock plate
      g.strokeStyle = '#3a3c40'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-8, -2); g.quadraticCurveTo(-11, -7, -7, -9); g.stroke(); // the cock
      g.strokeStyle = '#4a4c50'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-1, -4.6); g.lineTo(0, -8.4); g.stroke();                     // the frizzen
      g.strokeStyle = '#b08a38'; g.lineWidth = 0.8; g.beginPath(); g.arc(-8, 5.6, 3.4, 0.1, 3.2); g.stroke();                          // trigger guard
      g.strokeStyle = '#3a3c40'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-8, 2.6); g.lineTo(-9, 5.6); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.45)'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(-4, -3.8); g.lineTo(46, -3.8); g.stroke();
    }
  }
  global.TFCabinDecor = { items: ITEMS, strew, repeat: 'coin', repeatN: [3, 5], rare: ['pistol'], areaPer: 80000, block: '.display,.hero,.keys' };
})(window);
