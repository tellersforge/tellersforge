/* Teller's Forge skin decor: "Rainforest Shelter". Small things lying on the barkcloth pages: a wild banana, a jewel
 * beetle, a parrot feather, a cacao pod, a wild fig, scarlet seeds (the repeated item, 3-5) and, rarely, a ground
 * stone adze head. Painted per pixel through TFDecor.layers. No lettering.
 */
(function (global) {
  'use strict';
  const ITEMS = { banana: { L: 26, T: 12 }, beetle: { L: 14, T: 10 }, feather: { L: 32, T: 10 }, pod: { L: 24, T: 12 }, fig: { L: 12, T: 12 }, seed: { L: 6, T: 6 }, adze: { L: 18, T: 10 } };
  const SIZE = { banana: 1.5, beetle: 1.6, feather: 1.6, pod: 1.5, fig: 1.6, seed: 2, adze: 1.6 };
  for (const k in ITEMS) { ITEMS[k].L *= SIZE[k] || 1; ITEMS[k].T *= SIZE[k] || 1; }
  const lay = (...a) => global.TFDecor.layers(...a);
  const hs = (i, j) => { let q = Math.imul(i * 374761393 + j * 668265263 + 977, 1274126177); q ^= q >>> 13; q = Math.imul(q, 1103515245); return ((q ^ (q >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy); return (hs(i, j) * (1 - ux) + hs(i + 1, j) * ux) * (1 - uy) + (hs(i, j + 1) * (1 - ux) + hs(i + 1, j + 1) * ux) * uy; };
  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const cyl = (v) => Math.sqrt(Math.max(0, 1 - v * v));
  const segD = (x, y, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, t = clamp01(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)); return [Math.hypot(x - ax - dx * t, y - ay - dy * t), t]; };
  const BAN = [[110, 90, 20], [176, 150, 40], [222, 198, 70], [240, 222, 120], [252, 244, 190]];
  const BEET = [[10, 30, 20], [20, 70, 50], [40, 120, 80], [90, 180, 120], [200, 250, 210]];
  const RED = [[90, 10, 10], [150, 24, 20], [200, 40, 30], [230, 90, 70], [250, 190, 170]];
  const BLUE = [[10, 30, 80], [20, 60, 140], [40, 100, 190], [100, 160, 230], [200, 230, 250]];
  const SHELL = [[70, 44, 26], [120, 80, 46], [170, 124, 80], [206, 170, 126], [240, 220, 190]];
  const POD = [[120, 60, 10], [180, 100, 20], [214, 146, 40], [236, 190, 80], [250, 230, 160]];
  const FIG = [[50, 20, 40], [86, 36, 64], [120, 60, 90], [160, 100, 120], [220, 180, 190]];
  const SEED = [[100, 6, 6], [160, 14, 10], [206, 30, 20], [236, 80, 60], [255, 220, 210]];
  const STONE = [[30, 34, 30], [56, 62, 56], [84, 90, 82], [120, 126, 116], [200, 206, 196]];

  function strew(g, kind, r) { const s = SIZE[kind] || 1; g.save(); g.scale(s, s); paint(g, kind, r); g.restore(); }

  function paint(g, kind, r) {
    const off = r() * 300;
    if (kind === 'banana') {
      // a small wild banana, ripe: a curved, faintly ridged yellow finger with a brown tip and a short green-brown stalk
      const ba = (x, y) => { const t = (x + 11) / 22; if (t < 0 || t > 1) return null; const cy = (t - 0.5) ** 2 * 10 - 2.5, w = 3.4 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.05 + 0.02)), 0.6), yy = y - cy; if (Math.abs(yy) > w) return null;
        const ridge = Math.abs(yy / w) > 0.33 && Math.abs(yy / w) < 0.4 ? -0.06 : 0, tip = t > 0.95 ? 0.3 : 0, spot = hs(Math.floor(x * 1.4 + off), Math.floor(y * 1.4)) > 0.93 ? 0.2 : 0;
        return { c: [0, 0, 0], rp: BAN, t: 0.55 + ridge - tip - spot, h: 2.4 * cyl(yy / w) + ridge, sp: 0.15, sx: 12 }; };
      const st = (x, y) => (x > -14 && x < -10 && Math.abs(y - 0.8 + (x + 10) * 0.5) < 0.9) ? { c: [90, 100, 50], h: 1, m: 'matte' } : null;
      lay(g, -14.5, -5, 12, 5, [ba, st]);
    } else if (kind === 'beetle') {
      // a jewel beetle: a glossy metallic green oval body split down the back, a small head and thin dark legs
      g.rotate(r() * Math.PI * 2);
      const body = (x, y) => { const dd = Math.hypot((x + 0.5) / 5, y / 3.2); if (dd > 1) return null; if (Math.abs(y) < 0.18 && x < 4) return { c: [10, 26, 16], h: 1.4, m: 'matte' }; return { c: [0, 0, 0], rp: BEET, t: 0.5, h: 2.2 * cyl(dd), sp: 0.9, sx: 40 }; };
      const head = (x, y) => Math.hypot((x - 5.2) / 1.4, y / 1.6) < 1 ? { c: [0, 0, 0], rp: BEET, t: 0.35, h: 1.4, sp: 0.6, sx: 30 } : null;
      const legs = (x, y) => { for (const [ax, sx] of [[-2, -1], [0.5, 0], [3, 1]]) for (const s of [-1, 1]) { const [dd] = segD(x, y, ax, s * 2.6, ax + sx * 1.6 - 0.5, s * 4.6); if (dd < 0.3) return { c: [16, 14, 10], h: 0.4, m: 'matte' }; } return null; };
      lay(g, -6, -5.5, 7, 5.5, [legs, body, head]);
    } else if (kind === 'feather') {
      // a parrot tail feather: scarlet along most of its length, turning blue at the tip, with a pale shaft
      const sh = (x, y) => (x > -16 && x < 15 && Math.abs(y - x * 0.03) < 0.32) ? { c: [0, 0, 0], rp: [[150, 120, 100], [190, 160, 140], [220, 200, 180], [236, 224, 210], [250, 246, 240]], t: 0.6, h: 1, sp: 0.2, sx: 14 } : null;
      const vane = (x, y) => { const t = (x + 12) / 27; if (t < 0 || t > 1) return null; const yy = y - x * 0.03, w = 2.6 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.6)), 0.6); if (Math.abs(yy) > w) return null;
        const barb = Math.sin((x - Math.abs(yy) * 1.8) * 4.5) * 0.04; return { c: [0, 0, 0], rp: t > 0.7 ? BLUE : RED, t: 0.5 + barb, h: 0.6 * cyl(yy / w) + barb, sp: 0.15, sx: 12 }; };
      lay(g, -16, -3.5, 16, 3.5, [vane, sh]);
    } else if (kind === 'pod') {
      // a ripe cacao pod: a plump oval, ridged lengthwise, ochre-yellow flushed orange, pointed at one end
      const pd = (x, y) => { const t = (x + 9) / 18; if (t < 0 || t > 1) return null; const w = 5 * Math.pow(Math.sin(Math.PI * t), 0.7) * (t > 0.6 ? 1 - (t - 0.6) * 0.6 : 1); if (Math.abs(y) > w) return null;
        const q = y / w, ridge = Math.cos(Math.asin(Math.max(-1, Math.min(1, q))) * 10) * 0.08; return { c: [0, 0, 0], rp: POD, t: 0.5 + ridge + (x > 3 ? -0.08 : 0), h: 3 * cyl(q) + ridge * 2, sp: 0.1, sx: 10 }; };
      const st = (x, y) => (x > -12 && x < -8.5 && Math.abs(y) < 0.9) ? { c: [90, 70, 40], h: 1, m: 'matte' } : null;
      lay(g, -12.5, -5.5, 9.5, 5.5, [pd, st]);
    } else if (kind === 'fig') {
      // a ripe wild fig: a soft purple-brown round fruit with pale speckles and a short stalk
      const fg = (x, y) => { const dd = Math.hypot(x / 5, (y - 0.3 * Math.max(0, -y)) / 5.3); if (dd > 1) return null; const sp = hs(Math.floor(x * 1.8 + off), Math.floor(y * 1.8)) > 0.9 ? 0.18 : 0; return { c: [0, 0, 0], rp: FIG, t: 0.45 + sp, h: 2.6 * cyl(dd), sp: 0.2, sx: 14 }; };
      const st = (x, y) => (Math.abs(x) < 0.7 && y > -7 && y < -4.5) ? { c: [80, 90, 50], h: 1, m: 'matte' } : null;
      lay(g, -5.5, -7.5, 5.5, 5.5, [fg, st]);
    } else if (kind === 'seed') {
      // a hard, glossy scarlet seed, heart-rounded, used for necklaces
      const sd = (x, y) => { const dd = Math.hypot(x / 2.2, y / 1.9); return dd < 1 ? { c: [0, 0, 0], rp: SEED, t: 0.5, h: 1.4 * cyl(dd), sp: 0.9, sx: 40 } : null; };
      lay(g, -2.6, -2.4, 2.6, 2.4, [sd]);
    } else if (kind === 'adze') {
      // a ground-stone adze head: a dark green stone blade, polished smooth, the cutting edge bevelled and paler
      const ad = (x, y) => { const t = (x + 8) / 16; if (t < 0 || t > 1) return null; const w = 1.6 + 2.6 * Math.pow(t, 0.7), ww = w * (t < 0.08 ? Math.sqrt(t / 0.08) : 1); if (Math.abs(y) > ww) return null;
        const bev = t > 0.84, mot = (vn(x * 0.7 + off, y * 0.7) - 0.5) * 0.18; return { c: [0, 0, 0], rp: STONE, t: (bev ? 0.62 : 0.44) + mot, h: bev ? 0.4 + 1.4 * (1 - t) / 0.16 : 1.8 * cyl(y / ww), sp: 0.45, sx: 20 }; };
      lay(g, -8.5, -5, 8.5, 5, [ad]);
    }
  }

  global.TFJungleDecor = { items: ITEMS, strew, repeat: 'seed', repeatN: [3, 5], rare: ['adze'], prefer: {}, areaPer: 80000, block: '.display,.hero,.keys,.console' };
})(window);
