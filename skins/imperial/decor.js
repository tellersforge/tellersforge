/* Georgian Study page decor (an English gentleman's study, 1700s).
 * Things left lying on the laid paper: a cut goose quill; a long clay churchwarden pipe; a
 * stick of red sealing wax, its end burnt black; a tortoiseshell snuff box
 * with a silver rim; a pair of round steel spectacles; a gold guinea or two
 * (each once, random page); copper halfpennies and silver shillings several
 * times; a horn penknife only about a quarter of the time. (Danny dropped the
 * dish of tea; its painter is kept below but unused.) Drawn by skins/lib/decor.js (TFDecor.dress).
 */
(function (global) {
  'use strict';
  const ITEMS = { pipe: { L: 104, T: 22 }, wax: { L: 52, T: 10 }, specs: { L: 52, T: 20 }, guinea: { L: 36, T: 24 }, penny: { L: 16, T: 16 }, quill: { L: 166, T: 31 }, knife: { L: 50, T: 10 } };
  // Danny: decor reads better larger
  const SIZE = { pipe: 1.4, wax: 1.5, specs: 1.5, guinea: 1.5, penny: 1.5, quill: 1.5, knife: 1.5 };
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
      const spin = r() * 6.283;   // each coin lies at its own turn (Danny): the bust and legend rotate, the light stays top-left
      // a coin is flat: an even gold field with one broad soft sheen across it (no centre hot spot, which reads as a ball),
      // a thin edge, and a raised rim lit on its upper-left and shaded on its lower-right
      sh(); g.fillStyle = m[1]; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); nosh();
      { const q = g.createLinearGradient(x - R, y - R, x + R, y + R); q.addColorStop(0, m[0]); q.addColorStop(0.42, m[1]); q.addColorStop(0.55, m[2]); q.addColorStop(0.68, m[1]); q.addColorStop(1, m[3]); g.fillStyle = q; g.beginPath(); g.arc(x, y, R - 0.5, 0, 7); g.fill(); }
      g.lineWidth = 0.9; g.strokeStyle = 'rgba(255,250,225,0.85)'; g.beginPath(); g.arc(x, y, R - 0.9, 2.8, 5.9); g.stroke();
      g.strokeStyle = `rgba(${m[4]},0.7)`; g.beginPath(); g.arc(x, y, R - 0.9, -0.4, 2.8); g.stroke();
      g.lineWidth = 0.4; g.strokeStyle = `rgba(${m[4]},0.5)`; g.beginPath(); g.arc(x, y, R - 1.6, 2.8, 5.9); g.stroke();
      g.strokeStyle = 'rgba(255,250,225,0.5)'; g.beginPath(); g.arc(x, y, R - 1.6, -0.4, 2.8); g.stroke();
      
      // the bust: head and shoulders facing right, raised: lit upper-left rim, shaded lower-right
      const bust = () => { g.save(); g.translate(x, y); g.rotate(spin); g.beginPath(); g.ellipse(0.3, -1.3, 2.1, 2.5, 0, 0, 7); g.moveTo(-3, 3.6); g.quadraticCurveTo(0, 0.4, 3, 3.6); g.closePath(); g.restore(); };
      g.fillStyle = 'rgba(255,250,225,0.28)'; g.save(); g.translate(-0.3, -0.3); bust(); g.fill(); g.restore();
      g.fillStyle = `rgba(${m[4]},0.3)`; g.save(); g.translate(0.3, 0.3); bust(); g.fill(); g.restore();
      g.fillStyle = m[1]; bust(); g.fill();
      g.fillStyle = `rgba(${m[4]},0.35)`; for (let a = -2.6; a < 2.7; a += 0.28) if (Math.abs(a) > 0.35) { g.beginPath(); g.arc(x + Math.cos(a - 1.57 + spin) * (R - 2), y + Math.sin(a - 1.57 + spin) * (R - 2), 0.35, 0, 7); g.fill(); }   // worn legend round the edge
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
      // a goose quill pen laid by its ink bottle (Danny): it must read as a feather, so a full vane on both sides of the
      // shaft (narrow leading edge, broad trailing edge), fine barbs sweeping toward the tip, a couple of splits where
      // the barbs have parted, soft down at the base; the bare barrel cut to a nib, wet with ink, and a dribble of ink
      // run off the nib onto the paper. The bottle: square green glass seen from above, ink in its neck.
      g.save(); g.translate(-50, -1);
      // the dribble of ink: a blot on the paper right under the nib, a lighter glossy rim, a few flecks thrown off
      const nx = -15, ny = 6.2;   // just under the nib (X0 = -14)
      g.fillStyle = 'rgba(14,14,30,0.9)'; g.beginPath(); g.ellipse(nx - 1.5, ny + 1.2, 3.6, 2.8, 0.25, 0, 7); g.fill();
      g.beginPath(); g.ellipse(nx + 1.4, ny + 0.4, 1.6, 1.2, 0, 0, 7); g.fill();
      for (const [dx, dy, rr] of [[-6.4, 3.4, 0.8], [-5, -2.6, 0.55], [1.5, 4.4, 0.5], [-8.2, 0.4, 0.4]]) { g.beginPath(); g.arc(nx + dx, ny + dy, rr, 0, 7); g.fill(); }
      g.strokeStyle = 'rgba(150,160,210,0.45)'; g.lineWidth = 0.5; g.beginPath(); g.ellipse(nx - 1.5, ny + 1.2, 3.1, 2.3, 0.25, 3.5, 4.9); g.stroke();
      // the feather
      const X0 = -14, X1 = 123,   // 40% longer (Danny)
        sh0 = x => 4 - 0.02 * (x - X0) - 0.0001 * (x - X0) * (x - X0);     // shaft curves gently up toward the tip
      const prof = x => { const t = (x - 4) / (X1 - 4); return t < 0 ? 0 : t > 1 ? 0 : Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.7) / 2), 0.7) * Math.sqrt(1 - Math.pow(Math.max(0, t - 0.55) / 0.45, 2)); };
      // the vane, painted pixel by pixel at screen resolution (Danny: the feather needs to read as a feather):
      // every barb is its own strand leaving the shaft at a slant toward the tip, each with its own tone and its
      // own length, so the outer edge is ragged; two or three splits where barbs have parted into a V; the vane
      // is cupped, so it is lit near the shaft and falls a little darker toward its edges, with the grey wash of
      // a goose primary along the trailing edge; loose down at the base. A soft drop shadow under it.
      {
        const T = g.getTransform(), px = Math.hypot(T.a, T.b) || 1;              // device px per unit here
        const ux0 = 2, ux1 = X1 + 6, uy0 = -8, uy1 = 20, W = Math.ceil((ux1 - ux0) * px), H = Math.ceil((uy1 - uy0) * px);
        const oc = document.createElement('canvas'); oc.width = W; oc.height = H; const og = oc.getContext('2d'), im = og.createImageData(W, H), dd = im.data;
        const hsh = n => { n = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); n ^= n >>> 13; n = Math.imul(n, 0xc2b2ae35); n ^= n >>> 16; return (n >>> 0) / 4294967296; };
        const seedB = Math.floor(r() * 1e6), SP = 0.55, SL = 0.62;            // barb spacing along the shaft; slant (units along per unit out)
        const splits = [[20 + r() * 25, 1], [56 + r() * 25, -1], [82 + r() * 22, 1]];     // [position, side]
        for (let Y = 0; Y < H; Y++) for (let Xp = 0; Xp < W; Xp++) {
          const x = ux0 + (Xp + 0.5) / px, y = uy0 + (Y + 0.5) / px, d = y - sh0(x), side = d < 0 ? -1 : 1, ad = Math.abs(d);
          const x0 = x - ad * SL;                                                  // where this barb leaves the shaft
          const pr = prof(x0); if (pr <= 0) continue;
          const bi = Math.floor(x0 / SP) * 2 + (side > 0 ? 1 : 0), bf = x0 / SP - Math.floor(x0 / SP);
          const wmax = (side < 0 ? 7 : 12.5) * pr * (0.9 + 0.16 * hsh(bi + seedB));   // each barb its own length: a ragged edge
          let a = Math.min(1, (wmax - ad) * px);                                   // soft end of the barb
          if (a <= 0) continue;
          for (const [sx, ss] of splits) if (ss === side) { const gw = 0.12 + 0.9 * Math.pow(ad / wmax, 1.4); if (Math.abs(x0 - sx) < gw * 0.5 && ad > 1) a *= Math.min(1, Math.abs(x0 - sx) / (gw * 0.5)) * 0.25; }
          const groove = 0.9 + 0.1 * Math.sin(Math.PI * bf);                     // a fine dark line between neighbouring barbs
          const tone = 0.9 + 0.1 * hsh(bi * 7 + seedB), t = ad / (side < 0 ? 7 : 12.5);
          let k = tone * groove * (1.05 - 0.12 * t) * (side < 0 ? 0.94 : 1);
          let R = 242 * k, G = 238 * k, B = 228 * k;
          if (side > 0 && t > 0.45) { const gw = Math.min(1, (t - 0.45) / 0.4) * 0.3; R -= 46 * gw; G -= 46 * gw; B -= 40 * gw; }   // grey trailing edge
          if (ad < 0.9) a *= 0.0;                                                  // the shaft is drawn over this
          if (x0 < 10) a *= 0.55 + 0.45 * hsh(Math.floor(x * 9) + Math.floor(y * 3) * 131 + seedB);   // downy, broken base
          const o = (Y * W + Xp) * 4; dd[o] = R; dd[o + 1] = G; dd[o + 2] = B; dd[o + 3] = 255 * Math.max(0, a);
        }
        og.putImageData(im, 0, 0);
        sh(); g.drawImage(oc, ux0, uy0, W / px, H / px); nosh();
      }
      // loose down at the base of the vane
      g.strokeStyle = 'rgba(240,236,226,0.7)'; g.lineWidth = 0.35; for (let k = 0; k < 22; k++) { const x = 3 + r() * 8, sd = r() < 0.5 ? -1 : 1; g.beginPath(); g.moveTo(x, sh0(x)); g.quadraticCurveTo(x + 2 + r() * 2, sh0(x) + sd * (2 + r() * 3), x + 1 + r() * 4, sh0(x) + sd * (4 + r() * 5)); g.stroke(); }
      // the shaft: a bare horn-coloured barrel, then the rachis tapering to the tip
      g.strokeStyle = '#d8ccb0'; g.lineWidth = 2.1; g.beginPath(); g.moveTo(X0, sh0(X0)); for (let x = X0; x <= 6; x += 2) g.lineTo(x, sh0(x)); g.stroke();
      g.strokeStyle = 'rgba(255,255,245,0.7)'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(X0 + 3, sh0(X0) - 0.5); g.lineTo(5, sh0(5) - 0.5); g.stroke();
      // the rachis: a solid tapering shaft from the barrel to the tip (a stroke can't taper, so it is filled), horn-cream,
      // lit along its upper edge and shaded along its lower edge so it stands up from the vane
      { const wd = x => 0.95 * (1 - Math.pow((x - 4) / (X1 - 4), 1.2)) + 0.12;
        g.fillStyle = '#d6c9a8'; g.beginPath(); for (let x = 4; x <= X1; x += 1) g.lineTo(x, sh0(x) - wd(x)); for (let x = X1; x >= 4; x -= 1) g.lineTo(x, sh0(x) + wd(x)); g.closePath(); g.fill();
        g.strokeStyle = 'rgba(255,252,240,0.9)'; g.lineWidth = 0.35; g.beginPath(); for (let x = 4; x <= X1 - 6; x += 1) g.lineTo(x, sh0(x) - wd(x) * 0.6); g.stroke();
        g.strokeStyle = 'rgba(120,100,70,0.55)'; g.beginPath(); for (let x = 4; x <= X1 - 6; x += 1) g.lineTo(x, sh0(x) + wd(x) * 0.85); g.stroke(); }
      // the nib, cut and stained with ink
      g.fillStyle = '#121220'; g.beginPath(); g.moveTo(X0 - 1, sh0(X0) + 0.2); g.lineTo(X0 + 4, sh0(X0) - 0.9); g.lineTo(X0 + 4, sh0(X0) + 0.9); g.closePath(); g.fill();
      // ink bottle: square clear glass (faint green), seen from above; the ink shows dark through the glass body,
      // a thick bright rim on the lit sides, a short round neck with the ink surface in it; its cork lies beside it
      const bx = X0 + 2, by = -6.5, B = 8.5;   // the bottle stands just above the nib on screen; the nib and its blot show below it (Danny)
      sh(); g.fillStyle = 'rgba(196,214,196,0.55)'; g.beginPath(); g.roundRect(bx - B, by - B, 2 * B, 2 * B, 4.5); g.fill(); nosh();
      g.fillStyle = 'rgba(18,22,34,0.82)'; g.beginPath(); g.roundRect(bx - B + 2.4, by - B + 2.4, 2 * B - 3.6, 2 * B - 3.6, 3); g.fill();
      g.strokeStyle = 'rgba(235,248,235,0.85)'; g.lineWidth = 1; g.beginPath(); g.moveTo(bx - B + 1, by + B - 5); g.lineTo(bx - B + 1, by - B + 4); g.quadraticCurveTo(bx - B + 1, by - B + 1, bx - B + 4, by - B + 1); g.lineTo(bx + B - 5, by - B + 1); g.stroke();
      g.strokeStyle = 'rgba(40,60,46,0.7)'; g.beginPath(); g.moveTo(bx + B - 0.6, by - B + 5); g.lineTo(bx + B - 0.6, by + B - 4); g.quadraticCurveTo(bx + B - 0.6, by + B - 0.6, bx + B - 4, by + B - 0.6); g.lineTo(bx - B + 5, by + B - 0.6); g.stroke();
      g.fillStyle = 'rgba(210,228,212,0.9)'; g.beginPath(); g.arc(bx, by, 5.4, 0, 7); g.fill();
      g.fillStyle = '#0b0b14'; g.beginPath(); g.arc(bx, by, 3.9, 0, 7); g.fill();
      g.fillStyle = 'rgba(200,210,240,0.5)'; g.beginPath(); g.ellipse(bx - 1.3, by - 1.4, 1.2, 0.55, -0.7, 0, 7); g.fill();
      sh(); g.fillStyle = lin(-3, 3, '#c8a274', '#a47c4c', '#6e4e2c'); g.beginPath(); g.ellipse(bx - B - 7, by + 3, 4.2, 3, 0.4, 0, 7); g.fill(); nosh();
      g.fillStyle = 'rgba(16,16,30,0.6)'; g.beginPath(); g.ellipse(bx - B - 8, by + 2.4, 2.4, 1.6, 0.4, 0, 7); g.fill();
      g.restore();
    } else if (kind === 'knife') {
      // a small penknife for cutting quills: a polished steel blade, a horn handle with brass bolsters
      sh(); g.fillStyle = lin(-3, 3, '#e4e6e8', '#a8acb0', '#62666a'); g.beginPath(); g.moveTo(-2, -2.2); g.lineTo(18, -2.2); g.quadraticCurveTo(24, -1.2, 25, 1); g.lineTo(-2, 2); g.closePath(); g.fill();
      g.fillStyle = lin(-3.4, 3.4, '#6a5440', '#3e2e20', '#1e140c'); g.beginPath(); g.roundRect(-25, -3.4, 23, 6.8, 3); g.fill(); nosh();
      g.fillStyle = 'rgba(180,150,110,0.25)'; for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(-21 + k * 4.3 + r(), -0.5 + (r() - 0.5) * 2, 1.6, 0.6, 0.2, 0, 7); g.fill(); }
      g.fillStyle = lin(-3.4, 3.4, '#f0d890', '#c09a44', '#6e5418'); g.fillRect(-3.6, -3.4, 2.2, 6.8); g.fillRect(-25.4, -3.2, 1.6, 6.4);
      g.strokeStyle = 'rgba(255,255,255,0.65)'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(0, -1.4); g.lineTo(18, -1.4); g.stroke();
    }
  }
  global.TFGeorgianDecor = { items: ITEMS, strew, repeat: 'penny', repeatN: [2, 4], areaPer: 80000, rare: ['knife'], prefer: { quill: { page: 1, x0: 0.3, x1: 0.95, y0: 0.02, y1: 0.12, ang: 0.03 } }, block: '.display,.hero,.keys' };
})(window);
