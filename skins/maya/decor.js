/* Teller's Forge skin decor: "Jungle Palace". Things lying on the bark paper: a small ear of maize, a dried chili, a quetzal tail feather, a spiny oyster shell, cacao beans (repeat) and, rarely, an obsidian blade. Painted per pixel through TFDecor.layers. No lettering. */
(function (global) {
  'use strict';
  const ITEMS = { cacao: { L: 8, T: 6 }, maize: { L: 24, T: 12 }, chili: { L: 16, T: 6 }, quetzal: { L: 34, T: 8 }, spondylus: { L: 12, T: 12 }, obsidian: { L: 22, T: 4 } };
  const SIZE = { cacao: 2, maize: 1.5, chili: 1.6, quetzal: 1.4, spondylus: 1.6, obsidian: 1.5 };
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
    const CACAO = [[50, 24, 16], [86, 44, 28], [120, 66, 42], [156, 96, 66], [210, 160, 130]];
    const MAIZE = [[150, 110, 20], [200, 156, 40], [232, 196, 80], [246, 224, 140], [255, 248, 210]];
    const HUSK = [[140, 126, 90], [176, 162, 120], [206, 194, 150], [226, 218, 182], [248, 244, 226]];
    const CHILI = [[100, 10, 6], [150, 20, 12], [196, 36, 20], [226, 90, 60], [250, 190, 170]];
    const LEAF = [[30, 50, 30], [50, 76, 46], [76, 104, 70], [120, 144, 110], [190, 206, 180]];
    const QUET = [[10, 50, 40], [16, 90, 66], [30, 136, 96], [80, 190, 140], [200, 250, 220]];
    const SPON = [[110, 30, 20], [160, 52, 34], [200, 84, 56], [228, 140, 110], [250, 210, 190]];
    const OBS = [[6, 6, 8], [16, 16, 20], [30, 30, 36], [70, 70, 80], [200, 200, 210]];
    if (kind === 'cacao') {
      // a cacao bean: a flat brown almond-shaped seed with a faint line along it
      g.rotate(r() * Math.PI * 2);
      const cb = (x, y) => { const dd = Math.hypot(x / 3, y / 1.8); if (dd > 1) return null; return { c: [0, 0, 0], rp: CACAO, t: 0.45 + (Math.abs(y) < 0.18 ? -0.1 : 0), h: 1 * cyl(dd), sp: 0.3, sx: 16 }; };
      lay(g, -3.2, -2, 3.2, 2, [cb]);
    } else if (kind === 'maize') {
      // a small ear of maize: rows of plump yellow kernels, the husk peeled back at the stem
      const ear = (x, y) => { if (x < -7 || x > 7) return null; const w = 2.6 * Math.sqrt(Math.max(0, 1 - Math.pow((x - 0) / 7.4, 6))) * (1 - Math.max(0, x - 3) * 0.08); if (Math.abs(y) > w) return null; const kx = ((x * 1.2) % 1 + 1) % 1 - 0.5, ky = ((y * 1.2 + 0.5) % 1 + 1) % 1 - 0.5, kd = Math.hypot(kx, ky); return { c: [0, 0, 0], rp: MAIZE, t: 0.55 - kd * 0.35, h: 1.4 * cyl(y / w) + (0.5 - kd) * 0.3, sp: 0.5, sx: 22 }; };
      const hk = (x, y) => { for (const s of [-1, 1]) { const xx = x + 7, yy = y - s * (1.4 + xx * -0.35); if (xx < 0 && xx > -6 && Math.abs(yy) < 1.3 * (1 + xx / 6)) return { c: [0, 0, 0], rp: HUSK, t: 0.5 + Math.sin(yy * 5) * 0.06, h: 0.5, sp: 0.1, sx: 10 }; } return null; };
      lay(g, -13.5, -4.6, 7.5, 4.6, [hk, ear]);
    } else if (kind === 'chili') {
      // a dried red chili: a curved, glossy, tapering pod with a green cap
      const ch = (x, y) => { const t = (x + 6) / 12; if (t < 0 || t > 1) return null; const cy = Math.sin(t * Math.PI * 0.9) * 1.6 - 0.6, w = 1.3 * (1 - t * 0.85) + 0.1, yy = y - cy; if (Math.abs(yy) > w) return null; return { c: [0, 0, 0], rp: t < 0.1 ? LEAF : CHILI, t: 0.5 + Math.sin(x * 3) * 0.04, h: 1.1 * cyl(yy / w), sp: 0.7, sx: 30 }; };
      lay(g, -6.5, -2.4, 6.5, 2.4, [ch]);
    } else if (kind === 'quetzal') {
      // a long tail feather of the quetzal: iridescent green with a pale shaft, the tip slightly curled
      const qf = (x, y) => { const t = (x + 14) / 28; if (t < 0 || t > 1) return null; const cy = Math.pow(t, 3) * 2, yy = y - cy, w = 1.8 * Math.sin(Math.PI * Math.min(1, t * 1.05)) + 0.05; if (Math.abs(yy) < 0.2 && t < 0.98) return { c: [0, 0, 0], rp: HUSK, t: 0.55, h: 0.6, sp: 0.3, sx: 20 }; if (Math.abs(yy) > w) return null; const barb = Math.sin((x - Math.abs(yy) * 2) * 3) * 0.05; return { c: [0, 0, 0], rp: QUET, t: 0.5 + barb + (yy < 0 ? 0.08 : -0.04), h: 0.4, sp: 0.6, sx: 26 }; };
      lay(g, -14.5, -2.4, 14.5, 4.4, [qf]);
    } else if (kind === 'spondylus') {
      // a spiny oyster shell: a round red-orange valve with radiating ribs and short spines round the rim
      const sp = (x, y) => { const a = Math.atan2(y, x), rr = Math.hypot(x, y), R = 4.2 + (Math.sin(a * 14) > 0.6 ? 0.7 : 0); if (rr > R) return null; const rib = Math.sin(a * 14) * 0.08; return { c: [0, 0, 0], rp: SPON, t: 0.5 + rib + (rr > 4.2 ? 0.1 : 0), h: 1.3 * cyl(Math.min(1, rr / 4.6)) + rib, sp: 0.3, sx: 16 }; };
      lay(g, -5, -5, 5, 5, [sp]);
    } else if (kind === 'obsidian') {
      // a long obsidian prismatic blade: black volcanic glass, a ridge down the middle, glassy sheen
      const ob = (x, y) => { if (x < -9 || x > 9) return null; const w = 1.1 * Math.sin(Math.PI * (x + 9) / 18) + 0.2; if (Math.abs(y) > w) return null; return { c: [0, 0, 0], rp: OBS, t: Math.abs(y) < 0.15 ? 0.7 : (y < 0 ? 0.5 : 0.3), h: 0.7 * (1 - Math.abs(y) / w), sp: 1, sx: 50 }; };
      lay(g, -9.5, -1.6, 9.5, 1.6, [ob]);
    }

  }

  global.TFMayaDecor = { items: ITEMS, strew, repeat: 'cacao', repeatN: [3, 5], rare: ['obsidian'], prefer: {}, areaPer: 80000, block: '.display,.hero,.keys,.console' };
})(window);
