/* Teller's Forge skin decor: "Rocket Diner". Things lying on the menu cards: an iced doughnut with sprinkles, a slice of cherry pie, a brass spaceport token, a striped bendy straw, cherries (repeat) and, rarely, a toy ray gun. Painted per pixel through TFDecor.layers. No lettering. */
(function (global) {
  'use strict';
  const ITEMS = { cherry: { L: 6, T: 8 }, donut: { L: 10, T: 10 }, pie: { L: 10, T: 10 }, token: { L: 7, T: 7 }, straw: { L: 18, T: 6 }, raygun: { L: 16, T: 10 } };
  const SIZE = { cherry: 1.8, donut: 1.6, pie: 1.6, token: 1.8, straw: 1.5, raygun: 1.6 };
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
    const CHERRY = [[90, 0, 10], [150, 10, 20], [200, 24, 34], [236, 100, 100], [255, 220, 220]];
    const STEM = [[40, 60, 20], [70, 96, 40], [110, 130, 70], [150, 170, 110], [210, 220, 180]];
    const DOUGH = [[130, 80, 40], [176, 120, 64], [210, 160, 100], [230, 196, 146], [250, 236, 210]];
    const PINK = [[200, 110, 140], [230, 150, 180], [246, 190, 210], [252, 220, 234], [255, 246, 250]];
    const CRUST = [[150, 100, 50], [196, 146, 84], [226, 186, 120], [240, 214, 164], [252, 240, 220]];
    const FILL = [[100, 10, 30], [150, 20, 44], [190, 40, 60], [220, 90, 100], [250, 190, 190]];
    const BRASS = [[110, 80, 30], [160, 120, 50], [206, 168, 90], [236, 210, 140], [255, 246, 210]];
    const WHITE = [[190, 190, 186], [220, 220, 216], [240, 240, 236], [250, 250, 248], [255, 255, 255]];
    const TOY = [[150, 20, 20], [200, 40, 34], [230, 80, 70], [246, 140, 130], [255, 220, 210]];
    const CHROME = [[60, 66, 76], [110, 116, 126], [170, 176, 186], [220, 224, 232], [255, 255, 255]];
    if (kind === 'cherry') {
      // a maraschino cherry: a glossy round red fruit with a long thin stem
      const ch = (x, y) => { const dd = Math.hypot(x / 2.2, (y - 1) / 2.1); if (dd < 1) return { c: [0, 0, 0], rp: CHERRY, t: 0.45 + (Math.hypot(x + 0.8, y + 0.2) < 0.5 ? 0.5 : 0), h: 1.4 * cyl(dd), sp: 0.9, sx: 40 }; const [d] = segD(x, y, 0, -0.8, 2.2, -5); if (d < 0.25) return { c: [0, 0, 0], rp: STEM, t: 0.5, h: 0.5, sp: 0.2, sx: 12 }; return null; };
      lay(g, -2.4, -5.2, 2.6, 3.2, [ch]);
    } else if (kind === 'donut') {
      // a ring doughnut with pink icing and coloured sprinkles
      const dn = (x, y) => { const rr = Math.hypot(x, y); if (rr > 4.2 || rr < 1.4) return null; const ice = rr > 1.9 && rr < 3.6 + Math.sin(Math.atan2(y, x) * 5) * 0.25; if (ice) { const sp = hs(Math.floor(x * 2.4 + 9), Math.floor(y * 2.4 + 9)); if (sp > 0.88) return { c: [0, 0, 0], rp: [[30, 90, 200], [230, 200, 40], [60, 170, 80], [250, 250, 250]].map(c => c)[Math.floor(sp * 37) % 4].map(q => q) && [[40, 40, 120], [60, 100, 200], [230, 200, 40], [250, 230, 120], [255, 255, 240]], t: 0.4 + (sp * 37 % 1) * 0.5, h: 1.6, sp: 0.4, sx: 16 }; return { c: [0, 0, 0], rp: PINK, t: 0.5, h: 1.4 * cyl((rr - 2.8) / 1.4), sp: 0.6, sx: 26 }; } return { c: [0, 0, 0], rp: DOUGH, t: 0.5, h: 1.2 * cyl((rr - 2.8) / 1.4), sp: 0.2, sx: 12 }; };
      lay(g, -4.4, -4.4, 4.4, 4.4, [dn]);
    } else if (kind === 'pie') {
      // a slice of cherry pie: a wedge with a golden lattice crust and red filling showing
      const pi = (x, y) => { if (y < -4 || y > 4) return null; const t = (y + 4) / 8, hw = 0.3 + t * 4; if (Math.abs(x) > hw) return null; if (t > 0.88) return { c: [0, 0, 0], rp: CRUST, t: 0.55, h: 1.2, sp: 0.2, sx: 12 }; const lat = Math.abs(((x + y) % 2.4 + 2.4) % 2.4 - 1.2) < 0.4 || Math.abs(((x - y) % 2.4 + 2.4) % 2.4 - 1.2) < 0.4; return { c: [0, 0, 0], rp: lat ? CRUST : FILL, t: lat ? 0.6 : 0.45, h: lat ? 1 : 0.7, sp: lat ? 0.2 : 0.6, sx: 20 }; };
      lay(g, -4.4, -4.2, 4.4, 4.2, [pi]);
    } else if (kind === 'token') {
      // a brass spaceport token with a star punched through the middle
      g.rotate(r() * Math.PI * 2);
      const tk = (x, y) => { const rr = Math.hypot(x, y); if (rr > 3) return null; const a = Math.atan2(y, x), star = rr < 1.4 * (0.55 + 0.45 * Math.abs(Math.cos(a * 2.5))); if (star) return null; return { c: [0, 0, 0], rp: BRASS, t: 0.55 + (rr > 2.5 ? 0.12 : 0), h: 0.7 + (rr > 2.5 ? 0.2 : 0), sp: 0.8, sx: 30 }; };
      lay(g, -3.2, -3.2, 3.2, 3.2, [tk]);
    } else if (kind === 'straw') {
      // a red-and-white striped bendy straw
      const st = (x, y) => { const [d1, t1] = segD(x, y, -9, 1, 4, 1), [d2] = segD(x, y, 4.6, 0.6, 7.6, -2.4); const bend = Math.hypot(x - 4.3, y - 0.8) < 0.7; if (d1 < 0.6 || d2 < 0.6 || bend) { const stripe = Math.floor((x + y * 0.6) / 1.2) % 2 === 0; return { c: [0, 0, 0], rp: stripe ? TOY : WHITE, t: 0.55, h: 0.6, sp: 0.6, sx: 26 }; } return null; };
      lay(g, -9.5, -3, 8.2, 2, [st]);
    } else if (kind === 'raygun') {
      // a toy ray gun: a red tin body with chrome rings and a flared muzzle, a little grip below
      const rg = (x, y) => { if (x > -4 && x < 4 && Math.abs(y) < 1.6) { const ring = Math.abs(x - 1) < 0.4 || Math.abs(x - 2.4) < 0.4; return { c: [0, 0, 0], rp: ring ? CHROME : TOY, t: 0.55, h: 1.2 * cyl(y / 1.6), sp: 0.8, sx: 30 }; } if (x >= 4 && x < 7 && Math.abs(y) < 0.6 + (x - 4) * 0.4) return { c: [0, 0, 0], rp: CHROME, t: 0.6, h: 1, sp: 0.9, sx: 40 }; if (x > -4 && x < -1.4 && y >= 1.6 && y < 5 - (x + 4) * 0.2) return { c: [0, 0, 0], rp: TOY, t: 0.45, h: 0.9, sp: 0.6, sx: 26 }; const fin = Math.hypot(x + 4.6, y) < 2 && x < -4; if (fin) return { c: [0, 0, 0], rp: CHROME, t: 0.55, h: 0.8, sp: 0.8, sx: 30 }; return null; };
      lay(g, -6.8, -2.2, 7.2, 5.2, [rg]);
    }

  }

  global.TFDinerDecor = { items: ITEMS, strew, repeat: 'cherry', repeatN: [3, 5], rare: ['raygun'], prefer: {}, areaPer: 80000, block: '.display,.hero,.keys,.console' };
})(window);
