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

  // ---------------------------------------------------------------------
  // SWEPT TUBE, painted per pixel (Danny 2026-12-08: the pistol's wood read flat, its steel as plastic, its brass as
  // flat yellow). A part is a spine (a list of points) with a radius along it; each pixel finds its nearest spot on
  // the spine, so it knows how far along it is and where across the rounded section it sits; from that a normal.
  //  walnut: grain lines running along the spine, bent by noise, pores, darker heartwood streaks, an oiled satin
  //    sheen, darker toward the edges of the rounded section;
  //  steel / brass: a metal is mostly what it reflects, so the reflected direction samples a simple room (bright
  //    sky band above a hard horizon, dark floor), tinted by the metal; fine polishing lines along the spine; brass
  //    gets warm tarnish in patches. Lit from the top left like everything else.
  // ---------------------------------------------------------------------
  function tube(g, pts, radAt, mat, r, opt) {   // (moved here from the Captain's Cabin decor so every skin can use it)
    opt = opt || {};
    const T = g.getTransform(), px = Math.hypot(T.a, T.b) || 1, rot = Math.atan2(T.b, T.a);
    const n = pts.length, cum = [0]; for (let i = 1; i < n; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const len = cum[n - 1]; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    pts.forEach((p, i) => { const rr = radAt(cum[i] / len) + 1; x0 = Math.min(x0, p[0] - rr); y0 = Math.min(y0, p[1] - rr); x1 = Math.max(x1, p[0] + rr); y1 = Math.max(y1, p[1] + rr); });
    const W = Math.ceil((x1 - x0) * px), H = Math.ceil((y1 - y0) * px), oc = document.createElement('canvas'); oc.width = W; oc.height = H;
    const og = oc.getContext('2d'), im = og.createImageData(W, H), dd = im.data;
    // light in the part's own frame (the item may be turned on the page)
    const Lw = [-0.45, -0.6, 0.66], c = Math.cos(-rot), sn = Math.sin(-rot), Lm = Math.hypot(...Lw), L = [(Lw[0] * c - Lw[1] * sn) / Lm, (Lw[0] * sn + Lw[1] * c) / Lm, Lw[2] / Lm];
    const hs = (i, j) => { let q = Math.imul(i * 374761393 + j * 668265263 + 977, 1274126177); q ^= q >>> 13; q = Math.imul(q, 1103515245); return ((q ^ (q >>> 16)) >>> 0) / 4294967296; };
    const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy); return (hs(i, j) * (1 - ux) + hs(i + 1, j) * ux) * (1 - uy) + (hs(i, j + 1) * (1 - ux) + hs(i + 1, j + 1) * ux) * uy; };
    const off = r() * 500, flat = opt.flat || 0;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const x = x0 + (X + 0.5) / px, y = y0 + (Y + 0.5) / px;
      let best = 1e9, bi = 0, bt = 0;
      for (let i = 0; i < n - 1; i++) { const ax = pts[i][0], ay = pts[i][1], bx = pts[i + 1][0] - ax, by = pts[i + 1][1] - ay, l2 = bx * bx + by * by || 1e-6; let t = ((x - ax) * bx + (y - ay) * by) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t; const dx = x - ax - bx * t, dy = y - ay - by * t, d = dx * dx + dy * dy; if (d < best) { best = d; bi = i; bt = t; } }
      const ax = pts[bi][0], ay = pts[bi][1], bx = pts[bi + 1][0] - ax, by = pts[bi + 1][1] - ay, bl = Math.hypot(bx, by) || 1e-6, tx = bx / bl, ty = by / bl;
      const s = (cum[bi] + bt * bl) / len, R = radAt(s), dx = x - ax - bx * bt, dy = y - ay - by * bt, side = dx * -ty + dy * tx, ad = Math.abs(side);
      // ends are rounded (a hemisphere), so a part never stops in a square cut
      const endCap = (bi === 0 && bt === 0) || (bi === n - 2 && bt === 1), rd = Math.hypot(dx, dy);
      if (endCap ? rd > R : ad > R) continue;
      const aa = Math.min(1, (R - (endCap ? rd : ad)) * px), u = side / R;
      let nx, ny, nz;
      if (endCap) { nx = dx / R; ny = dy / R; nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)) * (1 - flat) + flat; }
      else { const w = Math.sqrt(Math.max(0, 1 - u * u)) * (1 - flat) + flat; nx = -ty * u; ny = tx * u; nz = w; }
      { const m = Math.hypot(nx, ny, nz); nx /= m; ny /= m; nz /= m; }
      const along = s * len, dif = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]);
      let cr, cg, cb;
      if (mat === 'walnut' || mat === 'horn') {
        const wob = (vn(along * 0.25 + off, u * 2) - 0.5) * 2.2 + (vn(along * 0.08 + off, 3) - 0.5) * 3;
        const gl = Math.abs(Math.sin((u * 3.2 + wob) * Math.PI)), line = Math.pow(1 - gl, 6), streak = vn(along * 0.05 + off, u * 1.5 + 9);
        const pore = hs(Math.floor(along * 3), Math.floor((u + 1) * R * 3)) < 0.06 ? 0.75 : 1;
        let k = (0.95 - 0.42 * line) * (0.75 + 0.45 * streak) * pore;
        cr = 112 * k; cg = 66 * k; cb = 34 * k;
        if (mat === 'horn') {   // cow horn: creamy, translucent amber toward the tip, dark streaks running along it
          const tip = opt.tipAt == null ? s : Math.abs(s - opt.tipAt), stk = Math.pow(vn(along * 0.12 + off, u * 3 + 2), 3);
          const b0 = [236, 218, 176], b1 = [170, 112, 48]; const m2 = Math.min(1, tip * 1.2);
          cr = (b0[0] * (1 - m2) + b1[0] * m2) * (1 - 0.65 * stk); cg = (b0[1] * (1 - m2) + b1[1] * m2) * (1 - 0.7 * stk); cb = (b0[2] * (1 - m2) + b1[2] * m2) * (1 - 0.75 * stk);
        }
        const hz = L[2] + 1, hm = Math.hypot(L[0], L[1], hz), sp = Math.pow(Math.max(0, (nx * L[0] + ny * L[1] + nz * hz) / hm), 22) * 0.32;
        const sh2 = 0.42 + 0.75 * dif, sp2 = mat === 'horn' ? sp * 1.8 : sp; cr = cr * sh2 + 255 * sp2; cg = cg * sh2 + 230 * sp2; cb = cb * sh2 + 190 * sp2;
      } else {
        // reflected view direction; the room: a bright sky band above, a hard horizon, a dark warm floor
        const ry = 2 * nz * ny, rz = 2 * nz * nz - 1, rx = 2 * nz * nx, lit = -(rx * L[0] + ry * L[1]) * 0.5 + 0.5;
        const hor = ry + 0.15 * rz;
        let E = hor < -0.25 ? 1.15 - 0.45 * Math.min(1, (-hor - 0.25) / 0.6) : hor < -0.15 ? 1.15 - (hor + 0.25) / 0.1 * 1.0 : 0.15 + 0.2 * Math.max(0, Math.min(1, hor * 1.5)) * (hor > 0.55 ? 0.4 : 1);
        E = E * (0.55 + 0.65 * lit) + 0.04;
        const hz = L[2] + 1, hm = Math.hypot(L[0], L[1], hz); E += Math.pow(Math.max(0, (nx * L[0] + ny * L[1] + nz * hz) / hm), 60) * 0.9;   // the sun's own hot glint
        const tint = mat === 'brass' ? [255, 214, 136] : [196, 204, 214], tar = mat === 'brass' ? Math.max(0, vn(along * 0.3 + off, u * 2 + 4) - 0.45) * 1.4 : 0;
        const brush = 0.94 + 0.06 * hs(Math.floor(along * 0.5), Math.floor((u + 1) * R * px * 0.9));
        cr = tint[0] * E * brush; cg = tint[1] * E * brush; cb = tint[2] * E * brush;
        if (tar > 0) { cr = cr * (1 - tar * 0.5) + 120 * tar * 0.5; cg = cg * (1 - tar * 0.5) + 96 * tar * 0.5; cb = cb * (1 - tar * 0.5) + 52 * tar * 0.5; }
        const edge = 1 - 0.4 * Math.pow(Math.abs(u), 6); cr *= edge; cg *= edge; cb *= edge;
      }
      const o = (Y * W + X) * 4; dd[o] = Math.min(255, cr); dd[o + 1] = Math.min(255, cg); dd[o + 2] = Math.min(255, cb); dd[o + 3] = 255 * aa;
    }
    og.putImageData(im, 0, 0);
    if (opt.shadow !== false) { g.save(); g.shadowColor = 'rgba(40,26,10,0.45)'; g.shadowOffsetX = 1.3 * px / (g.__sc || 1) * (g.__sc || 1) / px * (g.__sc || 1); g.shadowOffsetY = 1.7 * (g.__sc || 1); g.shadowBlur = 2.2 * (g.__sc || 1); g.drawImage(oc, x0, y0, W / px, H / px); g.restore(); }
    else g.drawImage(oc, x0, y0, W / px, H / px);
  }

  // ---------------------------------------------------------------------
  // LAYERED SHAPES, painted per pixel (for curved, soft or folded things: a fan's pleats, petals, a gilt mask).
  // shapes: bottom to top, each f(x, y) -> null (not here) or { c: [r,g,b], h: height in units, m: 'matte' | 'gold'
  // | 'raw', sp: sheen 0..1, sx: sheen exponent }. The top shape at each pixel is lit from the top left with a normal
  // taken from its own height field; 'gold' reflects the same simple room the tube uses; 'raw' keeps c as given.
  // Each shape casts a tight contact shadow on what lies under it, feathered outward, and on the page.
  // ---------------------------------------------------------------------
  function layers(g, x0, y0, x1, y1, shapes, opt) {
    opt = opt || {};
    const T = g.getTransform(), px = Math.hypot(T.a, T.b) || 1, rot = Math.atan2(T.b, T.a), N = shapes.length;
    const W = Math.ceil((x1 - x0) * px), H = Math.ceil((y1 - y0) * px);
    const idx = new Int16Array(W * H).fill(-1), hb = new Float32Array(W * H), col = new Float32Array(W * H * 3), mt = new Uint8Array(W * H), spb = new Float32Array(W * H * 2);
    const Lw = [-0.45, -0.6, 0.66], cr = Math.cos(-rot), sr = Math.sin(-rot), Lm = Math.hypot(...Lw);
    const L = [(Lw[0] * cr - Lw[1] * sr) / Lm, (Lw[0] * sr + Lw[1] * cr) / Lm, Lw[2] / Lm], sd = Math.hypot(L[0], L[1]), SX = -L[0] / sd, SY = -L[1] / sd;
    const top = (x, y) => { for (let i = N - 1; i >= 0; i--) if (shapes[i](x, y)) return i; return -1; };
    const MT = { matte: 0, gold: 1, raw: 2 }, rpb = new Array(W * H), tb = new Float32Array(W * H), ab = new Float32Array(W * H).fill(1);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const x = x0 + (X + 0.5) / px, y = y0 + (Y + 0.5) / px, p = Y * W + X;
      for (let i = N - 1; i >= 0; i--) { const q = shapes[i](x, y); if (!q) continue;
        idx[p] = i; hb[p] = q.h || 0; col[p * 3] = q.c[0]; col[p * 3 + 1] = q.c[1]; col[p * 3 + 2] = q.c[2]; mt[p] = MT[q.m || 'matte']; if (q.rp) { rpb[p] = q.rp; tb[p] = q.t; } if (q.a != null) ab[p] = q.a; spb[p * 2] = q.sp == null ? 0.1 : q.sp; spb[p * 2 + 1] = q.sx || 10; break; }
    }
    const oc = document.createElement('canvas'); oc.width = W; oc.height = H;
    const og = oc.getContext('2d'), im = og.createImageData(W, H), dd = im.data, lift = opt.lift || 1;
    const shade = (x, y, i, ks) => { let n = 0; for (const k of ks) { const j = top(x - SX * k * lift, y - SY * k * lift); if (j > i) n++; } return n / ks.length; };
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const p = Y * W + X, i = idx[p], x = x0 + (X + 0.5) / px, y = y0 + (Y + 0.5) / px, o = p * 4;
      if (i < 0) { const a = 0.5 * shade(x, y, -1, [0.35, 0.7]) + 0.22 * shade(x, y, -1, [1.2, 1.8, 2.5]); if (a > 0) { dd[o] = 46; dd[o + 1] = 30; dd[o + 2] = 12; dd[o + 3] = Math.round(a * 255); } continue; }
      const same = q => idx[q] === i ? hb[q] : hb[p];
      const hx = (same(X < W - 1 ? p + 1 : p) - same(X > 0 ? p - 1 : p)) * 0.5 * px, hy = (same(Y < H - 1 ? p + W : p) - same(Y > 0 ? p - W : p)) * 0.5 * px;
      const nl = Math.hypot(hx, hy, 1), nx = -hx / nl, ny = -hy / nl, nz = 1 / nl;
      const dif = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]), hz = L[2] + 1, hm = Math.hypot(L[0], L[1], hz), hd = Math.max(0, (nx * L[0] + ny * L[1] + nz * hz) / hm);
      const sh = 0.38 * shade(x, y, i, [0.3, 0.6]) + 0.16 * shade(x, y, i, [1.1, 1.7]);
      let r0 = col[p * 3], g0 = col[p * 3 + 1], b0 = col[p * 3 + 2];
      if (mt[p] === 0) { const k = 0.5 + 0.62 * dif, s2 = Math.pow(hd, spb[p * 2 + 1]) * spb[p * 2]; r0 = r0 * k + 255 * s2; g0 = g0 * k + 245 * s2; b0 = b0 * k + 225 * s2; }
      else if (mt[p] === 1) {
        // gilding on a mostly flat thing: a warm mid gold facing up, bright where it turns toward the light, deep
        // where it turns away, a tight hot glint (a flat-facing tube room would read as dull brown here)
        const tl = (nx * L[0] + ny * L[1]) / Math.max(1e-6, Math.hypot(L[0], L[1])) / Math.max(0.05, Math.hypot(nx, ny) + 0.05), tilt = Math.hypot(nx, ny);
        const E = 0.36 + 0.42 * dif + 0.55 * Math.max(0, tl) * Math.min(1, tilt * 3) - 0.3 * Math.max(0, -tl) * Math.min(1, tilt * 3) + Math.pow(hd, 60) * 0.9;
        r0 = r0 * E; g0 = g0 * E; b0 = b0 * E;
      }
      // a colour ramp (deep crevice .. rim highlight): light and shadow move along the ramp instead of darkening the
      // colour, so a yellow petal's shade warms to amber rather than going grey (Danny's rose painting method)
      if (rpb[p]) { const R2 = rpb[p], n2 = R2.length - 1, s3 = Math.pow(hd, spb[p * 2 + 1]) * spb[p * 2]; let t = Math.min(1, Math.max(0, tb[p] + (dif - 0.62) * 0.85 - sh * 1.1)) * n2; if (!(t >= 0)) t = n2 / 2; const k0 = Math.min(n2 - 1, Math.floor(t)), f = t - k0;
        for (let c = 0; c < 3; c++) dd[o + c] = Math.min(255, R2[k0][c] + (R2[k0 + 1][c] - R2[k0][c]) * f + 255 * s3); dd[o + 3] = 255; continue; }
      const k2 = 1 - sh; dd[o] = Math.min(255, r0 * k2); dd[o + 1] = Math.min(255, g0 * k2); dd[o + 2] = Math.min(255, b0 * k2); dd[o + 3] = Math.round(255 * Math.min(1, ab[p] + sh * 0.6));   // a < 1: glass, the page shows through
    }
    // soften the outline: an edge pixel (a neighbour is bare page) takes part of the page's look
    for (let Y = 1; Y < H - 1; Y++) for (let X = 1; X < W - 1; X++) { const p = Y * W + X; if (idx[p] < 0) continue; let n = 0; if (idx[p - 1] < 0) n++; if (idx[p + 1] < 0) n++; if (idx[p - W] < 0) n++; if (idx[p + W] < 0) n++; if (n) dd[p * 4 + 3] = Math.max(0, dd[p * 4 + 3] - n * 40); }
    og.putImageData(im, 0, 0);
    g.drawImage(oc, x0, y0, x1 - x0, y1 - y0);
  }
  // ---------------------------------------------------------------------
  // BRASS CARTRIDGE CASE: the Patriot UI casing method (Danny, 2026-12-01),
  // re-implemented here for canvas (that UI shares no code); shared by every skin (moved from the Wildlands decor). A measured
  // bottleneck profile; polished brass drawn as reflection bands along the
  // length (a polished cylinder reflects the room as bands set only by which
  // way the surface faces, from a fitted environment map); lit by a light at
  // infinity (upper left), so each case is lit for its own angle on the page;
  // drawn tarnished (bands widened and dimmed, warm haze, at half strength),
  // then polished again through rubbed-clean patches (about 57% shiny);
  // short scratches as a light line with a dark twin; dark outline.
  // ---------------------------------------------------------------------
  const SEC = [[0, 2.11, 21.63, 32.85, 'neck'], [2.11, 4.23, 32.85, 36.83, 'neck'], [4.23, 6.34, 36.83, 37.95, 'neck'], [6.34, 90.85, 37.95, 38.27, 'neck'],
    [90.85, 100.36, 38.27, 40.76, 'shoulder'], [100.36, 139.45, 40.76, 54.23, 'shoulder'], [139.45, 144.73, 54.23, 54.95, 'shoulder'], [144.73, 164.8, 54.95, 55.34, 'body'],
    [164.8, 334.89, 55.34, 57.18, 'body'], [334.89, 501.8, 57.18, 59.97, 'body'], [501.8, 507.08, 59.97, 59.1, 'body'], [507.08, 517.65, 59.1, 52.7, 'chamfer'],
    [517.65, 526.1, 52.7, 51.8, 'groove'], [526.1, 529.27, 51.8, 52.17, 'groove'], [529.27, 532.44, 52.17, 57.63, 'bevel'], [532.44, 533.49, 57.63, 58.55, 'bevel'],
    [533.49, 536.66, 58.55, 59.05, 'rim'], [536.66, 541.94, 59.05, 57.47, 'rim'], [541.94, 545.11, 57.47, 53.48, 'rim'], [545.11, 546.17, 53.48, 49.51, 'rim'], [546.17, 548.28, 49.51, 30.68, 'rim']];
  const CLEN = 548.28;
  const TINT = { neck: [242, 200, 155], shoulder: [262, 224, 168], body: [279, 244, 180], groove: [262, 228, 168], chamfer: [270, 236, 172], bevel: [232, 198, 140], rim: [270, 236, 172] };
  const GAIN = { neck: 0.9, shoulder: 0.95, body: 1, groove: 0.82, chamfer: 0.9, bevel: 0.7, rim: 0.85 };
  const BEVEL = { width: 0.55, gain: 0.7, matte: 0.35 }, TARNISH_K = 0.5, MATTE_PHOTO = 0.4, ENV_BASE = 0.611, NSAMP = 25;
  const ENV = [[-0.66, 0.21, 0.25], [0.716, 0.426, -0.802], [0.361, 0.618, 0.761], [-1.95, 0.501, 0.311]].map(([o, w, s]) => [o, w / (1 + 1.8 * MATTE_PHOTO), s]);
  const SUN = (() => { const v = [-0.5, -0.62, 0.9], m = Math.hypot(...v); return v.map(c => c / m); })();
  const SLICES = (() => { const out = []; SEC.forEach(([x0, x1, r0, r1], i) => { const n = Math.abs(r1 - r0) / (x1 - x0) > 0.05 ? Math.max(2, Math.ceil((x1 - x0) / 3)) : 1;
    for (let k = 0; k < n; k++) out.push({ i, a: x0 + (x1 - x0) * k / n, b: x0 + (x1 - x0) * (k + 1) / n, r: r0 + (r1 - r0) * (k + 0.5) / n }); }); return out; })();
  function casing(g, len, r, sc) {
    const u = len / CLEN, m0 = 0.2 + 0.2 * r();
    // the case's angle on the page, from the canvas transform, sets how the light falls on it
    const T = g.getTransform(), rot = Math.atan2(T.b, T.a), a = -rot;
    const L = [SUN[0] * Math.cos(a) - SUN[1] * Math.sin(a), SUN[0] * Math.sin(a) + SUN[1] * Math.cos(a), SUN[2]];
    const phiL = Math.atan2(L[1], L[2]), along = 1 - 0.45 * L[0] * L[0], gs = (x, w) => Math.exp(-(x * x) / (2 * w * w));
    const grad = (sl, mBase) => {
      const [x0, x1, r0, r1, kind] = SEC[sl.i], slope = (r1 - r0) / (x1 - x0), tint = TINT[kind];
      const matte = Math.min(1, TARNISH_K * (mBase + (kind === 'bevel' && mBase ? BEVEL.matte : 0)));
      const wk = (kind === 'bevel' ? BEVEL.width : 1) * (1 + 1.8 * matte), gk = (kind === 'bevel' ? BEVEL.gain : GAIN[kind]) * (1 - 0.15 * (matte - TARNISH_K * MATTE_PHOTO));
      const tilt = Math.atan(-slope), turn = 1 + 0.9 * Math.sin(tilt) * Math.sign(L[0]) * Math.min(1, Math.abs(L[0]) * 2.2);
      const q = g.createLinearGradient(0, -60, 0, 60);
      for (let j = 0; j < NSAMP; j++) {
        const yv = (120 * j / (NSAMP - 1) - 60) / sl.r, th = Math.asin(Math.max(-0.999, Math.min(0.999, yv)));
        const Ny = Math.sin(th) * Math.cos(tilt), Nz = Math.cos(th) * Math.cos(tilt), phi = Math.atan2(2 * Ny * Nz, 2 * Nz * Nz - 1);
        let E = ENV_BASE + 0.02 * matte; for (const [off, w, s] of ENV) E += s * gs(phi - phiL - off, w * wk);
        const edge = 1 - 0.55 * Math.pow(1 - Math.abs(Math.cos(th)), 2), v = Math.max(0.05, Math.min(1.25, E * gk * along * Math.max(0.25, turn) * edge));
        const c = tint.map(t => Math.round(Math.min(255, t * v)));
        // warm haze of tarnish, half strength
        const hz = mBase ? matte * 0.18 : 0;
        q.addColorStop(j / (NSAMP - 1), `rgb(${Math.round(c[0] * (1 - hz))},${Math.round(c[1] * (1 - hz * 1.1))},${Math.round(c[2] * (1 - hz * 1.5))})`);
      }
      return q;
    };
    const prof = () => { g.beginPath(); g.moveTo(0, -SEC[0][2]); for (const [x0, x1, r0, r1] of SEC) { g.lineTo(x0, -r0); g.lineTo(x1, -r1); } for (let k = SEC.length - 1; k >= 0; k--) { const [x0, x1, r0, r1] = SEC[k]; g.lineTo(x1, r1); g.lineTo(x0, r0); } g.closePath(); };
    const bands = mBase => { for (const sl of SLICES) { g.fillStyle = grad(sl, mBase); g.fillRect(sl.a - 0.6, -61, sl.b - sl.a + 1.2, 122); } };
    g.save(); g.translate(-len / 2, 0); g.scale(u, u);
    // cast shadow away from the light (upper left), soft; plus a tight contact shadow
    g.save(); g.shadowColor = 'rgba(30,18,4,0.5)'; g.shadowBlur = 2.4 * sc; g.shadowOffsetX = 1.6 * sc; g.shadowOffsetY = 2 * sc; prof(); g.fillStyle = '#3a2a10'; g.fill(); g.restore();
    g.save(); prof(); g.clip();
    bands(m0);                                                                  // tarnished everywhere
    // rubbed-clean patches where the polish shows (about 57% of the surface): smaller, frequent patches, plus 2-4 larger rubbed spots
    g.save(); g.beginPath();
    for (let k = 0; k < 16; k++) g.ellipse(r() * CLEN, (r() - 0.5) * 110, 20 + r() * 45, 10 + r() * 22, (r() - 0.5) * 0.4, 0, Math.PI * 2);
    if (r() < 0.75) for (let k = 0; k < 2 + Math.floor(r() * 3); k++) g.ellipse(150 + r() * (CLEN - 260), (r() - 0.5) * 70, 18 + r() * 42, 10 + r() * 20, 0, 0, Math.PI * 2);
    g.clip(); bands(0); g.restore();
    // the bevel ring carries more tarnish: a brownish band over it
    { const bv = SEC[14], q = g.createLinearGradient(bv[0] - 2, 0, SEC[15][1] + 2, 0); q.addColorStop(0, 'rgba(110,90,56,0)'); q.addColorStop(0.3, 'rgba(110,90,56,1)'); q.addColorStop(0.7, 'rgba(110,90,56,1)'); q.addColorStop(1, 'rgba(110,90,56,0)'); g.globalAlpha = BEVEL.matte * 0.55 * TARNISH_K; g.fillStyle = q; g.fillRect(bv[0] - 2, -61, SEC[15][1] - bv[0] + 4, 122); g.globalAlpha = 1; }
    // scratches: a light cut with a dark twin, mostly along the axis; kept to what reads at this size
    const lw = 0.35 / u;
    for (let k = 0; k < 10; k++) {
      const x = 20 + r() * (CLEN - 70), y = -50 + r() * 100, ln = 20 + r() * 90, an = (r() < 0.65 ? (r() - 0.5) * 12 : 40 + r() * 100) * Math.PI / 180, o = 0.3 + r() * 0.45;
      const x2 = x + Math.cos(an) * ln, y2 = y + Math.sin(an) * ln;
      g.lineWidth = lw; g.strokeStyle = `rgba(251,240,208,${o})`; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
      g.strokeStyle = `rgba(42,29,10,${o * 0.6})`; g.beginPath(); g.moveTo(x + lw * 0.6, y + lw * 1.5); g.lineTo(x2 + lw * 0.6, y2 + lw * 1.5); g.stroke();
    }
    // the open mouth: a dark hole in the neck end
    g.fillStyle = 'rgba(30,20,8,0.85)'; g.beginPath(); g.ellipse(1.5, 0, 6, 19, 0, 0, Math.PI * 2); g.fill();
    g.restore();
    prof(); g.lineWidth = 0.4 / u; g.strokeStyle = 'rgba(29,20,8,0.5)'; g.stroke();
    g.restore();
  }
  global.TFDecor = { dress, tube, layers, casing };
})(window);
