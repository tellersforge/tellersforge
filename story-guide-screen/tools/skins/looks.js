// Reads each skin preview's computed text styles and colours, for the app's skin catalogue.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.argv[2], OUT = process.argv[3];
const srv = http.createServer((q, s) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'content-type': p.endsWith('.html') ? 'text/html' : 'text/javascript' }); s.end(d); }); }).listen(8767);
(async () => {
  const b = await chromium.launch({ proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } });
  const res = {};
  for (const d of fs.readdirSync(ROOT).filter(d => fs.existsSync(path.join(ROOT, d, 'index.html')))) {
    const pg = await b.newPage({ viewport: { width: 1400, height: 900 } });
    await pg.goto(`http://localhost:8767/${d}/index.html`);
    await pg.waitForFunction(() => /painted in/.test((document.getElementById('st') || {}).textContent || ''), null, { timeout: 60000 }).catch(() => {});
    res[d] = await pg.evaluate(() => {
      const css = (sel, props) => { const e = document.querySelector(sel); if (!e) return null; const s = getComputedStyle(e); const o = {}; for (const p of props) o[p] = s.getPropertyValue(p); return o; };
      const T = ['font-family', 'font-weight', 'font-size', 'font-style', 'color', 'letter-spacing', 'text-transform', 'text-shadow'];
      const root = getComputedStyle(document.documentElement);
      const vars = {}; for (const v of ['--desk', '--ink', '--faded', '--red', '--rule', '--bar-bg', '--qr-bg']) vars[v] = root.getPropertyValue(v).trim();
      return {
        vars, body: css('body', T),
        h1: css('.bar h1', T), barSmall: css('.bar small', T),
        h2: css('.app .face h2', T), h3: css('.app .face h3', T), note: css('.app .note', T), ok: css('.app .ok', T), ai: css('.app .ai', T),
        rule: css('.app .rule', ['border-top-color']), turnNow: css('.app .turn.now', T), turn: css('.app .turn', T),
        btn: css('.app .btn:not(.sm) > span.lit', T) || css('.app .btn:not(.sm)', T), btnBox: css('.app .btn:not(.sm)', ['padding-top', 'padding-left', 'min-height', 'border-radius']),
        btnSm: css('.app .btn.sm > span.lit', T) || css('.app .btn.sm', T),
        cell: css('.console > .cell', T), cellH3: css('.console h3', T), cellB: css('.console b', T), cellSpan: css('.console .cell > span', T),
        face: css('.app .face', ['padding-top', 'padding-left', 'padding-bottom', 'padding-right']),
        input: css('input.find', ['color', 'border-bottom-color', 'background-color']),
        fonts: [...document.fonts].filter(f => f.status === 'loaded').map(f => [f.family.replace(/"/g, ''), f.weight, f.style]),
      };
    });
    await pg.close(); process.stdout.write(d + ' ');
  }
  fs.writeFileSync(OUT, JSON.stringify(res, null, 1)); await b.close(); srv.close();
})();
