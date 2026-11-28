const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const server = http.createServer((req, res) => { const p = path.join(root, decodeURIComponent(req.url.split('?')[0])); if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : 'text/html' }); fs.createReadStream(p).pipe(res); });
server.listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const pg = await b.newPage();
  pg.on('pageerror', e => console.log('ERR', e.message));
  await pg.goto(`http://localhost:${server.address().port}/index.html`); await pg.waitForFunction(() => window.boot); await pg.evaluate(() => window.boot());
  const r = await pg.evaluate(async () => {
    const THREE = await import('three'); const { interior } = await import('./src/interior.js'); const { camera } = await import('./src/main.js');
    const out = []; const M = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
    window.dbg(34.4); const cp = camera.position.clone(); const dir = new THREE.Vector3(); camera.getWorldDirection(dir);
    for (const o of interior.children) {
      if (o.isInstancedMesh) { for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); M.decompose(p, q, s); const v = p.clone().sub(cp); const d = v.length(); if (d < 1500 && v.normalize().dot(dir) > 0.9) out.push([o.geometry.type, o.material.color.getHexString(), p.toArray().map(v => v | 0), s.toArray().map(v => v | 0), d | 0]); } }
      else if (o.isMesh) { p.setFromMatrixPosition(o.matrixWorld); if (p.distanceTo(cp) < 160) out.push(['mesh', o.geometry.type, p.toArray().map(v => v | 0)]); }
    }
    out.sort((a, b) => a[4] - b[4]); return { cam: cp.toArray().map(v => v | 0), dir: dir.toArray().map(v => +v.toFixed(2)), out: out.slice(0, 12) };
  });
  console.log(JSON.stringify(r, null, 0)); await b.close(); server.close();
});
