// World layout: cylinder dimensions, zones, masks, placement helpers, ground texture
import * as THREE from 'three';
import { clamp, lerp, smooth, seg, fbm, noise2, rng, mkCanvas, css, mixc } from './util.js';

export const R = 2000, L = 11000;
export const VW = R * Math.PI / 3;          // valley arc width (60 deg)
export const Z = { ind: 1600, log: 3400, city: 6000, rural: 8200, end: 11000 };
export const VALLEYS = [0, 1, 2];           // k: valley center angle = -PI/2 + k*2PI/3
export const valleyAngle = k => -Math.PI / 2 + k * 2 * Math.PI / 3;

// ---------- masks in valley-local coords (x across [-VW/2,VW/2], z along) ----------
export const riverX = z => 170 * Math.sin(z / 900) + 80 * Math.sin(z / 370 + 1.3);
export const riverW = z => z < Z.city ? 0 : z < Z.city + 300 ? lerp(0, 60, (z - Z.city) / 300) : 60 + 20 * Math.sin(z / 1300);
export const MAGLEV_X = -330;
export const TOWNS = [[-170, 8750, 230], [-470, 9650, 200], [-230, 10520, 240], [380, 9150, 140], [460, 10300, 120]];
export const LAKES = [[330, 6900, 170], [-560, 7500, 120], [520, 9900, 130], [80, 10850, 110]];
export function zoneW(z) {
  return {
    ind: 1 - smooth(seg(z, Z.ind - 150, Z.ind + 150)),
    log: smooth(seg(z, Z.ind - 150, Z.ind + 150)) * (1 - smooth(seg(z, Z.log - 150, Z.log + 150))),
    city: smooth(seg(z, Z.log - 150, Z.log + 150)) * (1 - smooth(seg(z, Z.city - 250, Z.city + 250))),
    green: smooth(seg(z, Z.city - 250, Z.city + 250)),
  };
}
export function townD(x, z) { let d = 1e9, idx = -1; for (let i = 0; i < TOWNS.length; i++) { const t = TOWNS[i]; const q = Math.hypot(x - t[0], z - t[1]) / t[2]; if (q < d) { d = q; idx = i; } } return [d, idx]; }
export function lakeD(x, z) { let d = 1e9; for (const l of LAKES) d = Math.min(d, Math.hypot(x - l[0], z - l[1]) / l[2]); return d; }
export function inRiver(x, z, pad = 0) { const w = riverW(z); return w > 0 && Math.abs(x - riverX(z)) < w / 2 + pad; }
export function forest(x, z) {
  if (z < Z.city + 150) return 0;
  const n = fbm(x / 520 + 11, z / 640 + 3, 4) + 0.18 * Math.abs(x) / (VW / 2) - (z > Z.rural ? 0.0 : 0.05);
  let f = smooth((n - 0.02) / 0.12);
  if (inRiver(x, z, 18)) f = 0;
  const [td] = townD(x, z); if (td < 1.4) f *= smooth((td - 1.05) / 0.35);
  if (lakeD(x, z) < 1.15) f = 0;
  if (Math.abs(x - MAGLEV_X) < 22) f = 0;
  return f;
}
// ground height (toward axis) — rolling hills in the green zones + berms at the window edges
export function height(x, z) {
  const zw = zoneW(z);
  const edge = smooth((Math.abs(x) - (VW / 2 - 220)) / 220) * 60;
  let h = edge;
  if (zw.green > 0) {
    let hill = (fbm(x / 700 + 5, z / 800 + 9, 3) * 0.5 + 0.25) * 90 * zw.green;
    hill = Math.max(0, hill);
    const rv = riverW(z) > 0 ? smooth(Math.abs(x - riverX(z)) / 160) : 1;
    const [td] = townD(x, z); const town = smooth((td - 0.6) / 0.8);
    const lake = smooth((lakeD(x, z) - 0.9) / 0.8);
    const mg = smooth((Math.abs(x - MAGLEV_X) - 30) / 120);
    h += hill * rv * town * lake * mg;
  }
  return h;
}

// flight track (valley 0): x as a function of z, used to keep a clear corridor through the city
export const FLIGHT_XZ = [[640, 0], [880, -20], [1080, -60], [1260, -110], [1500, -150], [2050, -230], [2750, -360], [3300, -340], [3750, -220], [4200, 40], [4700, 0], [5200, -160], [5750, -80]];
export function flightX(z) { const k = FLIGHT_XZ; if (z <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (z <= k[i][0]) { const u = (z - k[i - 1][0]) / (k[i][0] - k[i - 1][0]); const e = u * u * (3 - 2 * u); return k[i - 1][1] + (k[i][1] - k[i - 1][1]) * e; } return k[k.length - 1][1]; }
export function terrainMax(x, z, span = 160) { let m = 0; for (let dz = -span; dz <= span; dz += 40) for (let dx = -20; dx <= 20; dx += 20) m = Math.max(m, height(x + dx, z + dz)); return m; }

// ---------- placement: matrix for an object at valley-local (x,z), height h, yaw, scale ----------
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _ax = new THREE.Vector3(0, 0, 1), _ay = new THREE.Vector3(0, 1, 0);
export function placeM(m, k, x, z, h, yaw = 0, sx = 1, sy, sz, sign = 1) {
  const th = valleyAngle(k) + sign * x / R;
  const r = R - h;
  _p.set(Math.cos(th) * r, Math.sin(th) * r, z);
  _q.setFromAxisAngle(_ax, th + Math.PI / 2); _q2.setFromAxisAngle(_ay, yaw); _q.multiply(_q2);
  _s.set(sx, sy == null ? sx : sy, sz == null ? sx : sz);
  return m.compose(_p, _q, _s);
}
export function worldPos(k, x, z, h, sign = 1, out = new THREE.Vector3()) {
  const th = valleyAngle(k) + sign * x / R, r = R - h; return out.set(Math.cos(th) * r, Math.sin(th) * r, z);
}

// ---------- ground texture (shared by valleys; valley 1 uses mirrored x) ----------
export function paintGround() {
  const TW = 2048, TH = 8192;
  const c = mkCanvas(TW, TH), g = c.getContext('2d');
  const X = u => (u / TW - 0.5) * VW, Zp = v => v / TH * L;         // px -> world
  const px = x => (x / VW + 0.5) * TW, pz = z => z / L * TH;          // world -> px
  const r = rng(5);
  // base by zone
  for (let v = 0; v < TH; v += 8) {
    const z = Zp(v), w = zoneW(z);
    const col = mixc(mixc(mixc([120, 116, 110], [70, 72, 78], w.log), [204, 198, 188], w.city), [96, 128, 70], w.green);
    g.fillStyle = css(col); g.fillRect(0, v, TW, 9);
  }
  // ----- industry: lots, roads, stains -----
  g.save(); g.beginPath(); g.rect(0, 0, TW, pz(Z.ind + 100)); g.clip();
  for (let i = 0; i < 900; i++) { const x = r() * TW, y = r() * pz(Z.ind), w = 30 + r() * 160, h = 30 + r() * 220; g.fillStyle = css(r() < 0.5 ? [92, 90, 88] : [140, 134, 124], 0.6); g.fillRect(x, y, w, h); }
  for (let i = 0; i < 300; i++) { g.fillStyle = css([40, 36, 34], 0.25); g.beginPath(); g.ellipse(r() * TW, r() * pz(Z.ind), 10 + r() * 40, 10 + r() * 40, 0, 0, 7); g.fill(); }
  g.fillStyle = css([50, 50, 54]); for (let x = 60; x < TW; x += 190) g.fillRect(x, 0, 14, pz(Z.ind)); for (let y = 0; y < pz(Z.ind); y += 160) g.fillRect(0, y, TW, 12);
  g.restore();
  // ----- logistics: asphalt + rail bundles + container grids -----
  g.save(); g.beginPath(); g.rect(0, pz(Z.ind - 50), TW, pz(Z.log - Z.ind + 100)); g.clip();
  for (let i = 0; i < 4000; i++) { g.fillStyle = css(r() < 0.5 ? [60, 60, 66] : [86, 86, 90], 0.35); g.fillRect(r() * TW, pz(Z.ind) + r() * pz(Z.log - Z.ind), 4 + r() * 30, 4 + r() * 30); }
  for (const bx of [px(-700), px(-80), px(560)]) {
    for (let k = 0; k < 14; k++) { const x = bx + k * 9; g.fillStyle = '#8a8070'; g.fillRect(x, 0, 6, TH); g.fillStyle = '#2e2a28'; g.fillRect(x + 1.5, 0, 1, TH); g.fillRect(x + 3.5, 0, 1, TH); }
  }
  for (let i = 0; i < 70; i++) { const x = r() * TW, y = pz(Z.ind) + r() * pz(Z.log - Z.ind - 100), w = 60 + r() * 140, h = 90 + r() * 260; g.strokeStyle = 'rgba(230,220,180,0.35)'; g.lineWidth = 1; for (let k = 0; k < w; k += 3) { g.beginPath(); g.moveTo(x + k, y); g.lineTo(x + k, y + h); g.stroke(); } }
  g.restore();
  // ----- city: plazas, boulevards, parks, canals -----
  g.save(); g.beginPath(); g.rect(0, pz(Z.log - 100), TW, pz(Z.city - Z.log + 300)); g.clip();
  for (let y = pz(Z.log); y < pz(Z.city); y += 120) for (let x = 0; x < TW; x += 120) {
    const t = r();
    g.fillStyle = t < 0.35 ? css([96, 150, 80]) : t < 0.45 ? css([110, 190, 200]) : css([214 + r() * 20, 208 + r() * 20, 196 + r() * 20]);
    g.fillRect(x + 8, y + 8, 104, 104);
    if (t < 0.35) for (let k = 0; k < 16; k++) { g.fillStyle = css([58, 100, 54], 0.8); g.beginPath(); g.arc(x + 14 + r() * 92, y + 14 + r() * 92, 4 + r() * 5, 0, 7); g.fill(); }
    else if (t >= 0.45) { g.strokeStyle = 'rgba(160,150,140,0.5)'; g.strokeRect(x + 20, y + 20, 80, 80); }
  }
  g.fillStyle = '#9a968e'; for (let x = 0; x < TW; x += 120) g.fillRect(x, pz(Z.log), 8, pz(Z.city - Z.log)); for (let y = pz(Z.log); y < pz(Z.city); y += 120) g.fillRect(0, y, TW, 8);
  // central radial plaza
  g.strokeStyle = 'rgba(240,236,228,0.9)'; g.lineWidth = 10; for (let k = 1; k < 5; k++) { g.beginPath(); g.ellipse(px(0), pz(4700), k * 70, k * 70, 0, 0, 7); g.stroke(); }
  g.restore();
  // ----- green zones: fields, forests, river, lakes, towns, roads -----
  const z0 = Z.city - 200;
  // field patchwork
  const crops = [[150, 170, 70], [190, 170, 80], [110, 150, 60], [200, 186, 110], [130, 112, 76], [86, 140, 60], [170, 190, 90], [214, 196, 96]];
  for (let z = z0; z < L; ) {
    const len = 90 + r() * 170;
    for (let x = -VW / 2; x < VW / 2; ) {
      const wid = 60 + r() * 140;
      const cx = x + wid / 2, cz = z + len / 2;
      const c = crops[Math.floor(r() * crops.length)];
      g.fillStyle = css(c); g.fillRect(px(x) + 1, pz(z) + 1, wid / VW * TW - 2, len / L * TH - 2);
      // crop rows
      g.strokeStyle = css(mixc(c, [40, 50, 20], 0.25), 0.55); g.lineWidth = 1;
      if (r() < 0.5) for (let k = 2; k < wid / VW * TW; k += 3) { g.beginPath(); g.moveTo(px(x) + k, pz(z)); g.lineTo(px(x) + k, pz(z + len)); g.stroke(); }
      else for (let k = 2; k < len / L * TH; k += 3) { g.beginPath(); g.moveTo(px(x), pz(z) + k); g.lineTo(px(x + wid), pz(z) + k); g.stroke(); }
      x += wid;
    }
    z += len;
  }
  // forest mask (low-res, computed with the same function used to place trees)
  const MW = 512, MH = 2048, mc = mkCanvas(MW, MH), mg = mc.getContext('2d'), mi = mg.createImageData(MW, MH);
  for (let j = 0; j < MH; j++) { const z = j / MH * L; if (z < z0) continue; for (let i = 0; i < MW; i++) { const x = (i / MW - 0.5) * VW; const f = forest(x, z); if (f <= 0) continue; const k = (j * MW + i) * 4; const n = noise2(x / 9, z / 9); mi.data[k] = 34 + n * 20; mi.data[k + 1] = 70 + n * 30; mi.data[k + 2] = 38 + n * 14; mi.data[k + 3] = 255 * clamp(f * 1.4); } }
  mg.putImageData(mi, 0, 0); g.imageSmoothingQuality = 'high'; g.drawImage(mc, 0, 0, TW, TH);
  // town plazas
  for (const t of TOWNS) {
    g.fillStyle = css([150, 176, 110]); g.beginPath(); g.ellipse(px(t[0]), pz(t[1]), t[2] * 1.1 / VW * TW, t[2] * 1.1 / L * TH, 0, 0, 7); g.fill();
    g.fillStyle = css([222, 216, 204]); g.beginPath(); g.ellipse(px(t[0]), pz(t[1]), t[2] * 0.45 / VW * TW, t[2] * 0.45 / L * TH, 0, 0, 7); g.fill();
    g.strokeStyle = css([200, 196, 186]); g.lineWidth = 5; g.beginPath(); g.ellipse(px(t[0]), pz(t[1]), t[2] * 0.8 / VW * TW, t[2] * 0.8 / L * TH, 0, 0, 7); g.stroke();
  }
  // roads (country lanes) + maglev corridor
  g.strokeStyle = css([196, 180, 150]); g.lineWidth = 4;
  for (let k = 0; k < 7; k++) { const xs = -800 + k * 260; g.beginPath(); for (let z = z0; z < L; z += 40) { const x = xs + 60 * Math.sin(z / 700 + k); z === z0 ? g.moveTo(px(x), pz(z)) : g.lineTo(px(x), pz(z)); } g.stroke(); }
  g.fillStyle = css([170, 166, 150]); g.fillRect(px(MAGLEV_X - 12), pz(Z.log + 1600), 24 / VW * TW, TH);
  // lakes
  for (const l of LAKES) { g.fillStyle = css([60, 120, 140]); g.beginPath(); g.ellipse(px(l[0]), pz(l[1]), l[2] / VW * TW, l[2] / L * TH, 0, 0, 7); g.fill(); g.strokeStyle = css([190, 180, 140]); g.lineWidth = 3; g.stroke(); }
  // river
  g.lineCap = 'round';
  for (const [wk, col] of [[1.5, [180, 170, 130]], [1.0, [60, 116, 136]]]) {
    g.strokeStyle = css(col);
    for (let z = Z.city; z < L; z += 20) { g.lineWidth = riverW(z) * wk / VW * TW; g.beginPath(); g.moveTo(px(riverX(z)), pz(z)); g.lineTo(px(riverX(z + 20)), pz(z + 20)); g.stroke(); }
  }
  // edge berm grass + window-edge walkway
  const eg = g.createLinearGradient(0, 0, TW, 0);
  eg.addColorStop(0, 'rgba(70,96,60,1)'); eg.addColorStop(0.06, 'rgba(80,110,64,0.6)'); eg.addColorStop(0.12, 'rgba(80,110,64,0)'); eg.addColorStop(0.88, 'rgba(80,110,64,0)'); eg.addColorStop(0.94, 'rgba(80,110,64,0.6)'); eg.addColorStop(1, 'rgba(70,96,60,1)');
  g.fillStyle = eg; g.fillRect(0, 0, TW, TH);
  g.fillStyle = '#d8d2c4'; g.fillRect(0, 0, 6, TH); g.fillRect(TW - 6, 0, 6, TH);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.flipY = false; tex.anisotropy = 8; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter;
  return tex;
}

// detail noise texture (tileable) for close-up breakup
export function detailTex() {
  const s = 256, c = mkCanvas(s, s), g = c.getContext('2d'), im = g.createImageData(s, s), r = rng(3);
  for (let i = 0; i < s * s; i++) { const v = 200 + (r() - 0.5) * 70; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
