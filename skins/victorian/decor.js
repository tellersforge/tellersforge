/* Teller's Forge skin decor: "Victorian Parlour". Things lying on the notepaper: a brass thimble, a shell cameo with a carved flower, pressed violets, a silk ribbon bow, a cotton reel, jet buttons (repeat) and, rarely, a letter opener. Painted per pixel through TFDecor.layers. No lettering. */
(function (global) {
  'use strict';
  const ITEMS = { thimble: { L: 12, T: 10 }, cameo: { L: 12, T: 15 }, violets: { L: 18, T: 18 }, ribbon: { L: 15, T: 12 }, spool: { L: 18, T: 10 }, button: { L: 6, T: 6 }, opener: { L: 28, T: 5 } };
  const SIZE = { thimble: 1.6, cameo: 1.6, violets: 1.6, ribbon: 1.6, spool: 1.6, button: 2, opener: 1.5 };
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
    const BRASS = [[110, 80, 30], [160, 120, 50], [206, 168, 90], [236, 210, 140], [255, 246, 210]];
    const SHELL = [[150, 80, 60], [196, 120, 96], [226, 170, 150], [242, 214, 200], [255, 246, 240]];
    const IVORY = [[150, 140, 120], [196, 188, 170], [226, 220, 204], [240, 236, 226], [252, 250, 246]];
    const VIOL = [[50, 20, 70], [80, 40, 110], [116, 70, 150], [160, 120, 190], [220, 200, 240]];
    const LEAF = [[30, 50, 26], [50, 80, 40], [74, 108, 56], [110, 140, 84], [170, 196, 140]];
    const SILK = [[60, 10, 20], [110, 20, 40], [160, 40, 64], [200, 90, 110], [240, 190, 200]];
    const WOOD = [[90, 60, 30], [130, 92, 52], [170, 128, 80], [200, 162, 112], [232, 206, 166]];
    const JET = [[10, 10, 12], [24, 24, 28], [44, 44, 50], [90, 90, 100], [210, 210, 220]];
    const STEEL = [[50, 54, 60], [90, 96, 104], [140, 146, 154], [190, 196, 202], [245, 248, 252]];
    if (kind === 'thimble') {
      // a brass thimble on its side: a short tapered cup, its sides dimpled in rows, a plain band at the rim
      const th = (x, y) => { const t = (x + 5) / 10; if (t < 0 || t > 1) return null; const w = 4 - t * 0.9 - (t > 0.85 ? (t - 0.85) * 10 : 0); if (Math.abs(y) > w) return null;
        const dimple = t < 0.8 && Math.hypot(((x * 2) % 1.2) - 0.6, ((y * 2) % 1.2) - 0.6) < 0.35 ? -0.12 : 0; return { c: [0, 0, 0], rp: BRASS, t: (t < 0.15 ? 0.6 : 0.5) + dimple, h: 2.4 * cyl(y / w), sp: 0.7, sx: 30 }; };
      lay(g, -5.5, -4.5, 5.5, 4.5, [th]);
    } else if (kind === 'cameo') {
      // a shell cameo brooch: an oval of pink shell in a twisted gold frame, a pale raised flower and two leaves
      const cm = (x, y) => { const dd = Math.hypot(x / 5.4, y / 6.6); if (dd > 1) return null; if (dd > 0.84) return { c: [0, 0, 0], rp: BRASS, t: 0.55 + Math.sin(Math.atan2(y, x) * 18) * 0.1, h: 1.4, sp: 0.7, sx: 30 };
        const rr = Math.hypot(x, y + 0.6), an = Math.atan2(y + 0.6, x), head = rr < 2.9 * (0.62 + 0.38 * Math.abs(Math.cos(an * 2.5))) || [[-2.6, 3.4], [2.6, 3.4]].some(([lx, ly]) => Math.hypot((x - lx) / 1.4, (y - ly) / 0.8) < 1);
        return head ? { c: [0, 0, 0], rp: IVORY, t: 0.6, h: 1.6, sp: 0.2, sx: 12 } : { c: [0, 0, 0], rp: SHELL, t: 0.45, h: 1.1 * cyl(dd), sp: 0.3, sx: 16 }; };
      lay(g, -6, -7.2, 6, 7.2, [cm]);
    } else if (kind === 'violets') {
      // a small pressed posy of violets: three flat purple five-petalled flowers with yellow eyes, thin stems tied together
      const st = (x, y) => { for (const [ax, ay] of [[-6, -3], [-1, -6], [4, -4]]) { const [dd] = segD(x, y, 0, 7, ax, ay); if (dd < 0.35) return { c: [0, 0, 0], rp: LEAF, t: 0.4, h: 0.4, sp: 0.05, sx: 8 }; } return null; };
      const fl = (x, y) => { for (const [fx, fy] of [[-6, -3], [-1, -6], [4, -4]]) { const dx = x - fx, dy = y - fy, rr = Math.hypot(dx, dy), a = Math.atan2(dy, dx), R = 3 * (0.6 + 0.4 * Math.abs(Math.cos(a * 2.5))); if (rr < R) return rr < 0.7 ? { c: [230, 200, 60], h: 0.6, m: 'matte' } : { c: [0, 0, 0], rp: VIOL, t: 0.45 - rr / R * 0.1, h: 0.5, sp: 0.05, sx: 8 }; } return null; };
      const tie = (x, y) => (Math.abs(y - 4) < 0.6 && Math.abs(x) < 1.2) ? { c: [0, 0, 0], rp: SILK, t: 0.5, h: 0.8, sp: 0.3, sx: 14 } : null;
      lay(g, -9.5, -9.5, 7.5, 7.5, [st, tie, fl]);
    } else if (kind === 'ribbon') {
      // a length of crimson silk ribbon tied in a small bow, the two tails cut on a slant
      const bw = (x, y) => { const lo = Math.hypot((x + 3.2) / 3.4, (y + 0.6) / 2.2), ro = Math.hypot((x - 3.2) / 3.4, (y + 0.6) / 2.2); const knot = Math.hypot(x / 1.2, y / 1.4) < 1;
        const tails = (y > 0.5 && y < 7 && (Math.abs(x + 1.2 + (y - 0.5) * 0.4) < 0.9 || Math.abs(x - 1.2 - (y - 0.5) * 0.4) < 0.9));
        if (knot) return { c: [0, 0, 0], rp: SILK, t: 0.42, h: 1.6, sp: 0.6, sx: 24 }; if (lo < 1 || ro < 1) { const q = Math.min(lo, ro); return { c: [0, 0, 0], rp: SILK, t: 0.5 + (q > 0.6 ? 0.1 : -0.05), h: 1.2 * cyl(q), sp: 0.6, sx: 24 }; } if (tails) return { c: [0, 0, 0], rp: SILK, t: 0.48, h: 0.5, sp: 0.5, sx: 20 }; return null; };
      lay(g, -7, -3.5, 7, 7.5, [bw]);
    } else if (kind === 'spool') {
      // a wooden cotton reel wound with white thread, a loose end trailing
      const sp = (x, y) => { if (Math.abs(x) > 5.5) return null; if (Math.abs(x) > 4.3) return Math.abs(y) < 4 ? { c: [0, 0, 0], rp: WOOD, t: 0.5, h: 1.6 * cyl(y / 4), sp: 0.3, sx: 16 } : null; if (Math.abs(y) < 3.2) return { c: [0, 0, 0], rp: IVORY, t: 0.58 + Math.sin(x * 9 + y) * 0.03, h: 1.4 * cyl(y / 3.2), sp: 0.1, sx: 10 }; return null; };
      const end = (x, y) => (x > 5.5 && x < 11 && Math.abs(y - 2 - Math.sin(x) * 0.6) < 0.25) ? { c: [0, 0, 0], rp: IVORY, t: 0.6, h: 0.3, sp: 0.05, sx: 8 } : null;
      lay(g, -6, -4.5, 11.5, 4.5, [sp, end]);
    } else if (kind === 'button') {
      // a small black jet dress button, domed, faceted, with a glint
      g.rotate(r() * Math.PI * 2);
      const bt = (x, y) => { const rr = Math.hypot(x, y); if (rr > 2.4) return null; const fac = Math.floor((Math.atan2(y, x) + Math.PI) / (Math.PI / 4)) & 1; return { c: [0, 0, 0], rp: JET, t: 0.45 + fac * 0.08, h: 1.4 * cyl(rr / 2.5), sp: 0.9, sx: 40 }; };
      lay(g, -2.7, -2.7, 2.7, 2.7, [bt]);
    } else if (kind === 'opener') {
      // a steel letter opener: a slim, pointed blade with a turned bone handle
      const op = (x, y) => { if (x > -3 && x < 13) { const w = 1.1 * Math.min(1, (13 - x) / 5); if (Math.abs(y) < w) return { c: [0, 0, 0], rp: STEEL, t: 0.5 + (y < 0 ? 0.1 : -0.05), h: 0.8, sp: 0.8, sx: 30 }; return null; }
        if (x <= -3 && x > -13) { const w = 1.4 + Math.sin((x + 13) * 0.9) * 0.25; if (Math.abs(y) < w) return { c: [0, 0, 0], rp: IVORY, t: 0.5, h: 1.3 * cyl(y / w), sp: 0.3, sx: 16 }; } return null; };
      lay(g, -13.5, -2, 13.5, 2, [op]);
    }

  }

  global.TFVictorianDecor = { items: ITEMS, strew, repeat: 'button', repeatN: [3, 5], rare: ['opener'], prefer: {}, areaPer: 80000, block: '.display,.hero,.keys,.console' };
})(window);
