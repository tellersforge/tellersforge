/* Teller's Forge skin decor: "Farmhouse Kitchen". Things lying on the flour-sack cotton: a red apple, a wooden clothespin, a short ear of corn, a hen's feather, brown eggs (repeat) and, rarely, a pocket knife. Painted per pixel through TFDecor.layers. No lettering. */
(function (global) {
  'use strict';
  const ITEMS = { egg: { L: 6, T: 6 }, apple: { L: 8, T: 9 }, pin: { L: 12, T: 4 }, corn: { L: 13, T: 5 }, feather: { L: 12, T: 5 }, knife: { L: 13, T: 4 } };
  const SIZE = { egg: 1.8, apple: 1.6, pin: 1.5, corn: 1.5, feather: 1.5, knife: 1.5 };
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
    const SHELL = [[170, 120, 70], [200, 150, 96], [222, 180, 128], [238, 208, 166], [255, 240, 220]];
    const APPLE = [[100, 10, 10], [150, 24, 20], [190, 40, 30], [220, 90, 70], [255, 210, 200]];
    const STEM = [[40, 26, 12], [70, 46, 22], [100, 70, 36], [130, 100, 60], [180, 150, 110]];
    const LEAF = [[30, 60, 20], [50, 90, 30], [80, 120, 44], [120, 160, 80], [200, 230, 170]];
    const PINE = [[140, 100, 60], [180, 140, 90], [206, 170, 120], [228, 200, 156], [250, 236, 210]];
    const STEEL = [[80, 84, 90], [130, 134, 140], [176, 180, 186], [214, 218, 222], [250, 252, 255]];
    const CORN = [[170, 110, 10], [210, 150, 20], [236, 186, 50], [248, 214, 110], [255, 244, 200]];
    const HUSK = [[130, 120, 60], [170, 160, 90], [200, 190, 120], [224, 216, 160], [250, 246, 220]];
    const FEATH = [[100, 60, 30], [140, 86, 44], [176, 116, 64], [210, 160, 110], [245, 220, 190]];
    const BONE = [[90, 60, 40], [130, 90, 60], [160, 120, 84], [196, 160, 120], [235, 215, 190]];
    if (kind === 'egg') {
      // a brown hen's egg
      g.rotate(r() * Math.PI * 2);
      const eg = (x, y) => { const k = x < 0 ? 2.2 : 2.6; const dd = Math.hypot(x / k, y / 1.9); if (dd > 1) return null; return { c: [0, 0, 0], rp: SHELL, t: 0.5 + (hs(Math.floor(x * 4), Math.floor(y * 4)) > 0.92 ? -0.08 : 0), h: 1.2 * cyl(dd), sp: 0.5, sx: 20 }; };
      lay(g, -2.8, -2.1, 2.4, 2.1, [eg]);
    } else if (kind === 'apple') {
      // a red apple seen from the side with a short stem and one leaf
      const ap = (x, y) => { if (y < -2.6 && y > -4 && Math.abs(x + (y + 2.6) * 0.2) < 0.25) return { c: [0, 0, 0], rp: STEM, t: 0.5, h: 0.5, sp: 0.3, sx: 10 }; const lx = x - 1.3, ly = y + 3.3; if (Math.hypot(lx / 1.3, ly / 0.55) < 1 && lx > -1.2) return { c: [0, 0, 0], rp: LEAF, t: 0.5 + (Math.abs(ly) < 0.08 ? 0.15 : 0), h: 0.4, sp: 0.4, sx: 16 }; const dip = 0.5 * Math.exp(-x * x * 2); const dd = Math.hypot(x / 3, (y + 0.2 + (y < 0 ? dip : 0)) / 2.8); if (dd > 1) return null; return { c: [0, 0, 0], rp: APPLE, t: 0.45 + (x > 0.8 ? -0.06 : 0) + hs(Math.floor(x * 3), Math.floor(y * 6)) * 0.05, h: 1.4 * cyl(dd), sp: 0.85, sx: 30 }; };
      lay(g, -3.2, -4.2, 3.2, 3, [ap]);
    } else if (kind === 'pin') {
      // a wooden spring clothespin with a steel spring
      const cp = (x, y) => { if (Math.abs(x + 0.6) < 0.7 && Math.abs(y) < 1.3) return { c: [0, 0, 0], rp: STEEL, t: 0.6, h: 1, sp: 0.9, sx: 40 }; if (x > -5 && x < 5 && Math.abs(y) < 1.1 && Math.abs(y) > 0.12) return { c: [0, 0, 0], rp: PINE, t: 0.5 + (Math.abs(y) - 0.6) * 0.1, h: 0.6, sp: 0.2, sx: 10 }; return null; };
      lay(g, -5.2, -1.6, 5.2, 1.6, [cp]);
    } else if (kind === 'corn') {
      // a short ear of yellow corn with rows of kernels and a husk leaf
      const cn = (x, y) => { if (x < -3.2 && x > -5.6 && Math.abs(y) < 1.3 - (-3.2 - x) * 0.3) return { c: [0, 0, 0], rp: HUSK, t: 0.5 + (Math.abs(y) < 0.1 ? 0.1 : 0), h: 0.4, sp: 0.3, sx: 10 }; const w = 1.6 * Math.sqrt(Math.max(0, 1 - Math.pow(x / 4.4, 4))); if (x < -3.4 || x > 4.4 || Math.abs(y) > w) return null; const kx = ((x + 9) % 0.8) / 0.8 - 0.5, ky = ((y / w * 3 + 9) % 1) - 0.5; const kd = Math.hypot(kx, ky); return { c: [0, 0, 0], rp: CORN, t: 0.55 - kd * 0.3, h: 1.1 * cyl(y / w) + 0.2 * (0.5 - kd), sp: 0.7, sx: 24 }; };
      lay(g, -5.8, -1.8, 4.6, 1.8, [cn]);
    } else if (kind === 'feather') {
      // a brown hen's feather with a pale quill
      const ft = (x, y) => { if (x < -5 || x > 5) return null; const c = Math.sin((x + 5) / 10 * Math.PI) * 0.4; const yy = y - c; if (Math.abs(yy) < 0.12) return { c: [0, 0, 0], rp: BONE, t: 0.7, h: 0.5, sp: 0.5, sx: 20 }; if (x < -3.4) return null; const w = 1.5 * Math.sin((x + 3.4) / 8.4 * Math.PI * 0.95 + 0.1); if (Math.abs(yy) > w) return null; const barb = Math.sin((x - Math.abs(yy) * 1.2) * 9) * 0.5 + 0.5; return { c: [0, 0, 0], rp: FEATH, t: 0.4 + barb * 0.15 + (Math.abs(yy) > w * 0.7 ? 0.08 : 0), h: 0.2, sp: 0.2, sx: 10 }; };
      lay(g, -5.2, -2, 5.2, 2, [ft]);
    } else if (kind === 'knife') {
      // a folding pocket knife, open, with bone scales and a steel blade
      const kn = (x, y) => { if (x > -5.5 && x < 0 && Math.abs(y) < 0.9) return { c: [0, 0, 0], rp: x < -5 || x > -0.5 ? STEEL : BONE, t: 0.5 + hs(Math.floor(x * 3), Math.floor(y * 3)) * 0.06, h: 0.8 * cyl(y / 0.9), sp: 0.6, sx: 24 }; if (x >= 0 && x < 5.2 && y > -0.75 && y < 0.6 - (x > 3.2 ? (x - 3.2) * 0.65 : 0)) return { c: [0, 0, 0], rp: STEEL, t: 0.6 + (y < -0.4 ? 0.12 : 0), h: 0.4, sp: 0.95, sx: 50 }; return null; };
      lay(g, -5.7, -1.2, 5.4, 1.2, [kn]);
    }

  }

  global.TFFarmDecor = { items: ITEMS, strew, repeat: 'egg', repeatN: [3, 5], rare: ['knife'], prefer: {}, areaPer: 80000, block: '.display,.hero,.keys,.console' };
})(window);
