/* Scholar's Studio page decor (TFChinaDecor): things on a Song scholar's table: a ripe persimmon with its green calyx,
 * a dried lotus seed pod, a closed folding fan, a carved soapstone seal block (blank, no characters), a celadon tea
 * cup with tea, lychees (the repeated item, 3-5) and, rarely, a pair of chopsticks. Painted per pixel through
 * TFDecor.layers (light top left, contact and layer shadows). No lettering.
 */
(function (global) {
  'use strict';
  const ITEMS = { persimmon: { L: 18, T: 18 }, lotus: { L: 20, T: 20 }, fan: { L: 34, T: 8 }, seal: { L: 14, T: 14 }, cup: { L: 20, T: 20 }, lychee: { L: 8, T: 8 }, sticks: { L: 46, T: 6 } };
  const SIZE = { persimmon: 1.5, lotus: 1.5, fan: 1.5, seal: 1.5, cup: 1.5, lychee: 1.8, sticks: 1.4 };
  for (const k in ITEMS) { ITEMS[k].L *= SIZE[k] || 1; ITEMS[k].T *= SIZE[k] || 1; }
  const lay = (...a) => global.TFDecor.layers(...a);
  const hs = (i, j) => { let q = Math.imul(i * 374761393 + j * 668265263 + 977, 1274126177); q ^= q >>> 13; q = Math.imul(q, 1103515245); return ((q ^ (q >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy); return (hs(i, j) * (1 - ux) + hs(i + 1, j) * ux) * (1 - uy) + (hs(i, j + 1) * (1 - ux) + hs(i + 1, j + 1) * ux) * uy; };
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const cyl = (v) => Math.sqrt(Math.max(0, 1 - v * v));
  const PERS = [[120, 40, 6], [186, 74, 14], [228, 112, 30], [246, 156, 64], [255, 214, 150]];
  const CALYX = [[30, 40, 18], [54, 66, 30], [84, 96, 48], [120, 128, 76], [176, 180, 130]];
  const POD = [[70, 52, 34], [108, 84, 56], [146, 118, 82], [180, 154, 116], [220, 202, 168]];
  const SOAP = [[110, 80, 50], [150, 112, 72], [186, 148, 104], [214, 184, 142], [240, 222, 190]];
  const CELA = [[90, 120, 100], [130, 160, 138], [164, 192, 168], [196, 216, 196], [236, 246, 236]];
  const TEA = [[90, 60, 10], [130, 96, 24], [168, 130, 44], [196, 166, 80], [236, 220, 160]];
  const LYCH = [[100, 16, 22], [150, 30, 36], [190, 54, 56], [216, 96, 92], [244, 170, 160]];
  const BAMB = [[110, 84, 40], [150, 118, 62], [186, 152, 92], [212, 184, 126], [240, 224, 180]];

  function strew(g, kind, r) { const s = SIZE[kind] || 1; g.save(); g.scale(s, s); paint(g, kind, r); g.restore(); }

  function paint(g, kind, r) {
    const off = r() * 300;
    if (kind === 'persimmon') {
      // a ripe persimmon seen from above: a squat glossy orange fruit, softly four-lobed, with a flat green four-leaf calyx
      // and a stub of stem at the centre
      const fr = (x, y) => { const a = Math.atan2(y, x), rr = 8 * (1 + 0.05 * Math.cos(a * 4)), d = Math.hypot(x, y) / rr; if (d > 1) return null;
        return { c: [0, 0, 0], rp: PERS, t: 0.5 + 0.06 * (vn(x * 0.5 + off, y * 0.5) - 0.5), h: 4.5 * cyl(d), sp: 0.7, sx: 40 }; };
      const cal = (x, y) => { const a = Math.atan2(y, x) + 0.4, d = Math.hypot(x, y), lf = 3.6 * Math.pow(Math.abs(Math.cos(a * 2)), 1.5) + 0.8; if (d > lf) return null;
        if (d < 0.9) return { c: [70, 52, 30], h: 5.6, m: 'matte' }; return { c: [0, 0, 0], rp: CALYX, t: 0.45 - d * 0.02, h: 4.9 - d * 0.1, sp: 0.1, sx: 10 }; };
      lay(g, -9.5, -9.5, 9.5, 9.5, [fr, cal]);
    } else if (kind === 'lotus') {
      // a dried lotus seed pod seen from above: a flat-topped brown cone with a dozen round holes, some still holding
      // a dark seed, and a short dry stalk to one side
      const stalk = (x, y) => (x > 6 && x < 12 && Math.abs(y - (x - 6) * 0.25) < 0.8) ? { c: [0, 0, 0], rp: POD, t: 0.4, h: 1, sp: 0.05, sx: 8 } : null;
      const holes = []; for (let k = 0; k < 13; k++) { const a = k === 0 ? 0 : (k - 1) / 12 * Math.PI * 2 + (k > 6 ? 0.3 : 0), rr = k === 0 ? 0 : k <= 6 ? 2.8 : 5.2; holes.push([Math.cos(a) * rr, Math.sin(a) * rr, hs(k, 4) > 0.5]); }
      const pod = (x, y) => { const d = Math.hypot(x, y); if (d > 7.6) return null; for (const [hx, hy, seed] of holes) { const hd = Math.hypot(x - hx, y - hy); if (hd < 1.1) return seed ? { c: [44, 32, 22], h: 2.8 - hd * 0.4, m: 'matte', sp: 0.3, sx: 20 } : { c: [0, 0, 0], rp: POD, t: 0.12, h: 1.4, sp: 0.05, sx: 8 }; }
        return { c: [0, 0, 0], rp: POD, t: 0.55 + 0.08 * (vn(x + off, y) - 0.5) - d * 0.01, h: 3 - Math.max(0, d - 6.2) * 1.5, sp: 0.05, sx: 8 }; };
      lay(g, -8, -8.5, 12.5, 8.5, [stalk, pod]);
    } else if (kind === 'fan') {
      // a closed folding fan: dark bamboo guard sticks over the folded paper, the guards slightly wider at the top
      // end, a small round rivet at the pivot end, a tassel cord hanging from it
      const body = (x, y) => { if (x < -14 || x > 15) return null; const w = 1.9 + (x + 14) / 29 * 1.4; if (Math.abs(y) > w) return null; const fold = Math.abs(Math.sin(y * 4)) < 0.25;
        return { c: [0, 0, 0], rp: [[50, 26, 16], [80, 42, 24], [112, 64, 36], [150, 96, 60], [210, 170, 130]], t: 0.42 - (fold ? 0.06 : 0), h: 2 * cyl(y / w) + 0.4, sp: 0.4, sx: 30 }; };
      const pin = (x, y) => Math.hypot(x + 12.6, y) < 1 ? { c: [200, 170, 100], h: 3, m: 'gold' } : null;
      const tassel = (x, y) => { if (x > -14 || x < -19 || Math.abs(y - (x + 14) * -0.3) > 0.6 + Math.max(0, -16.5 - x) * 0.5) return null; return { c: [0, 0, 0], rp: [[80, 10, 10], [130, 20, 20], [170, 36, 30], [200, 70, 60], [240, 160, 150]], t: 0.45, h: 0.8, sp: 0.1, sx: 10 }; };
      lay(g, -20, -5, 16, 5, [tassel, body, pin]);
    } else if (kind === 'seal') {
      // a soapstone seal block lying on its side: a square-section block of honey stone with soft cloudy veins, a
      // rounded knob carved at one end, the flat face at the other end left blank
      const blk = (x, y) => { if (x < -5 || x > 6 || Math.abs(y) > 3.8) return null; const edge = Math.max(Math.abs(y) - 3, 0);
        return { c: [0, 0, 0], rp: SOAP, t: 0.5 + 0.12 * (vn(x * 0.6 + off, y * 0.6) - 0.5), h: 3.2 - edge * 2, sp: 0.4, sx: 26 }; };
      const knob = (x, y) => { const d = Math.hypot((x + 6.6) / 2.6, y / 3.4); if (d > 1) return null; return { c: [0, 0, 0], rp: SOAP, t: 0.45 + 0.1 * (vn(x + off, y) - 0.5), h: 3.6 * cyl(d) + 0.5, sp: 0.4, sx: 26 }; };
      lay(g, -9.5, -5, 7, 5, [blk, knob]);
    } else if (kind === 'cup') {
      // a small celadon tea cup seen from above: pale green glaze, a rounded rim, the inside wall shading toward the
      // tea, and pale golden tea in the bottom with one soft highlight
      const R = 9, rim = 1.4;
      const cup = (x, y) => { const d = Math.hypot(x, y); if (d > R) return null;
        if (d > R - rim) return { c: [0, 0, 0], rp: CELA, t: 0.6, h: 3.6 + 0.4 * cyl((d - (R - rim / 2)) / (rim / 2)), sp: 0.5, sx: 30 };
        const inner = d / (R - rim), wall = (x * 0.6 + y * 0.8) / Math.max(0.01, d);
        if (inner > 0.7) return { c: [0, 0, 0], rp: CELA, t: 0.48 + wall * 0.2 * (inner - 0.7) / 0.3, h: 3.6 - 2.6 * (1 - inner) / 0.3, sp: 0.4, sx: 30 };
        const hl = Math.exp(-(((x + 1.6) ** 2) + ((y + 2) ** 2)) / 0.6);
        return { c: mix([176, 140, 60], [250, 244, 220], hl * 0.8), h: 0.9, m: 'raw' }; };
      lay(g, -10.5, -10.5, 10.5, 10.5, [cup]);
    } else if (kind === 'lychee') {
      // one lychee: a round red fruit covered in small knobbly scales, a stub of stem
      const ly = (x, y) => { const d = Math.hypot(x, y) / 4; if (d > 1) return null; const sx = x * 1.4 + off, sy = y * 1.4, fx = sx - Math.floor(sx) - 0.5, fy = sy - Math.floor(sy) - 0.5, b = cyl(Math.min(1, Math.hypot(fx, fy) * 2));
        return { c: [0, 0, 0], rp: LYCH, t: 0.42 + b * 0.12 + (hs(Math.floor(sx), Math.floor(sy)) - 0.5) * 0.08, h: 3 * cyl(d) + b * 0.4, sp: 0.1, sx: 10 }; };
      const st = (x, y) => (Math.hypot(x - 3, y + 3) < 0.8) ? { c: [110, 90, 50], h: 3.6, m: 'matte' } : null;
      lay(g, -5, -5, 5, 5, [ly, st]);
    } else if (kind === 'sticks') {
      // a pair of bamboo chopsticks lying side by side, square at the top end and tapering round to the tips
      const one = (dy) => (x, y) => { if (x < -22 || x > 22) return null; const t = (x + 22) / 44, w = 1.3 - t * 0.7; if (Math.abs(y - dy - t * 0.6 * Math.sign(dy)) > w) return null;
        return { c: [0, 0, 0], rp: BAMB, t: 0.5 + 0.06 * Math.sin(x * 0.3 + off), h: 1.2 * cyl((y - dy - t * 0.6 * Math.sign(dy)) / w) + 0.3, sp: 0.2, sx: 16 }; };
      lay(g, -23, -4.5, 23, 4.5, [one(-1.6), one(1.6)]);
    }
  }

  global.TFChinaDecor = { items: ITEMS, strew, repeat: 'lychee', repeatN: [3, 5], rare: ['sticks'], prefer: {}, areaPer: 80000, block: '.display,.hero,.keys,.console' };
})(window);
