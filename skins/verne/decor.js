/* Deep Sea Salon page decor (TFVerneDecor): specimens and small things a naturalist aboard a submarine boat leaves
 * on the logbook: a dried starfish, a branch of red coral, a fossil ammonite, a nautilus shell cut in half to show its
 * chambers, a corked glass specimen vial, small cowrie shells (the repeated item, 3-5) and, rarely, a diver's knife.
 * Painted per pixel through TFDecor.layers (light top left, contact and layer shadows). No lettering.
 */
(function (global) {
  'use strict';
  const ITEMS = { star: { L: 22, T: 22 }, coral: { L: 26, T: 20 }, ammonite: { L: 20, T: 20 }, nautilus: { L: 24, T: 20 }, vial: { L: 28, T: 10 }, cowrie: { L: 10, T: 7 }, knife: { L: 44, T: 12 } };
  const SIZE = { star: 1.5, coral: 1.5, ammonite: 1.5, nautilus: 1.5, vial: 1.45, cowrie: 1.6, knife: 1.45 };
  for (const k in ITEMS) { ITEMS[k].L *= SIZE[k] || 1; ITEMS[k].T *= SIZE[k] || 1; }
  const lay = (...a) => global.TFDecor.layers(...a);
  const hs = (i, j) => { let q = Math.imul(i * 374761393 + j * 668265263 + 977, 1274126177); q ^= q >>> 13; q = Math.imul(q, 1103515245); return ((q ^ (q >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy); return (hs(i, j) * (1 - ux) + hs(i + 1, j) * ux) * (1 - uy) + (hs(i, j + 1) * (1 - ux) + hs(i + 1, j + 1) * ux) * uy; };
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const cyl = (v) => Math.sqrt(Math.max(0, 1 - v * v));
  const segD = (x, y, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, t = clamp01(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)); return [Math.hypot(x - ax - dx * t, y - ay - dy * t), t]; };
  const STAR = [[90, 40, 20], [150, 76, 36], [198, 116, 58], [226, 160, 100], [246, 214, 170]];
  const CORAL = [[96, 16, 14], [150, 30, 26], [196, 52, 40], [226, 100, 80], [250, 190, 170]];
  const STONE = [[70, 62, 52], [106, 96, 82], [146, 134, 116], [184, 172, 152], [226, 218, 200]];
  const SHELL = [[110, 60, 36], [170, 110, 70], [214, 170, 130], [236, 214, 186], [252, 246, 236]];
  const PEARL = [[120, 116, 120], [176, 172, 176], [214, 210, 212], [236, 234, 232], [255, 255, 252]];
  const CORK = [[90, 60, 34], [132, 94, 58], [170, 130, 88], [200, 166, 122], [232, 206, 170]];
  const STEEL = [190, 194, 200];

  function strew(g, kind, r) { const s = SIZE[kind] || 1; g.save(); g.scale(s, s); paint(g, kind, r); g.restore(); }

  function paint(g, kind, r) {
    const off = r() * 300;
    if (kind === 'star') {
      // a dried starfish: five tapering arms, each a little bent, a rough skin of small bumps, paler at the tips
      g.rotate(r() * Math.PI * 2);
      const bend = [0, 1, 2, 3, 4].map(k => (hs(k, 9) - 0.5) * 0.25);
      const star = (x, y) => { const d = Math.hypot(x, y), a = Math.atan2(y, x); let best = 9, k0 = 0;
        for (let k = 0; k < 5; k++) { let da = a - (k * Math.PI * 2 / 5 + bend[k] * d / 9); da = Math.atan2(Math.sin(da), Math.cos(da)); if (Math.abs(da) < Math.abs(best)) { best = da; k0 = k; } }
        const w = 3.2 * Math.max(0, 1 - d / 10.5) + 0.4, lat = Math.abs(Math.sin(best)) * d; if (lat > w || d > 10.6) return null;
        const bump = hs(Math.floor(x * 1.6 + off), Math.floor(y * 1.6)) > 0.7 ? 0.25 : 0;
        return { c: [0, 0, 0], rp: STAR, t: 0.45 + d * 0.012 + bump * 0.2 + 0.05 * (vn(x + off, y) - 0.5), h: 1.8 * cyl(lat / w) * (1 - d / 14) + bump + 0.4, sp: 0.05, sx: 8, _: k0 }; };
      lay(g, -11.5, -11.5, 11.5, 11.5, [star]);
    } else if (kind === 'coral') {
      // a small branch of red precious coral: a trunk forking into smooth rounded twigs, dull polish, tips paler
      const br = [[-10, 7, -4, 2], [-4, 2, 2, -2], [2, -2, 9, -6], [-4, 2, -6, -5], [-6, -5, -9, -9], [-6, -5, -3, -9], [2, -2, 4, 5], [4, 5, 10, 6], [2, -2, 5, -9], [9, -6, 12, -3]];
      const coral = (x, y) => { let best = null; for (let k = 0; k < br.length; k++) { const [ax, ay, bx, by] = br[k], [dd, t] = segD(x, y, ax, ay, bx, by), w = (k < 2 ? 1.9 : 1.3) - t * 0.4;
          if (dd < w) { const q = { c: [0, 0, 0], rp: CORAL, t: 0.48 + t * 0.06, h: 1.6 * cyl(dd / w) + (k < 2 ? 0.4 : 0.2), sp: 0.35, sx: 20 }; if (!best || q.h > best.h) best = q; } } return best; };
      lay(g, -12, -11, 14, 9, [coral]);
    } else if (kind === 'ammonite') {
      // a fossil ammonite in grey stone: a flat coiled shell, each whorl ribbed across, the inner whorls sunk, the
      // whole lit from the top left; a little matrix stone round the outside
      const amm = (x, y) => { const d = Math.hypot(x, y); if (d > 9.6) return null; const a = Math.atan2(y, x);
        const th = (a + Math.PI) / (Math.PI * 2), k = Math.log(d / 9.4 + 1e-6) / Math.log(0.55) - th, whorl = k - Math.floor(k);
        const rib = Math.sin((a * (6 + 6 / Math.max(0.3, d / 9))) + off) * 0.2, sut = whorl < 0.12;
        if (d < 1.2) return { c: [0, 0, 0], rp: STONE, t: 0.3, h: 0.5, sp: 0.05, sx: 8 };
        return { c: [0, 0, 0], rp: STONE, t: 0.5 + rib * 0.2 - (sut ? 0.12 : 0), h: 1.6 * Math.sin(whorl * Math.PI) + d * 0.08 + rib * 0.3, sp: 0.1, sx: 10 }; };
      lay(g, -10.5, -10.5, 10.5, 10.5, [amm]);
    } else if (kind === 'nautilus') {
      // half a nautilus shell, cut through: a pearly inner spiral divided into curved chambers, the cut edge bright
      // nacre, the outer wall striped with brown flame bands
      const nau = (x, y) => { const dx = x + 1, dy = y, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx), th = (a + Math.PI) / (Math.PI * 2);
        const rOuter = 3.2 * Math.exp(0.18 * (th * Math.PI * 2)) ; if (d > Math.min(11, rOuter * 1.02 + 0.2)) return null;
        const k = Math.log(Math.max(0.2, d) / 3.2) / (0.18 * Math.PI * 2) - th, whorl = k - Math.floor(k), wall = whorl < 0.07 || whorl > 0.95;
        const outerBand = d > rOuter * 0.86;
        if (outerBand) { const flame = Math.sin(a * 9 + d * 0.6 + off) > 0.3; return { c: [0, 0, 0], rp: SHELL, t: flame ? 0.3 : 0.62, h: 2.2, sp: 0.4, sx: 30 }; }
        const sept = Math.abs(Math.sin(a * 5 + d * 0.35)) < 0.09;                       // chamber walls
        if (wall || sept) return { c: [0, 0, 0], rp: PEARL, t: 0.8, h: 2.1, sp: 0.8, sx: 40 };
        return { c: [0, 0, 0], rp: PEARL, t: 0.42 + 0.1 * Math.sin(a * 2), h: 0.8 + 0.6 * Math.sin(whorl * Math.PI), sp: 0.7, sx: 40 }; };
      lay(g, -12, -10.5, 12.5, 10.5, [nau]);
    } else if (kind === 'vial') {
      // a corked glass specimen vial lying on its side: clear glass (the page shows through), a little sea water with
      // a tiny shrimp-like speck, a bright highlight line along the top, a rounded bottom and a cork
      const glass = (x, y) => { if (x < -12 || x > 8 || Math.abs(y) > 3.4) return null; const endR = x < -10 ? Math.hypot(x + 10, y) : 0; if (endR > 3.4) return null;
        const hl = Math.abs(y + 2) < 0.45, edge = Math.abs(y) > 2.9, water = y > 0.6 && x < 6;
        if (water) return { c: [120, 170, 170], h: 2.4 * cyl(y / 3.4), m: 'raw', a: 0.6 };
        return { c: hl ? [255, 255, 255] : edge ? [150, 170, 170] : [220, 232, 230], h: 2.4 * cyl(y / 3.4), m: 'raw', a: hl ? 0.85 : edge ? 0.6 : 0.18 }; };
      const speck = (x, y) => Math.hypot((x + 3) / 1.6, (y - 1.8) / 0.6) < 1 ? { c: [200, 110, 90], h: 2.3, m: 'matte' } : null;
      const cork = (x, y) => (x >= 8 && x < 13 && Math.abs(y) < 3.1 - (x - 8) * 0.06) ? { c: [0, 0, 0], rp: CORK, t: 0.5 + 0.12 * (vn(x * 2 + off, y * 2) - 0.5), h: 2.4 * cyl(y / 3.1), sp: 0.05, sx: 6 } : null;
      lay(g, -14, -5, 14, 5, [glass, speck, cork]);
    } else if (kind === 'cowrie') {
      // a small cowrie shell lying slit side down: a glossy cream dome with brown speckles, very smooth
      g.rotate(r() * Math.PI * 2);
      const cow = (x, y) => { const d = Math.hypot(x / 4.2, y / 3); if (d > 1) return null; const sp = hs(Math.floor(x * 2.5 + off), Math.floor(y * 2.5)) > 0.82;
        return { c: [0, 0, 0], rp: SHELL, t: sp ? 0.35 : 0.72, h: 2.6 * cyl(d), sp: 0.9, sx: 60 }; };
      lay(g, -5, -3.6, 5, 3.6, [cow]);
    } else if (kind === 'knife') {
      // a diver's knife: a broad straight steel blade with a bright honed edge, a brass guard and a grip of black
      // rubber-like gutta-percha ringed with grooves, a brass butt cap
      const blade = (x, y) => { if (x < 0 || x > 24) return null; const t = x / 24, w = 2.8 - (t > 0.8 ? (t - 0.8) * 12 : 0), yy = y + (t > 0.8 ? (t - 0.8) * 3 : 0); if (yy < -2.8 || yy > w - 2.8 + 2.8 || Math.abs(yy) > 2.8 || w <= 0) return null;
        const edge = yy > 2.1; return { c: edge ? [234, 238, 242] : STEEL.map(c => c * 0.72), h: 1.4, m: 'gold' }; };
      const guard = (x, y) => (x > -1.6 && x < 0.2 && Math.abs(y) < 4) ? { c: [196, 156, 84], h: 2.2, m: 'gold' } : null;
      const grip = (x, y) => { if (x < -13 || x > -1.6 || Math.abs(y) > 2.2) return null; const ring = Math.abs(Math.sin(x * 1.6)) < 0.25;
        return { c: ring ? [12, 12, 12] : [34, 32, 30], h: 1.9 * cyl(y / 2.2) - (ring ? 0.2 : 0), m: 'matte', sp: 0.35, sx: 20 }; };
      const cap = (x, y) => (x >= -14.4 && x < -13 && Math.abs(y) < 2.3) ? { c: [196, 156, 84], h: 2, m: 'gold' } : null;
      lay(g, -16, -6, 26, 6, [blade, guard, grip, cap]);
    }
  }

  global.TFVerneDecor = { items: ITEMS, strew, repeat: 'cowrie', repeatN: [3, 5], rare: ['knife'], prefer: {}, areaPer: 80000, block: '.display,.hero,.keys,.console' };
})(window);
