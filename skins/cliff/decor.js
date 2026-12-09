/* Teller's Forge skin decor: "Cliff Dwelling". Things lying on the buckskin: a turquoise pendant, a coil of yucca cord, a barred turkey feather, a black-on-white sherd, speckled beans (repeat) and, rarely, a bone awl. Painted per pixel through TFDecor.layers. No lettering. */
(function (global) {
  'use strict';
  const ITEMS = { bean: { L: 6, T: 4 }, pendant: { L: 8, T: 12 }, cord: { L: 16, T: 12 }, feather: { L: 22, T: 8 }, sherd: { L: 12, T: 12 }, awl: { L: 22, T: 6 } };
  const SIZE = { bean: 2, pendant: 1.6, cord: 1.6, feather: 1.5, sherd: 1.6, awl: 1.5 };
  for (const k in ITEMS) { ITEMS[k].L *= SIZE[k] || 1; ITEMS[k].T *= SIZE[k] || 1; }
  const lay = (...a) => global.TFDecor.layers(...a);
  const hs = (i, j) => { let q = Math.imul(i * 374761393 + j * 668265263 + 977, 1274126177); q ^= q >>> 13; q = Math.imul(q, 1103515245); return ((q ^ (q >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy); return (hs(i, j) * (1 - ux) + hs(i + 1, j) * ux) * (1 - uy) + (hs(i, j + 1) * (1 - ux) + hs(i + 1, j + 1) * ux) * uy; };
  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const cyl = (v) => Math.sqrt(Math.max(0, 1 - v * v));
  const segD = (x, y, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, t = clamp01(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)); return [Math.hypot(x - ax - dx * t, y - ay - dy * t), t]; };

  function strew(g, kind, r) { const s = SIZE[kind] || 1; g.save(); g.scale(s, s); paint(g, kind, r); g.restore(); }

  function paint(g, kind, r) {
    const off = r() * 300;
    const BEAN = [[90, 40, 30], [140, 70, 50], [180, 110, 80], [220, 170, 140], [250, 236, 224]];
    const TURQ = [[20, 90, 90], [40, 130, 126], [80, 176, 160], [140, 210, 196], [220, 250, 240]];
    const YUCCA = [[120, 110, 70], [160, 150, 104], [196, 186, 140], [220, 212, 176], [246, 242, 220]];
    const FEATH = [[40, 30, 20], [80, 60, 40], [130, 100, 70], [180, 150, 116], [236, 220, 196]];
    const POT = [[30, 28, 26], [60, 56, 52], [220, 214, 200], [236, 232, 222], [250, 248, 244]];
    const BONE = [[150, 136, 110], [190, 178, 150], [220, 210, 186], [238, 232, 214], [252, 250, 244]];
    if (kind === 'bean') {
      // a speckled bean: a kidney-shaped seed, red-brown blotched on cream
      g.rotate(r() * Math.PI * 2);
      const bn = (x, y) => { const yy = y + 0.25 * Math.cos(x * 0.9), dd = Math.hypot(x / 2.6, yy / 1.6); if (dd > 1) return null; const sp = hs(Math.floor(x * 1.6 + off), Math.floor(y * 1.6)) > 0.5; return { c: [0, 0, 0], rp: BEAN, t: sp ? 0.35 : 0.72, h: 1 * cyl(dd), sp: 0.5, sx: 20 }; };
      lay(g, -2.8, -2, 2.8, 2, [bn]);
    } else if (kind === 'pendant') {
      // a polished turquoise pendant on a short loop of cord
      const pd = (x, y) => { const dd = Math.hypot(x / 2.6, (y - 1) / 3.2); if (dd < 1) return { c: [0, 0, 0], rp: TURQ, t: 0.5 + (Math.hypot(x + 0.8, y) < 0.7 ? 0.35 : 0) + (hs(Math.floor(x * 2), Math.floor(y * 2)) > 0.9 ? -0.2 : 0), h: 1.4 * cyl(dd), sp: 0.7, sx: 30 }; if (Math.hypot(x, y + 2.2) < 0.5) return { c: [0, 0, 0], rp: TURQ, t: 0.1, h: 0.1, sp: 0, sx: 10 }; const [cd] = segD(x, y, 0, -2.2, 3, -6); const [cd2] = segD(x, y, 0, -2.2, -2.6, -6.2); if (cd < 0.3 || cd2 < 0.3) return { c: [0, 0, 0], rp: YUCCA, t: 0.4, h: 0.5, sp: 0.1, sx: 10 }; return null; };
      lay(g, -3.2, -6.6, 3.4, 4.4, [pd]);
    } else if (kind === 'cord') {
      // a small coil of twisted yucca-fibre cord, one loose end
      const cd = (x, y) => { const rr = Math.hypot(x, y), a = Math.atan2(y, x), turn = (rr - 0.8 - (a + Math.PI) / (2 * Math.PI) * 1.1) / 1.1, f = turn - Math.round(turn); if (rr < 4.6 && rr > 0.6 && Math.abs(f) < 0.36) return { c: [0, 0, 0], rp: YUCCA, t: 0.5 + Math.sin(a * 10 + rr * 3) * 0.08, h: 0.8 * cyl(f / 0.36), sp: 0.1, sx: 10 }; const [d] = segD(x, y, 4.2, 0, 8, 2.6); if (d < 0.4) return { c: [0, 0, 0], rp: YUCCA, t: 0.5, h: 0.6, sp: 0.1, sx: 10 }; return null; };
      lay(g, -5, -5, 8.6, 5, [cd]);
    } else if (kind === 'feather') {
      // a barred brown turkey feather with a pale tip
      const ft = (x, y) => { const t = (x + 9) / 18; if (t < 0 || t > 1) return null; const yy = y - t * t * 0.8, w = 2.2 * Math.sin(Math.PI * Math.pow(t, 0.6)); if (Math.abs(yy) < 0.18) return { c: [0, 0, 0], rp: BONE, t: 0.5, h: 0.5, sp: 0.2, sx: 16 }; if (Math.abs(yy) > w) return null; const bar = Math.sin((x - Math.abs(yy) * 1.4) * 1.6) > 0.3 ? 0.2 : 0.55; return { c: [0, 0, 0], rp: FEATH, t: t > 0.9 ? 0.8 : bar, h: 0.4, sp: 0.1, sx: 10 }; };
      lay(g, -9.5, -2.6, 9.5, 3.2, [ft]);
    } else if (kind === 'sherd') {
      // a sherd of black-on-white pottery: white slip with black hatched lines, the grey clay at the broken edge
      g.rotate(r() * Math.PI * 2);
      const sh = (x, y) => { const a = Math.atan2(y, x), rr = Math.hypot(x, y), R = 4.6 + Math.sin(a * 3 + 2) * 0.8 + Math.sin(a * 5) * 0.4; if (rr > R) return null; if (R - rr < 0.5) return { c: [0, 0, 0], rp: POT, t: 0.25, h: 0.5, sp: 0.1, sx: 10 }; const ln = Math.abs(((x + y) % 1.6 + 1.6) % 1.6 - 0.8) < 0.22 && y < 0.5 || Math.abs(y - 0.8) < 0.3; return { c: [0, 0, 0], rp: POT, t: ln ? 0.05 : 0.65, h: 0.6, sp: 0.3, sx: 16 }; };
      lay(g, -6, -6, 6, 6, [sh]);
    } else if (kind === 'awl') {
      // a bone awl: a split deer bone ground to a long sharp point, the knuckle end left on
      const aw = (x, y) => { const kn = Math.hypot((x + 7) / 1.8, y / 1.6); if (kn < 1) return { c: [0, 0, 0], rp: BONE, t: 0.5, h: 1.2 * cyl(kn), sp: 0.3, sx: 16 }; if (x > -7 && x < 9) { const w = 0.8 * (1 - (x + 7) / 16) + 0.08; if (Math.abs(y) < w) return { c: [0, 0, 0], rp: BONE, t: 0.55, h: 0.8 * cyl(y / w), sp: 0.4, sx: 20 }; } return null; };
      lay(g, -9, -2, 9.5, 2, [aw]);
    }

  }

  global.TFCliffDecor = { items: ITEMS, strew, repeat: 'bean', repeatN: [3, 5], rare: ['awl'], prefer: {}, areaPer: 80000, block: '.display,.hero,.keys,.console' };
})(window);
