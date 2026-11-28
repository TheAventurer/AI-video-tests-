// node tools/render.js --frames 0-1799 --out frames --workers 4 [--png --scale 0.5] [--q 0.94]
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true); };
const root = path.resolve(__dirname, '..');
const out = path.resolve(opt('out', path.join(root, 'frames')));
const workers = +opt('workers', 4), png = !!opt('png', false), scale = +opt('scale', 1), quality = +opt('q', 0.94);
fs.mkdirSync(out, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(req.url.split('?')[0].split('#')[0]));
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
});
function parseFrames(spec, total) {
  if (!spec || spec === 'all') return [...Array(total).keys()];
  const r = [];
  for (const part of String(spec).split(',')) {
    if (part.startsWith('t')) r.push(Math.round(parseFloat(part.slice(1)) * 30));
    else if (part.includes('-')) { const [a, b] = part.split('-').map(Number); for (let i = a; i <= b; i++) r.push(i); }
    else r.push(+part);
  }
  return r;
}
server.listen(0, async () => {
  const port = server.address().port;
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--js-flags=--max-old-space-size=6144'] });
  const mk = async () => {
    const page = await browser.newPage({ viewport: { width: 400, height: 300 } });
    page.on('console', m => { if (['error', 'warning'].includes(m.type()) || process.env.VERBOSE) console.log('[page]', m.text().slice(0, 300)); });
    page.on('pageerror', e => console.log('[pageerror]', e.message));
    await page.goto(`http://localhost:${port}/index.html${opt('test', false) ? '#' + opt('test') : ''}`);
    await page.waitForFunction(() => window.boot, null, { timeout: 120000 });
    const info = await page.evaluate(() => window.boot());
    return { page, info };
  };
  const t0 = Date.now();
  const first = await mk();
  console.log('boot', ((Date.now() - t0) / 1000).toFixed(1), 's');
  const total = Math.round(first.info.total * 30);
  const frames = parseFrames(opt('frames', 'all'), total);
  const pages = [first];
  const nW = Math.min(workers, frames.length);
  for (let i = 1; i < nW; i++) pages.push(await mk());
  const chunk = Math.ceil(frames.length / nW);
  const ts = Date.now(); let done = 0;
  await Promise.all(pages.map(async ({ page }, wi) => {
    for (const f of frames.slice(wi * chunk, (wi + 1) * chunk)) {
      const a = Date.now(); let data;
      for (let k = 0; k < 3; k++) {
        try { data = await page.evaluate(([f, png, s, q]) => window.renderFrame(f, png, s, q), [f, png, scale, quality]); break; }
        catch (e) { console.log('frame', f, 'failed', String(e.message).slice(0, 500)); if (k === 2) throw e; }
      }
      fs.writeFileSync(path.join(out, String(f).padStart(5, '0') + (png ? '.png' : '.jpg')), Buffer.from(data.slice(data.indexOf(',') + 1), 'base64'));
      done++;
      if (frames.length < 40 || done % 30 === 0) console.log(`frame ${f} ${Date.now() - a}ms ${done}/${frames.length} ${((Date.now() - ts) / 1000).toFixed(0)}s`);
    }
  }));
  console.log('total', ((Date.now() - ts) / 1000).toFixed(1), 's');
  await browser.close(); server.close();
});
