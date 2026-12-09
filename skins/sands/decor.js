/* Teller's Forge skin decor: "Ochre Cliff Camp". Small things lying on the hide pages: a wild desert melon, a
 * porcupine quill, a dried locust, an ostrich plume, a bottle gourd, ostrich-eggshell beads (the repeated item, 3-5)
 * and, rarely, a stone arrow point. Painted per pixel through TFDecor.layers. No lettering.
 */
(function (global) {
  'use strict';
  const ITEMS = { melon: { L: 14, T: 14 }, quill: { L: 34, T: 4 }, locust: { L: 20, T: 10 }, plume: { L: 30, T: 12 }, gourd: { L: 18, T: 12 }, bead: { L: 5, T: 5 }, point: { L: 10, T: 14 } };
  const SIZE = { melon: 1.6, quill: 1.5, locust: 1.6, plume: 1.6, gourd: 1.5, bead: 2, point: 1.6 };
  for (const k in ITEMS) { ITEMS[k].L *= SIZE[k] || 1; ITEMS[k].T *= SIZE[k] || 1; }
  const lay = (...a) => global.TFDecor.layers(...a);
  const hs = (i, j) => { let q = Math.imul(i * 374761393 + j * 668265263 + 977, 1274126177); q ^= q >>> 13; q = Math.imul(q, 1103515245); return ((q ^ (q >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy); return (hs(i, j) * (1 - ux) + hs(i + 1, j) * ux) * (1 - uy) + (hs(i, j + 1) * (1 - ux) + hs(i + 1, j + 1) * ux) * uy; };
  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const cyl = (v) => Math.sqrt(Math.max(0, 1 - v * v));
  const segD = (x, y, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, t = clamp01(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)); return [Math.hypot(x - ax - dx * t, y - ay - dy * t), t]; };
  const MEL = [[40, 70, 30], [70, 110, 50], [120, 150, 80], [180, 196, 130], [230, 236, 200]];
  const QW = [[150, 140, 120], [200, 192, 176], [228, 222, 210], [242, 238, 230], [252, 250, 246]];
  const LOC = [[70, 60, 30], [120, 104, 56], [164, 146, 86], [200, 184, 126], [236, 226, 186]];
  const PL = [[160, 150, 140], [200, 194, 186], [226, 222, 216], [240, 238, 234], [252, 252, 250]];
  const GRD = [[100, 66, 30], [150, 104, 54], [192, 146, 86], [220, 186, 130], [244, 224, 186]];
  const BEAD = [[150, 134, 104], [196, 182, 150], [226, 214, 188], [240, 232, 214], [252, 248, 240]];
  const CHERT = [[90, 60, 40], [136, 96, 66], [176, 136, 100], [210, 180, 146], [240, 222, 200]];

  function strew(g, kind, r) { const s = SIZE[kind] || 1; g.save(); g.scale(s, s); paint(g, kind, r); g.restore(); }

  function paint(g, kind, r) {
    const off = r() * 300;
    if (kind === 'melon') {
      // a small wild desert melon: round, pale green mottled with darker green stripes from pole to pole
      const ml = (x, y) => { const dd = Math.hypot(x, y) / 6; if (dd > 1) return null; const a = Math.atan2(y, x * 0.6), str = Math.sin(a * 8 + vn(x * 0.5 + off, y * 0.5) * 3) > 0.3 ? -0.22 : 0;
        return { c: [0, 0, 0], rp: MEL, t: 0.62 + str, h: 3 * cyl(dd), sp: 0.3, sx: 18 }; };
      lay(g, -6.5, -6.5, 6.5, 6.5, [ml]);
    } else if (kind === 'quill') {
      // a porcupine quill: a long, stiff spine banded black and white, sharp at both ends
      const qu = (x, y) => { const t = (x + 17) / 34; if (t < 0 || t > 1) return null; const w = 1.1 * Math.pow(Math.sin(Math.PI * t), 0.5); if (Math.abs(y) > w) return null; const band = Math.floor(t * 9) & 1;
        return { c: band ? [26, 22, 20] : [0, 0, 0], rp: band ? undefined : QW, t: 0.55, h: 0.9 * cyl(y / w), sp: 0.5, sx: 24, m: band ? 'matte' : undefined }; };
      lay(g, -17.5, -1.5, 17.5, 1.5, [qu]);
    } else if (kind === 'locust') {
      // a dried locust: a long tan body with folded wings along its back, big hind legs angled up, short antennae
      const body = (x, y) => { const dd = Math.hypot((x + 1) / 8, y / 1.8); return dd < 1 ? { c: [0, 0, 0], rp: LOC, t: 0.45, h: 1.4 * cyl(dd), sp: 0.2, sx: 12 } : null; };
      const wing = (x, y) => { const dd = Math.hypot((x + 3) / 7, (y + 0.4) / 1.5); return dd < 1 && x < 3 ? { c: [0, 0, 0], rp: LOC, t: 0.62 + (Math.floor(x * 1.2) & 1) * 0.05, h: 1.8, sp: 0.3, sx: 16 } : null; };
      const head = (x, y) => Math.hypot((x - 7) / 2, y / 1.9) < 1 ? { c: [0, 0, 0], rp: LOC, t: 0.4, h: 1.6, sp: 0.3, sx: 16 } : null;
      const legs = (x, y) => { for (const [ax, ay, bx, by, w] of [[0, 1.2, -5, -3.4, 0.7], [-5, -3.4, -9, 2.6, 0.45], [3, 1.4, 4.5, 4, 0.3], [5, 1.4, 7, 4, 0.3], [8.5, -0.8, 11, -3.5, 0.15], [8.5, 0.2, 11.5, -1.4, 0.15]]) { const [dd] = segD(x, y, ax, ay, bx, by); if (dd < w) return { c: [0, 0, 0], rp: LOC, t: 0.38, h: 1, sp: 0.2, sx: 12 }; } return null; };
      lay(g, -10, -5, 12, 5, [legs, body, wing, head]);
    } else if (kind === 'plume') {
      // an ostrich plume: a soft, drooping white feather with long loose barbs that do not lock together
      const sh = (x, y) => { const cy = (x / 14) ** 2 * 3; return (x > -14 && x < 14 && Math.abs(y - cy) < 0.3) ? { c: [0, 0, 0], rp: PL, t: 0.5, h: 0.8, sp: 0.1, sx: 10 } : null; };
      const barbs = (x, y) => { const t = (x + 14) / 28; if (t < 0 || t > 1) return null; const cy = (x / 14) ** 2 * 3, yy = y - cy, w = 4.6 * Math.sin(Math.PI * Math.pow(t, 0.8)); if (Math.abs(yy) > w) return null;
        const strand = Math.sin((x * 1.2 - Math.abs(yy) * 0.9 + vn(x * 0.4 + off, yy * 0.4) * 4) * 3), fray = Math.abs(yy) / w; if (strand < 0.1 + fray * 0.7) return null; return { c: [0, 0, 0], rp: PL, t: 0.55 - fray * 0.1, h: 0.5, sp: 0.05, sx: 8 }; };
      lay(g, -15, -6, 15, 8, [barbs, sh]);
    } else if (kind === 'gourd') {
      // a dried bottle gourd: a small bulb and a larger round base, golden brown, with a stopper of grass in the neck
      const gd = (x, y) => { const b1 = Math.hypot((x + 3) / 5.4, y / 5.2), b2 = Math.hypot((x - 4.5) / 3, y / 3); const dd = Math.min(b1, b2); if (dd > 1) return null; return { c: [0, 0, 0], rp: GRD, t: 0.58 + (vn(x * 0.8 + off, y * 0.8) - 0.5) * 0.1, h: 2.6 * cyl(dd), sp: 0.12, sx: 10 }; };
      const stop = (x, y) => (x > 7.2 && x < 9.4 && Math.abs(y) < 1.1) ? { c: [0, 0, 0], rp: LOC, t: 0.55 + (Math.floor(y * 3) & 1) * 0.08, h: 1.2, sp: 0.1, sx: 10 } : null;
      lay(g, -8.5, -5.5, 9.5, 5.5, [gd, stop]);
    } else if (kind === 'bead') {
      // a flat disc bead ground from ostrich eggshell, cream, with a drilled hole in the middle
      const bd = (x, y) => { const rr = Math.hypot(x, y); if (rr > 2.2) return null; if (rr < 0.55) return { c: [60, 46, 30], h: -0.2, m: 'matte' }; return { c: [0, 0, 0], rp: BEAD, t: 0.58, h: 0.7 + 0.3 * cyl(rr / 2.3), sp: 0.3, sx: 18 }; };
      lay(g, -2.5, -2.5, 2.5, 2.5, [bd]);
    } else if (kind === 'point') {
      // a small stone arrow point: a chert triangle with a short tang, its faces rippled with tiny flake scars
      const pt = (x, y) => { const t = (y + 6.5) / 13; if (t < 0 || t > 1) return null; const w = 3.4 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.62)), 0.9); if (Math.abs(x) > w) return null;
        const scar = (vn(x * 1.1 + off, y * 1.1) - 0.5) * 0.12; return { c: [0, 0, 0], rp: CHERT, t: 0.5 + scar, h: 1.4 * cyl(x / Math.max(0.5, w)) + scar, sp: 0.3, sx: 18 }; };
      lay(g, -4, -7, 4, 7, [pt]);
    }
  }

  global.TFSandsDecor = { items: ITEMS, strew, repeat: 'bead', repeatN: [3, 5], rare: ['point'], prefer: {}, areaPer: 80000, block: '.display,.hero,.keys,.console' };
})(window);
