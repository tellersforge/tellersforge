/* Wildlands page decor (post-apocalyptic Old America, salvage and survival).
 * Things a scavenger leaves lying on the manila cards: an army dog tag on its
 * ball chain, a few loose kitchen matches (one burnt), a strip of jerky, an old
 * spark plug, a brass pocket compass, a hex nut and washer, a fish hook on a
 * bit of line (each once, random page); spent brass cartridge cases several
 * times; a folding knife and a pair of pliers only about a quarter of the
 * time each. Drawn by skins/lib/decor.js (TFDecor.dress). Sizes in CSS px.
 */
(function (global) {
  'use strict';
  const ITEMS = { casings: { L: 28, T: 28 }, dogtag: { L: 58, T: 30 }, matches: { L: 40, T: 18 }, jerky: { L: 54, T: 16 }, plug: { L: 56, T: 18 },
    compass: { L: 46, T: 40 }, nut: { L: 34, T: 20 }, hook: { L: 48, T: 18 }, knife: { L: 86, T: 14 }, pliers: { L: 76, T: 26 } };
  // Danny: decor reads better larger than first drawn (Tavern Table: about 1.5x)
  const SIZE = 1.5; for (const k in ITEMS) { ITEMS[k].L *= SIZE; ITEMS[k].T *= SIZE; }
  function strew(g, kind, r) { g.save(); g.scale(SIZE, SIZE); paint(g, kind, r); g.restore(); }
  function paint(g, kind, r) {
    const sc = g.__sc || 1;
    const sh = () => { g.shadowColor = 'rgba(40,26,8,0.5)'; g.shadowOffsetX = 1.4 * sc; g.shadowOffsetY = 1.9 * sc; g.shadowBlur = 2.2 * sc; };
    const nosh = () => { g.shadowColor = 'rgba(0,0,0,0)'; };
    const rad = (x, y, rr, c0, c1, c2) => { const q = g.createRadialGradient(x - rr * 0.4, y - rr * 0.4, 0, x, y, rr); q.addColorStop(0, c0); q.addColorStop(0.5, c1); q.addColorStop(1, c2); return q; };
    const lin = (y0, y1, c0, c1, c2) => { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, c0); q.addColorStop(0.45, c1); q.addColorStop(1, c2); return q; };
    const speck = (x0, x1, y0, y1, n, col, rr) => { g.fillStyle = col; for (let k = 0; k < n; k++) { g.beginPath(); g.arc(x0 + r() * (x1 - x0), y0 + r() * (y1 - y0), rr * (0.4 + r() * 0.8), 0, 7); g.fill(); } };
    g.lineCap = 'round'; g.lineJoin = 'round';
    if (kind === 'casings') {
      // one to three spent rifle cases lying on their sides, each its own wear and angle
      const n = 1;   // one case per spot; the repeats scatter them over the cards
      for (let q = 0; q < n; q++) {
        // each case points its own way (Danny): any angle, set apart so they don't cross
        const pa = q * 2.1 + r() * 0.6, pr = n > 1 ? 7 : 0; g.save(); g.translate(Math.cos(pa) * pr, Math.sin(pa) * pr * 0.8); g.rotate(r() * Math.PI * 2);
        casing(g, 22 + r() * 4, r, sc);
        g.restore();
      }
    } else if (kind === 'dogtag') {
      // an army dog tag: stamped steel with a rolled edge and a notch, raised letters as dots, on a ball chain trailing off
      g.fillStyle = '#8a8c88';
      const pts = []; for (let k = 0; k <= 26; k++) { const t = k / 26; pts.push([-12 - t * 16, -3 + Math.sin(t * 4) * 7 - t * 3]); }
      for (const [x, y] of pts) { sh(); g.fillStyle = rad(x, y, 1.1, '#e8e8e4', '#9a9c98', '#4a4c48'); g.beginPath(); g.arc(x, y, 1.1, 0, 7); g.fill(); nosh(); }
      sh(); g.fillStyle = lin(-8, 8, '#d6d8d4', '#a4a6a2', '#6e706c'); g.beginPath(); g.roundRect(-10, -8, 30, 16, 5); g.fill(); nosh();
      g.fillStyle = 'rgba(200,190,160,1)'; g.beginPath(); g.arc(-7, 0, 1.6, 0, 7); g.fill(); g.fillStyle = '#5a5c58'; g.beginPath(); g.arc(-7, 0, 1.1, 0, 7); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 0.6; g.beginPath(); g.roundRect(-9, -7, 28, 14, 4.2); g.stroke();
      for (let row = 0; row < 3; row++) for (let k = 0; k < 9 - row * 2; k++) { if (r() < 0.2) continue; const x = -3 + k * 2.2, y = -3.4 + row * 3.2; g.fillStyle = 'rgba(70,72,68,0.7)'; g.fillRect(x, y, 1.3, 1.6); g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(x, y + 1.6, 1.3, 0.4); }
      g.fillStyle = 'rgba(120,70,30,0.3)'; g.beginPath(); g.arc(14, 4, 2.4, 0, 7); g.fill();
    } else if (kind === 'matches') {
      // three loose kitchen matches: pale pine sticks with red-brown heads; one struck, its head burnt black and the stick charred
      for (let q = 0; q < 3; q++) {
        g.save(); g.translate((r() - 0.5) * 6, (q - 1) * 5 + (r() - 0.5) * 2); g.rotate((r() - 0.5) * 0.5);
        const burnt = q === 1;
        sh(); g.fillStyle = lin(-1.2, 1.2, '#f2dcae', '#dcc08a', '#a88a56'); g.fillRect(-17, -1.2, 30, 2.4); nosh();
        if (burnt) { const cg = g.createLinearGradient(5, 0, 13, 0); cg.addColorStop(0, 'rgba(30,20,10,0)'); cg.addColorStop(1, 'rgba(30,20,10,0.95)'); g.fillStyle = cg; g.fillRect(5, -1.3, 8, 2.6); }
        sh(); g.fillStyle = burnt ? rad(14.5, 0, 2.4, '#5a5450', '#2a2622', '#0e0c0a') : rad(14.5, 0, 2.4, '#e06a4a', '#9a2a1a', '#4a0e08'); g.beginPath(); g.ellipse(14.5, 0, 3, 2.1, 0, 0, 7); g.fill(); nosh();
        g.restore();
      }
    } else if (kind === 'jerky') {
      // a strip of dried jerky: dark red-brown, ragged edges, torn fibres along its length, a few pale fat specks
      const path = () => { g.beginPath(); for (let x = -24; x <= 24; x += 2) g.lineTo(x, -4 - Math.sin(x * 0.3) * 0.8 - r() * 1.2); for (let x = 24; x >= -24; x -= 2) g.lineTo(x, 4 + Math.sin(x * 0.25) * 0.9 + r() * 1.2); g.closePath(); };
      sh(); g.fillStyle = lin(-5, 5, '#7a3a22', '#5a2412', '#34120a'); path(); g.fill(); nosh();
      g.strokeStyle = 'rgba(20,6,2,0.45)'; g.lineWidth = 0.5; for (let k = 0; k < 7; k++) { const y = -3 + k; g.beginPath(); g.moveTo(-22 + r() * 6, y); g.lineTo(22 - r() * 6, y + (r() - 0.5)); g.stroke(); }
      g.strokeStyle = 'rgba(170,90,60,0.35)'; for (let k = 0; k < 4; k++) { const y = -2.5 + k * 1.6; g.beginPath(); g.moveTo(-18 + r() * 8, y); g.lineTo(10 + r() * 8, y); g.stroke(); }
      speck(-20, 20, -3, 3, 6, 'rgba(230,200,160,0.55)', 0.7);
    } else if (kind === 'plug') {
      // an old spark plug: glazed white ceramic insulator with a ribbed top and terminal, a steel hex body, a threaded tip and the bent electrode
      sh(); g.fillStyle = lin(-4, 4, '#ffffff', '#e4e2da', '#9a9890'); g.beginPath(); g.roundRect(-24, -3.4, 24, 6.8, 2.5); g.fill(); nosh();
      for (let x = -21; x < -13; x += 2.2) { g.fillStyle = 'rgba(120,118,110,0.45)'; g.fillRect(x, -3.4, 0.7, 6.8); }
      g.fillStyle = lin(-1.4, 1.4, '#d8dad6', '#8a8c88', '#4a4c48'); g.fillRect(-28, -1.4, 4.5, 2.8);
      sh(); g.fillStyle = lin(-6, 6, '#c8cac6', '#7a7c78', '#3a3c38'); g.fillRect(0, -6, 9, 12); nosh();
      g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(0, -6, 9, 1.4); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(0, 2.2, 9, 0.6);
      g.fillStyle = lin(-3.6, 3.6, '#b0b2ae', '#6e706c', '#3a3c38'); g.fillRect(9, -3.6, 14, 7.2);
      g.strokeStyle = 'rgba(30,30,28,0.6)'; g.lineWidth = 0.6; for (let x = 10; x < 23; x += 1.6) { g.beginPath(); g.moveTo(x, -3.6); g.lineTo(x + 0.8, 3.6); g.stroke(); }
      g.strokeStyle = '#5a5c58'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(23, -3); g.lineTo(26, -3); g.lineTo(26, 0); g.stroke();
      g.fillStyle = 'rgba(40,30,20,0.55)'; g.beginPath(); g.ellipse(24, 0, 2.4, 2.6, 0, 0, 7); g.fill();
    } else if (kind === 'compass') {
      // a brass pocket compass: a round case with a ring at the top, a domed glass, a cream dial with N mark and a red-and-white needle
      sh(); g.strokeStyle = '#a07a2e'; g.lineWidth = 2; g.beginPath(); g.arc(-16, 0, 3.6, 0, 7); g.stroke(); nosh();
      sh(); { const cg = g.createLinearGradient(-10, -10, 10, 10); [[0, '#e8d496'], [0.3, '#c9ac5c'], [0.46, '#8a6a22'], [0.52, '#4e3a10'], [0.8, '#7a5e22'], [1, '#a88a40']].forEach(([o, c]) => cg.addColorStop(o, c)); g.fillStyle = cg; } g.beginPath(); g.arc(0, 0, 13, 0, 7); g.fill(); nosh();
      g.lineWidth = 0.18; for (let h = 0; h < 40; h++) { const a = r() * 6.283, rr = 10.6 + r() * 2.2; g.strokeStyle = r() < 0.5 ? 'rgba(255,240,200,0.3)' : 'rgba(40,26,4,0.3)'; g.beginPath(); g.arc(0, 0, rr, a, a + 0.3 + r() * 0.5); g.stroke(); }
      g.fillStyle = '#efe6cc'; g.beginPath(); g.arc(0, 0, 10.2, 0, 7); g.fill();
      g.strokeStyle = 'rgba(40,30,20,0.6)'; g.lineWidth = 0.5; for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, l = k % 4 === 0 ? 2.4 : 1.2; g.beginPath(); g.moveTo(Math.cos(a) * 9.6, Math.sin(a) * 9.6); g.lineTo(Math.cos(a) * (9.6 - l), Math.sin(a) * (9.6 - l)); g.stroke(); }
      g.fillStyle = '#3a2a18'; g.font = 'bold 4px sans-serif'; g.textAlign = 'center'; g.fillText('N', -5.4, 1.4);
      const na = -1.2 + (r() - 0.5) * 0.4; g.save(); g.rotate(na);
      g.fillStyle = '#b02a1e'; g.beginPath(); g.moveTo(8, 0); g.lineTo(0, -1.6); g.lineTo(0, 1.6); g.closePath(); g.fill();
      g.fillStyle = '#f4f2ea'; g.beginPath(); g.moveTo(-8, 0); g.lineTo(0, -1.6); g.lineTo(0, 1.6); g.closePath(); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 0.3; g.stroke();
      g.restore(); g.fillStyle = '#6a5020'; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill();
      const gl = g.createLinearGradient(-8, -8, 4, 4); gl.addColorStop(0, 'rgba(255,255,255,0.55)'); gl.addColorStop(0.4, 'rgba(255,255,255,0.05)'); gl.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gl; g.beginPath(); g.arc(0, 0, 10.2, 0, 7); g.fill();
    } else if (kind === 'nut') {
      // a rusty hex nut and a flat washer beside it, lit from the top left
      const hexp = (cx, cy, R) => { g.beginPath(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + 0.3; g.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); } g.closePath(); };
      sh(); g.fillStyle = rad(-5, 0, 7, '#b4aea4', '#7a706a', '#3e3632'); hexp(-5, 0, 6.6); g.fill(); nosh();
      speck(-11, 1, -5, 5, 10, 'rgba(140,70,30,0.45)', 0.9);
      g.fillStyle = '#2a2420'; g.beginPath(); g.arc(-5, 0, 2.8, 0, 7); g.fill(); g.strokeStyle = 'rgba(200,196,190,0.6)'; g.lineWidth = 0.5; g.beginPath(); g.arc(-5, 0, 2.8, 0.2, 3.1); g.stroke();
      sh(); g.fillStyle = rad(9, 1, 6, '#d4d2cc', '#9a968e', '#5a5650'); g.beginPath(); g.arc(9, 1, 5.6, 0, Math.PI * 2); g.moveTo(11.4, 1); g.arc(9, 1, 2.4, 0, Math.PI * 2); g.fill('evenodd'); nosh();
    } else if (kind === 'hook') {
      // a steel fish hook with a barb, tied to a short curl of fishing line
      g.strokeStyle = 'rgba(230,230,220,0.75)'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(-6, 0); g.bezierCurveTo(-14, -8, -22, 6, -14, 6); g.bezierCurveTo(-8, 6, -18, -4, -23, -2); g.stroke();
      sh(); g.strokeStyle = '#6c6e6c'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(-6, 0); g.lineTo(12, 0); g.arc(12, 5, 5, -Math.PI / 2, Math.PI * 0.75); g.lineTo(5, 3); g.stroke(); nosh();
      g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 0.4; g.beginPath(); g.moveTo(-5, -0.4); g.lineTo(11, -0.4); g.stroke();
      g.fillStyle = '#6c6e6c'; g.beginPath(); g.moveTo(5, 3); g.lineTo(6.5, 1); g.lineTo(6.4, 3.4); g.closePath(); g.fill();
      g.fillStyle = 'rgba(220,220,210,0.8)'; g.beginPath(); g.ellipse(-6, 0, 1.4, 1.1, 0, 0, 7); g.fill();
    } else if (kind === 'knife') {
      // a folding pocket knife lying open: worn steel blade with a nail nick, brass bolsters, walnut scales with two pins
      sh(); g.fillStyle = lin(-3.5, 3.5, '#f2f4f4', '#a6aaac', '#5a5e60'); g.beginPath(); g.moveTo(2, -3); g.lineTo(34, -2.6); g.quadraticCurveTo(41, -1.6, 42, 1); g.lineTo(2, 3); g.closePath(); g.fill();
      g.fillStyle = lin(-4, 4, '#e8c878', '#a07a30', '#5a4214'); g.fillRect(-2, -4, 4, 8); g.fillRect(-38, -4, 3.5, 8);
      g.fillStyle = lin(-4, 4, '#8a5a34', '#5e3a1e', '#341e0c'); g.beginPath(); g.roundRect(-35, -4, 33, 8, 3); g.fill(); nosh();
      g.strokeStyle = 'rgba(20,10,4,0.4)'; g.lineWidth = 0.4; for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(-34, -2.6 + k * 1.3); g.bezierCurveTo(-24, -3 + k * 1.3 + r(), -14, -2.2 + k * 1.3 - r(), -3, -2.6 + k * 1.3); g.stroke(); }
      for (const px of [-30, -8]) { g.fillStyle = '#e4c478'; g.beginPath(); g.arc(px, 0, 0.9, 0, 7); g.fill(); }
      g.strokeStyle = 'rgba(40,44,46,0.6)'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(8, -1.5); g.lineTo(8, 1); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(4, 2.4); g.lineTo(40, 0.8); g.stroke();
    } else if (kind === 'pliers') {
      // a pair of slip-joint pliers: two forged jaws crossing at a rivet, worn red rubber dipped handles
      for (const s of [-1, 1]) {
        g.save(); g.rotate(s * 0.07);
        sh(); g.fillStyle = lin(-3, 3, '#cfd1cf', '#7e807e', '#3a3c3a'); g.beginPath(); g.moveTo(-2, s * 0.5); g.lineTo(18, s * 1.6); g.lineTo(26, s * 0.6); g.lineTo(26, s * 2.8); g.lineTo(10, s * 4.6); g.lineTo(-2, s * 4.2); g.closePath(); g.fill();
        g.fillStyle = lin(-3, 3, '#c24a3a', '#8a2a1e', '#4a120a'); g.beginPath(); g.moveTo(-6, s * 1.2); g.lineTo(-36, s * 6); g.lineTo(-37, s * 9.6); g.lineTo(-6, s * 5.2); g.closePath(); g.fill(); nosh();
        g.strokeStyle = 'rgba(20,20,20,0.5)'; g.lineWidth = 0.4; for (let x = 18; x < 26; x += 1.6) { g.beginPath(); g.moveTo(x, s * 1.6); g.lineTo(x, s * 2.6); g.stroke(); }
        g.fillStyle = 'rgba(40,40,40,0.5)'; g.fillRect(-14, s * 2.6 + (s < 0 ? -1.5 : 0), 3, 1.5);
        g.restore();
      }
      g.fillStyle = rad(0, 0, 3, '#e4e6e4', '#8a8c8a', '#3a3c3a'); g.beginPath(); g.arc(0, 0, 3, 0, 7); g.fill();
    }
  }

  // ---------------------------------------------------------------------
  // BRASS CARTRIDGE CASE: the Patriot UI casing method (Danny, 2026-12-01),
  // re-implemented here for canvas (that UI shares no code). A measured
  // bottleneck profile; polished brass drawn as reflection bands along the
  // length (a polished cylinder reflects the room as bands set only by which
  // way the surface faces, from a fitted environment map); lit by a light at
  // infinity (upper left), so each case is lit for its own angle on the page;
  // drawn tarnished (bands widened and dimmed, warm haze, at half strength),
  // then polished again through rubbed-clean patches (about 57% shiny);
  // short scratches as a light line with a dark twin; dark outline.
  // ---------------------------------------------------------------------
  const SEC = [[0, 2.11, 21.63, 32.85, 'neck'], [2.11, 4.23, 32.85, 36.83, 'neck'], [4.23, 6.34, 36.83, 37.95, 'neck'], [6.34, 90.85, 37.95, 38.27, 'neck'],
    [90.85, 100.36, 38.27, 40.76, 'shoulder'], [100.36, 139.45, 40.76, 54.23, 'shoulder'], [139.45, 144.73, 54.23, 54.95, 'shoulder'], [144.73, 164.8, 54.95, 55.34, 'body'],
    [164.8, 334.89, 55.34, 57.18, 'body'], [334.89, 501.8, 57.18, 59.97, 'body'], [501.8, 507.08, 59.97, 59.1, 'body'], [507.08, 517.65, 59.1, 52.7, 'chamfer'],
    [517.65, 526.1, 52.7, 51.8, 'groove'], [526.1, 529.27, 51.8, 52.17, 'groove'], [529.27, 532.44, 52.17, 57.63, 'bevel'], [532.44, 533.49, 57.63, 58.55, 'bevel'],
    [533.49, 536.66, 58.55, 59.05, 'rim'], [536.66, 541.94, 59.05, 57.47, 'rim'], [541.94, 545.11, 57.47, 53.48, 'rim'], [545.11, 546.17, 53.48, 49.51, 'rim'], [546.17, 548.28, 49.51, 30.68, 'rim']];
  const CLEN = 548.28;
  const TINT = { neck: [242, 200, 155], shoulder: [262, 224, 168], body: [279, 244, 180], groove: [262, 228, 168], chamfer: [270, 236, 172], bevel: [232, 198, 140], rim: [270, 236, 172] };
  const GAIN = { neck: 0.9, shoulder: 0.95, body: 1, groove: 0.82, chamfer: 0.9, bevel: 0.7, rim: 0.85 };
  const BEVEL = { width: 0.55, gain: 0.7, matte: 0.35 }, TARNISH_K = 0.5, MATTE_PHOTO = 0.4, ENV_BASE = 0.611, NSAMP = 25;
  const ENV = [[-0.66, 0.21, 0.25], [0.716, 0.426, -0.802], [0.361, 0.618, 0.761], [-1.95, 0.501, 0.311]].map(([o, w, s]) => [o, w / (1 + 1.8 * MATTE_PHOTO), s]);
  const SUN = (() => { const v = [-0.5, -0.62, 0.9], m = Math.hypot(...v); return v.map(c => c / m); })();
  const SLICES = (() => { const out = []; SEC.forEach(([x0, x1, r0, r1], i) => { const n = Math.abs(r1 - r0) / (x1 - x0) > 0.05 ? Math.max(2, Math.ceil((x1 - x0) / 3)) : 1;
    for (let k = 0; k < n; k++) out.push({ i, a: x0 + (x1 - x0) * k / n, b: x0 + (x1 - x0) * (k + 1) / n, r: r0 + (r1 - r0) * (k + 0.5) / n }); }); return out; })();
  function casing(g, len, r, sc) {
    const u = len / CLEN, m0 = 0.2 + 0.2 * r();
    // the case's angle on the page, from the canvas transform, sets how the light falls on it
    const T = g.getTransform(), rot = Math.atan2(T.b, T.a), a = -rot;
    const L = [SUN[0] * Math.cos(a) - SUN[1] * Math.sin(a), SUN[0] * Math.sin(a) + SUN[1] * Math.cos(a), SUN[2]];
    const phiL = Math.atan2(L[1], L[2]), along = 1 - 0.45 * L[0] * L[0], gs = (x, w) => Math.exp(-(x * x) / (2 * w * w));
    const grad = (sl, mBase) => {
      const [x0, x1, r0, r1, kind] = SEC[sl.i], slope = (r1 - r0) / (x1 - x0), tint = TINT[kind];
      const matte = Math.min(1, TARNISH_K * (mBase + (kind === 'bevel' && mBase ? BEVEL.matte : 0)));
      const wk = (kind === 'bevel' ? BEVEL.width : 1) * (1 + 1.8 * matte), gk = (kind === 'bevel' ? BEVEL.gain : GAIN[kind]) * (1 - 0.15 * (matte - TARNISH_K * MATTE_PHOTO));
      const tilt = Math.atan(-slope), turn = 1 + 0.9 * Math.sin(tilt) * Math.sign(L[0]) * Math.min(1, Math.abs(L[0]) * 2.2);
      const q = g.createLinearGradient(0, -60, 0, 60);
      for (let j = 0; j < NSAMP; j++) {
        const yv = (120 * j / (NSAMP - 1) - 60) / sl.r, th = Math.asin(Math.max(-0.999, Math.min(0.999, yv)));
        const Ny = Math.sin(th) * Math.cos(tilt), Nz = Math.cos(th) * Math.cos(tilt), phi = Math.atan2(2 * Ny * Nz, 2 * Nz * Nz - 1);
        let E = ENV_BASE + 0.02 * matte; for (const [off, w, s] of ENV) E += s * gs(phi - phiL - off, w * wk);
        const edge = 1 - 0.55 * Math.pow(1 - Math.abs(Math.cos(th)), 2), v = Math.max(0.05, Math.min(1.25, E * gk * along * Math.max(0.25, turn) * edge));
        const c = tint.map(t => Math.round(Math.min(255, t * v)));
        // warm haze of tarnish, half strength
        const hz = mBase ? matte * 0.18 : 0;
        q.addColorStop(j / (NSAMP - 1), `rgb(${Math.round(c[0] * (1 - hz))},${Math.round(c[1] * (1 - hz * 1.1))},${Math.round(c[2] * (1 - hz * 1.5))})`);
      }
      return q;
    };
    const prof = () => { g.beginPath(); g.moveTo(0, -SEC[0][2]); for (const [x0, x1, r0, r1] of SEC) { g.lineTo(x0, -r0); g.lineTo(x1, -r1); } for (let k = SEC.length - 1; k >= 0; k--) { const [x0, x1, r0, r1] = SEC[k]; g.lineTo(x1, r1); g.lineTo(x0, r0); } g.closePath(); };
    const bands = mBase => { for (const sl of SLICES) { g.fillStyle = grad(sl, mBase); g.fillRect(sl.a - 0.6, -61, sl.b - sl.a + 1.2, 122); } };
    g.save(); g.translate(-len / 2, 0); g.scale(u, u);
    // cast shadow away from the light (upper left), soft; plus a tight contact shadow
    g.save(); g.shadowColor = 'rgba(30,18,4,0.5)'; g.shadowBlur = 2.4 * sc; g.shadowOffsetX = 1.6 * sc; g.shadowOffsetY = 2 * sc; prof(); g.fillStyle = '#3a2a10'; g.fill(); g.restore();
    g.save(); prof(); g.clip();
    bands(m0);                                                                  // tarnished everywhere
    // rubbed-clean patches where the polish shows (about 57% of the surface): smaller, frequent patches, plus 2-4 larger rubbed spots
    g.save(); g.beginPath();
    for (let k = 0; k < 16; k++) g.ellipse(r() * CLEN, (r() - 0.5) * 110, 20 + r() * 45, 10 + r() * 22, (r() - 0.5) * 0.4, 0, Math.PI * 2);
    if (r() < 0.75) for (let k = 0; k < 2 + Math.floor(r() * 3); k++) g.ellipse(150 + r() * (CLEN - 260), (r() - 0.5) * 70, 18 + r() * 42, 10 + r() * 20, 0, 0, Math.PI * 2);
    g.clip(); bands(0); g.restore();
    // the bevel ring carries more tarnish: a brownish band over it
    { const bv = SEC[14], q = g.createLinearGradient(bv[0] - 2, 0, SEC[15][1] + 2, 0); q.addColorStop(0, 'rgba(110,90,56,0)'); q.addColorStop(0.3, 'rgba(110,90,56,1)'); q.addColorStop(0.7, 'rgba(110,90,56,1)'); q.addColorStop(1, 'rgba(110,90,56,0)'); g.globalAlpha = BEVEL.matte * 0.55 * TARNISH_K; g.fillStyle = q; g.fillRect(bv[0] - 2, -61, SEC[15][1] - bv[0] + 4, 122); g.globalAlpha = 1; }
    // scratches: a light cut with a dark twin, mostly along the axis; kept to what reads at this size
    const lw = 0.35 / u;
    for (let k = 0; k < 10; k++) {
      const x = 20 + r() * (CLEN - 70), y = -50 + r() * 100, ln = 20 + r() * 90, an = (r() < 0.65 ? (r() - 0.5) * 12 : 40 + r() * 100) * Math.PI / 180, o = 0.3 + r() * 0.45;
      const x2 = x + Math.cos(an) * ln, y2 = y + Math.sin(an) * ln;
      g.lineWidth = lw; g.strokeStyle = `rgba(251,240,208,${o})`; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
      g.strokeStyle = `rgba(42,29,10,${o * 0.6})`; g.beginPath(); g.moveTo(x + lw * 0.6, y + lw * 1.5); g.lineTo(x2 + lw * 0.6, y2 + lw * 1.5); g.stroke();
    }
    // the open mouth: a dark hole in the neck end
    g.fillStyle = 'rgba(30,20,8,0.85)'; g.beginPath(); g.ellipse(1.5, 0, 6, 19, 0, 0, Math.PI * 2); g.fill();
    g.restore();
    prof(); g.lineWidth = 0.4 / u; g.strokeStyle = 'rgba(29,20,8,0.5)'; g.stroke();
    g.restore();
  }
  global.TFWildDecor = { items: ITEMS, strew, repeat: 'casings', rare: ['knife', 'pliers'], block: '.card,.sheet .sheet' };
})(window);
