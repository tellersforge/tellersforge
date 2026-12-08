/* Georgian Study page decor (an English gentleman's study, 1700s).
 * Things left lying on the laid paper: a dish of tea in blue-and-white
 * porcelain on its saucer, seen from above; a long clay churchwarden pipe; a
 * stick of red sealing wax, its end burnt black; a tortoiseshell snuff box
 * with a silver rim; a pair of round steel spectacles; a gold guinea or two
 * (each once, random page); copper halfpennies and silver shillings several
 * times; a cut goose quill and a horn penknife only about a quarter of the
 * time each. Drawn by skins/lib/decor.js (TFDecor.dress).
 */
(function (global) {
  'use strict';
  const ITEMS = { tea: { L: 40, T: 40 }, pipe: { L: 104, T: 14 }, wax: { L: 52, T: 10 }, snuff: { L: 34, T: 24 }, specs: { L: 52, T: 20 }, guinea: { L: 36, T: 24 }, penny: { L: 16, T: 16 }, quill: { L: 84, T: 16 }, knife: { L: 50, T: 10 } };
  // Danny: decor reads better larger
  const SIZE = { tea: 2.2, pipe: 1.4, wax: 1.5, snuff: 1.6, specs: 1.5, guinea: 1.5, penny: 1.5, quill: 1.5, knife: 1.5 };
  for (const k in ITEMS) { ITEMS[k].L *= SIZE[k] || 1; ITEMS[k].T *= SIZE[k] || 1; }
  function strew(g, kind, r) { const s = SIZE[kind] || 1; g.save(); g.scale(s, s); paint(g, kind, r); g.restore(); }
  function paint(g, kind, r) {
    const sc = g.__sc || 1;
    const sh = () => { g.shadowColor = 'rgba(50,30,12,0.42)'; g.shadowOffsetX = 1.2 * sc; g.shadowOffsetY = 1.6 * sc; g.shadowBlur = 2 * sc; };
    const nosh = () => { g.shadowColor = 'rgba(0,0,0,0)'; };
    const rad = (x, y, rr, c0, c1, c2) => { const q = g.createRadialGradient(x - rr * 0.4, y - rr * 0.4, 0, x, y, rr); q.addColorStop(0, c0); q.addColorStop(0.5, c1); q.addColorStop(1, c2); return q; };
    const lin = (y0, y1, c0, c1, c2) => { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, c0); q.addColorStop(0.5, c1); q.addColorStop(1, c2); return q; };
    // a coin is flat: an even metal field with one broad soft sheen across it (no centre hot spot, which reads as a ball),
    // a raised rim lit on its upper-left and shaded on its lower-right, a worn bust and legend in low relief.
    // m = [light, field, sheen, dark, shadow rgb]
    const GOLD = ['#e2b85a', '#d4a646', '#e8c878', '#b4862c', '110,70,15'], SILVER = ['#dcdcd6', '#bcbcb4', '#ecece6', '#8e8e86', '70,70,66'], COPPER = ['#c8865a', '#a8683e', '#d49a70', '#7a4628', '70,34,14'];
    const coin = (x, y, R, m) => {
      // a coin is flat: an even gold field with one broad soft sheen across it (no centre hot spot, which reads as a ball),
      // a thin edge, and a raised rim lit on its upper-left and shaded on its lower-right
      sh(); g.fillStyle = m[1]; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); nosh();
      { const q = g.createLinearGradient(x - R, y - R, x + R, y + R); q.addColorStop(0, m[0]); q.addColorStop(0.42, m[1]); q.addColorStop(0.55, m[2]); q.addColorStop(0.68, m[1]); q.addColorStop(1, m[3]); g.fillStyle = q; g.beginPath(); g.arc(x, y, R - 0.5, 0, 7); g.fill(); }
      g.lineWidth = 0.9; g.strokeStyle = 'rgba(255,250,225,0.85)'; g.beginPath(); g.arc(x, y, R - 0.9, 2.8, 5.9); g.stroke();
      g.strokeStyle = `rgba(${m[4]},0.7)`; g.beginPath(); g.arc(x, y, R - 0.9, -0.4, 2.8); g.stroke();
      g.lineWidth = 0.4; g.strokeStyle = `rgba(${m[4]},0.5)`; g.beginPath(); g.arc(x, y, R - 1.6, 2.8, 5.9); g.stroke();
      g.strokeStyle = 'rgba(255,250,225,0.5)'; g.beginPath(); g.arc(x, y, R - 1.6, -0.4, 2.8); g.stroke();
      
      // the bust: head and shoulders facing right, raised: lit upper-left rim, shaded lower-right
      const bust = () => { g.beginPath(); g.ellipse(x + 0.3, y - 1.3, 2.1, 2.5, 0, 0, 7); g.moveTo(x - 3, y + 3.6); g.quadraticCurveTo(x, y + 0.4, x + 3, y + 3.6); g.closePath(); };
      g.fillStyle = 'rgba(255,250,225,0.28)'; g.save(); g.translate(-0.3, -0.3); bust(); g.fill(); g.restore();
      g.fillStyle = `rgba(${m[4]},0.3)`; g.save(); g.translate(0.3, 0.3); bust(); g.fill(); g.restore();
      g.fillStyle = m[1]; bust(); g.fill();
      g.fillStyle = `rgba(${m[4]},0.35)`; for (let a = -2.6; a < 2.7; a += 0.28) if (Math.abs(a) > 0.35) { g.beginPath(); g.arc(x + Math.cos(a - 1.57) * (R - 2), y + Math.sin(a - 1.57) * (R - 2), 0.35, 0, 7); g.fill(); }   // worn legend round the edge
    };
    g.lineCap = 'round'; g.lineJoin = 'round';
    if (kind === 'penny') {
      // small change: a copper halfpenny or a silver shilling, lying flat
      const cu = r() < 0.6; coin(0, 0, cu ? 7.4 : 6, cu ? COPPER : SILVER);
    } else if (kind === 'guinea') {
      // one or two gold guineas: a milled rim, a worn profile bust raised in the field (lit top-left)
      const n = 1 + Math.floor(r() * 3), gap = 8 + r() * (n > 2 ? 6 : 9);   // 1-3 coins (Danny): apart, touching or partly over one another (later ones on top)   // two coins lie apart, just touching or one partly over the other (drawn second, so on top)
      for (let q = 0; q < n; q++) {
        const x = (q - (n - 1) / 2) * gap + (r() - 0.5) * 2, y = (r() - 0.5) * 8, R = 7;
        coin(x, y, R, GOLD);
      }
    } else if (kind === 'wax') {
      // a stick of red sealing wax: square-ish section, a glossy light line along the top face, the used end melted round and burnt black
      sh(); g.fillStyle = lin(-4, 4, '#d4473c', '#a8241c', '#5e0e0a'); g.beginPath(); g.roundRect(-25, -4, 48, 8, 1); g.fill(); nosh();
      g.fillStyle = '#6a120c'; g.beginPath(); g.ellipse(23, 0, 3.2, 4, 0, -1.6, 1.6); g.fill();
      g.fillStyle = 'rgba(20,10,6,0.85)'; g.beginPath(); g.ellipse(24.5, 0.3, 1.8, 3, 0, -1.6, 1.6); g.fill();
      g.strokeStyle = 'rgba(255,200,190,0.55)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-23, -2.4); g.lineTo(20, -2.4); g.stroke();
      g.fillStyle = 'rgba(120,20,14,0.9)'; g.beginPath(); g.arc(26.5, 2.5, 1.1, 0, 7); g.fill();          // a drip that fell off the hot end
    } else if (kind === 'pipe') {
      // a long white clay churchwarden pipe: a slim stem, the bowl at one end with a dark charred rim and ash inside
      sh(); g.strokeStyle = '#ece6da'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(-50, 0); g.quadraticCurveTo(0, -2.5, 38, -1); g.stroke();
      g.fillStyle = lin(-5, 6, '#f6f2ea', '#e2dacb', '#b8ad98'); g.beginPath(); g.ellipse(43, 0, 6.2, 5.2, 0.15, 0, 7); g.fill(); nosh();
      g.fillStyle = '#3a2e26'; g.beginPath(); g.ellipse(43.5, -0.3, 4.2, 3.4, 0.15, 0, 7); g.fill();
      g.fillStyle = 'rgba(150,140,128,0.8)'; g.beginPath(); g.ellipse(44, 0.2, 2.4, 1.8, 0.15, 0, 7); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(-48, -0.7); g.quadraticCurveTo(0, -3.1, 36, -1.7); g.stroke();
      g.strokeStyle = 'rgba(120,96,70,0.6)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-50, 0); g.lineTo(-47, -0.1); g.stroke();   // stained mouthpiece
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
    } else if (kind === 'specs') {
      // round steel spectacles, temples folded behind the rims: thin grey wire, clear lenses showing as a faint tint and a glint
      sh(); g.strokeStyle = '#5a5a5c'; g.lineWidth = 1; for (const x of [-12, 12]) { g.beginPath(); g.arc(x, 0, 9, 0, 7); g.stroke(); }
      g.beginPath(); g.moveTo(-3, -1.5); g.quadraticCurveTo(0, -4.5, 3, -1.5); g.stroke();
      g.lineWidth = 0.8; g.beginPath(); g.moveTo(-21, -1); g.lineTo(-20, 4); g.lineTo(13, 6.5); g.moveTo(21, -1); g.lineTo(20, 4.5); g.lineTo(-11, 7.5); g.stroke(); nosh();
      for (const x of [-12, 12]) { g.fillStyle = 'rgba(210,225,225,0.16)'; g.beginPath(); g.arc(x, 0, 8.5, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 0.7; g.beginPath(); g.arc(x, 0, 6, 3.6, 4.4); g.stroke(); }
      g.strokeStyle = 'rgba(230,230,232,0.6)'; g.lineWidth = 0.35; for (const x of [-12, 12]) { g.beginPath(); g.arc(x, 0, 9, 3.4, 5); g.stroke(); }
    } else if (kind === 'tea') {
      // a dish of tea seen from above: a white porcelain saucer and cup painted in cobalt blue (a band and sprigs), tea inside
      // with a pale ring where it meets the cup, a small loop handle, and a little tea spilt in the saucer
      sh(); g.fillStyle = rad(0, 0, 19, '#fbfbf8', '#f1efe8', '#cfccc2'); g.beginPath(); g.arc(0, 0, 19, 0, 7); g.fill(); nosh();
      g.strokeStyle = 'rgba(40,70,150,0.8)'; g.lineWidth = 1; g.beginPath(); g.arc(0, 0, 17.4, 0, 7); g.stroke();
      g.lineWidth = 0.6; for (let k = 0; k < 8; k++) { const a = k * 0.785 + 0.2, x = Math.cos(a) * 15, y = Math.sin(a) * 15; g.beginPath(); g.moveTo(x - 1.2, y); g.quadraticCurveTo(x, y - 1.4, x + 1.2, y); g.stroke(); g.fillStyle = 'rgba(40,70,150,0.7)'; g.beginPath(); g.arc(x, y + 0.6, 0.6, 0, 7); g.fill(); }
      g.fillStyle = 'rgba(150,92,40,0.5)'; g.beginPath(); g.ellipse(6, 10, 3.4, 1.8, -0.5, 0, 7); g.fill();
      // handle loop
      g.strokeStyle = '#e8e6df'; g.lineWidth = 2; g.beginPath(); g.arc(13.6, -2, 3, -1.2, 1.4); g.stroke(); g.strokeStyle = 'rgba(40,70,150,0.6)'; g.lineWidth = 0.4; g.stroke();
      sh(); g.fillStyle = rad(0, 0, 11.5, '#ffffff', '#f3f1ea', '#d2cec4'); g.beginPath(); g.arc(0, 0, 11.5, 0, 7); g.fill(); nosh();
      g.strokeStyle = 'rgba(40,70,150,0.85)'; g.lineWidth = 0.9; g.beginPath(); g.arc(0, 0, 10.6, 0, 7); g.stroke();
      const tea = g.createRadialGradient(-2, -2, 0, 0, 0, 9); tea.addColorStop(0, '#8a4a1c'); tea.addColorStop(0.75, '#6a3412'); tea.addColorStop(1, '#4e250c'); g.fillStyle = tea; g.beginPath(); g.arc(0, 0, 9, 0, 7); g.fill();
      g.strokeStyle = 'rgba(200,150,90,0.6)'; g.lineWidth = 0.5; g.beginPath(); g.arc(0, 0, 8.8, 0, 7); g.stroke();
      g.fillStyle = 'rgba(255,240,220,0.35)'; g.beginPath(); g.ellipse(-3.5, -3.5, 2.6, 1.1, -0.8, 0, 7); g.fill();
    } else if (kind === 'quill') {
      // a goose quill, cut to a nib, the tip dark with ink; the vane in fine pale barbs, stripped near the barrel
      sh(); g.strokeStyle = '#ebe3cf'; g.lineWidth = 1; g.beginPath(); g.moveTo(-42, 1); g.quadraticCurveTo(0, -1.5, 42, -2); g.stroke(); nosh();
      g.strokeStyle = '#1e1810'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(-42, 1); g.lineTo(-38, 0.8); g.stroke();
      for (let x = -18; x < 40; x += 0.8) { const t = (x + 18) / 58, w = 7 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.1)); for (const side of [-1, 1]) { if (r() < 0.05) continue; g.strokeStyle = `rgba(${226 + r() * 22 | 0},${222 + r() * 22 | 0},${210 + r() * 22 | 0},0.85)`; g.lineWidth = 0.45; g.beginPath(); const y0 = -0.4 - x * 0.02; g.moveTo(x, y0); g.lineTo(x + 2.6, y0 + side * w); g.stroke(); } }
      g.strokeStyle = 'rgba(150,140,120,0.6)'; g.lineWidth = 0.4; g.beginPath(); g.moveTo(-18, -0.1); g.quadraticCurveTo(10, -1.4, 42, -2); g.stroke();
    } else if (kind === 'knife') {
      // a small penknife for cutting quills: a polished steel blade, a horn handle with brass bolsters
      sh(); g.fillStyle = lin(-3, 3, '#e4e6e8', '#a8acb0', '#62666a'); g.beginPath(); g.moveTo(-2, -2.2); g.lineTo(18, -2.2); g.quadraticCurveTo(24, -1.2, 25, 1); g.lineTo(-2, 2); g.closePath(); g.fill();
      g.fillStyle = lin(-3.4, 3.4, '#6a5440', '#3e2e20', '#1e140c'); g.beginPath(); g.roundRect(-25, -3.4, 23, 6.8, 3); g.fill(); nosh();
      g.fillStyle = 'rgba(180,150,110,0.25)'; for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(-21 + k * 4.3 + r(), -0.5 + (r() - 0.5) * 2, 1.6, 0.6, 0.2, 0, 7); g.fill(); }
      g.fillStyle = lin(-3.4, 3.4, '#f0d890', '#c09a44', '#6e5418'); g.fillRect(-3.6, -3.4, 2.2, 6.8); g.fillRect(-25.4, -3.2, 1.6, 6.4);
      g.strokeStyle = 'rgba(255,255,255,0.65)'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(0, -1.4); g.lineTo(18, -1.4); g.stroke();
    }
  }
  global.TFGeorgianDecor = { items: ITEMS, strew, repeat: 'penny', repeatN: [2, 4], areaPer: 80000, rare: ['quill', 'knife'], block: '.display,.hero,.keys' };
})(window);
