/* Teller's Forge skin decor: "Resistance Bunker". Things lying on the printout: two blank identity tags on a chain, a D-cell battery, an opened ration tin, a salvaged microchip, spent brass casings (repeat) and, rarely, a hand grenade. Painted per pixel through TFDecor.layers. No lettering. */
(function (global) {
  'use strict';
  const ITEMS = { casing: { L: 6, T: 4 }, tags: { L: 12, T: 12 }, battery: { L: 12, T: 6 }, can: { L: 8, T: 8 }, chip: { L: 10, T: 8 }, grenade: { L: 10, T: 12 } };
  const SIZE = { casing: 2, tags: 1.6, battery: 1.6, can: 1.7, chip: 1.7, grenade: 1.5 };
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
    const STEEL = [[60, 62, 66], [100, 104, 108], [150, 154, 158], [196, 200, 204], [245, 248, 252]];
    const BRASS = [[110, 80, 30], [160, 120, 50], [206, 168, 90], [236, 210, 140], [255, 246, 210]];
    const CELL = [[20, 20, 22], [40, 40, 44], [70, 70, 76], [110, 110, 116], [190, 190, 196]];
    const GOLDC = [[120, 80, 10], [170, 120, 30], [206, 160, 60], [236, 204, 120], [255, 246, 210]];
    const TIN = [[90, 94, 96], [140, 144, 146], [180, 184, 186], [214, 216, 218], [250, 252, 252]];
    const CHIP = [[10, 10, 12], [22, 22, 26], [40, 40, 46], [70, 70, 80], [160, 160, 170]];
    const PCB = [[20, 50, 30], [30, 80, 46], [50, 110, 64], [90, 150, 100], [180, 220, 190]];
    const OD = [[40, 44, 26], [60, 66, 40], [84, 90, 58], [120, 126, 90], [190, 196, 160]];
    if (kind === 'casing') {
      // a spent brass cartridge case with a dark open mouth
      g.rotate(r() * Math.PI * 2);
      const cs = (x, y) => { if (x < -3 || x > 3 || Math.abs(y) > 0.9) return null; if (x > 2.6) return { c: [0, 0, 0], rp: BRASS, t: 0.15, h: 0.3, sp: 0.1, sx: 10 }; return { c: [0, 0, 0], rp: BRASS, t: 0.55 + (x < -2.4 ? -0.1 : 0), h: 0.8 * cyl(y / 0.9), sp: 0.8, sx: 30 }; };
      lay(g, -3.2, -1.1, 3.2, 1.1, [cs]);
    } else if (kind === 'tags') {
      // two steel identity tags with rolled edges on a bead chain, no lettering
      const tg = (x, y) => { for (const [cx, cy, a] of [[-1.4, 0.6, 0.2], [1.4, -0.4, -0.3]]) { const xx = (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), yy = (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a); const e = Math.min(3.2 - Math.abs(xx), 2 - Math.abs(yy)); if (e > 0 && !(Math.hypot(xx + 2.4, yy) < 0.4)) return { c: [0, 0, 0], rp: STEEL, t: e < 0.4 ? 0.7 : 0.5, h: 0.6 + (e < 0.4 ? 0.2 : 0), sp: 0.8, sx: 30 }; } const bead = (t) => { const bx = -4 + t * 1.0, by = 0.3 + Math.sin(t * 0.5) * 3 - 3; return Math.hypot(x - bx, y - by) < 0.35; }; for (let t = 0; t < 11; t++) if (bead(t)) return { c: [0, 0, 0], rp: STEEL, t: 0.6, h: 0.5, sp: 0.8, sx: 30 }; return null; };
      lay(g, -5, -6.6, 6, 3.4, [tg]);
    } else if (kind === 'battery') {
      // a D-cell battery: a black cylinder with a dull gold band and a raised nub
      const bt = (x, y) => { if (Math.abs(y) > 2.2 || x < -4.5 || x > 5) return null; if (x > 4.4) return Math.abs(y) < 0.8 ? { c: [0, 0, 0], rp: STEEL, t: 0.6, h: 1, sp: 0.8, sx: 30 } : null; return { c: [0, 0, 0], rp: x > 1.6 ? GOLDC : CELL, t: 0.5, h: 1.4 * cyl(y / 2.2), sp: 0.6, sx: 26 }; };
      lay(g, -4.7, -2.4, 5.2, 2.4, [bt]);
    } else if (kind === 'can') {
      // a dented ration tin seen from above: a round lid with rolled rims, half cut open and bent back
      const cn = (x, y) => { const rr = Math.hypot(x, y); if (rr > 3.6) return null; const rim = rr > 3 && rr < 3.4; const ring = Math.abs(rr - 2.4) < 0.15 || Math.abs(rr - 1.6) < 0.15, dent = Math.hypot(x - 1.2, y + 0.8) < 0.9; return { c: [0, 0, 0], rp: TIN, t: rim ? 0.75 : 0.52 + (ring ? -0.12 : 0) + (dent ? -0.1 : 0), h: rim ? 0.9 : 0.6 - (dent ? 0.15 : 0), sp: 0.8, sx: 30 }; };
      lay(g, -3.8, -3.8, 3.8, 3.8, [cn]);
    } else if (kind === 'chip') {
      // a salvaged microchip on a scrap of green circuit board, silver pins on two sides
      const cp = (x, y) => { if (Math.abs(x) < 2.6 && Math.abs(y) < 1.6) return { c: [0, 0, 0], rp: CHIP, t: 0.45, h: 0.8, sp: 0.5, sx: 24 }; if (Math.abs(x) < 2.4 && Math.abs(y) >= 1.6 && Math.abs(y) < 2.4 && Math.abs(((x + 2.4) % 0.8) - 0.4) < 0.18) return { c: [0, 0, 0], rp: STEEL, t: 0.7, h: 0.5, sp: 0.8, sx: 30 }; if (Math.abs(x) < 4 && Math.abs(y) < 3.2) return { c: [0, 0, 0], rp: PCB, t: 0.5 + (Math.abs(y - 2.8) < 0.15 || Math.abs(x + 3.4) < 0.15 ? 0.2 : 0), h: 0.3, sp: 0.4, sx: 20 }; return null; };
      lay(g, -4.2, -3.4, 4.2, 3.4, [cp]);
    } else if (kind === 'grenade') {
      // an olive drab hand grenade: a round body, a steel fuse with a lever and a ring pin
      const gr = (x, y) => { const dd = Math.hypot(x / 3, (y - 0.6) / 3.4); if (dd < 1) return { c: [0, 0, 0], rp: OD, t: 0.5, h: 1.6 * cyl(dd), sp: 0.3, sx: 16 }; if (Math.abs(x) < 1.2 && y < -2.4 && y > -4.2) return { c: [0, 0, 0], rp: STEEL, t: 0.5, h: 1, sp: 0.6, sx: 24 }; const [dl] = segD(x, y, 1, -3.8, 2.6, 1.4); if (dl < 0.4) return { c: [0, 0, 0], rp: STEEL, t: 0.55, h: 1.1, sp: 0.6, sx: 24 }; const ri = Math.hypot(x + 2.6, y + 4); if (ri < 1.4 && ri > 0.9) return { c: [0, 0, 0], rp: STEEL, t: 0.6, h: 0.8, sp: 0.8, sx: 30 }; return null; };
      lay(g, -4.2, -5.6, 3.4, 4.2, [gr]);
    }

  }

  global.TFBunkerDecor = { items: ITEMS, strew, repeat: 'casing', repeatN: [3, 5], rare: ['grenade'], prefer: {}, areaPer: 80000, block: '.display,.hero,.keys,.console' };
})(window);
