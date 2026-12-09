/* Teller's Forge skin decor: "Shell Beach Camp". Small things lying on the plaited pages: a dried sea star, a dried
 * fish, an urchin test, half a coconut, a cone shell, cowries (the repeated item, 3-5) and, rarely, a pearl-shell
 * fish hook. Painted per pixel through TFDecor.layers. No lettering.
 */
(function (global) {
  'use strict';
  const ITEMS = { star: { L: 18, T: 18 }, fish: { L: 24, T: 10 }, urchin: { L: 13, T: 13 }, coco: { L: 16, T: 14 }, cone: { L: 16, T: 9 }, cowrie: { L: 8, T: 6 }, hook: { L: 12, T: 14 } };
  const SIZE = { star: 1.5, fish: 1.5, urchin: 1.6, coco: 1.6, cone: 1.6, cowrie: 1.9, hook: 1.6 };
  for (const k in ITEMS) { ITEMS[k].L *= SIZE[k] || 1; ITEMS[k].T *= SIZE[k] || 1; }
  const lay = (...a) => global.TFDecor.layers(...a);
  const hs = (i, j) => { let q = Math.imul(i * 374761393 + j * 668265263 + 977, 1274126177); q ^= q >>> 13; q = Math.imul(q, 1103515245); return ((q ^ (q >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy); return (hs(i, j) * (1 - ux) + hs(i + 1, j) * ux) * (1 - uy) + (hs(i, j + 1) * (1 - ux) + hs(i + 1, j + 1) * ux) * uy; };
  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const cyl = (v) => Math.sqrt(Math.max(0, 1 - v * v));
  const segD = (x, y, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, t = clamp01(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)); return [Math.hypot(x - ax - dx * t, y - ay - dy * t), t]; };
  const STAR = [[120, 50, 20], [180, 84, 36], [216, 120, 60], [236, 164, 110], [250, 214, 180]];
  const FISH = [[50, 60, 70], [90, 104, 116], [150, 160, 168], [200, 206, 210], [244, 246, 248]];
  const CRAB = [[110, 20, 10], [170, 44, 24], [210, 80, 46], [232, 130, 96], [250, 200, 180]];
  const URCH = [[60, 40, 70], [96, 68, 110], [136, 104, 150], [176, 150, 186], [226, 210, 232]];
  const HUSK = [[60, 36, 20], [94, 60, 34], [128, 88, 54], [160, 120, 80], [210, 180, 140]];
  const FLESH = [[200, 196, 186], [226, 222, 212], [240, 238, 230], [248, 246, 240], [255, 255, 252]];
  const CONE = [[90, 50, 20], [150, 96, 46], [200, 150, 90], [228, 200, 150], [250, 240, 220]];
  const COW = [[110, 80, 50], [170, 136, 96], [214, 190, 150], [236, 220, 190], [252, 248, 236]];
  const NACRE = [[120, 120, 130], [170, 172, 180], [206, 208, 214], [228, 230, 236], [250, 250, 252]];

  function strew(g, kind, r) { const s = SIZE[kind] || 1; g.save(); g.scale(s, s); paint(g, kind, r); g.restore(); }

  function paint(g, kind, r) {
    const off = r() * 300;
    if (kind === 'star') {
      // a dried sea star: five tapering arms, orange, its back pebbled with small knobs
      g.rotate(r() * Math.PI * 2);
      const st = (x, y) => { const a = Math.atan2(y, x), rr = Math.hypot(x, y), arm = Math.pow(0.5 + 0.5 * Math.cos(a * 5), 2.2), R = 2.4 + 6.4 * arm; if (rr > R) return null;
        const knob = hs(Math.floor(x * 1.6 + off), Math.floor(y * 1.6)) > 0.7 ? 0.12 : 0; return { c: [0, 0, 0], rp: STAR, t: 0.5 + knob, h: 1.6 * cyl(rr / R) + knob, sp: 0.05, sx: 8 }; };
      lay(g, -9, -9, 9, 9, [st]);
    } else if (kind === 'fish') {
      // a small sun-dried fish: a slim silver-grey body darker along the back, a forked tail, a round dark eye
      const bd = (x, y) => { const t = (x + 9) / 18; if (t < 0 || t > 1) return null; const w = 3.2 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.75)), 0.8); if (Math.abs(y) > w) return null;
        if (Math.hypot(x - 6.6, y + 0.6) < 0.9) return { c: [20, 20, 24], h: 1.8, sp: 0.8, sx: 30, m: 'matte' }; const q = y / w; return { c: [0, 0, 0], rp: FISH, t: 0.6 + q * 0.2 - (Math.abs(x - 5) < 0.25 && Math.abs(q) < 0.8 ? 0.15 : 0), h: 1.8 * cyl(q), sp: 0.7, sx: 30 }; };
      const tail = (x, y) => (x < -8 && x > -13 && Math.abs(y) < (-8 - x) * 0.9 && Math.abs(y) > (-8 - x) * 0.9 - 2.2 - Math.max(0, -11 - x) * 0) ? { c: [0, 0, 0], rp: FISH, t: 0.42, h: 0.6, sp: 0.4, sx: 20 } : null;
      lay(g, -13.5, -5, 10, 5, [tail, bd]);
    } else if (kind === 'urchin') {
      // a sea urchin test, its spines gone: a round, flattened purple shell with rows of small knobs from top to rim
      const ur = (x, y) => { const rr = Math.hypot(x, y), a = Math.atan2(y, x); if (rr > 6) return null; const row = Math.abs(Math.cos(a * 5)) > 0.7, kn = row && Math.abs(((rr * 1.4) % 1) - 0.5) < 0.25 ? 0.1 : 0;
        return { c: [0, 0, 0], rp: URCH, t: 0.5 + kn + (row ? 0.06 : 0), h: 2.6 * cyl(rr / 6.2) + kn, sp: 0.15, sx: 12 }; };
      lay(g, -6.5, -6.5, 6.5, 6.5, [ur]);
    } else if (kind === 'coco') {
      // half a coconut, cut side up: brown fibrous shell round a ring of bright white flesh, the hollow a little shaded
      const co = (x, y) => { const rr = Math.hypot(x / 7, y / 6); if (rr > 1) return null; if (rr > 0.86) { const fib = hs(Math.floor(Math.atan2(y, x) * 14), 3) * 0.12; return { c: [0, 0, 0], rp: HUSK, t: 0.42 + fib, h: 2, sp: 0.05, sx: 8 }; }
        if (rr > 0.66) return { c: [0, 0, 0], rp: FLESH, t: 0.55, h: 2.2, sp: 0.2, sx: 12 }; return { c: [0, 0, 0], rp: FLESH, t: 0.4 - (1 - rr / 0.66) * 0.1, h: 1.4 + rr, sp: 0.3, sx: 16 }; };
      lay(g, -7.5, -6.5, 7.5, 6.5, [co]);
    } else if (kind === 'cone') {
      // a cone shell: a smooth tapering cone with a low spire at the wide end, cream mottled with brown tent marks
      const cn = (x, y) => { const t = (x + 7) / 14; if (t < 0 || t > 1) return null; const w = t < 0.18 ? 4 * Math.sqrt(t / 0.18) * 0.8 : 4 * (1 - (t - 0.18) * 0.95); if (Math.abs(y) > w) return null;
        const mot = vn(x * 1.4 + off, y * 1.4) > 0.6 ? -0.3 : 0, spire = t < 0.18 ? Math.sin(Math.hypot(x + 7, y) * 3) * 0.06 : 0; return { c: [0, 0, 0], rp: CONE, t: 0.62 + mot + spire, h: 2.2 * cyl(y / w), sp: 0.6, sx: 30 }; };
      lay(g, -7.5, -4.5, 7.5, 4.5, [cn]);
    } else if (kind === 'cowrie') {
      // a small cowrie: a glossy domed oval, pale with faint tan spots, seen from the back
      g.rotate(r() * Math.PI * 2);
      const cw = (x, y) => { const dd = Math.hypot(x / 3.4, y / 2.4); if (dd > 1) return null; const spot = vn(x * 2 + off, y * 2) > 0.66 ? -0.12 : 0; return { c: [0, 0, 0], rp: COW, t: 0.62 + spot, h: 1.8 * cyl(dd), sp: 0.9, sx: 40 }; };
      lay(g, -3.8, -2.8, 3.8, 2.8, [cw]);
    } else if (kind === 'hook') {
      // a one-piece fish hook ground from pearl shell: a thick U-shaped curve with a pointed tip and a notched shank top
      const hk = (x, y) => { const cx = 0, cy = 1.5, R = 4.2, rr = Math.hypot(x - cx, y - cy), band = Math.abs(rr - R) < 1.1 && y > cy - 0.5; const shank = x > -5.3 && x < -3.1 && y > -6.5 && y < cy; const tip = x > 3.1 && x < 5.3 && y > -2.5 && y < cy && Math.abs(x - 4.2) < 1.1 * (1 - (cy - y) / 5);
        if (!(band || shank || tip)) return null; return { c: [0, 0, 0], rp: NACRE, t: 0.5 + Math.sin(x * 1.2 + y) * 0.1, h: 1.2, sp: 0.8, sx: 30 }; };
      lay(g, -6, -7, 6, 7, [hk]);
    }
  }

  global.TFCoastDecor = { items: ITEMS, strew, repeat: 'cowrie', repeatN: [3, 5], rare: ['hook'], prefer: {}, areaPer: 80000, block: '.display,.hero,.keys,.console' };
})(window);
