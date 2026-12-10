// Paints the same parts as the app's test probe, in real Chromium, for a pixel comparison.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.argv[2], OUT = process.argv[3], skins = process.argv[4].split(',');
fs.mkdirSync(OUT, { recursive: true });
const srv = http.createServer((q, s) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'content-type': p.endsWith('.html') ? 'text/html' : 'text/javascript' }); s.end(d); }); }).listen(8766);
(async () => {
  const scripts = fs.readFileSync(path.join(ROOT, 'web/skins/app/scripts.txt'), 'utf8').split('\n').map(s => s.trim()).filter(s => s && !s.startsWith('#'));
  const html = '<!DOCTYPE html><html><body>' + scripts.map(s => `<script src="/web/skins/${s}"></script>`).join('') + '<script src="/web/skins/app/app-skins.js"></script></body></html>';
  fs.writeFileSync(path.join(ROOT, 'ref.html'), html);
  const b = await chromium.launch();
  const pg = await b.newPage({ deviceScaleFactor: 1 });
  pg.on('pageerror', e => console.log('ERR', String(e)));
  await pg.goto('http://localhost:8766/ref.html');
  for (const s of skins) {
    const res = await pg.evaluate((s) => {
      const jobs = [['wall', 1400, 900, {}], ['header', 1400, 92, {}], ['page', 360, 600, {}], ['hero', 360, 400, {}], ['button', 180, 52, { textW: 110 }], ['status', 30, 32, { on: true }]];
      const out = {};
      for (const [role, w, h, ex] of jobs) { const c = TFApp.paint(s, role, w, h, 1207, 1, ex); out[role] = c ? c.toDataURL('image/png') : null; }
      const occ = '0'.repeat(6000); const d = TFApp.decor(s, 360, 600, 1207, 1, { g: 6, nx: 60, ny: 100, occ, page: 0, pages: 1 }); out.decor = d ? d.toDataURL('image/png') : null;
      return out;
    }, s);
    for (const [k, v] of Object.entries(res)) if (v) fs.writeFileSync(path.join(OUT, `${s}-${k}.png`), Buffer.from(v.split(',')[1], 'base64'));
    process.stdout.write(s + ' ');
  }
  await b.close(); srv.close();
})();
