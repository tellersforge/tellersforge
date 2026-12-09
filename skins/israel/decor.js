/* Hill Country House page decor (TFIsraelDecor): everyday things in a hill-country house: a round flatbread, an almond
 * twig in blossom, a small clay juglet lying on its side, a drop spindle wound with wool, almonds (the repeated item,
 * 3-5) and, rarely, a shepherd's sling. Painted per pixel through TFDecor.layers (light top left, contact and layer
 * shadows). No lettering, no sacred objects.
 */
(function (global) {
  'use strict';
  const ITEMS = { bread: { L: 22, T: 22 }, twig: { L: 34, T: 16 }, jug: { L: 22, T: 14 }, spindle: { L: 32, T: 12 }, almond: { L: 8, T: 5 }, sling: { L: 44, T: 12 } };
  const SIZE = { bread: 1.5, twig: 1.5, jug: 1.5, spindle: 1.45, almond: 1.9, sling: 1.4 };
  for (const k in ITEMS) { ITEMS[k].L *= SIZE[k] || 1; ITEMS[k].T *= SIZE[k] || 1; }
  const lay = (...a) => global.TFDecor.layers(...a);
  const hs = (i, j) => { let q = Math.imul(i * 374761393 + j * 668265263 + 977, 1274126177); q ^= q >>> 13; q = Math.imul(q, 1103515245); return ((q ^ (q >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy); return (hs(i, j) * (1 - ux) + hs(i + 1, j) * ux) * (1 - uy) + (hs(i, j + 1) * (1 - ux) + hs(i + 1, j + 1) * ux) * uy; };
  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const cyl = (v) => Math.sqrt(Math.max(0, 1 - v * v));
  const segD = (x, y, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, t = clamp01(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)); return [Math.hypot(x - ax - dx * t, y - ay - dy * t), t]; };
  const BREAD = [[120, 70, 30], [170, 112, 56], [206, 156, 96], [226, 192, 140], [244, 226, 196]];
  const BARK = [[56, 40, 30], [86, 64, 48], [116, 90, 70], [150, 124, 100], [200, 180, 160]];
  const PETAL = [[200, 170, 176], [226, 204, 208], [242, 230, 232], [250, 244, 244], [255, 255, 255]];
  const CLAY = [[96, 50, 34], [138, 76, 50], [166, 100, 70], [190, 132, 100], [214, 172, 146]];
  const WOOD = [[90, 60, 30], [130, 92, 52], [170, 128, 80], [200, 162, 112], [232, 206, 166]];
  const WOOL = [[150, 140, 120], [190, 180, 160], [216, 208, 190], [232, 226, 212], [248, 246, 238]];
  const NUT = [[90, 52, 26], [130, 82, 44], [168, 116, 70], [196, 150, 100], [230, 200, 160]];
  const CORD = [[70, 54, 36], [104, 82, 56], [140, 114, 82], [172, 148, 114], [214, 196, 166]];

  function strew(g, kind, r) { const s = SIZE[kind] || 1; g.save(); g.scale(s, s); paint(g, kind, r); g.restore(); }

  function paint(g, kind, r) {
    const off = r() * 300;
    if (kind === 'bread') {
      // a round flatbread baked on hot stones: pale and floury, puffed in soft bubbles, scorched brown where they
      // touched the stone, the edge a little uneven
      const br = (x, y) => { const a = Math.atan2(y, x), R = 9.5 * (1 + 0.04 * Math.sin(a * 3 + off) + 0.03 * Math.sin(a * 7)), d = Math.hypot(x, y) / R; if (d > 1) return null;
        const bub = vn(x * 0.6 + off, y * 0.6), scorch = bub > 0.68 ? (bub - 0.68) * 2.4 : 0;
        return { c: [0, 0, 0], rp: BREAD, t: 0.66 - scorch - (d > 0.85 ? 0.1 : 0), h: 1.6 * cyl(d) + bub * 0.8, sp: 0.05, sx: 8 }; };
      lay(g, -10.5, -10.5, 10.5, 10.5, [br]);
    } else if (kind === 'twig') {
      // an almond twig in blossom: a slim dark twig with a side shoot, three or four open five-petalled flowers, white
      // flushed pink at the heart, and a couple of buds
      const twig = (x, y) => { for (const [ax, ay, bx, by, w] of [[-16, 3, 14, -2, 0.75], [-2, 1, 6, 6, 0.5]]) { const [d] = segD(x, y, ax, ay, bx, by); if (d < w) return { c: [0, 0, 0], rp: BARK, t: 0.4, h: 1, sp: 0.1, sx: 10 }; } return null; };
      const fls = [[-9, 1.4, 3.4], [1, -0.6, 3.8], [6, 6, 3.2], [12, -3, 3]];
      const flower = (x, y) => { for (const [fx, fy, R] of fls) { const dx = x - fx, dy = y - fy, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx), pet = R * (0.55 + 0.45 * Math.pow(Math.abs(Math.cos(a * 2.5 + fx)), 0.6)); if (d < pet) {
            if (d < 0.9) return { c: [180, 80, 90], h: 2.2, m: 'matte' }; return { c: [0, 0, 0], rp: PETAL, t: 0.6 - (1 - d / pet) * 0.2, h: 1.8, sp: 0.1, sx: 10 }; } } return null; };
      const buds = (x, y) => { for (const [bx, by] of [[-13, 2.4], [15, -2.6]]) if (Math.hypot((x - bx) / 1.4, (y - by) / 1) < 1) return { c: [210, 140, 150], h: 1.6, m: 'matte', sp: 0.2, sx: 16 }; return null; };
      lay(g, -17, -7.5, 17, 10, [twig, buds, flower]);
    } else if (kind === 'jug') {
      // a small clay juglet on its side: a round body, a narrow neck with a flared lip, one loop handle, a red-brown
      // slip burnished in strokes
      const body = (x, y) => { const d = Math.hypot((x + 2) / 6.4, y / 5.6); if (d > 1) return null; const bur = hs(Math.floor(y * 1.2), Math.floor((x + 20) / 3)) * 0.1;
        return { c: [0, 0, 0], rp: CLAY, t: 0.42 + bur, h: 3.6 * cyl(d), sp: 0.14, sx: 9 }; };
      const neck = (x, y) => (x > 3.5 && x < 9 && Math.abs(y) < 1.6 + Math.max(0, x - 7.8) * 1.2) ? { c: [0, 0, 0], rp: CLAY, t: x > 8 ? 0.55 : 0.42, h: 2 * cyl(y / (1.6 + Math.max(0, x - 7.8) * 1.2)), sp: 0.1, sx: 9 } : null;
      const handle = (x, y) => { const d = Math.hypot((x - 3) / 2.6, (y + 4.6) / 2.2); return (d > 0.65 && d < 1 && y < -3.4) ? { c: [0, 0, 0], rp: CLAY, t: 0.45, h: 3, sp: 0.1, sx: 9 } : null; };
      lay(g, -9, -8, 11, 6.5, [body, neck, handle]);
    } else if (kind === 'spindle') {
      // a drop spindle: a slim wooden shaft through a round stone whorl, a fat cop of spun wool wound on above it,
      // and a strand of yarn trailing off
      const shaft = (x, y) => (x > -15 && x < 15 && Math.abs(y) < 0.6) ? { c: [0, 0, 0], rp: WOOD, t: 0.5, h: 1.2, sp: 0.2, sx: 14 } : null;
      const whorl = (x, y) => { const d = Math.hypot((x - 8) / 1.6, y / 4.2); if (d > 1) return null; if (Math.abs(y) < 0.5) return null; return { c: [0, 0, 0], rp: [[80, 76, 70], [120, 116, 108], [156, 150, 140], [188, 182, 172], [226, 222, 214]], t: 0.5, h: 2.6 * cyl(d), sp: 0.1, sx: 10 }; };
      const cop = (x, y) => { const d = Math.hypot((x + 2) / 7.5, y / 3.6); if (d > 1) return null; const wrap = Math.sin((x + y * 1.6) * 2.2) * 0.08; return { c: [0, 0, 0], rp: WOOL, t: 0.55 + wrap, h: 3.2 * cyl(d) + wrap, sp: 0.05, sx: 8 }; };
      const yarn = (x, y) => { if (x > -9 || x < -16) return null; const yy = y - 3.6 - Math.sin(x * 0.6) * 0.8; return Math.abs(yy) < 0.35 ? { c: [0, 0, 0], rp: WOOL, t: 0.5, h: 0.6, sp: 0.05, sx: 8 } : null; };
      lay(g, -16.5, -5, 16, 5.5, [shaft, cop, whorl, yarn]);
    } else if (kind === 'almond') {
      // one almond in its pitted brown skin: a flattened teardrop, pointed at one end
      g.rotate(r() * Math.PI * 2);
      const al = (x, y) => { const w = 2.3 * Math.sqrt(Math.max(0, 1 - ((x + 0.5) / 4) ** 2)) * (x > 0 ? 1 - x / 7 : 1); if (Math.abs(y) > w || x < -4.5 || x > 3.6) return null;
        const pit = hs(Math.floor(x * 2.4 + off), Math.floor(y * 2.4)) > 0.7 ? -0.05 : 0; return { c: [0, 0, 0], rp: NUT, t: 0.5 + pit, h: 1.6 * cyl(y / Math.max(0.1, w)) + pit, sp: 0.1, sx: 10 }; };
      lay(g, -5, -3, 4, 3, [al]);
    } else if (kind === 'sling') {
      // a shepherd's sling: two long braided wool cords running to a woven pouch in the middle, a finger loop at one
      // end, the braid showing as small slanted ridges
      const cordS = (x, y) => { for (const s of [-1, 1]) { const ax = s * 4, bx = s * 21, yy = y - (s < 0 ? 0.8 : -0.6) - Math.sin(x * 0.2) * 0.6; if ((s < 0 ? x < ax && x > bx : x > ax && x < bx) && Math.abs(yy) < 0.75) { const ridge = Math.sin((x + yy * 2) * 3) * 0.1; return { c: [0, 0, 0], rp: CORD, t: 0.5 + ridge, h: 1.1 + ridge, sp: 0.05, sx: 8 }; } } return null; };
      const loop = (x, y) => { const d = Math.hypot((x + 22.5) / 2.2, (y + 0.8) / 1.6); return (d > 0.6 && d < 1) ? { c: [0, 0, 0], rp: CORD, t: 0.5, h: 1, sp: 0.05, sx: 8 } : null; };
      const pouch = (x, y) => { const d = Math.hypot(x / 5, y / 3.2); if (d > 1) return null; const weave = ((Math.floor(x * 1.6) + Math.floor(y * 1.6)) & 1) ? 0.06 : -0.06; return { c: [0, 0, 0], rp: CORD, t: 0.42 + weave, h: 1.6 * cyl(d) + weave, sp: 0.05, sx: 8 }; };
      lay(g, -25, -4, 22, 4, [cordS, loop, pouch]);
    }
  }

  global.TFIsraelDecor = { items: ITEMS, strew, repeat: 'almond', repeatN: [3, 5], rare: ['sling'], prefer: {}, areaPer: 80000, block: '.display,.hero,.keys,.console' };
})(window);
