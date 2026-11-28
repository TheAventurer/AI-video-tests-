// Space + exterior of the habitat: stars, sun, Earth, hull, mirror petals, agricultural ring, hub, docking tunnel, traffic
import * as THREE from 'three';
import { R, L } from './world.js';
import { rng, mkCanvas, TAU, fbm, clamp, lerp } from './util.js';

export const space = new THREE.Group();      // non-rotating
export const hull = new THREE.Group();       // rotates with the habitat (added to cyl)
export const extMovers = [];
export const SUN_DIR = new THREE.Vector3(-0.55, 0.35, -0.76).normalize(); // toward the sun
export const EARTH_POS = new THREE.Vector3(52000, -26000, 120000);

function canvasTex(w, h, paint, srgb = true) { const c = mkCanvas(w, h); paint(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }

export function buildSpace() {
  const r = rng(11);
  // stars
  const N = 9000, pos = new Float32Array(N * 3), colr = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const u = r() * 2 - 1, a = r() * TAU, s = Math.sqrt(1 - u * u), d = 450000;
    // concentrate some stars in a galactic band
    let x = s * Math.cos(a), y = u, z = s * Math.sin(a);
    if (i < N * 0.4) { const b = (r() - 0.5) * 0.25; const v = new THREE.Vector3(Math.cos(a), b, Math.sin(a)).normalize(); x = v.x; y = v.y * 0.9 + v.z * 0.3; z = v.z; }
    pos.set([x * d, y * d, z * d], i * 3);
    const t = r(), br = 0.35 + Math.pow(r(), 3) * 1.6; colr.set(t < 0.2 ? [br * 0.8, br * 0.9, br] : t < 0.3 ? [br, br * 0.85, br * 0.7] : [br, br, br], i * 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(colr, 3));
  space.add(new THREE.Points(g, new THREE.PointsMaterial({ size: 1.6, sizeAttenuation: false, vertexColors: true, fog: false, depthWrite: false })));
  // milky way glow band
  const mw = canvasTex(1024, 512, (c, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); for (let i = 0; i < 2500; i++) { const x = r() * w, y = h / 2 + (r() + r() + r() - 1.5) * 50; const rad = 6 + r() * 30; const gr = c.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, `rgba(${150 + r() * 60},${150 + r() * 50},${180 + r() * 60},0.05)`); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(x - rad, y - rad, rad * 2, rad * 2); } });
  mw.mapping = THREE.EquirectangularReflectionMapping;
  const sky = new THREE.Mesh(new THREE.SphereGeometry(480000, 32, 16), new THREE.MeshBasicMaterial({ map: mw, side: THREE.BackSide, fog: false, depthWrite: false, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending }));
  sky.rotation.set(0.6, 0.2, 0.9); space.add(sky);
  // sun disc + glare
  const glowT = canvasTex(256, 256, (c, w, h) => { const gr = c.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.08, 'rgba(255,250,235,0.95)'); gr.addColorStop(0.25, 'rgba(255,220,170,0.25)'); gr.addColorStop(1, 'rgba(255,200,150,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
  const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: 0xffffff, fog: false, blending: THREE.AdditiveBlending, depthWrite: false }));
  sun.position.copy(SUN_DIR).multiplyScalar(400000); sun.scale.set(90000, 90000, 1); space.add(sun);
  // Earth with clouds + atmosphere rim
  const er = rng(7);
  const etex = canvasTex(1024, 512, (c, w, h) => {
    const im = c.createImageData(w, h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const lat = (j / h - 0.5) * Math.PI, lon = i / w * TAU;
      const x = Math.cos(lat) * Math.cos(lon), y = Math.sin(lat), z = Math.cos(lat) * Math.sin(lon);
      const n = fbm(x * 2.2 + 5, y * 2.2 + z * 1.7 + 3, 5), cl = fbm(x * 4 + 11, y * 5 + z * 4, 4);
      let col = n > 0.05 ? [70 + n * 160, 110 + n * 60, 60] : [20, 50 + (n + 0.4) * 60, 110 + (n + 0.4) * 80];
      if (Math.abs(y) > 0.86) col = [235, 240, 245];
      const cc = clamp((cl - 0.02) * 3); col = col.map(v => v * (1 - cc) + 245 * cc);
      const k = (j * w + i) * 4; im.data[k] = col[0]; im.data[k + 1] = col[1]; im.data[k + 2] = col[2]; im.data[k + 3] = 255;
    }
    c.putImageData(im, 0, 0);
  });
  const earth = new THREE.Mesh(new THREE.SphereGeometry(30000, 96, 64), new THREE.MeshStandardMaterial({ map: etex, roughness: 0.8, metalness: 0, fog: false }));
  earth.position.copy(EARTH_POS); earth.rotation.set(0.3, 2.2, 0.1); earth.layers.enable(1); space.add(earth);
  const atm = new THREE.Mesh(new THREE.SphereGeometry(31200, 64, 48), new THREE.ShaderMaterial({
    uniforms: { sun: { value: SUN_DIR } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide, fog: false,
    vertexShader: 'varying vec3 vN; varying vec3 vW; void main(){ vN = normalize(mat3(modelMatrix) * normal); vW = (modelMatrix * vec4(position,1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vW,1.0); }',
    fragmentShader: 'uniform vec3 sun; varying vec3 vN; varying vec3 vW; void main(){ vec3 V = normalize(cameraPosition - vW); float rim = pow(1.0 - abs(dot(V, vN)), 3.0); float lit = clamp(dot(-vN, sun) * 0.5 + 0.6, 0.0, 1.0); gl_FragColor = vec4(vec3(0.35,0.6,1.0) * rim * lit * 1.6, rim); }',
  }));
  atm.position.copy(EARTH_POS); space.add(atm);
  const sunLight = new THREE.DirectionalLight(0xfff6ea, 3.2); sunLight.position.copy(SUN_DIR).multiplyScalar(10000); space.add(sunLight); space.add(sunLight.target);
  const amb = new THREE.AmbientLight(0x6a7890, 0.25); space.add(amb);
  return { sun, sunLight, amb, earth };
}

export function spaceEnv(renderer) {
  const t = canvasTex(1024, 512, (c, w, h) => {
    c.fillStyle = '#05070c'; c.fillRect(0, 0, w, h);
    // bright sun region (direction ~ SUN_DIR) and earthshine below
    const sx = (Math.atan2(SUN_DIR.z, SUN_DIR.x) / TAU + 0.5) * w, sy = (0.5 - Math.asin(SUN_DIR.y) / Math.PI) * h;
    const gr = c.createRadialGradient(sx, sy, 0, sx, sy, 160); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.1, '#fff2dc'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    const g2 = c.createLinearGradient(0, h * 0.6, 0, h); g2.addColorStop(0, 'rgba(0,0,0,0)'); g2.addColorStop(1, 'rgba(60,90,140,0.6)'); c.fillStyle = g2; c.fillRect(0, 0, w, h);
  });
  t.mapping = THREE.EquirectangularReflectionMapping;
  const pm = new THREE.PMREMGenerator(renderer); const e = pm.fromEquirectangular(t).texture; pm.dispose(); return e;
}

export const TUNNEL = { z0: -420, z1: 0, r: 46 };
export function buildHull(env) {
  const rr = rng(23);
  const std = o => new THREE.MeshStandardMaterial(Object.assign({ envMap: env, envMapIntensity: 1 }, o));
  // hull panels
  const panel = canvasTex(1024, 1024, (c, w, h) => {
    c.fillStyle = '#b8bcc2'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 400; i++) { c.fillStyle = `rgba(${140 + rr() * 80},${140 + rr() * 80},${150 + rr() * 80},0.5)`; c.fillRect(rr() * w, rr() * h, 20 + rr() * 120, 20 + rr() * 80); }
    c.strokeStyle = 'rgba(60,64,72,0.7)'; c.lineWidth = 2; for (let x = 0; x < w; x += 64) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for (let y = 0; y < h; y += 48) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    for (let i = 0; i < 120; i++) { c.fillStyle = rr() < 0.5 ? 'rgba(255,220,160,0.9)' : 'rgba(40,44,52,0.9)'; c.fillRect(rr() * w, rr() * h, 3, 3); }
  });
  panel.wrapS = panel.wrapT = THREE.RepeatWrapping; panel.repeat.set(24, 10);
  const hullMat = std({ map: panel, roughness: 0.55, metalness: 0.55 });
  const glassMat = std({ color: 0x223a5a, roughness: 0.05, metalness: 0.9, envMapIntensity: 2.0, emissive: 0x1a3048, emissiveIntensity: 0.6 });
  for (let k = 0; k < 3; k++) {
    const a0 = -Math.PI / 2 + k * TAU / 3;
    // land sections (opaque hull) and window strips
    for (const [start, mat] of [[a0 - Math.PI / 6, hullMat], [a0 + Math.PI / 6, glassMat]]) {
      const g = new THREE.CylinderGeometry(R + 30, R + 30, L, 48, 1, true, 0, Math.PI / 3); g.rotateX(Math.PI / 2); g.translate(0, 0, L / 2);
      const m = new THREE.Mesh(g, mat); m.rotation.z = start + Math.PI / 2; hull.add(m);
    }
    // window mullion ribs (outside)
    const wa = a0 + Math.PI / 3;
    for (let z = 300; z < L; z += 550) { const tg = new THREE.TorusGeometry(R + 34, 9, 6, 24, Math.PI / 3); const m = new THREE.Mesh(tg, std({ color: 0x9aa0aa, roughness: 0.4, metalness: 0.7 })); m.position.z = z; m.rotation.z = wa - Math.PI / 6; hull.add(m); }
    // mirror petal: hinged at the far end (z=L), opening toward the sun end
    const mw = 2 * (R + 60) * Math.sin(Math.PI / 6), ml = L * 1.02, open = 0.42;
    const mtex = canvasTex(64, 512, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#e8f2ff'); gr.addColorStop(0.5, '#9fb8d8'); gr.addColorStop(1, '#5a7090'); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(40,50,70,0.5)'; for (let y = 0; y < h; y += 32) c.fillRect(0, y, w, 2); for (let x = 0; x < w; x += 16) c.fillRect(x, 0, 1, h); });
    const mirrorMat = std({ color: 0xdfe8f4, roughness: 0.06, metalness: 1.0, envMapIntensity: 2.2, emissiveMap: mtex, emissive: 0xffffff, emissiveIntensity: 0.55 });
    const mg = new THREE.BoxGeometry(mw, 12, ml); mg.translate(0, 0, -ml / 2);
    const mm = new THREE.Mesh(mg, mirrorMat);
    const pivot = new THREE.Group(); pivot.rotation.z = wa + Math.PI / 2; pivot.position.set(0, 0, 0);
    const arm = new THREE.Group(); arm.position.set(0, -(R + 90), L); arm.rotation.x = -open; arm.add(mm);
    // truss frame along the mirror back
    const tr = new THREE.Mesh(new THREE.BoxGeometry(40, 40, ml), std({ color: 0x8a909a, roughness: 0.5, metalness: 0.7 })); tr.geometry.translate(0, -30, -ml / 2); arm.add(tr);
    pivot.add(arm); hull.add(pivot);
  }
  // end cap (sun end, z=0): radial ribs, radiators, solar collectors, hub
  const capMat = std({ color: 0x9a9ea6, roughness: 0.6, metalness: 0.6, side: THREE.DoubleSide });
  const cap = new THREE.Mesh(new THREE.RingGeometry(TUNNEL.r, R + 30, 96, 1), capMat); cap.rotation.y = Math.PI; cap.position.z = -2; hull.add(cap);
  for (let i = 0; i < 4; i++) { const ring = new THREE.Mesh(new THREE.TorusGeometry(400 + i * 420, 14, 8, 128), std({ color: 0xc8ccd2, roughness: 0.4, metalness: 0.7 })); ring.position.z = -12; hull.add(ring); }
  const fins = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), std({ color: 0xe4e6ea, roughness: 0.3, metalness: 0.3 }), 12), M = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, rm = 1150; M.compose(new THREE.Vector3(Math.cos(a) * rm, Math.sin(a) * rm, -40), q.setFromAxisAngle(new THREE.Vector3(0, 0, 1), a), new THREE.Vector3(1100, 30, 70)); fins.setMatrixAt(i, M); }
  hull.add(fins);
  const solar = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), std({ color: 0x18284a, roughness: 0.2, metalness: 0.8, envMapIntensity: 2 }), 24);
  for (let i = 0; i < 24; i++) { const a = (i + 0.5) / 24 * TAU, rm = 1500; M.compose(new THREE.Vector3(Math.cos(a) * rm, Math.sin(a) * rm, -30), q.setFromAxisAngle(new THREE.Vector3(0, 0, 1), a), new THREE.Vector3(700, 300, 8)); solar.setMatrixAt(i, M); }
  hull.add(solar);
  // agricultural ring around the sun end
  const agr = new THREE.Mesh(new THREE.TorusGeometry(R * 1.45, 110, 24, 160), std({ color: 0xd6d8dc, roughness: 0.4, metalness: 0.5 })); agr.position.z = -500; hull.add(agr);
  const agw = new THREE.Mesh(new THREE.TorusGeometry(R * 1.45, 112, 6, 160), new THREE.MeshBasicMaterial({ color: 0x9fe0a0, wireframe: false, transparent: true, opacity: 0.0 })); agw.position.z = -500; hull.add(agw);
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3, sp = new THREE.Mesh(new THREE.CylinderGeometry(22, 22, R * 1.45 - 200, 12), std({ color: 0xa8acb4, roughness: 0.5, metalness: 0.7 })); sp.position.set(Math.cos(a) * (R * 1.45 + 200) / 2, Math.sin(a) * (R * 1.45 + 200) / 2, -280); sp.rotation.z = a - Math.PI / 2; sp.rotation.x = 0.3 * 0; hull.add(sp); }
  // greenhouse window band on the ring (lit)
  const band = new THREE.Mesh(new THREE.TorusGeometry(R * 1.45, 112, 4, 160, TAU), new THREE.MeshBasicMaterial({ color: 0xbfe6a0 })); band.scale.set(1, 1, 0.12); band.position.z = -500; hull.add(band);
  // hub: protruding docking cylinder with light rings
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(120, 160, 420, 48, 1, true), std({ color: 0xd8dade, roughness: 0.35, metalness: 0.6, side: THREE.DoubleSide })); hub.rotation.x = Math.PI / 2; hub.position.z = -210; hull.add(hub);
  const mouth = new THREE.Mesh(new THREE.RingGeometry(TUNNEL.r, 122, 48), std({ color: 0xc8ccd2, roughness: 0.4, metalness: 0.6, side: THREE.DoubleSide })); mouth.position.z = TUNNEL.z0; hull.add(mouth);
  const beacons = [];
  for (let i = 0; i < 3; i++) { const rg = new THREE.Mesh(new THREE.TorusGeometry(TUNNEL.r + 8 + i * 22, 2.6, 8, 64), new THREE.MeshBasicMaterial({ color: i === 1 ? 0x9feaff : 0xfff0d0 })); rg.position.z = TUNNEL.z0 - 1; hull.add(rg); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, b = new THREE.Mesh(new THREE.SphereGeometry(5, 8, 6), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xff5040 : 0x60ff90 })); b.position.set(Math.cos(a) * 130, Math.sin(a) * 130, TUNNEL.z0 - 4); hull.add(b); beacons.push(b); }
  extMovers.push(t => { beacons.forEach((b, i) => { b.visible = ((t * 1.5 + i / 12) % 1) < 0.5; }); });
  // docking tunnel (seen from inside): panelled walls + light rings + guide strips
  const tex = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#4a4e56'; c.fillRect(0, 0, w, h); c.strokeStyle = '#2c2f36'; c.lineWidth = 3; for (let x = 0; x < w; x += 32) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for (let y = 0; y < h; y += 64) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } c.fillStyle = 'rgba(150,220,255,0.9)'; c.fillRect(0, 120, w, 6); });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(10, 14);
  const tun = new THREE.Mesh(new THREE.CylinderGeometry(TUNNEL.r, TUNNEL.r, TUNNEL.z1 - TUNNEL.z0, 48, 1, true), new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.25, roughness: 0.6, metalness: 0.5, side: THREE.BackSide }));
  tun.rotation.x = Math.PI / 2; tun.position.z = (TUNNEL.z0 + TUNNEL.z1) / 2; hull.add(tun);
  for (let z = TUNNEL.z0 + 20; z < TUNNEL.z1; z += 28) { const rg = new THREE.Mesh(new THREE.TorusGeometry(TUNNEL.r - 2, 1.6, 6, 48), new THREE.MeshBasicMaterial({ color: (z / 28 | 0) % 4 === 0 ? 0x9feaff : 0xfff4dc })); rg.position.z = z; hull.add(rg); }
  // traffic: small craft gliding to/from the hub
  const craft = []; const cg = new THREE.CapsuleGeometry(6, 18, 4, 8); cg.rotateX(Math.PI / 2);
  const cm = new THREE.InstancedMesh(cg, std({ color: 0xf0f0f0, roughness: 0.3, metalness: 0.4 }), 14), lm = new THREE.InstancedMesh(new THREE.SphereGeometry(4, 6, 4), new THREE.MeshBasicMaterial({ color: 0xfff0c0 }), 14);
  space.add(cm); space.add(lm);
  for (let i = 0; i < 14; i++) craft.push({ a: rr() * TAU, rad: 250 + rr() * 1600, ph: rr(), v: 0.04 + rr() * 0.05, dir: rr() < 0.5 ? 1 : -1 });
  extMovers.push(t => { craft.forEach((c, i) => { const u = (c.ph + c.v * t) % 1, z = c.dir > 0 ? lerp(-6000, -500, u) : lerp(-500, -6000, u); const rad = c.rad * (0.3 + 0.7 * Math.abs(z) / 6000); M.compose(new THREE.Vector3(Math.cos(c.a) * rad, Math.sin(c.a) * rad, z), q.set(0, c.dir > 0 ? 0 : 1, 0, c.dir > 0 ? 1 : 0), new THREE.Vector3(1, 1, 1)); cm.setMatrixAt(i, M); M.compose(new THREE.Vector3(Math.cos(c.a) * rad, Math.sin(c.a) * rad, z - c.dir * 18), q.identity(), new THREE.Vector3(1, 1, 1)); lm.setMatrixAt(i, M); }); cm.instanceMatrix.needsUpdate = true; lm.instanceMatrix.needsUpdate = true; });
  return { tunnelTex: tex };
}
