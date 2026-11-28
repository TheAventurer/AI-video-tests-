// Frame renderer driver: node tools/render.js --frames 0-1799 --out frames --workers 4 [--png --scale 0.5]
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true); };
const root = path.resolve(__dirname, '..');
const out = path.resolve(opt('out', path.join(root, 'frames')));
const workers = +opt('workers', 4);
const png = !!opt('png', false);
const scale = +opt('scale', 1);
const quality = +opt('q', 0.94);
fs.mkdirSync(out, { recursive: true });

function parseFrames(spec, total) {
  if (!spec || spec === 'all') return [...Array(total).keys()];
  const r = [];
  for (const part of String(spec).split(',')) {
    if (part.includes('-')) { const [a, b] = part.split('-').map(Number); for (let i = a; i <= b; i++) r.push(i); }
    else if (part.startsWith('t')) r.push(Math.round(parseFloat(part.slice(1)) * 30));
    else r.push(+part);
  }
  return r;
}

(async () => {
  const browser = await chromium.launch({ args: ['--allow-file-access-from-files', '--disable-gpu-vsync', '--js-flags=--max-old-space-size=4096'] });
  const mk = async () => {
    const page = await browser.newPage({ viewport: { width: 400, height: 300 } });
    page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning' || process.env.VERBOSE) console.log('[page]', m.text()); });
    page.on('pageerror', e => console.log('[pageerror]', e.message));
    await page.goto('file://' + path.join(root, 'index.html') + (opt('test', false) ? '#' + opt('test') : ''));
    const info = await page.evaluate(() => window.boot());
    return { page, info };
  };
  const first = await mk();
  const total = Math.round(first.info.total * 30);
  if (opt('info', false)) { console.log(JSON.stringify(first.info, null, 1)); await browser.close(); return; }
  const frames = parseFrames(opt('frames', 'all'), total);
  const pages = [first];
  const nW = Math.min(workers, frames.length);
  for (let i = 1; i < nW; i++) pages.push(await mk());
  // contiguous chunks per worker
  const chunk = Math.ceil(frames.length / nW);
  const t0 = Date.now(); let done = 0;
  await Promise.all(pages.map(async ({ page }, wi) => {
    const mine = frames.slice(wi * chunk, (wi + 1) * chunk);
    for (const f of mine) {
      const ts = Date.now();
      let data;
      for (let attempt = 0; attempt < 3; attempt++) {
        try { data = png ? await page.evaluate(([f, s]) => window.framePNG(f, s), [f, scale]) : await page.evaluate(([f, q]) => window.frameJPEG(f, q), [f, quality]); break; }
        catch (e) { console.log('frame', f, 'attempt', attempt, 'failed:', String(e.message).slice(0, 400)); if (attempt === 2) throw e; }
      }
      const b64 = data.slice(data.indexOf(',') + 1);
      fs.writeFileSync(path.join(out, String(f).padStart(5, '0') + (png ? '.png' : '.jpg')), Buffer.from(b64, 'base64'));
      done++;
      if (frames.length < 40 || done % 30 === 0) console.log(`frame ${f} (${Date.now() - ts}ms) ${done}/${frames.length} elapsed ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    }
  }));
  console.log('total', ((Date.now() - t0) / 1000).toFixed(1), 's');
  await browser.close();
})();
