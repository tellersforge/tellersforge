/* Teller's Forge Story Guide app: a small stand-in for the browser's <canvas>, so the skins' own
 * painters (skins/*.js, the same files the previews and the browser page use) can run inside the
 * host app. Each canvas is a Skia picture on the Kotlin side (object __sk, JsSkins.kt); this file
 * keeps the 2D drawing state (colours, transform, paths) and sends whole shapes across.
 *
 * Paths are turned into device pixels as they are built (as the canvas rules say: each point uses
 * the transform in force when it is added), with arcs and ellipses cut into Bezier curves.
 */
(function (global) {
  'use strict';
  const SK = global.__sk;

  // ---- colours ----
  const NAMED = { black: [0, 0, 0, 1], white: [255, 255, 255, 1], transparent: [0, 0, 0, 0], red: [255, 0, 0, 1], green: [0, 128, 0, 1], blue: [0, 0, 255, 1],
    yellow: [255, 255, 0, 1], gray: [128, 128, 128, 1], grey: [128, 128, 128, 1], orange: [255, 165, 0, 1], gold: [255, 215, 0, 1], silver: [192, 192, 192, 1],
    brown: [165, 42, 42, 1], tan: [210, 180, 140, 1], ivory: [255, 255, 240, 1], navy: [0, 0, 128, 1], maroon: [128, 0, 0, 1], purple: [128, 0, 128, 1],
    pink: [255, 192, 203, 1], cyan: [0, 255, 255, 1], magenta: [255, 0, 255, 1], beige: [245, 245, 220, 1], wheat: [245, 222, 179, 1], cream: [255, 253, 208, 1] };
  const cache = new Map();
  function hsl2rgb(h, s, l) { h = ((h % 360) + 360) % 360 / 360; const f = n => { const k = (n + h * 12) % 12, a = s * Math.min(l, 1 - l); return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; return [f(0) * 255, f(8) * 255, f(4) * 255]; }
  function parseColor(s) {
    if (typeof s !== 'string') return [0, 0, 0, 1];
    let c = cache.get(s); if (c) return c;
    const t = s.trim().toLowerCase();
    if (t[0] === '#') {
      let h = t.slice(1); if (h.length === 3 || h.length === 4) h = h.split('').map(x => x + x).join('');
      c = [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1];
    } else {
      const m = /^(rgba?|hsla?)\(([^)]*)\)$/.exec(t);
      if (m) {
        const p = m[2].split(/[\s,/]+/).filter(x => x !== '');
        const num = (x, scale) => x.endsWith('%') ? parseFloat(x) / 100 * scale : parseFloat(x);
        if (m[1][0] === 'r') c = [num(p[0], 255), num(p[1], 255), num(p[2], 255), p[3] == null ? 1 : num(p[3], 1)];
        else { const rgb = hsl2rgb(parseFloat(p[0]), num(p[1], 1), num(p[2], 1)); c = [rgb[0], rgb[1], rgb[2], p[3] == null ? 1 : num(p[3], 1)]; }
      } else c = NAMED[t] || [0, 0, 0, 1];
    }
    c = c.map((v, i) => i < 3 ? Math.max(0, Math.min(255, v)) : Math.max(0, Math.min(1, isNaN(v) ? 1 : v)));
    if (cache.size > 5000) cache.clear(); cache.set(s, c); return c;
  }

  // ---- gradients and patterns ----
  class Gradient {
    constructor(kind, a) { this.kind = kind; this.a = a; this.stops = []; }
    addColorStop(o, col) { const c = parseColor(col); this.stops.push(Math.max(0, Math.min(1, +o)), c[0], c[1], c[2], c[3]); }
  }
  class Pattern { constructor(src, rep) { this.src = src; this.rep = rep || 'repeat'; this.m = null; } setTransform(m) { this.m = m ? [m.a, m.b, m.c, m.d, m.e, m.f] : null; } }

  const BLEND = { 'source-over': 0, 'multiply': 1, 'screen': 2, 'overlay': 3, 'darken': 4, 'lighten': 5, 'color-dodge': 6, 'color-burn': 7, 'hard-light': 8, 'soft-light': 9,
    'difference': 10, 'exclusion': 11, 'hue': 12, 'saturation': 13, 'color': 14, 'luminosity': 15, 'destination-out': 16, 'destination-in': 17, 'source-atop': 18,
    'source-in': 19, 'source-out': 20, 'destination-over': 21, 'destination-atop': 22, 'lighter': 23, 'copy': 24, 'xor': 25 };
  const CAP = { butt: 0, round: 1, square: 2 }, JOIN = { miter: 0, round: 1, bevel: 2 };

  // ---- the 2D context ----
  const ARC_SEG = Math.PI / 2;
  class Ctx {
    constructor(cv) { this.canvas = cv; this._reset(); }
    _reset() {
      this._m = [1, 0, 0, 1, 0, 0]; this._stack = []; this._p = []; this._cx = null; this._cy = null; this._sx = null; this._sy = null;
      this.fillStyle = '#000'; this.strokeStyle = '#000'; this.lineWidth = 1; this.lineCap = 'butt'; this.lineJoin = 'miter'; this.miterLimit = 10;
      this.globalAlpha = 1; this.globalCompositeOperation = 'source-over'; this.shadowBlur = 0; this.shadowColor = 'rgba(0,0,0,0)'; this.shadowOffsetX = 0; this.shadowOffsetY = 0;
      this.filter = 'none'; this.font = '10px sans-serif'; this.textAlign = 'start'; this.textBaseline = 'alphabetic'; this.imageSmoothingEnabled = true; this.imageSmoothingQuality = 'low';
      this._dash = []; this.lineDashOffset = 0;
    }
    get _id() { return this.canvas._id(); }
    save() { this._stack.push({ m: this._m.slice(), fillStyle: this.fillStyle, strokeStyle: this.strokeStyle, lineWidth: this.lineWidth, lineCap: this.lineCap, lineJoin: this.lineJoin, miterLimit: this.miterLimit,
      globalAlpha: this.globalAlpha, globalCompositeOperation: this.globalCompositeOperation, shadowBlur: this.shadowBlur, shadowColor: this.shadowColor, shadowOffsetX: this.shadowOffsetX,
      shadowOffsetY: this.shadowOffsetY, filter: this.filter, font: this.font, textAlign: this.textAlign, textBaseline: this.textBaseline, dash: this._dash, lineDashOffset: this.lineDashOffset, imageSmoothingEnabled: this.imageSmoothingEnabled });
      SK.save(this._id); }
    restore() { const s = this._stack.pop(); if (!s) return; this._m = s.m; this._dash = s.dash; delete s.m; delete s.dash; Object.assign(this, s); SK.restore(this._id); }
    // transform
    setTransform(a, b, c, d, e, f) { if (typeof a === 'object' && a) { ({ a, b, c, d, e, f } = a); } this._m = [a, b, c, d, e, f]; }
    resetTransform() { this._m = [1, 0, 0, 1, 0, 0]; }
    getTransform() { const m = this._m; return { a: m[0], b: m[1], c: m[2], d: m[3], e: m[4], f: m[5], is2D: true }; }
    transform(a, b, c, d, e, f) { const m = this._m; this._m = [m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * c + m[2] * d, m[1] * c + m[3] * d, m[0] * e + m[2] * f + m[4], m[1] * e + m[3] * f + m[5]]; }
    translate(x, y) { this.transform(1, 0, 0, 1, x, y); }
    scale(x, y) { this.transform(x, 0, 0, y == null ? x : y, 0, 0); }
    rotate(a) { const c = Math.cos(a), s = Math.sin(a); this.transform(c, s, -s, c, 0, 0); }
    // paths (stored in device pixels: 0 move, 1 line, 2 quad, 3 cubic, 4 close)
    _tx(x, y) { const m = this._m; return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; }
    beginPath() { this._p = []; this._cx = null; this._cy = null; }
    moveTo(x, y) { const [X, Y] = this._tx(x, y); this._p.push(0, X, Y); this._cx = X; this._cy = Y; this._sx = X; this._sy = Y; }
    lineTo(x, y) { const [X, Y] = this._tx(x, y); if (this._cx == null) { this._p.push(0, X, Y); this._sx = X; this._sy = Y; } else this._p.push(1, X, Y); this._cx = X; this._cy = Y; }
    _ensure(x, y) { if (this._cx == null) this.moveTo(x, y); }
    quadraticCurveTo(cx, cy, x, y) { this._ensure(cx, cy); const a = this._tx(cx, cy), b = this._tx(x, y); this._p.push(2, a[0], a[1], b[0], b[1]); this._cx = b[0]; this._cy = b[1]; }
    bezierCurveTo(c1x, c1y, c2x, c2y, x, y) { this._ensure(c1x, c1y); const a = this._tx(c1x, c1y), b = this._tx(c2x, c2y), e = this._tx(x, y); this._p.push(3, a[0], a[1], b[0], b[1], e[0], e[1]); this._cx = e[0]; this._cy = e[1]; }
    closePath() { if (this._cx == null) return; this._p.push(4); this._cx = this._sx; this._cy = this._sy; }
    rect(x, y, w, h) { this.moveTo(x, y); this.lineTo(x + w, y); this.lineTo(x + w, y + h); this.lineTo(x, y + h); this.closePath(); }
    roundRect(x, y, w, h, r) {
      let rr = Array.isArray(r) ? r : [r == null ? 0 : r];
      rr = rr.map(v => typeof v === 'object' && v ? (v.x || 0) : +v || 0);
      const [tl, tr, br, bl] = rr.length === 1 ? [rr[0], rr[0], rr[0], rr[0]] : rr.length === 2 ? [rr[0], rr[1], rr[0], rr[1]] : rr.length === 3 ? [rr[0], rr[1], rr[2], rr[1]] : rr;
      const k = Math.min(1, w / Math.max(1e-9, tl + tr), w / Math.max(1e-9, bl + br), h / Math.max(1e-9, tl + bl), h / Math.max(1e-9, tr + br));
      const a = tl * k, b = tr * k, c = br * k, d = bl * k;
      this.moveTo(x + a, y); this.lineTo(x + w - b, y); if (b) this._ell(x + w - b, y + b, b, b, 0, -Math.PI / 2, 0, false, true);
      this.lineTo(x + w, y + h - c); if (c) this._ell(x + w - c, y + h - c, c, c, 0, 0, Math.PI / 2, false, true);
      this.lineTo(x + d, y + h); if (d) this._ell(x + d, y + h - d, d, d, 0, Math.PI / 2, Math.PI, false, true);
      this.lineTo(x, y + a); if (a) this._ell(x + a, y + a, a, a, 0, Math.PI, Math.PI * 1.5, false, true);
      this.closePath(); this.moveTo(x, y);
    }
    arc(x, y, r, a0, a1, ccw) { this._ell(x, y, r, r, 0, a0, a1, !!ccw, false); }
    ellipse(x, y, rx, ry, rot, a0, a1, ccw) { this._ell(x, y, rx, ry, rot, a0, a1, !!ccw, false); }
    arcTo(x1, y1, x2, y2, r) { this.lineTo(x1, y1); this.lineTo(x2, y2); }
    _ell(x, y, rx, ry, rot, a0, a1, ccw, cont) {
      const TAU = Math.PI * 2;
      let sweep;
      if (!ccw) { sweep = a1 - a0; if (sweep >= TAU) sweep = TAU; else if (sweep < 0) { sweep = ((sweep % TAU) + TAU) % TAU; } }
      else { sweep = a1 - a0; if (sweep <= -TAU) sweep = -TAU; else if (sweep > 0) { sweep = -(((-sweep % TAU) + TAU) % TAU); } }
      const cr = Math.cos(rot), sr = Math.sin(rot);
      const pt = a => { const ex = rx * Math.cos(a), ey = ry * Math.sin(a); return [x + ex * cr - ey * sr, y + ex * sr + ey * cr]; };
      const dt = a => { const ex = -rx * Math.sin(a), ey = ry * Math.cos(a); return [ex * cr - ey * sr, ex * sr + ey * cr]; };
      const p0 = pt(a0);
      if (this._cx == null) this.moveTo(p0[0], p0[1]); else this.lineTo(p0[0], p0[1]);
      const n = Math.max(1, Math.ceil(Math.abs(sweep) / ARC_SEG - 1e-9)), step = sweep / n, k = 4 / 3 * Math.tan(step / 4);
      let a = a0;
      for (let i = 0; i < n; i++) {
        const b = a + step, P0 = pt(a), P3 = pt(b), d0 = dt(a), d3 = dt(b);
        this.bezierCurveTo(P0[0] + d0[0] * k, P0[1] + d0[1] * k, P3[0] - d3[0] * k, P3[1] - d3[1] * k, P3[0], P3[1]);
        a = b;
      }
    }
    setLineDash(d) { this._dash = Array.isArray(d) ? d.slice() : []; }
    getLineDash() { return this._dash.slice(); }
    // drawing
    _style(s) {
      // [kind, r,g,b,a, gradient geometry x6, pattern id, pattern repeat (0 repeat,1 x,2 y,3 none), pattern matrix x6]
      if (s instanceof Gradient) return { k: s.kind, g: s.a, stops: s.stops };
      if (s instanceof Pattern) return { k: 3, pat: s };
      return { k: 0, c: parseColor(String(s)) };
    }
    _state(styleVal, forStroke) {
      const st = this._style(styleVal), sc = parseColor(this.shadowColor), m = this._m;
      let blur = 0; const fm = /blur\(\s*([\d.]+)px\s*\)/.exec(this.filter || ''); if (fm) blur = parseFloat(fm[1]);
      const c = st.c || [0, 0, 0, 1], g = st.g || [0, 0, 0, 0, 0, 0];
      const pat = st.pat, rep = pat ? ({ 'repeat': 0, 'repeat-x': 1, 'repeat-y': 2, 'no-repeat': 3 }[pat.rep] || 0) : 0, pm = pat && pat.m ? pat.m : [1, 0, 0, 1, 0, 0];
      return new Float64Array([st.k, c[0], c[1], c[2], c[3], g[0], g[1], g[2], g[3], g[4], g[5] == null ? 0 : g[5],
        this.globalAlpha, BLEND[this.globalCompositeOperation] || 0, this.lineWidth, CAP[this.lineCap] || 0, JOIN[this.lineJoin] || 0, this.miterLimit,
        this.shadowBlur, sc[0], sc[1], sc[2], sc[3], this.shadowOffsetX, this.shadowOffsetY, blur,
        m[0], m[1], m[2], m[3], m[4], m[5], pat ? pat.src._id() : -1, rep, pm[0], pm[1], pm[2], pm[3], pm[4], pm[5], this.lineDashOffset]);
    }
    _stops(s) { return s instanceof Gradient ? new Float64Array(s.stops) : new Float64Array(0); }
    fill(a, b) {
      let p = this._p, rule = a; if (a instanceof Path2D) { p = a._build(this._m); rule = b; }
      if (!p.length) return;
      SK.fill(this._id, new Float64Array(p), rule === 'evenodd' ? 1 : 0, this._state(this.fillStyle), this._stops(this.fillStyle));
    }
    stroke(a) {
      let p = this._p; if (a instanceof Path2D) p = a._build(this._m);
      if (!p.length) return;
      SK.stroke(this._id, new Float64Array(p), this._state(this.strokeStyle, true), this._stops(this.strokeStyle), new Float64Array(this._dash));
    }
    clip(a, b) {
      let p = this._p, rule = a; if (a instanceof Path2D) { p = a._build(this._m); rule = b; }
      SK.clip(this._id, new Float64Array(p), rule === 'evenodd' ? 1 : 0);
    }
    fillRect(x, y, w, h) { const keep = this._p, kx = this._cx, ky = this._cy; this._p = []; this.rect(x, y, w, h); this.fill(); this._p = keep; this._cx = kx; this._cy = ky; }
    strokeRect(x, y, w, h) { const keep = this._p, kx = this._cx, ky = this._cy; this._p = []; this.rect(x, y, w, h); this.stroke(); this._p = keep; this._cx = kx; this._cy = ky; }
    clearRect(x, y, w, h) {
      const keep = this._p, kx = this._cx, ky = this._cy, op = this.globalCompositeOperation, sb = this.shadowBlur, sc = this.shadowColor, f = this.filter, ga = this.globalAlpha;
      this._p = []; this.rect(x, y, w, h); this.globalCompositeOperation = 'copy'; this.shadowBlur = 0; this.shadowColor = 'rgba(0,0,0,0)'; this.filter = 'none'; this.globalAlpha = 1;
      SK.fill(this._id, new Float64Array(this._p), 0, this._state('rgba(0,0,0,0)'), new Float64Array(0));
      this._p = keep; this._cx = kx; this._cy = ky; this.globalCompositeOperation = op; this.shadowBlur = sb; this.shadowColor = sc; this.filter = f; this.globalAlpha = ga;
    }
    createLinearGradient(x0, y0, x1, y1) { return new Gradient(1, [x0, y0, 0, x1, y1, 0]); }
    createRadialGradient(x0, y0, r0, x1, y1, r1) { return new Gradient(2, [x0, y0, r0, x1, y1, r1]); }
    createConicGradient(a, x, y) { return new Gradient(4, [x, y, a, 0, 0, 0]); }
    createPattern(src, rep) { return new Pattern(src, rep); }
    drawImage(img, a, b, c, d, e, f, g, h) {
      if (!img || typeof img._id !== 'function') return;
      const iw = img.width, ih = img.height; let sx = 0, sy = 0, sw = iw, sh = ih, dx, dy, dw, dh;
      if (arguments.length <= 3) { dx = a; dy = b; dw = iw; dh = ih; }
      else if (arguments.length <= 5) { dx = a; dy = b; dw = c; dh = d; }
      else { sx = a; sy = b; sw = c; sh = d; dx = e; dy = f; dw = g; dh = h; }
      if (!sw || !sh || !dw || !dh) return;
      SK.drawImage(this._id, img._id(), new Float64Array([sx, sy, sw, sh, dx, dy, dw, dh, this.imageSmoothingEnabled ? 1 : 0]), this._state('#000'));
    }
    createImageData(w, h) { if (typeof w === 'object') { h = w.height; w = w.width; } w = Math.max(1, w | 0); h = Math.max(1, h | 0); return new ImageData(w, h); }
    getImageData(x, y, w, h) { const im = new ImageData(w, h); const bytes = SK.getImageData(this._id, x | 0, y | 0, w | 0, h | 0); im.data.set(new Uint8Array(bytes.buffer || bytes)); return im; }
    putImageData(im, dx, dy, ddx, ddy, ddw, ddh) {
      if (ddx == null) { ddx = 0; ddy = 0; ddw = im.width; ddh = im.height; }
      SK.putImageData(this._id, new Uint8Array(im.data.buffer, im.data.byteOffset, im.data.length), im.width, im.height, dx | 0, dy | 0, ddx | 0, ddy | 0, ddw | 0, ddh | 0);
    }
    fillText(t, x, y, maxW) { this._text(String(t), x, y, maxW, false); }
    strokeText(t, x, y, maxW) { this._text(String(t), x, y, maxW, true); }
    _text(t, x, y, maxW, stroke) {
      SK.text(this._id, t, x, y, maxW == null ? -1 : maxW, this.font, this.textAlign, this.textBaseline, stroke ? 1 : 0, this._state(stroke ? this.strokeStyle : this.fillStyle), this._stops(stroke ? this.strokeStyle : this.fillStyle));
    }
    measureText(t) { const w = SK.measure(this.font, String(t)); return { width: w, actualBoundingBoxAscent: 0, actualBoundingBoxDescent: 0, actualBoundingBoxLeft: 0, actualBoundingBoxRight: w }; }
    isPointInPath() { return false; }
  }

  class Path2D {
    constructor(p) { this._ops = p instanceof Path2D ? p._ops.slice() : []; }
    _build(m) { const c = new Ctx({ _id: () => -1 }); c._m = m.slice(); for (const [f, a] of this._ops) c[f](...a); return c._p; }
  }
  for (const f of ['moveTo', 'lineTo', 'quadraticCurveTo', 'bezierCurveTo', 'closePath', 'rect', 'roundRect', 'arc', 'ellipse', 'arcTo'])
    Path2D.prototype[f] = function (...a) { this._ops.push([f, a]); };
  Path2D.prototype.addPath = function (p) { this._ops.push(...p._ops); };

  class ImageData { constructor(w, h) { this.width = w; this.height = h; this.data = new Uint8ClampedArray(w * h * 4); } }

  // ---- canvases ----
  let live = [];
  class Canvas {
    constructor(w, h) { this._w = w | 0 || 300; this._h = h | 0 || 150; this._sk = -1; this._ctx = null; this.style = {}; this.classList = { add() {}, remove() {}, contains() { return false; } }; live.push(this); }
    _id() { if (this._sk < 0) this._sk = SK.create(Math.max(1, this._w), Math.max(1, this._h)); return this._sk; }
    get width() { return this._w; } set width(v) { this._w = Math.max(0, v | 0); this._drop(); }
    get height() { return this._h; } set height(v) { this._h = Math.max(0, v | 0); this._drop(); }
    _drop() { if (this._sk >= 0) { SK.release(this._sk); this._sk = -1; } if (this._ctx) this._ctx._reset(); }
    getContext() { if (!this._ctx) this._ctx = new Ctx(this); return this._ctx; }
    toDataURL() { return ''; }
    getBoundingClientRect() { return { left: 0, top: 0, width: this._w, height: this._h, right: this._w, bottom: this._h }; }
  }

  global.__tfCanvas = {
    // Called after each painting job: every canvas made during it, except the ones kept, goes away.
    sweep(keep) { const k = new Set(keep); live = live.filter(c => { if (k.has(c)) return true; if (c._sk >= 0) SK.release(c._sk); c._sk = -1; return false; }); },
    count() { return live.length; },
    Canvas,
  };
  class DOMMatrix {
    constructor(m) { m = m || [1, 0, 0, 1, 0, 0]; [this.a, this.b, this.c, this.d, this.e, this.f] = m.length === 16 ? [m[0], m[1], m[4], m[5], m[12], m[13]] : m; }
  }
  global.DOMMatrix = global.DOMMatrix || DOMMatrix;
  global.ImageData = ImageData;
  global.Path2D = Path2D;
  global.document = global.document || {
    createElement(tag) { return new Canvas(300, 150); },
    querySelectorAll() { return []; }, querySelector() { return null; }, getElementById() { return null; },
    documentElement: { style: { setProperty() {} } }, fonts: { ready: Promise.resolve() },
  };
  global.OffscreenCanvas = Canvas;
  global.HTMLCanvasElement = Canvas;
  global.devicePixelRatio = global.devicePixelRatio || 1;
  global.performance = global.performance || { now: () => Date.now() };
})(globalThis);
