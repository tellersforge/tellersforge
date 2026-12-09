/* Teller's Forge skin decor: "Topsy-Turvy Parlour". Things lying on the tea-stained paper: a red toadstool, a tiny blue bottle with a blank tag, a little gold key, an iced cake, a pink feather, sugar cubes (repeat) and, rarely, a gold pocket watch. Painted per pixel through TFDecor.layers. No lettering. */
(function (global) {
  'use strict';
  const ITEMS = { mushroom: { L: 12, T: 10 }, bottle: { L: 10, T: 12 }, key: { L: 12, T: 6 }, cake: { L: 8, T: 8 }, feather: { L: 18, T: 8 }, sugar: { L: 5, T: 5 }, watch: { L: 10, T: 14 } };
  const SIZE = { mushroom: 1.6, bottle: 1.6, key: 1.7, cake: 1.7, feather: 1.5, sugar: 2, watch: 1.6 };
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
    const MUSH = [[110, 10, 10], [170, 24, 20], [214, 50, 40], [236, 110, 90], [252, 200, 190]];
    const STALK = [[170, 160, 130], [206, 198, 172], [232, 226, 206], [244, 240, 228], [255, 254, 250]];
    const GLASS = [[60, 90, 120], [90, 130, 160], [130, 170, 196], [180, 210, 228], [240, 250, 255]];
    const GOLD = [[120, 80, 10], [180, 130, 30], [226, 182, 70], [246, 222, 130], [255, 250, 210]];
    const CAKE = [[150, 110, 70], [190, 150, 100], [220, 186, 140], [236, 214, 180], [252, 244, 230]];
    const ICING = [[200, 150, 170], [230, 190, 206], [246, 220, 230], [252, 238, 244], [255, 252, 254]];
    const PINK = [[170, 60, 90], [210, 100, 130], [236, 150, 170], [248, 196, 210], [255, 236, 242]];
    const SUGAR = [[190, 190, 186], [220, 220, 216], [240, 240, 236], [250, 250, 248], [255, 255, 255]];
    const PAPER = [[180, 160, 120], [214, 196, 160], [232, 220, 190], [242, 234, 212], [252, 248, 236]];
    if (kind === 'mushroom') {
      // a small toadstool: a domed red cap with white spots on a pale stalk, lying on its side
      const cp = (x, y) => { const dd = Math.hypot((x + 1) / 3.2, y / 4); if (dd > 1 || x > 1.2) return null; const spot = Math.hypot(((x * 1.1) % 2 + 2) % 2 - 1, ((y * 1.1 + Math.floor(x * 0.55)) % 2 + 2) % 2 - 1) < 0.38; return { c: [0, 0, 0], rp: spot ? STALK : MUSH, t: spot ? 0.7 : 0.5, h: 1.6 * cyl(dd), sp: 0.5, sx: 22 }; };
      const st = (x, y) => (x > 1 && x < 6 && Math.abs(y) < 1.1 + (x - 1) * 0.06) ? { c: [0, 0, 0], rp: STALK, t: 0.55, h: 1 * cyl(y / 1.3), sp: 0.2, sx: 12 } : null;
      lay(g, -4.4, -4.2, 6.4, 4.2, [st, cp]);
    } else if (kind === 'bottle') {
      // a tiny blue glass bottle with a cork and a blank paper tag tied round its neck
      const bt = (x, y) => { if (Math.abs(x) < 2.4 && y > -1 && y < 5) return { c: [0, 0, 0], rp: GLASS, t: 0.45 + (Math.abs(x + 1.3) < 0.35 ? 0.45 : 0), h: 1.2 * cyl(x / 2.4), sp: 0.9, sx: 40 }; if (Math.abs(x) < 0.9 && y > -3 && y <= -1) return { c: [0, 0, 0], rp: GLASS, t: 0.5, h: 0.8, sp: 0.9, sx: 40 }; if (Math.abs(x) < 0.8 && y > -4.4 && y <= -3) return { c: [0, 0, 0], rp: CAKE, t: 0.4, h: 0.9, sp: 0.1, sx: 10 }; if (x > 1.2 && x < 5.4 && y > -2.6 && y < -0.2 && !(Math.hypot(x - 1.9, y + 1.4) < 0.3)) return { c: [0, 0, 0], rp: PAPER, t: 0.6, h: 0.3, sp: 0.1, sx: 10 }; return null; };
      lay(g, -2.6, -4.6, 5.6, 5.2, [bt]);
    } else if (kind === 'key') {
      // a tiny gold key with a round bow
      const ky = (x, y) => { const rr = Math.hypot(x + 4, y); if (rr < 1.8 && rr > 0.8) return { c: [0, 0, 0], rp: GOLD, t: 0.6, h: 0.8, sp: 0.8, sx: 30 }; if (x > -2.3 && x < 4.5 && Math.abs(y) < 0.4) return { c: [0, 0, 0], rp: GOLD, t: 0.6, h: 0.6, sp: 0.8, sx: 30 }; if (x > 2.8 && x < 4.5 && y > 0 && y < 1.8 && !(x > 3.4 && x < 3.9 && y > 0.8)) return { c: [0, 0, 0], rp: GOLD, t: 0.55, h: 0.6, sp: 0.8, sx: 30 }; return null; };
      lay(g, -6, -2, 4.8, 2.2, [ky]);
    } else if (kind === 'cake') {
      // a small square cake with pink icing and a few currants on top, seen from above at a slant
      const ck = (x, y) => { if (Math.abs(x) > 3.4 || Math.abs(y) > 3.4) return null; const side = y > 2.2; const cur = !side && Math.hypot(x, y + 0.4) < 1.1; return { c: [0, 0, 0], rp: side ? CAKE : cur ? [[90, 0, 10], [150, 10, 20], [200, 30, 40], [236, 110, 110], [255, 210, 210]] : ICING, t: side ? 0.45 : 0.55, h: side ? 0.6 : 1.1, sp: side ? 0.1 : 0.5, sx: 20 }; };
      lay(g, -3.6, -3.6, 3.6, 3.6, [ck]);
    } else if (kind === 'feather') {
      // a soft pink feather with a pale quill
      const ft = (x, y) => { const t = (x + 8) / 16; if (t < 0 || t > 1) return null; const yy = y - t * t * 1.2, w = 2.2 * Math.sin(Math.PI * Math.pow(t, 0.6)); if (Math.abs(yy) < 0.16) return { c: [0, 0, 0], rp: STALK, t: 0.6, h: 0.5, sp: 0.2, sx: 16 }; if (Math.abs(yy) > w) return null; return { c: [0, 0, 0], rp: PINK, t: 0.5 + Math.sin((x - Math.abs(yy) * 1.6) * 3) * 0.06, h: 0.4, sp: 0.1, sx: 10 }; };
      lay(g, -8.5, -2.6, 8.5, 3.6, [ft]);
    } else if (kind === 'sugar') {
      // a sugar cube, white and grainy, seen slightly from the side
      g.rotate((r() - 0.5) * 1.2);
      const sg = (x, y) => { if (Math.abs(x) > 1.8 || Math.abs(y) > 1.8) return null; const gr = (hs(Math.floor(x * 4 + off), Math.floor(y * 4)) - 0.5) * 0.12; return { c: [0, 0, 0], rp: SUGAR, t: (y > 1 ? 0.35 : x > 1 ? 0.45 : 0.6) + gr, h: 1, sp: 0.2, sx: 10 }; };
      lay(g, -2, -2, 2, 2, [sg]);
    } else if (kind === 'watch') {
      // a gold pocket watch: a round case with a white dial, two hands and a winding crown and ring
      const wt = (x, y) => { const rr = Math.hypot(x, y); if (rr < 4.2) { if (rr > 3.4) return { c: [0, 0, 0], rp: GOLD, t: 0.6, h: 1, sp: 0.8, sx: 30 }; const [h1] = segD(x, y, 0, 0, 0, -2.4), [h2] = segD(x, y, 0, 0, 1.6, 0.8), tick = rr > 2.8 && Math.abs(Math.sin(Math.atan2(y, x) * 6)) < 0.12; return { c: [0, 0, 0], rp: STALK, t: (h1 < 0.22 || h2 < 0.25 || tick) ? 0.02 : 0.65, h: 0.4, sp: 0.4, sx: 20 }; } if (Math.abs(x) < 0.8 && y < -4 && y > -5.2) return { c: [0, 0, 0], rp: GOLD, t: 0.6, h: 0.8, sp: 0.8, sx: 30 }; const ri = Math.hypot(x, y + 6.4); if (ri < 1.4 && ri > 0.8) return { c: [0, 0, 0], rp: GOLD, t: 0.6, h: 0.6, sp: 0.8, sx: 30 }; return null; };
      lay(g, -4.4, -8, 4.4, 4.4, [wt]);
    }

  }

  global.TFWonderDecor = { items: ITEMS, strew, repeat: 'sugar', repeatN: [3, 5], rare: ['watch'], prefer: {}, areaPer: 80000, block: '.display,.hero,.keys,.console' };
})(window);
