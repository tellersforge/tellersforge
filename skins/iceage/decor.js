/* Teller's Forge skin decor: "Mammoth Camp". Small things lying on the birch-bark pages: a flint blade, a lump of
 * red ochre, a reindeer antler tine, a crowberry sprig, a ptarmigan feather, pierced fox teeth (the repeated item,
 * 3-5) and, rarely, a bone needle. Painted per pixel through TFDecor.layers (light top left, contact and layer
 * shadows). No lettering, no figurines.
 */
(function (global) {
  'use strict';
  const ITEMS = { flint: { L: 26, T: 10 }, ochre: { L: 14, T: 12 }, tine: { L: 34, T: 12 }, berries: { L: 22, T: 16 }, feather: { L: 30, T: 10 }, tooth: { L: 8, T: 5 }, needle: { L: 30, T: 5 } };
  const SIZE = { flint: 1.5, ochre: 1.6, tine: 1.45, berries: 1.5, feather: 1.7, tooth: 1.9, needle: 1.4 };
  for (const k in ITEMS) { ITEMS[k].L *= SIZE[k] || 1; ITEMS[k].T *= SIZE[k] || 1; }
  const lay = (...a) => global.TFDecor.layers(...a);
  const hs = (i, j) => { let q = Math.imul(i * 374761393 + j * 668265263 + 977, 1274126177); q ^= q >>> 13; q = Math.imul(q, 1103515245); return ((q ^ (q >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy); return (hs(i, j) * (1 - ux) + hs(i + 1, j) * ux) * (1 - uy) + (hs(i, j + 1) * (1 - ux) + hs(i + 1, j + 1) * ux) * uy; };
  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const cyl = (v) => Math.sqrt(Math.max(0, 1 - v * v));
  const segD = (x, y, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, t = clamp01(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)); return [Math.hypot(x - ax - dx * t, y - ay - dy * t), t]; };
  const FLINT = [[40, 40, 44], [70, 70, 76], [104, 102, 108], [150, 146, 150], [214, 210, 214]];
  const OCHRE = [[90, 30, 16], [130, 50, 26], [166, 72, 38], [196, 104, 62], [226, 160, 120]];
  const ANT = [[100, 84, 64], [140, 122, 96], [176, 160, 132], [206, 194, 170], [236, 230, 214]];
  const BERRY = [[10, 10, 16], [24, 24, 34], [44, 44, 60], [90, 92, 116], [200, 204, 224]];
  const LEAF = [[30, 50, 26], [50, 80, 40], [74, 108, 56], [110, 140, 84], [170, 196, 140]];
  const FEA = [[150, 150, 150], [196, 196, 194], [224, 224, 222], [240, 240, 238], [252, 252, 250]];
  const TOOTH = [[130, 112, 84], [176, 160, 130], [214, 202, 178], [232, 224, 206], [250, 246, 236]];

  function strew(g, kind, r) { const s = SIZE[kind] || 1; g.save(); g.scale(s, s); paint(g, kind, r); g.restore(); }

  function paint(g, kind, r) {
    const off = r() * 300;
    if (kind === 'flint') {
      // a long flint blade struck from a core: a slim, slightly curved leaf of grey-black flint, ridged down the back,
      // the edges thin and a little translucent, rippled with small flake scars
      const bl = (x, y) => { const t = (x + 12) / 24; if (t < 0 || t > 1) return null; const w = 3.2 * Math.sin(Math.PI * Math.pow(t, 0.8)) + 0.3, yy = y - Math.sin(t * Math.PI) * 1.2; if (Math.abs(yy) > w) return null;
        const q = Math.abs(yy) / w, scar = Math.sin(Math.hypot(x - 14 * Math.sign(yy || 1) * 0, yy) * 0 + (x * 0.9 + Math.abs(yy) * 1.6) * 1.8 + off) * 0.05; return { c: [0, 0, 0], rp: FLINT, t: 0.42 + scar + (q > 0.85 ? 0.12 : 0) - (yy < -0.2 && yy > -0.8 ? 0.0 : 0), h: 1.6 * (1 - q) + scar, sp: 0.5, sx: 30 }; };
      lay(g, -13, -4.5, 13, 5, [bl]);
    } else if (kind === 'ochre') {
      // a lump of red ochre: soft earthy rock, rounded, with one flat facet rubbed smooth and bright where it was ground
      const oc = (x, y) => { const a = Math.atan2(y, x), R = 5.6 * (1 + 0.12 * Math.sin(a * 3 + off) + 0.06 * Math.sin(a * 5 + 1)), dd = Math.hypot(x, y * 1.15) / R; if (dd > 1) return null;
        const facet = x > 1.6 + y * 0.3, gr = hs(Math.floor(x * 3 + off), Math.floor(y * 3)) * 0.08; return { c: [0, 0, 0], rp: OCHRE, t: (facet ? 0.62 : 0.45) + gr, h: facet ? 1.8 : 2.4 * cyl(dd) + gr, sp: 0.04, sx: 6 }; };
      lay(g, -7, -6, 7, 6, [oc]);
    } else if (kind === 'tine') {
      // a shed reindeer antler tine: a curved, tapering pale tan point with the rough pearled surface near its base
      const tn = (x, y) => { const t = (x + 16) / 32; if (t < 0 || t > 1) return null; const cy = Math.pow(t, 2) * -5 + 1.5, w = 2.6 * (1 - t * 0.85), yy = y - cy; if (Math.abs(yy) > w) return null;
        const pearl = t < 0.45 ? (hs(Math.floor(x * 2), Math.floor(y * 2)) - 0.5) * 0.18 : 0; return { c: [0, 0, 0], rp: ANT, t: 0.5 + pearl + t * 0.1, h: 2 * cyl(yy / w) + pearl, sp: t > 0.5 ? 0.25 : 0.05, sx: 14 }; };
      lay(g, -17, -5, 17, 5, [tn]);
    } else if (kind === 'berries') {
      // a sprig of crowberry: a short woody stem crowded with needle-like leaves and a few glossy black berries
      const stem = (x, y) => { const [dd] = segD(x, y, -10, 3, 10, -2); return dd < 0.5 ? { c: [0, 0, 0], rp: [[50, 34, 24], [76, 54, 38], [100, 74, 54], [130, 100, 76], [180, 150, 120]], t: 0.45, h: 0.8, sp: 0.1, sx: 10 } : null; };
      const leaves = (x, y) => { for (let k = 0; k < 14; k++) { const t = k / 13, bx = -10 + 20 * t, by = 3 - 5 * t, s = k & 1 ? 1 : -1, ex = bx + 1.2, ey = by + s * 2.6; const [dd, tt] = segD(x, y, bx, by, ex, ey); if (dd < 0.55 * (1 - tt * 0.6)) return { c: [0, 0, 0], rp: LEAF, t: 0.45 + (k % 3) * 0.04, h: 0.9, sp: 0.15, sx: 12 }; } return null; };
      const berry = (x, y) => { for (const [bx, by] of [[-4, 4.6], [1, 3.4], [-1, -2.6], [5, 2.4]]) { const dd = Math.hypot(x - bx, y - by) / 2.1; if (dd < 1) return { c: [0, 0, 0], rp: BERRY, t: 0.42, h: 2 * cyl(dd), sp: 0.9, sx: 40 }; } return null; };
      lay(g, -11.5, -6, 11.5, 7.5, [stem, leaves, berry]);
    } else if (kind === 'feather') {
      // a white ptarmigan wing feather: a pale shaft, soft vanes, a dark-grey patch near the tip
      const sh = (x, y) => (x > -14 && x < 14 && Math.abs(y - x * 0.04) < 0.35) ? { c: [0, 0, 0], rp: FEA, t: 0.62, h: 1, sp: 0.2, sx: 14 } : null;
      const vane = (x, y) => { const t = (x + 10) / 24; if (t < 0 || t > 1) return null; const yy = y - x * 0.04, w = (yy < 0 ? 3.4 : 2.2) * Math.sin(Math.PI * Math.pow(t, 0.7)); if (Math.abs(yy) > w) return null;
        const barb = Math.sin((x - Math.abs(yy) * 1.8) * 4.5) * 0.04, tip = t > 0.82 && yy < 0 ? 0.3 : 0; return { c: [0, 0, 0], rp: FEA, t: 0.55 + barb - tip, h: 0.6 * cyl(yy / w) + barb, sp: 0.05, sx: 8 }; };
      lay(g, -15, -4.5, 15, 3.5, [vane, sh]);
    } else if (kind === 'tooth') {
      // a fox canine bored through at the root for stringing: a small curved ivory-white tooth with a dark hole
      g.rotate(r() * Math.PI * 2);
      const th = (x, y) => { const t = (x + 4) / 8; if (t < 0 || t > 1) return null; const w = 1.6 * (1 - t * 0.85), yy = y - t * t * 1.2; if (Math.abs(yy) > w) return null;
        if (Math.hypot(x + 2.6, yy) < 0.55) return { c: [40, 30, 20], h: -0.2, m: 'matte' }; return { c: [0, 0, 0], rp: TOOTH, t: 0.55 - (t < 0.35 ? 0.08 : 0), h: 1.2 * cyl(yy / w), sp: 0.5, sx: 24 }; };
      lay(g, -4.5, -2.5, 4.5, 3, [th]);
    } else if (kind === 'needle') {
      // a bone needle: a long slim polished splinter of bone, pointed at one end, with a tiny eye at the other
      const nd = (x, y) => { const t = (x + 14) / 28; if (t < 0 || t > 1) return null; const w = 0.75 * (t > 0.7 ? (1 - t) / 0.3 : 1) + 0.05; if (Math.abs(y) > w) return null;
        if (Math.hypot((x + 12.6) / 0.6, y / 0.3) < 1) return null; return { c: [0, 0, 0], rp: TOOTH, t: 0.5, h: 0.8 * cyl(y / w), sp: 0.4, sx: 20 }; };
      lay(g, -14.5, -1.5, 14.5, 1.5, [nd]);
    }
  }

  global.TFIceDecor = { items: ITEMS, strew, repeat: 'tooth', repeatN: [3, 5], rare: ['needle'], prefer: {}, areaPer: 80000, block: '.display,.hero,.keys,.console' };
})(window);
