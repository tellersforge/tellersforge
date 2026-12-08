/* Teller's Forge skins: page decor (shared).
 * Small things lying on the pages, painted on a clear canvas laid over each
 * page (behind nothing that matters: every spot used is kept clear of text,
 * buttons, pictures and inputs by 10 px, and of the page edges).
 * Rules (Danny, 2026-12-08):
 *  - items typify the theme's core focus (any subject: war, trade, food,
 *    learning, craft, myth...), lying casually, flat, with small shadows;
 *  - each kind is used once across all pages, on a random page and spot;
 *  - one small common kind (opt.repeat) turns up several times;
 *  - tools (opt.rare) appear only about a quarter of the time each;
 *  - never over text or buttons.
 * Usage: TFDecor.dress(pageElements, seed, { items, strew, repeat, rare }).
 *   items: { kind: { L, T } } (length and thickness in CSS px, unrotated)
 *   block: extra CSS selector of things inside a page to keep clear (e.g. a
 *   nested card that is a page of its own)
 *   strew(g, kind, rand): draws one item centred at (0,0) along +x, in CSS
 *   px (g.__sc = devicePixelRatio for shadow sizes).
 */
(function (global) {
  'use strict';
  const mulberry32 = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  // Danny: never too many items in one place. Each page holds at most one item per
  // opt.areaPer square CSS px (default 110000, about 330 x 330), and items keep
  // opt.gap px (default 70) of clear space between them; what doesn't fit is left out.
  function dress(faces, seed, opt) {
    const dpr = global.devicePixelRatio || 1, r = mulberry32(seed * 13 + 977), pages = [];
    const ITEMS = opt.items, strew = opt.strew, rare = opt.rare || [], rareP = opt.rareP == null ? 0.25 : opt.rareP;
    faces.forEach(f => {
      if (!f) return;
      const old = f.querySelector(':scope > canvas.tf-decor'); if (old) old.remove();
      const fr = f.getBoundingClientRect(), cw = fr.width, ch = fr.height, G = 6, nx = Math.ceil(cw / G), ny = Math.ceil(ch / G), occ = new Uint8Array(nx * ny);
      if (cw < 60 || ch < 60) return;
      const mark = (x0, y0, x1, y1, pad) => { for (let y = Math.max(0, Math.floor((y0 - pad) / G)); y < Math.min(ny, Math.ceil((y1 + pad) / G)); y++) for (let x = Math.max(0, Math.floor((x0 - pad) / G)); x < Math.min(nx, Math.ceil((x1 + pad) / G)); x++) occ[y * nx + x] = 1; };
      const edge = opt.edge || 22;
      mark(0, 0, cw, edge, 0); mark(0, ch - edge, cw, ch, 0); mark(0, 0, edge, ch, 0); mark(cw - edge, 0, cw, ch, 0);
      const tw = document.createTreeWalker(f, NodeFilter.SHOW_TEXT); let n;
      while ((n = tw.nextNode())) { if (!n.nodeValue.trim()) continue; const rg = document.createRange(); rg.selectNodeContents(n); for (const rc of rg.getClientRects()) mark(rc.left - fr.left, rc.top - fr.top, rc.right - fr.left, rc.bottom - fr.top, 10); }
      f.querySelectorAll('button,canvas:not(.stain):not(.tf-decor),img,svg,input,select,textarea,.display,.led,.rule,.turn,.btn,.lifted,.hero,.qr' + (opt.block ? ',' + opt.block : '')).forEach(el => { const rc = el.getBoundingClientRect(); mark(rc.left - fr.left, rc.top - fr.top, rc.right - fr.left, rc.bottom - fr.top, 10); });
      const free = (x0, y0, x1, y1) => { for (let y = Math.floor(y0 / G); y <= Math.floor(y1 / G); y++) for (let x = Math.floor(x0 / G); x <= Math.floor(x1 / G); x++) { if (x < 0 || y < 0 || x >= nx || y >= ny || occ[y * nx + x]) return false; } return true; };
      pages.push({ f, cw, ch, mark, free, placed: [], cap: Math.max(1, Math.floor(cw * ch / (opt.areaPer || 110000))) });
    });
    if (!pages.length) return;
    const list = Object.keys(ITEMS).filter(k => k !== opt.repeat && (!rare.includes(k) || r() < rareP));
    for (let k = list.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [list[k], list[j]] = [list[j], list[k]]; }
    if (opt.repeat) { const [a, b] = opt.repeatN || [4, 6], nrep = a + Math.floor(r() * (b - a + 1)); for (let k = 0; k < nrep; k++) list.splice(Math.floor(r() * (list.length + 1)), 0, opt.repeat); }
    // opt.prefer = { kind: { page, x0, x1, y0, y1, ang } }: try that kind first, inside that box of that page
    // (fractions of the page; page = index into faces), at a small angle; falls back to anywhere if it won't fit
    const pref = opt.prefer || {};
    for (const k of Object.keys(pref)) { const at = list.indexOf(k); if (at > 0) { list.splice(at, 1); list.unshift(k); } }
    for (const kind of list) {
      const it = ITEMS[kind], pf = pref[kind], pp = pf && pages.find(q => q.f === faces[pf.page]);
      if (pp && pp.placed.length < pp.cap) {
        let ok = false;
        for (let t = 0; t < 4000 && !ok; t++) {
          const ang = (r() - 0.5) * (pf.ang == null ? 0.2 : pf.ang), bw = Math.abs(Math.cos(ang)) * it.L + Math.abs(Math.sin(ang)) * it.T, bh = Math.abs(Math.sin(ang)) * it.L + Math.abs(Math.cos(ang)) * it.T;
          const x = (pf.x0 + r() * (pf.x1 - pf.x0)) * pp.cw, y = (pf.y0 + r() * (pf.y1 - pf.y0)) * pp.ch;
          if (pp.free(x - bw / 2, y - bh / 2, x + bw / 2, y + bh / 2)) { pp.placed.push({ kind, x, y, ang }); pp.mark(x - bw / 2, y - bh / 2, x + bw / 2, y + bh / 2, opt.gap == null ? 70 : opt.gap); ok = true; }
        }
        if (ok) continue;
      }
      for (let t = 0; t < 120; t++) {
        const open = pages.filter(q => q.placed.length < q.cap); if (!open.length) break;
        const p = open[Math.floor(r() * open.length)];
        const ang = (r() - 0.5) * 0.9, bw = Math.abs(Math.cos(ang)) * it.L + Math.abs(Math.sin(ang)) * it.T, bh = Math.abs(Math.sin(ang)) * it.L + Math.abs(Math.cos(ang)) * it.T;
        if (bw > p.cw || bh > p.ch) continue;
        const x = bw / 2 + r() * (p.cw - bw), y = bh / 2 + r() * (p.ch - bh);
        if (p.free(x - bw / 2, y - bh / 2, x + bw / 2, y + bh / 2)) { p.placed.push({ kind, x, y, ang }); p.mark(x - bw / 2, y - bh / 2, x + bw / 2, y + bh / 2, opt.gap == null ? 70 : opt.gap); break; }
      }
    }
    for (const p of pages) {
      if (!p.placed.length) continue;
      const c = document.createElement('canvas'); c.className = 'tf-decor';
      c.width = Math.round(p.cw * dpr); c.height = Math.round(p.ch * dpr);
      c.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:0';
      const g = c.getContext('2d'); g.__sc = dpr;
      for (const q of p.placed) { g.save(); g.scale(dpr, dpr); g.translate(q.x, q.y); g.rotate(q.ang); strew(g, q.kind, r); g.restore(); }
      if (getComputedStyle(p.f).position === 'static') p.f.style.position = 'relative';
      p.f.insertBefore(c, p.f.firstChild);
    }
  }

  global.TFDecor = { dress };
})(window);
