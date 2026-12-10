// Loads each skin preview, wraps every skin painter, repaints, and logs which painter paints which element.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.argv[2], OUT = process.argv[3], only = process.argv[4];
const srv = http.createServer((q, s) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'content-type': p.endsWith('.html') ? 'text/html' : p.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' }); s.end(d); }); }).listen(8765);
(async () => {
  const b = await chromium.launch({ proxy: process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } : undefined });
  const res = {};
  const dirs = fs.readdirSync(ROOT).filter(d => fs.existsSync(path.join(ROOT, d, 'index.html')) && (!only || only.split(',').includes(d)));
  for (const d of dirs) {
    const pg = await b.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 1 });
    const errs = []; pg.on('pageerror', e => errs.push(String(e)));
    await pg.goto(`http://localhost:8765/${d}/index.html`, { waitUntil: 'load' });
    await pg.waitForFunction(() => /painted in/.test((document.getElementById('st') || {}).textContent || ''), null, { timeout: 60000 }).catch(() => errs.push('no painted status'));
    const out = await pg.evaluate(async () => {
      const calls = [];
      const skinObjs = Object.keys(window).filter(k => /^TF/.test(k) && k !== 'TFTex' && k !== 'TFDecor' && typeof window[k] === 'object' && window[k]);
      for (const k of [...skinObjs, 'TFTex']) { const o = window[k]; if (!o) continue; for (const f of Object.keys(o)) if (typeof o[f] === 'function' && !/strew|dress|fitText/.test(f)) { const orig = o[f]; o[f] = function (...a) { calls.push({ fn: k + '.' + f, args: a.map(x => (typeof x === 'object' && x) ? (()=>{try{return JSON.parse(JSON.stringify(x)||'null')}catch(e){return 'obj'}})() : (typeof x === 'function' ? 'fn' : x)) }); return orig.apply(this, a); }; } }
      const decor = []; const od = window.TFDecor && window.TFDecor.dress; if (od) window.TFDecor.dress = function (faces, seed, opt) { decor.push({ n: faces.length, cls: [...faces].map(f => f && f.className) , opt: Object.keys(opt).filter(k=>typeof opt[k]!=='function') }); return od.apply(this, arguments); };
      const st = document.getElementById('st'); st.textContent = 'x';
      document.getElementById('reseed').click();
      for (let i = 0; i < 600 && !/painted in/.test(st.textContent); i++) await new Promise(r => setTimeout(r, 100));
      const els = [...document.querySelectorAll('body *')].filter(e => !e.closest('.sw') && !e.closest('#sw') && e.offsetWidth > 0).map(e => ({ cls: e.tagName.toLowerCase() + '.' + [...e.classList].join('.'), w: e.offsetWidth, h: e.offsetHeight }));
      calls.forEach(c => { const [W, H] = c.args; c.match = (W === innerWidth && H === innerHeight) || (W===Math.min(3840,Math.ceil(innerWidth)) && H===Math.min(2400,Math.ceil(innerHeight))) ? ['VIEWPORT'] : [...new Set(els.filter(e => e.w === W && e.h === H).map(e => e.cls))].slice(0, 4); });
      const sw = new Set(); const uniq = []; for (const c of calls) { const key = c.fn + '|' + (c.match[0] || '?'); if (!sw.has(key)) { sw.add(key); uniq.push(c); } }
      return { calls: uniq, decor, nCalls: calls.length };
    });
    out.errs = errs; res[d] = out; console.log(d, out.nCalls, errs.slice(0,2).join(' | '));
    await pg.close();
  }
  fs.writeFileSync(OUT, JSON.stringify(res, null, 1)); await b.close(); srv.close();
})();
