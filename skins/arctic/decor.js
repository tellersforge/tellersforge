/* Teller's Forge skin decor: "Snow House". Small things lying on the sealskin pages: a dried arctic char, a
 * lingonberry sprig, a hank of sinew thread, a bone comb, blue mussel shells (the repeated item, 3-5) and, rarely, a
 * bone harpoon head. Painted per pixel through TFDecor.layers. No lettering, no amulets.
 */
(function (global) {
  'use strict';
  const ITEMS = { char: { L: 30, T: 10 }, cloud: { L: 20, T: 14 }, sinew: { L: 14, T: 14 }, comb: { L: 14, T: 12 }, mussel: { L: 8, T: 5 }, harpoon: { L: 18, T: 7 } };
  const SIZE = { char: 1.45, cloud: 1.5, sinew: 1.5, comb: 1.6, mussel: 1.9, harpoon: 1.6 };
  for (const k in ITEMS) { ITEMS[k].L *= SIZE[k] || 1; ITEMS[k].T *= SIZE[k] || 1; }
  const lay = (...a) => global.TFDecor.layers(...a);
  const hs = (i, j) => { let q = Math.imul(i * 374761393 + j * 668265263 + 977, 1274126177); q ^= q >>> 13; q = Math.imul(q, 1103515245); return ((q ^ (q >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy); return (hs(i, j) * (1 - ux) + hs(i + 1, j) * ux) * (1 - uy) + (hs(i, j + 1) * (1 - ux) + hs(i + 1, j + 1) * ux) * uy; };
  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const cyl = (v) => Math.sqrt(Math.max(0, 1 - v * v));
  const segD = (x, y, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, t = clamp01(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)); return [Math.hypot(x - ax - dx * t, y - ay - dy * t), t]; };
  const CHAR = [[40, 50, 56], [80, 92, 96], [140, 148, 148], [200, 202, 198], [244, 244, 240]];
  const BELLY = [[160, 60, 40], [200, 90, 60], [226, 130, 90], [240, 176, 140], [252, 224, 204]];
  const CLOUD = [[150, 70, 10], [200, 110, 20], [230, 150, 50], [246, 190, 100], [255, 232, 180]];
  const LING = [[90, 6, 10], [150, 16, 20], [200, 34, 34], [230, 90, 90], [255, 210, 210]];
  const LEAF = [[30, 50, 26], [50, 80, 40], [74, 108, 56], [110, 140, 84], [170, 196, 140]];
  const SIN = [[120, 100, 70], [160, 140, 106], [196, 178, 144], [220, 206, 178], [244, 236, 220]];
  const BONE = [[130, 120, 100], [176, 166, 144], [212, 204, 184], [232, 226, 210], [250, 248, 240]];
  const MUS = [[10, 14, 30], [24, 32, 60], [50, 64, 100], [110, 126, 160], [210, 220, 240]];

  function strew(g, kind, r) { const s = SIZE[kind] || 1; g.save(); g.scale(s, s); paint(g, kind, r); g.restore(); }

  function paint(g, kind, r) {
    const off = r() * 300;
    if (kind === 'char') {
      // a small dried arctic char: grey-green back with pale spots, an orange-red belly, a forked tail and a dark eye
      const bd = (x, y) => { const t = (x + 11) / 22; if (t < 0 || t > 1) return null; const w = 3.6 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.75)), 0.8); if (Math.abs(y) > w) return null;
        if (Math.hypot(x - 8.4, y + 0.7) < 0.9) return { c: [16, 16, 18], h: 1.8, m: 'matte' }; const q = y / w, belly = q > 0.25, spot = !belly && hs(Math.floor(x * 1.3 + off), Math.floor(y * 1.3)) > 0.82;
        return { c: [0, 0, 0], rp: belly ? BELLY : CHAR, t: belly ? 0.5 : (spot ? 0.7 : 0.35 + (q + 1) * 0.08), h: 1.8 * cyl(q), sp: 0.5, sx: 24 }; };
      const tail = (x, y) => (x < -10 && x > -15 && Math.abs(y) < (-10 - x) * 0.9 && Math.abs(y) > (-10 - x) * 0.9 - 2.2) ? { c: [0, 0, 0], rp: CHAR, t: 0.3, h: 0.6, sp: 0.3, sx: 16 } : null;
      lay(g, -15.5, -5, 12, 5, [tail, bd]);
    } else if (kind === 'cloud') {
      // a sprig of lingonberry: a short woody stem with small glossy oval leaves and three round red berries
      const stem = (x, y) => { const [dd] = segD(x, y, -8, 2, 7, -1); return dd < 0.45 ? { c: [0, 0, 0], rp: SIN, t: 0.3, h: 0.7, sp: 0.1, sx: 10 } : null; };
      const leaves = (x, y) => { for (const [lx, ly, a] of [[-6, -0.6, -0.6], [-3, 3.6, 0.5], [0, -2.2, -0.4], [3.6, 1.8, 0.6], [6.4, -2.8, -0.3]]) { const ca = Math.cos(a), sa = Math.sin(a), dx = x - lx, dy = y - ly, xx = dx * ca + dy * sa, yy = -dx * sa + dy * ca, dd = Math.hypot(xx / 2.4, yy / 1.3); if (dd < 1) return { c: [0, 0, 0], rp: LEAF, t: 0.42 + (Math.abs(yy) < 0.15 ? 0.1 : 0), h: 0.9 * cyl(dd), sp: 0.6, sx: 28 }; } return null; };
      const br = (x, y) => { for (const [bx, by] of [[-1, 2.4], [2, 3.8], [0.8, 0.2]]) { const dd = Math.hypot(x - bx, y - by) / 1.7; if (dd < 1) return { c: [0, 0, 0], rp: LING, t: 0.48, h: 2 * cyl(dd), sp: 0.8, sx: 36 }; } return null; };
      lay(g, -9, -5, 9, 6.5, [stem, leaves, br]);
    } else if (kind === 'sinew') {
      // a small hank of twisted sinew thread wound round two fingers and tied: pale tan, the twist showing
      const sn = (x, y) => { const rr = Math.hypot(x / 6, y / 4); if (rr < 0.55 || rr > 1) return null; const tw = Math.sin(Math.atan2(y, x) * 40 + rr * 10) * 0.08; if (Math.abs(x) < 1 && y < 0) return { c: [0, 0, 0], rp: SIN, t: 0.45, h: 1.4, sp: 0.1, sx: 10 }; return { c: [0, 0, 0], rp: SIN, t: 0.55 + tw, h: 0.9 + tw, sp: 0.15, sx: 12 }; };
      const tail = (x, y) => { const [dd] = segD(x, y, 0, -4, 3, -7.5); return dd < 0.35 ? { c: [0, 0, 0], rp: SIN, t: 0.55, h: 0.6, sp: 0.1, sx: 10 } : null; };
      lay(g, -7, -8, 7, 5, [sn, tail]);
    } else if (kind === 'comb') {
      // a bone comb: a solid back with a simple notched top and five straight teeth
      const cb = (x, y) => { if (Math.abs(x) > 6) return null; if (y > -5 && y < -1) { if (y < -4.2 && (Math.floor(x + 6) % 3 === 0)) return null; return { c: [0, 0, 0], rp: BONE, t: 0.55, h: 1.2, sp: 0.3, sx: 18 }; }
        if (y >= -1 && y < 6) { const tx = ((x + 6) % 2.4); if (tx < 1.2) return { c: [0, 0, 0], rp: BONE, t: 0.5 - y * 0.01, h: 0.9 * cyl((tx - 0.6) / 0.6), sp: 0.3, sx: 18 }; } return null; };
      lay(g, -6.5, -5.5, 6.5, 6.5, [cb]);
    } else if (kind === 'mussel') {
      // a blue mussel shell: a long blue-black wedge with fine growth rings and a violet-blue sheen
      g.rotate(r() * Math.PI * 2);
      const ms = (x, y) => { const t = (x + 4) / 8; if (t < 0 || t > 1) return null; const w = 2.4 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.55)), 0.8); if (Math.abs(y) > w) return null; const ring = Math.sin(Math.hypot(x + 4, y) * 5) * 0.05; return { c: [0, 0, 0], rp: MUS, t: 0.4 + ring, h: 1.4 * cyl(y / w), sp: 0.8, sx: 30 }; };
      lay(g, -4.5, -3, 4.5, 3, [ms]);
    } else if (kind === 'harpoon') {
      // a bone harpoon head: a slim pointed shaft with two barbs angled back along one side, a line hole near the base
      const hp = (x, y) => { const t = (x + 8.5) / 17; if (t < 0 || t > 1) return null; let w = 1.1 * (t > 0.7 ? (1 - t) / 0.3 : 1); for (const bx of [-3, 1.5]) if (x > bx && x < bx + 2.6) w = Math.max(w, (y > 0 ? 1 : 0) * (1.1 + (x - bx) * 0.7)); if (y > w || y < -1.1 * (t > 0.7 ? (1 - t) / 0.3 : 1)) return null;
        if (Math.hypot(x + 6, y) < 0.45) return null; return { c: [0, 0, 0], rp: BONE, t: 0.5, h: 0.9, sp: 0.3, sx: 18 }; };
      lay(g, -9, -2, 9, 3.5, [hp]);
    }
  }

  global.TFArcticDecor = { items: ITEMS, strew, repeat: 'mussel', repeatN: [3, 5], rare: ['harpoon'], prefer: {}, areaPer: 80000, block: '.display,.hero,.keys,.console' };
})(window);
