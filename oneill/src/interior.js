// Interior of the cylinder: ground valleys, windows, stepped industrial end cap, zones, clouds, traffic
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { R, L, VW, Z, valleyAngle, placeM, worldPos, height, forest, riverX, riverW, inRiver, townD, lakeD, MAGLEV_X, TOWNS, LAKES, paintGround, zoneW, flightX } from './world.js';
import { rng, clamp, lerp, smooth, seg, fbm, mkCanvas, css, TAU, mixc } from './util.js';

const SIGNS = [1, -1, 1];
export const interior = new THREE.Group();
export const chunks = [];          // {mesh, sphere} for manual culling
export const movers = [];          // per-frame update fns (t)
const M4 = new THREE.Matrix4();
const col = new THREE.Color();

// ---------- materials ----------
export const MAT = {};
function mats(env) {
  const std = (o) => new THREE.MeshStandardMaterial(Object.assign({ envMap: env, envMapIntensity: 1.0 }, o));
  MAT.white = std({ color: 0xe6e2da, roughness: 0.42, metalness: 0.05, envMapIntensity: 0.7 });
  MAT.pearl = std({ color: 0xdfe5ec, roughness: 0.3, metalness: 0.15, envMapIntensity: 0.7 });
  const wc = mkCanvas(64, 256), wg = wc.getContext('2d'); const gg = wg.createLinearGradient(0, 0, 0, 256); gg.addColorStop(0, '#b8d4ec'); gg.addColorStop(1, '#6a94b8'); wg.fillStyle = gg; wg.fillRect(0, 0, 64, 256);
  wg.fillStyle = 'rgba(240,244,248,0.9)'; for (let y = 0; y < 256; y += 8) wg.fillRect(0, y, 64, 1.5); wg.fillStyle = 'rgba(60,80,110,0.35)'; for (let x = 0; x < 64; x += 8) wg.fillRect(x, 0, 1, 256);
  const wt = new THREE.CanvasTexture(wc); wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.repeat.set(4, 6); wt.colorSpace = THREE.SRGBColorSpace;
  MAT.glass = std({ color: 0xffffff, map: wt, roughness: 0.1, metalness: 0.75, envMapIntensity: 1.4 });
  MAT.gold = std({ color: 0xd9b25f, roughness: 0.28, metalness: 1.0 });
  MAT.teal = std({ color: 0x2f9aa0, roughness: 0.4, metalness: 0.2 });
  MAT.inst = std({ color: 0xffffff, roughness: 0.75, metalness: 0.05 });      // instance-colored
  MAT.instMetal = std({ color: 0xffffff, roughness: 0.45, metalness: 0.5 });
  MAT.leaf = std({ color: 0xffffff, roughness: 0.9, metalness: 0.0, flatShading: true });
  MAT.water = std({ color: 0x3d7f96, roughness: 0.05, metalness: 0.9, envMapIntensity: 1.3 });
  MAT.dark = std({ color: 0x2c2e34, roughness: 0.6, metalness: 0.4 });
  MAT.glowOrange = new THREE.MeshBasicMaterial({ color: 0xffa040 });
  MAT.glowRed = new THREE.MeshBasicMaterial({ color: 0xff4030 });
  MAT.glowWhite = new THREE.MeshBasicMaterial({ color: 0xfff6e0 });
  MAT.glowCyan = new THREE.MeshBasicMaterial({ color: 0x9feaff });
  MAT.green = std({ color: 0x5f9a50, roughness: 0.85 });
}

// ---------- geometry library ----------
const GEO = {};
function up(g, dy = 0.5) { g.translate(0, dy, 0); return g; }
function lathe(pts, seg = 24) { return new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg); }
function geos() {
  GEO.box = up(new THREE.BoxGeometry(1, 1, 1));
  GEO.cyl = up(new THREE.CylinderGeometry(0.5, 0.5, 1, 18));
  GEO.cyl8 = up(new THREE.CylinderGeometry(0.5, 0.5, 1, 8));
  GEO.cone = up(new THREE.ConeGeometry(0.5, 1, 7));
  GEO.blob = up(new THREE.IcosahedronGeometry(0.5, 1));
  GEO.sphere = up(new THREE.SphereGeometry(0.5, 20, 14));
  GEO.dome = new THREE.SphereGeometry(0.5, 24, 12, 0, TAU, 0, Math.PI / 2);
  GEO.halfTube = (() => { const g = new THREE.CylinderGeometry(0.5, 0.5, 1, 16, 1, false, -Math.PI / 2, Math.PI); g.rotateX(Math.PI / 2); return g; })();
  GEO.cooling = lathe([[0.5, 0], [0.42, 0.3], [0.33, 0.62], [0.35, 0.85], [0.4, 1], [0.38, 1], [0.32, 0.85], [0.3, 0.62], [0.38, 0.3], [0.47, 0]], 28);
  GEO.house = (() => { const b = up(new THREE.BoxGeometry(1, 0.6, 1), 0.3); const r = new THREE.CylinderGeometry(0.0, 0.62, 0.45, 4, 1); r.rotateY(Math.PI / 4); r.scale(1, 1, 1.15); r.translate(0, 0.82, 0); return mergeGeometries([b.toNonIndexed(), r.toNonIndexed()]); })();
  // ----- retro-futurist towers (unit height ~1) -----
  GEO.spire = mergeGeometries([
    lathe([[0, 0], [1.0, 0], [0.98, 0.03], [0.5, 0.09], [0.36, 0.25], [0.3, 0.55], [0.25, 0.78], [0.17, 0.9], [0.06, 0.98], [0.012, 1.12], [0, 1.12]], 32),
    up(new THREE.CylinderGeometry(0.72, 0.6, 0.025, 32), 0.48), up(new THREE.CylinderGeometry(0.55, 0.48, 0.02, 32), 0.72),
  ].map(g => g.toNonIndexed ? g.toNonIndexed() : g));
  GEO.discs = mergeGeometries([up(new THREE.CylinderGeometry(0.22, 0.28, 1, 20)).toNonIndexed(), ...Array.from({ length: 9 }, (_, i) => up(new THREE.CylinderGeometry(0.6 + 0.25 * Math.sin(i * 1.3), 0.55 + 0.25 * Math.sin(i * 1.3), 0.03, 28), 0.15 + i * 0.09).toNonIndexed()), lathe([[0, 1.0], [0.22, 1.0], [0.08, 1.12], [0, 1.18]], 20).toNonIndexed()]);
  GEO.needle = lathe([[0, 0], [0.6, 0], [0.62, 0.04], [0.5, 0.2], [0.42, 0.5], [0.3, 0.8], [0.14, 0.96], [0, 1.08]], 28);
  GEO.terrace = mergeGeometries(Array.from({ length: 6 }, (_, i) => up(new THREE.CylinderGeometry(1 - i * 0.14, 1 - i * 0.12, 0.17, 28), i * 0.17).toNonIndexed()));
  GEO.terraceGreen = mergeGeometries(Array.from({ length: 6 }, (_, i) => up(new THREE.TorusGeometry(1 - i * 0.14 - 0.03, 0.035, 6, 32).rotateX(Math.PI / 2), i * 0.17 + 0.17).toNonIndexed()));
  GEO.slab = (() => { const s = new THREE.Shape(); const w = 0.5, d = 0.32, r = 0.3; s.moveTo(-w + r, -d); s.lineTo(w - r, -d); s.absarc(w - r, -d + r, r, -Math.PI / 2, 0); s.lineTo(w, d - r); s.absarc(w - r, d - r, r, 0, Math.PI / 2); s.lineTo(-w + r, d); s.absarc(-w + r, d - r, r, Math.PI / 2, Math.PI); s.lineTo(-w, -d + r); s.absarc(-w + r, -d + r, r, Math.PI, Math.PI * 1.5);
    const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false, curveSegments: 10 }); g.rotateX(-Math.PI / 2); return g; })();
  GEO.capsule = (() => { const g = new THREE.CapsuleGeometry(0.5, 2, 6, 12); g.rotateX(Math.PI / 2); return g; })();
  GEO.ring = new THREE.TorusGeometry(1, 0.06, 16, 96);
}

// ---------- instancing with chunked culling ----------
function addInstanced(geo, mat, items, chunkLen = 1200, opts = {}) {
  const byChunk = new Map();
  for (const it of items) { const key = it.k * 1000 + Math.floor(it.z / chunkLen); if (!byChunk.has(key)) byChunk.set(key, []); byChunk.get(key).push(it); }
  for (const list of byChunk.values()) {
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    const box = new THREE.Box3(), v = new THREE.Vector3();
    list.forEach((it, i) => {
      placeM(M4, it.k, it.x, it.z, it.h || 0, it.yaw || 0, it.sx, it.sy, it.sz, SIGNS[it.k]);
      im.setMatrixAt(i, M4);
      if (it.c != null) im.setColorAt(i, col.set(it.c));
      box.expandByPoint(v.setFromMatrixPosition(M4));
    });
    const sph = box.getBoundingSphere(new THREE.Sphere()); sph.radius += opts.pad || 450;
    im.frustumCulled = false; im.matrixAutoUpdate = false;
    interior.add(im); chunks.push({ mesh: im, sphere: sph });
  }
}
function addMesh(geo, mat, k, x, z, h, yaw, sx, sy, sz, pad = 300) {
  const m = new THREE.Mesh(geo, mat); placeM(m.matrix, k, x, z, h, yaw, sx, sy, sz, SIGNS[k]); m.matrixAutoUpdate = false; m.frustumCulled = false;
  interior.add(m); const sph = new THREE.Sphere(new THREE.Vector3().setFromMatrixPosition(m.matrix), Math.max(sx, sy || sx, sz || sx) * 1.2 + pad); chunks.push({ mesh: m, sphere: sph }); return m;
}

// ---------- ground valleys ----------
function buildGround(tex) {
  const NU = 150, NZ = 1000;
  // detail breakup via onBeforeCompile
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, metalness: 0, envMapIntensity: 0.6 });
  mat.onBeforeCompile = sh => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      float dn = fract(sin(dot(floor(vMapUv * vec2(1400.0, 6000.0)), vec2(12.9898, 78.233))) * 43758.5453);
      diffuseColor.rgb *= 0.9 + 0.2 * dn;`);
  };
  for (const k of [0, 1, 2]) {
    const s = SIGNS[k];
    const pos = new Float32Array((NU + 1) * (NZ + 1) * 3), uv = new Float32Array((NU + 1) * (NZ + 1) * 2), idx = [];
    for (let j = 0; j <= NZ; j++) {
      const z = Z.ind * 0.39 + (L - Z.ind * 0.39) * j / NZ; // ground starts where the end-cap terraces end (~620)
      for (let i = 0; i <= NU; i++) {
        const u = i / NU, x = (u - 0.5) * VW;
        const h = height(x, z) - (inRiver(x, z) ? 6 : 0) - (lakeD(x, z) < 1 ? 5 : 0);
        const th = valleyAngle(k) + s * x / R, r = R - h, o = (j * (NU + 1) + i);
        pos[o * 3] = Math.cos(th) * r; pos[o * 3 + 1] = Math.sin(th) * r; pos[o * 3 + 2] = z;
        uv[o * 2] = u; uv[o * 2 + 1] = z / L;
      }
    }
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i, b = a + 1, c = a + NU + 1, d = c + 1; if (s > 0) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    // flip normals to face the axis if needed
    const n = g.attributes.normal; const p0 = new THREE.Vector3(pos[0], pos[1], 0); const n0 = new THREE.Vector3(n.getX(0), n.getY(0), 0);
    if (n0.dot(p0) > 0) { for (let i = 0; i < idx.length; i += 3) { const tmp = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = tmp; } g.setIndex(idx); g.computeVertexNormals(); }
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false; interior.add(m);
    // water surfaces: river + lakes (slightly below bank level)
  }
}

// ---------- windows: bright strips of reflected sunlight with mullions ----------
function buildWindows() {
  const c = mkCanvas(256, 1024), g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 256, 0);
  gr.addColorStop(0, '#7fa8d8'); gr.addColorStop(0.5, '#b8d4f0'); gr.addColorStop(1, '#7fa8d8');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 1024);
  g.fillStyle = 'rgba(120,140,170,0.55)'; for (let x = 0; x < 256; x += 32) g.fillRect(x, 0, 3, 1024);
  g.fillStyle = 'rgba(110,130,160,0.7)'; g.fillRect(0, 0, 256, 10);
  const tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(1, 26); tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: true, color: 0xcfd8e4 });
  for (const k of [0, 1, 2]) {
    const th0 = valleyAngle(k) + Math.PI / 6;
    const g2 = new THREE.CylinderGeometry(R + 4, R + 4, L - 620, 40, 1, true, 0, Math.PI / 3);
    g2.rotateX(Math.PI / 2); g2.translate(0, 0, 620 + (L - 620) / 2);
    const m = new THREE.Mesh(g2, mat);
    // CylinderGeometry theta starts at +z axis in its local frame; after rotateX it starts at -y? align via rotation about z
    m.rotation.z = th0 + Math.PI / 2; m.frustumCulled = false; interior.add(m);
  }
  // window frame rails (edges of each valley)
  const rails = [];
  for (const k of [0, 1, 2]) for (const sx of [-1, 1]) for (let z = 640; z < L; z += 600) rails.push({ k, x: sx * (VW / 2 + 4), z: z + 300, h: 0, sx: 10, sy: 8, sz: 600, c: 0xd8d4cc });
  addInstanced(GEO.box, MAT.inst, rails, 2000);
  // structural ribs every 500 m spanning the windows
  const ribMat = new THREE.MeshStandardMaterial({ color: 0x9aa4b4, roughness: 0.5, metalness: 0.6 });
  for (let z = 900; z < L; z += 550) for (const k of [0, 1, 2]) {
    const tg = new THREE.TorusGeometry(R + 2, 6, 6, 30, Math.PI / 3); const m = new THREE.Mesh(tg, ribMat); m.position.z = z; m.rotation.z = valleyAngle(k) + Math.PI / 6; m.frustumCulled = false; interior.add(m);
  }
}

// ring with polar UVs (u around, v across the radius)
function polarRing(rIn, rOut, segs = 96, faceNegZ = false) {
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= segs; i++) { const a = i / segs * TAU, c = Math.cos(a), s2 = Math.sin(a); pos.push(c * rIn, s2 * rIn, 0, c * rOut, s2 * rOut, 0); uv.push(i / segs, 0, i / segs, 1); }
  for (let i = 0; i < segs; i++) { const a = i * 2, b = a + 1, c = a + 2, d = a + 3; faceNegZ ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

// ---------- stepped industrial end cap (entry side) ----------
export const CAP = { r: [150, 420, 720, 1020, 1320, 1640, R], d: [110, 210, 310, 410, 510, 620] };
function buildEndCap(rand) {
  const glowTex = (() => { const c = mkCanvas(512, 128), g = c.getContext('2d'); g.fillStyle = '#5e5a58'; g.fillRect(0, 0, 512, 128);
    for (let i = 0; i < 900; i++) { const lit = rand() < 0.35; g.fillStyle = lit ? `rgba(255,${180 + rand() * 60},${100 + rand() * 60},1)` : 'rgba(40,42,48,0.9)'; g.fillRect(rand() * 512, rand() * 128, 3, 2); }
    g.fillStyle = 'rgba(30,30,34,0.6)'; for (let y = 0; y < 128; y += 16) g.fillRect(0, y, 512, 2);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const wallMat = new THREE.MeshStandardMaterial({ map: glowTex, emissiveMap: glowTex, emissive: 0xffffff, emissiveIntensity: 0.35, roughness: 0.7, metalness: 0.3, envMap: MAT.white.envMap });
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x7e7a74, roughness: 0.85, metalness: 0.2, side: THREE.BackSide, envMap: MAT.white.envMap });
  const { r, d } = CAP;
  // hub crater + terrace floors (inner cylinders facing the axis)
  for (let i = 0; i < 6; i++) {
    const z0 = i === 0 ? 0 : d[i - 1], z1 = d[i];
    const fg = new THREE.CylinderGeometry(r[i], r[i], z1 - z0, 96, 1, true); fg.rotateX(Math.PI / 2); fg.translate(0, 0, (z0 + z1) / 2);
    const crater = wallMat.clone(); crater.side = THREE.BackSide; const fm = new THREE.Mesh(fg, i === 0 ? crater : floorMat); fm.frustumCulled = false; interior.add(fm);
    if (i === 0) { glowTex.repeat.set(6, 1); }
    // cliff wall at z1 from r[i] to r[i+1], faces +z
    const cg = polarRing(r[i], r[i + 1], 128, false); cg.translate(0, 0, z1);
    const wm = wallMat.clone(); wm.map = glowTex.clone(); wm.emissiveMap = wm.map; wm.map.needsUpdate = true; wm.map.repeat.set(Math.round(r[i + 1] / 25), 1); wm.side = THREE.DoubleSide;
    const cm = new THREE.Mesh(cg, wm); cm.frustumCulled = false; interior.add(cm);
    // light strip along each cliff edge
    const lt = new THREE.Mesh(new THREE.TorusGeometry(r[i] + 3, 2.2, 4, 120), MAT.glowWhite); lt.position.z = z1 + 2; interior.add(lt);
  }
  // hub mouth ring lights
  for (let k = 0; k < 4; k++) { const ring = new THREE.Mesh(new THREE.TorusGeometry(48 + k * 26, 2.5, 6, 64), k % 2 ? MAT.glowCyan : MAT.glowWhite); ring.position.z = 2 + k * 3; interior.add(ring); }
  // factories on the terrace floors (all around)
  const fac = [], stacks = [], tanks = [], glows = [];
  for (let i = 1; i < 6; i++) {
    const rr = r[i], z0 = d[i - 1], z1 = d[i];
    const n = Math.floor(rr * TAU / 60);
    for (let j = 0; j < n; j++) {
      if (rand() < 0.3) continue;
      const th = j / n * TAU + rand() * 0.02, z = lerp(z0 + 20, z1 - 10, rand());
      const h = 10 + rand() * 40 * (rr / R);
      const p = new THREE.Vector3(Math.cos(th) * (rr - h / 2), Math.sin(th) * (rr - h / 2), z);
      const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), th + Math.PI / 2);
      const t = rand();
      if (t < 0.6) fac.push([p, q, new THREE.Vector3(20 + rand() * 40, h, 15 + rand() * (z1 - z0 - 30)), rand() < 0.5 ? 0x8c8a86 : 0x6f7a80]);
      else if (t < 0.8) { const hh = 40 + rand() * 60; stacks.push([new THREE.Vector3(Math.cos(th) * (rr - hh / 2), Math.sin(th) * (rr - hh / 2), z), q, new THREE.Vector3(7, hh, 7), 0xb0aaa0]); glows.push([new THREE.Vector3(Math.cos(th) * (rr - hh - 1), Math.sin(th) * (rr - hh - 1), z), q, new THREE.Vector3(8, 3, 8), 0]); }
      else tanks.push([new THREE.Vector3(Math.cos(th) * (rr - 15), Math.sin(th) * (rr - 15), z), q, new THREE.Vector3(30, 30, 30), 0xd8d4cc]);
    }
  }
  const mk = (geo, mat, list) => { const im = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((e, i) => { M4.compose(e[0], e[1], e[2]); im.setMatrixAt(i, M4); if (e[3]) im.setColorAt(i, col.set(e[3])); }); im.frustumCulled = false; interior.add(im); };
  const cbox = new THREE.BoxGeometry(1, 1, 1), ccyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 12);
  mk(cbox, MAT.inst, fac); mk(ccyl, MAT.inst, stacks); mk(new THREE.SphereGeometry(0.5, 16, 10), MAT.instMetal, tanks); mk(ccyl, MAT.glowRed, glows);
  // radial pipe bundles running down the cliffs (spokes)
  const pipes = [];
  for (let j = 0; j < 12; j++) { const th = j / 12 * TAU + 0.13; for (let i = 0; i < 6; i++) { const rm = (r[i] + r[i + 1]) / 2, len = r[i + 1] - r[i]; pipes.push([new THREE.Vector3(Math.cos(th) * rm, Math.sin(th) * rm, d[i] + 6), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), th + Math.PI / 2), new THREE.Vector3(8, len, 8), 0x9aa0a8]); } }
  mk(ccyl, MAT.instMetal, pipes);
}

// ---------- zone content (valley-local) ----------
function buildZones(rand) {
  const items = { fac: [], roofs: [], stacks: [], stackGlow: [], tanks: [], cooling: [], silos: [], furnace: [], pipes: [],
    cont: [], ware: [], solar: [], gantry: [],
    spire: [], discs: [], needle: [], terrace: [], terraceG: [], slabG: [], slabW: [], domeG: [], domeW: [], podium: [], bridges: [],
    conifer: [], broad: [], orchard: [], house: [], barn: [], green: [], townW: [], townDome: [], townSpire: [], guide: [], pylon: [], station: [] };
  const H = (x, z) => height(x, z);
  for (const k of [0, 1, 2]) {
    const sx = SIGNS[k];
    // ===== INDUSTRY (ground z 620..1600) =====
    for (let z = 660; z < Z.ind + 80; z += 70) for (let x = -VW / 2 + 120; x < VW / 2 - 120; x += 80) {
      if (rand() < 0.25) continue;
      const t = rand(), jx = x + (rand() - 0.5) * 30, jz = z + (rand() - 0.5) * 20;
      if (t < 0.5) { const w = 40 + rand() * 50, d = 40 + rand() * 50, h = 14 + rand() * 26; items.fac.push({ k, x: jx, z: jz, sx: w, sy: h, sz: d, c: [0x8a8884, 0x7a8288, 0x9a8a7a, 0x6d7a7e][Math.floor(rand() * 4)] }); items.roofs.push({ k, x: jx, z: jz, h, sx: w * 0.9, sy: 1.5, sz: d * 0.3, c: 0x3a4a5a }); }
      else if (t < 0.62) { const h = 70 + rand() * 90; items.stacks.push({ k, x: jx, z: jz, sx: 8, sy: h, c: 0xc8c0b4 }); items.stackGlow.push({ k, x: jx, z: jz, h: h - 6, sx: 9, sy: 4 }); }
      else if (t < 0.72) { const s = 22 + rand() * 14; items.tanks.push({ k, x: jx, z: jz, sx: s, c: 0xe0dcd2 }); }
      else if (t < 0.78) { items.cooling.push({ k, x: jx, z: jz, sx: 70, sy: 90 + rand() * 30, c: 0xd2cec6 }); }
      else if (t < 0.88) { for (let i = 0; i < 3; i++) items.silos.push({ k, x: jx + i * 14, z: jz, sx: 12, sy: 35 + rand() * 10, c: 0xb8b4ac }); }
      else { items.furnace.push({ k, x: jx, z: jz, sx: 26, sy: 18, sz: 34, c: 0x5a5250 }); }
    }
    for (const px of [-500, -100, 300, 700]) for (let z = 640; z < Z.ind; z += 120) { items.pipes.push({ k, x: px, z: z + 60, h: 12, sx: 4, sy: 4, sz: 120, c: 0xa8aeb4 }); items.pipes.push({ k, x: px + 6, z: z + 60, h: 12, sx: 3, sy: 3, sz: 120, c: 0xc88a50 }); }
    // ===== LOGISTICS (1600..3400) =====
    for (let z = Z.ind + 60; z < Z.log; z += 22) for (let x = -VW / 2 + 140; x < VW / 2 - 140; x += 3.2) {
      const xb = Math.floor((x + 1200) / 120); if (xb % 2 === 0 || ((z / 250) | 0) % 3 === 0 || Math.abs(x + 640) < 90 || Math.abs(x + 80) < 90 || Math.abs(x - 560) < 90) continue;
      if (rand() < 0.08) continue;
      const stack = 2 + Math.floor(rand() * 3);
      for (let s2 = 0; s2 < stack; s2++) items.cont.push({ k, x, z, h: s2 * 2.7, sx: 2.5, sy: 2.6, sz: 12, c: [0x9a3b2e, 0x2f4f6e, 0x8a8f94, 0x2f6f6e, 0xd8d4cc, 0xb06a2e, 0x4a5560][Math.floor(rand() * 7)] });
    }
    for (let z = Z.ind + 200; z < Z.log - 100; z += 260) for (const x of [-860, 860]) { items.ware.push({ k, x, z, sx: 180, sy: 24, sz: 220, c: 0xd6d2ca }); items.solar.push({ k, x, z, h: 24.2, sx: 170, sy: 0.6, sz: 210, c: 0x1c2a44 }); }
    for (let z = Z.ind + 150; z < Z.log; z += 300) for (const x of [-640, 0, 600]) items.gantry.push({ k, x, z, sx: 160, sy: 40, sz: 10, c: 0xe2a33a });
    // ===== CITY (3400..6000) =====
    for (let z = Z.log + 80; z < Z.city - 60; z += 120) for (let x = -VW / 2 + 160; x < VW / 2 - 160; x += 120) {
      const jx = x + (rand() - 0.5) * 30, jz = z + (rand() - 0.5) * 30;
      const centr = 1 - clamp(Math.hypot(jx, jz - 4700) / 1400);
      if (Math.hypot(jx, jz - 4700) < 300) continue;  // central plaza
      if (k === 0 && Math.abs(jx - flightX(jz)) < 125) continue;  // clear flight corridor
      const t = rand();
      const tall = 0.4 + centr * 0.9;
      if (t < 0.14) items.spire.push({ k, x: jx, z: jz, sx: 28 + rand() * 10, sy: (200 + rand() * 180) * tall, yaw: rand() * TAU });
      else if (t < 0.24) items.discs.push({ k, x: jx, z: jz, sx: 40, sy: (150 + rand() * 140) * tall, yaw: rand() * TAU });
      else if (t < 0.36) items.needle.push({ k, x: jx, z: jz, sx: 26 + rand() * 8, sy: (160 + rand() * 160) * tall, yaw: rand() * TAU });
      else if (t < 0.385) { const s = 34 + rand() * 10; items.terrace.push({ k, x: jx, z: jz, sx: s, sy: 170 * tall + 60, yaw: rand() }); items.terraceG.push({ k, x: jx, z: jz, sx: s, sy: 170 * tall + 60 }); }
      else if (t < 0.66) items[rand() < 0.6 ? 'slabG' : 'slabW'].push({ k, x: jx, z: jz, sx: 70 + rand() * 30, sy: (90 + rand() * 170) * tall, sz: 70, yaw: Math.round(rand() * 4) * Math.PI / 2 });
      else if (t < 0.76) { items[rand() < 0.5 ? 'domeG' : 'domeW'].push({ k, x: jx, z: jz, sx: 70 + rand() * 40, sy: 40 + rand() * 30 }); }
      else if (t < 0.86) items.podium.push({ k, x: jx, z: jz, sx: 80, sy: 12 + rand() * 18, sz: 80, c: 0xece8e0 });
      else for (let i = 0; i < 6; i++) items.broad.push({ k, x: jx + (rand() - 0.5) * 90, z: jz + (rand() - 0.5) * 90, sx: 10 + rand() * 6, sy: 12 + rand() * 6, c: 0x4f8a48 });
    }
    // ===== GREEN ZONES (6000..11000): forest, orchards, farms, towns, maglev =====
    for (let z = Z.city - 200; z < L - 60; z += 9) for (let x = -VW / 2 + 40; x < VW / 2 - 40; x += 9) {
      const jx = x + (rand() - 0.5) * 8, jz = z + (rand() - 0.5) * 8;
      const f = forest(jx * sx, jz);
      if (f > 0.3 && rand() < f * 0.95) {
        const h = H(jx * sx, jz), con = rand() < 0.45 + 0.3 * smooth((Math.abs(jx) - 500) / 400);
        const s = 6 + rand() * 6;
        (con ? items.conifer : items.broad).push({ k, x: jx, z: jz, h: h - 1, sx: con ? s * 0.9 : s * 1.4, sy: con ? s * 3.2 : s * 1.5, c: con ? [0x2c5a34, 0x33603a, 0x264e30][Math.floor(rand() * 3)] : [0x4a7a3a, 0x5a8a40, 0x3e6e36, 0x6a8a3c][Math.floor(rand() * 4)] });
      }
    }
    // orchards & farmsteads in open fields
    for (let z = Z.city + 200; z < L - 100; z += 180) for (let x = -VW / 2 + 200; x < VW / 2 - 200; x += 170) {
      const jx = x + (rand() - 0.5) * 60, jz = z + (rand() - 0.5) * 60, X = jx * sx;
      if (forest(X, jz) > 0.05 || inRiver(X, jz, 40) || townD(X, jz)[0] < 1.4 || lakeD(X, jz) < 1.3 || Math.abs(X - MAGLEV_X) < 60) continue;
      const t = rand(), h = H(X, jz);
      if (t < 0.18) { for (let a = 0; a < 6; a++) for (let b = 0; b < 8; b++) items.orchard.push({ k, x: jx + a * 9 - 22, z: jz + b * 9 - 32, h: h - 0.5, sx: 6, sy: 5, c: rand() < 0.3 ? 0x7a9a40 : 0x5a8a3a }); }
      else if (t < 0.32) { items.house.push({ k, x: jx, z: jz, h, sx: 14, sy: 12, sz: 18, yaw: rand() * 0.3, c: 0xf2eee6 }); items.barn.push({ k, x: jx + 22, z: jz + 6, h, sx: 18, sy: 14, sz: 30, c: [0xa04030, 0x6a7a8a, 0xd8d0c0][Math.floor(rand() * 3)] }); }
      else if (t < 0.42) { for (let a = 0; a < 4; a++) items.green.push({ k, x: jx + a * 16, z: jz, h, sx: 12, sy: 7, sz: 80 }); }
    }
    // towns (on the maglev line) — low futurist buildings, domes, a small central spire
    for (const tw of TOWNS) {
      const [tx, tz, tr] = tw; const lx = tx * sx;
      items.townSpire.push({ k, x: lx, z: tz, h: H(tx, tz), sx: 18, sy: 90 + tr * 0.25, yaw: rand() * TAU });
      for (let i = 0; i < 60; i++) {
        const a = rand() * TAU, d = tr * (0.25 + 0.6 * Math.sqrt(rand())), x = tx + Math.cos(a) * d, z = tz + Math.sin(a) * d;
        if (Math.abs(x - MAGLEV_X) < 40) continue;
        const h = H(x, z);
        if (rand() < 0.4) items.townDome.push({ k, x: x * sx, z, h, sx: 18 + rand() * 18, sy: 10 + rand() * 10 });
        else items.townW.push({ k, x: x * sx, z, h, sx: 26 + rand() * 26, sy: 10 + rand() * 26, sz: 30 + rand() * 20, yaw: a });
      }
      for (let i = 0; i < 70; i++) { const a = rand() * TAU, d = tr * (0.3 + 0.9 * rand()), x = tx + Math.cos(a) * d, z = tz + Math.sin(a) * d; if (Math.abs(x - MAGLEV_X) < 30) continue; items.broad.push({ k, x: x * sx, z, h: H(x, z) - 1, sx: 9 + rand() * 4, sy: 10 + rand() * 4, c: 0x4e8a44 }); }
    }
    // maglev guideway: elevated beam + pylons from the city to the far end
    for (let z = Z.log + 1500; z < L - 150; z += 60) {
      items.guide.push({ k, x: MAGLEV_X * sx, z: z + 30, h: 22, sx: 14, sy: 3, sz: 60, c: 0xeeeae2 });
      items.pylon.push({ k, x: MAGLEV_X * sx, z, h: 0, sx: 3, sy: 22, c: 0xd8d4cc });
    }
    for (const tw of TOWNS.slice(0, 3)) items.station.push({ k, x: MAGLEV_X * sx, z: tw[1], h: 26, sx: 30, sy: 1.6, sz: 160, c: 0xf6f2ea });
  }
  // ---- emit instanced meshes ----
  addInstanced(GEO.box, MAT.inst, items.fac); addInstanced(GEO.box, MAT.inst, items.roofs);
  addInstanced(GEO.cyl, MAT.inst, items.stacks); addInstanced(GEO.cyl8, MAT.glowRed, items.stackGlow);
  addInstanced(GEO.sphere, MAT.instMetal, items.tanks); addInstanced(GEO.cooling, MAT.inst, items.cooling); addInstanced(GEO.cyl, MAT.inst, items.silos);
  addInstanced(GEO.box, MAT.inst, items.furnace);
  const furnGlow = items.furnace.map(f => ({ k: f.k, x: f.x, z: f.z + f.sz / 2, h: 2, sx: f.sx * 0.7, sy: f.sy * 0.5, sz: 1 }));
  addInstanced(GEO.box, MAT.glowOrange, furnGlow);
  addInstanced(GEO.box, MAT.instMetal, items.pipes, 1200);
  addInstanced(GEO.box, MAT.inst, items.cont, 400); addInstanced(GEO.box, MAT.inst, items.ware); addInstanced(GEO.box, MAT.instMetal, items.solar);
  // gantry cranes: two legs + top beam
  const gl = []; for (const g of items.gantry) { gl.push({ ...g, x: g.x - 75, sx: 4, sz: 6 }); gl.push({ ...g, x: g.x + 75, sx: 4, sz: 6 }); gl.push({ ...g, h: 38, sy: 4 }); }
  addInstanced(GEO.box, MAT.inst, gl);
  addInstanced(GEO.spire, MAT.white, items.spire); addInstanced(GEO.discs, MAT.pearl, items.discs); addInstanced(GEO.needle, MAT.glass, items.needle);
  addInstanced(GEO.terrace, MAT.white, items.terrace); addInstanced(GEO.terraceGreen, MAT.green, items.terraceG);
  addInstanced(GEO.slab, MAT.glass, items.slabG); addInstanced(GEO.slab, MAT.white, items.slabW);
  addInstanced(GEO.dome, MAT.glass, items.domeG.map(d => ({ ...d, sz: d.sx }))); addInstanced(GEO.dome, MAT.white, items.domeW.map(d => ({ ...d, sz: d.sx })));
  addInstanced(GEO.box, MAT.inst, items.podium);
  // gold crowns on spires
  addInstanced(GEO.cyl, MAT.gold, items.spire.map(s => ({ ...s, h: s.sy * 0.48, sx: s.sx * 1.42, sy: s.sy * 0.012 })));
  addInstanced(GEO.cone, MAT.leaf, items.conifer, 800); addInstanced(GEO.blob, MAT.leaf, items.broad, 800); addInstanced(GEO.blob, MAT.leaf, items.orchard, 800);
  addInstanced(GEO.house, MAT.inst, items.house); addInstanced(GEO.house, MAT.inst, items.barn);
  addInstanced(GEO.halfTube, MAT.glass, items.green.map(g => ({ ...g, sx: g.sx, sy: g.sy * 2, sz: g.sz })));
  addInstanced(GEO.slab, MAT.white, items.townW); addInstanced(GEO.slab, MAT.glass, items.townW.map(b => ({ ...b, h: (b.h || 0) + b.sy * 0.55, sx: b.sx * 1.02, sy: b.sy * 0.18, sz: b.sz * 1.02 }))); addInstanced(GEO.dome, MAT.glass, items.townDome.map(d => ({ ...d, sz: d.sx })));
  addInstanced(GEO.spire, MAT.white, items.townSpire); addInstanced(GEO.cyl, MAT.gold, items.townSpire.map(s => ({ ...s, h: s.h + s.sy * 0.48, sx: s.sx * 1.42, sy: s.sy * 0.012 })));
  addInstanced(GEO.box, MAT.inst, items.guide, 1000); addInstanced(GEO.cyl8, MAT.inst, items.pylon, 1000); addInstanced(GEO.box, MAT.inst, items.station);
  // landmark: a great ring arch over the central plaza, and sky-bridges
  for (const k of [0, 1, 2]) {
    const m = new THREE.Mesh(new THREE.TorusGeometry(260, 9, 16, 120, Math.PI), MAT.white);
    placeM(m.matrix, k, 0, 4790, 0, 0, 1, 1, 1, SIGNS[k]); m.matrixAutoUpdate = false; m.frustumCulled = false; interior.add(m);
    chunks.push({ mesh: m, sphere: new THREE.Sphere(new THREE.Vector3().setFromMatrixPosition(m.matrix), 900) });
    const m2 = new THREE.Mesh(new THREE.TorusGeometry(200, 5, 12, 120, Math.PI), MAT.gold);
    placeM(m2.matrix, k, 0, 4700, 0, 0, 1, 1, 1, SIGNS[k]); m2.matrixAutoUpdate = false; m2.frustumCulled = false; interior.add(m2);
    chunks.push({ mesh: m2, sphere: new THREE.Sphere(new THREE.Vector3().setFromMatrixPosition(m2.matrix), 900) });
  }
  return items;
}

// ---------- water: river ribbon + lakes ----------
function buildWater() {
  for (const k of [0, 1, 2]) {
    const s = SIGNS[k], pos = [], idx = [];
    let n = 0;
    for (let z = Z.city; z < L; z += 20) {
      const w = riverW(z), cx = riverX(z);
      for (const e of [-1, 1]) { const x = cx + e * w / 2 * 1.08; const h = height(x, z) - 2.5; const th = valleyAngle(k) + s * x / R; pos.push(Math.cos(th) * (R - h), Math.sin(th) * (R - h), z); }
      if (n > 0) { const a = (n - 1) * 2; s > 0 ? idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3) : idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      n++;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, MAT.water); m.material.side = THREE.DoubleSide; m.frustumCulled = false; interior.add(m);
    for (const l of LAKES) { const mm = addMesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), MAT.water, k, l[0] * s, l[1], -2.5, 0, l[2] * 0.98, 1, l[2] * 0.98); mm.material.side = THREE.DoubleSide; }
  }
}

// ---------- clouds (soft sprites at mid-radius) ----------
function buildClouds(rand) {
  const c = mkCanvas(256, 256), g = c.getContext('2d');
  for (let i = 0; i < 26; i++) { const x = 128 + (rand() - 0.5) * 120, y = 140 + (rand() - 0.5) * 50, r = 30 + rand() * 50; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  const shade = g.createLinearGradient(0, 80, 0, 220); shade.addColorStop(0, 'rgba(255,255,255,0)'); shade.addColorStop(1, 'rgba(150,165,190,0.35)');
  g.globalCompositeOperation = 'source-atop'; g.fillStyle = shade; g.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, depthWrite: false, fog: true, color: 0xf4f6fa, opacity: 0.8 });
  for (let i = 0; i < 46; i++) {
    const th = rand() * TAU, rr = 1200 + rand() * 300, z = 2800 + rand() * 7800;
    const sp = new THREE.Sprite(mat); sp.position.set(Math.cos(th) * rr, Math.sin(th) * rr, z); const s = 280 + rand() * 420; sp.scale.set(s * 1.6, s, 1);
    sp.material = mat; interior.add(sp);
  }
}

// ---------- moving traffic ----------
function buildTraffic(rand) {
  // freight maglev trains in the logistics yards (along z)
  const trainCars = 28, trains = [];
  for (const k of [0, 1, 2]) for (const [x, v, z0] of [[-640, 55, 1700], [-80, -48, 3300], [560, 62, 2000], [-700, 40, 2600]]) trains.push({ k, x: x + 30, v, z0 });
  const tm = new THREE.InstancedMesh(GEO.box, MAT.inst, trains.length * trainCars); tm.frustumCulled = false; interior.add(tm);
  let i = 0; for (const tr of trains) for (let c = 0; c < trainCars; c++) tm.setColorAt(i++, col.set(c === 0 ? 0xf0f0f0 : [0xc0392b, 0x2e86c1, 0xd68910, 0x7f8c8d][Math.floor(rand() * 4)]));
  movers.push(t => { let i = 0; for (const tr of trains) { const span = Z.log - Z.ind; for (let c = 0; c < trainCars; c++) { let z = tr.z0 + tr.v * t - Math.sign(tr.v) * c * 26; z = Z.ind + ((z - Z.ind) % span + span) % span; placeM(M4, tr.k, tr.x, z, 1, 0, 3.2, 3.4, 24, SIGNS[tr.k]); tm.setMatrixAt(i++, M4); } } tm.instanceMatrix.needsUpdate = true; });
  // cargo drones carrying crates in lanes
  const drones = []; for (const k of [0, 1, 2]) for (let j = 0; j < 90; j++) drones.push({ k, x: -700 + (j % 9) * 160 + rand() * 20, h: 90 + (j % 3) * 30 + rand() * 10, z0: Z.ind + rand() * (Z.log - Z.ind + 1200), v: 35 + rand() * 15 });
  const dm = new THREE.InstancedMesh(GEO.box, MAT.inst, drones.length * 2); dm.frustumCulled = false; interior.add(dm);
  drones.forEach((d, j) => { dm.setColorAt(j * 2, col.set(0xf2f2f0)); dm.setColorAt(j * 2 + 1, col.set(0xd68910)); });
  movers.push(t => { drones.forEach((d, j) => { const span = Z.city - Z.ind; const z = Z.ind + ((d.z0 + d.v * t - Z.ind) % span); placeM(M4, d.k, d.x, z, d.h, 0, 5, 1.2, 5, SIGNS[d.k]); dm.setMatrixAt(j * 2, M4); placeM(M4, d.k, d.x, z, d.h - 3.5, 0, 2.6, 2.4, 2.6, SIGNS[d.k]); dm.setMatrixAt(j * 2 + 1, M4); }); dm.instanceMatrix.needsUpdate = true; });
  // flying cars circling the city at several altitudes
  const cars = []; for (const k of [0, 1, 2]) for (let j = 0; j < 120; j++) cars.push({ k, cx: (rand() - 0.5) * 1400, cz: Z.log + 300 + rand() * 2200, r: 120 + rand() * 260, h: 120 + rand() * 220, w: (rand() < 0.5 ? -1 : 1) * (0.12 + rand() * 0.1), ph: rand() * TAU, c: [0xffffff, 0xe8b23a, 0x2fa0b0, 0xd84a3a][Math.floor(rand() * 4)] });
  const cm = new THREE.InstancedMesh(GEO.capsule, MAT.instMetal, cars.length); cm.frustumCulled = false; interior.add(cm);
  cars.forEach((c, j) => cm.setColorAt(j, col.set(c.c)));
  const cl = new THREE.InstancedMesh(new THREE.SphereGeometry(0.5, 6, 4), MAT.glowWhite, cars.length); cl.frustumCulled = false; interior.add(cl);
  movers.push(t => { cars.forEach((c, j) => { const a = c.ph + c.w * t; const x = c.cx + Math.cos(a) * c.r, z = c.cz + Math.sin(a) * c.r; const yaw = -a - (c.w > 0 ? 0 : Math.PI); placeM(M4, c.k, x, z, c.h, yaw, 3.2, 2.4, 3.2, SIGNS[c.k]); cm.setMatrixAt(j, M4); placeM(M4, c.k, x, z, c.h, 0, 3, 3, 3, SIGNS[c.k]); cl.setMatrixAt(j, M4); }); cm.instanceMatrix.needsUpdate = true; cl.instanceMatrix.needsUpdate = true; });
  // passenger maglev cars on the guideway (3-car sets, both directions)
  const mg = []; for (const k of [0, 1, 2]) for (let j = 0; j < 7; j++) mg.push({ k, dir: j % 2 ? 1 : -1, z0: Z.log + 1500 + j * 900 + rand() * 300, v: 115 + rand() * 20 });
  const pod = new THREE.LatheGeometry([[0, -1], [0.35, -0.9], [0.5, -0.6], [0.52, 0], [0.5, 0.6], [0.35, 0.92], [0, 1]].map(p => new THREE.Vector2(p[0], p[1])), 20); pod.rotateX(Math.PI / 2);
  const mm = new THREE.InstancedMesh(pod, MAT.pearl, mg.length * 3); mm.frustumCulled = false; interior.add(mm);
  const mw = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), MAT.glowCyan, mg.length * 3); mw.frustumCulled = false; interior.add(mw);
  const span = L - 150 - (Z.log + 1500);
  movers.push(t => { let i = 0; for (const c of mg) for (let s = 0; s < 3; s++) { let z = c.z0 + c.dir * c.v * t - c.dir * s * 34; z = Z.log + 1500 + (((z - Z.log - 1500) % span) + span) % span; const x = (MAGLEV_X + c.dir * 3.6) * SIGNS[c.k]; placeM(M4, c.k, x, z, 27.5, 0, 6.4, 5.6, 16, SIGNS[c.k]); mm.setMatrixAt(i, M4); placeM(M4, c.k, x, z, 28.5, 0, 6.6, 0.9, 20, SIGNS[c.k]); mw.setMatrixAt(i, M4); i++; } mm.instanceMatrix.needsUpdate = true; mw.instanceMatrix.needsUpdate = true; });
  return { mg, span };
}

// ---------- steam plumes from stacks / cooling towers ----------
function buildSteam(items, rand) {
  const c = mkCanvas(128, 128), g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c); const mat = new THREE.SpriteMaterial({ map: tex, depthWrite: false, fog: true, color: 0xeef2f6, opacity: 0.55, transparent: true });
  const src = items.stacks.filter(() => rand() < 0.22).map(s => ({ ...s, top: s.sy })).concat(items.cooling.filter(() => rand() < 0.6).map(s => ({ ...s, top: s.sy })));
  const puffs = [];
  for (const s of src) for (let j = 0; j < 6; j++) { const sp = new THREE.Sprite(mat); interior.add(sp); puffs.push({ sp, s, ph: j / 6 + rand() * 0.1, big: s.sx > 40 ? 3 : 1 }); }
  const v = new THREE.Vector3();
  movers.push(t => { for (const p of puffs) { const u = (t * 0.12 + p.ph) % 1; worldPos(p.s.k, p.s.x + u * 40, p.s.z + u * 60, p.s.top + u * 160 * p.big, SIGNS[p.s.k], v); p.sp.position.copy(v); const sc = (12 + u * 70) * p.big; p.sp.scale.set(sc, sc, 1); p.sp.visible = true; } });
}

function buildFarCap(rand) {
  // green terraced end cap: mirror of the entry cap (floors facing the axis, cliffs facing -z)
  const { r, d } = CAP;
  const grass = new THREE.MeshStandardMaterial({ color: 0x6f9a58, roughness: 0.95, side: THREE.BackSide, envMap: MAT.white.envMap });
  const rockTex = (() => { const c = mkCanvas(512, 128), g = c.getContext('2d'); g.fillStyle = '#7a8070'; g.fillRect(0, 0, 512, 128);
    for (let i = 0; i < 1500; i++) { g.fillStyle = rand() < 0.5 ? 'rgba(60,80,56,0.5)' : 'rgba(150,150,130,0.4)'; g.fillRect(rand() * 512, rand() * 128, 2 + rand() * 6, 2 + rand() * 4); }
    for (let i = 0; i < 18; i++) { const x = rand() * 512; const gr = g.createLinearGradient(x, 0, x + 6, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(240,248,255,0.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x, 0, 6, 128); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const disk = new THREE.Mesh(new THREE.CircleGeometry(r[0] + 2, 48), new THREE.MeshStandardMaterial({ color: 0xdde6ec, roughness: 0.4, side: THREE.DoubleSide, envMap: MAT.white.envMap })); disk.position.z = L; interior.add(disk);
  const trees = [], villas = [];
  for (let i = 0; i < 6; i++) {
    const z0 = i === 0 ? L : L - d[i - 1], z1 = L - d[i];
    const fg = new THREE.CylinderGeometry(r[i], r[i], z0 - z1, 96, 1, true); fg.rotateX(Math.PI / 2); fg.translate(0, 0, (z0 + z1) / 2);
    interior.add(new THREE.Mesh(fg, i === 0 ? MAT.white : grass));
    const cg = polarRing(r[i], r[i + 1], 128, true); cg.translate(0, 0, z1);
    const rm = new THREE.MeshStandardMaterial({ map: rockTex.clone(), roughness: 0.9, envMap: MAT.white.envMap }); rm.map.needsUpdate = true; rm.map.repeat.set(Math.round(r[i + 1] / 30), 1); rm.side = THREE.DoubleSide;
    interior.add(new THREE.Mesh(cg, rm));
    if (i === 0) continue;
    const n = Math.floor(r[i] * TAU / 9);
    for (let j = 0; j < n; j++) {
      const th = j / n * TAU + rand() * 0.01, z = lerp(z1 + 10, z0 - 10, rand());
      if (rand() < 0.55) trees.push([th, r[i], z, 8 + rand() * 6, rand() < 0.5]);
      else if (rand() < 0.08) villas.push([th, r[i], z]);
    }
  }
  const mk = (geo, mat, list, f) => { const im = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((e, i) => { f(e, M4); im.setMatrixAt(i, M4); }); im.frustumCulled = false; interior.add(im); return im; };
  const q = new THREE.Quaternion(), ax = new THREE.Vector3(0, 0, 1), p = new THREE.Vector3(), sc = new THREE.Vector3();
  const im = mk(GEO.cone, MAT.leaf, trees, (e, m) => { q.setFromAxisAngle(ax, e[0] + Math.PI / 2); p.set(Math.cos(e[0]) * e[1], Math.sin(e[0]) * e[1], e[2]); sc.set(e[3], e[3] * (e[4] ? 2.6 : 1.2), e[3]); m.compose(p, q, sc); });
  trees.forEach((e, i) => im.setColorAt(i, col.set(e[4] ? 0x2f5e36 : 0x4e8640)));
  mk(GEO.slab, MAT.white, villas, (e, m) => { q.setFromAxisAngle(ax, e[0] + Math.PI / 2); p.set(Math.cos(e[0]) * e[1], Math.sin(e[0]) * e[1], e[2]); sc.set(22, 12, 18); m.compose(p, q, sc); });
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(60, 80, 300, 32), MAT.white); hub.rotation.x = Math.PI / 2; hub.position.z = L - 150; interior.add(hub);
  const glow = new THREE.Mesh(new THREE.TorusGeometry(95, 6, 8, 48), MAT.glowWhite); glow.position.z = L - 310; interior.add(glow);
}

export function buildInterior(env) {
  const rand = rng(42);
  mats(env); geos();
  buildGround(paintGround());
  buildWindows();
  buildEndCap(rand);
  const items = buildZones(rand);
  buildWater();
  buildFarCap(rand);
  buildClouds(rand);
  const traffic = buildTraffic(rand);
  buildSteam(items, rand);
  return { items, traffic };
}
