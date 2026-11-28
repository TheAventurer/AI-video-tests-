// Timeline + cameras for the flythrough
import * as THREE from 'three';
import { renderer, scene, camera, cyl, inLights, FOG_IN, ENV_IN, grade, bloom, setOverlay } from './main.js';
import { buildSpace, buildHull, spaceEnv, space, hull, extMovers, TUNNEL } from './exterior.js';
import { buildShip, ship, shipParts, EYE, drawScreen } from './ship.js';
import { interior, movers, MAT } from './interior.js';
import { R, L, worldPos, MAGLEV_X, riverX, placeM, terrainMax, height } from './world.js';
import { clamp, lerp, smooth, seg, kf, mono, E, fbm, TAU } from './util.js';

const OMEGA = 0.13;          // habitat spin (rad/s), exaggerated for legibility
const T_SWITCH = 10.0;       // inside the tunnel: change from inertial frame to the habitat frame
let SPACE, ENV_OUT;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- ship path ----------
const EXT = [[0, -15000, 5600, -5200], [3, -8600, 3100, -6600], [6, -2100, 760, -4300], [8, -110, 40, -1400], [9, 0, 0, -470], [10.2, 0, 0, -60], [11.2, 0, 0, 130]];
const INT = [ // t, x, z, altitude
  [10.0, 0, -140, 2000], [11.2, 0, 140, 2000], [12.6, 0, 400, 1995], [13.8, 0, 640, 1930], [15.2, -20, 880, 1700], [17.0, -60, 1080, 1250], [19.0, -110, 1260, 760],
  [21.0, -150, 1500, 380], [23.5, -230, 2050, 280], [26.5, -360, 2750, 230], [29.0, -340, 3300, 220], [31.0, -220, 3750, 210], [33.0, 40, 4200, 170],
  [35.0, 0, 4700, 140], [37.0, -160, 5200, 170], [39.5, -80, 5750, 190], [41.5, 'r', 6250, 120], [44.0, 'r', 6850, 95], [46.5, 'r', 7500, 75],
  [48.0, MAGLEV_X + 48, 7950, 40], [55.0, MAGLEV_X + 48, 8900, 38], [57.5, MAGLEV_X + 40, 9250, 170], [60.0, MAGLEV_X + 10, 9600, 430],
];
const intKeys = i => INT.map(k => [k[0], i === 1 && k[1] === 'r' ? riverX(k[2]) * 0.85 : k[i]]);
const KX = intKeys(1), KZ = intKeys(2), KA = intKeys(3);
function shipPos(t, out = new THREE.Vector3()) {
  if (t < T_SWITCH) return out.set(mono(t, EXT.map(k => [k[0], k[1]])), mono(t, EXT.map(k => [k[0], k[2]])), mono(t, EXT.map(k => [k[0], k[3]])));
  const x = mono(t, KX), z = mono(t, KZ), a = mono(t, KA);
  return worldPos(0, x, z, a + (a < 600 ? terrainMax(x, z) * 0.9 : 0), 1, out);
}
function upAt(p, t) {
  if (t < T_SWITCH) return V(0, 1, 0);
  const r = Math.hypot(p.x, p.y); const radial = V(-p.x / (r || 1), -p.y / (r || 1), 0);
  return V(0, 1, 0).lerp(radial, smooth((r - 80) / 400)).normalize();
}
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();
function shipFrame(t) {
  const p = shipPos(t), dt = 0.05;
  const f = shipPos(t + dt, _a).sub(shipPos(t - dt, _b)).normalize().clone();
  const up = upAt(p, t);
  const right = new THREE.Vector3().crossVectors(f, up).normalize();
  const u = new THREE.Vector3().crossVectors(right, f).normalize();
  // banking from lateral acceleration
  const acc = shipPos(t + dt, _a).add(shipPos(t - dt, _b)).sub(_c.copy(p).multiplyScalar(2)).divideScalar(dt * dt);
  const bank = clamp(acc.dot(right) * 0.006, -0.6, 0.6) * (t > 12 ? 1 : 0);
  return { p, f, u, right, bank };
}

// ---------- camera plan ----------
// orbit angle beta around ship (0 = behind, +pi/2 = ship's right), distance, height, look-ahead
const CB = [[13.8, 0], [15.9, 0], [17.6, 2.55], [20.0, 2.45], [21.8, 0.25], [26.0, 0.15], [29.0, -0.25], [31.0, 0.5], [33.5, 0.55], [35.0, 0.08], [37.0, -0.55], [39.5, -0.7], [41.0, 1.0], [46.0, 1.25], [47.5, 0.45], [55.0, 0.6], [57.5, -2.4], [60.0, -3.05]];
const CD = [[13.8, 0], [15.9, 52], [17.6, 85], [20.0, 95], [21.8, 62], [31.0, 64], [35.0, 95], [37.0, 70], [41.0, 55], [46.0, 50], [47.5, 90], [55.0, 80], [57.5, 150], [60.0, 260]];
const CH = [[13.8, 0], [15.9, 9], [17.6, 12], [20.0, 16], [21.8, 13], [31.0, 12], [35.0, 26], [37.0, 10], [41.0, 5], [46.0, 4], [47.5, 32], [55.0, 26], [57.5, 70], [60.0, 150]];
const CL = [[13.8, 200], [15.9, 120], [17.6, 0], [20.0, -20], [21.8, 140], [31.0, 160], [35.0, 260], [37.0, 120], [41.0, 60], [47.5, 30], [55.0, 40], [56.4, 0], [58.0, -900], [60.0, -4500]];
const LOOKUP = [[54, 0], [56.4, 0], [58, 300], [60, 1500]];

export const seq = {
  total: 60, maxDist: 16000,
  async init() {
    SPACE = buildSpace(); scene.add(space);
    ENV_OUT = spaceEnv(renderer);
    buildHull(ENV_OUT); cyl.add(hull);
    buildShip(ENV_OUT); scene.add(ship);
    scene.fog = FOG_IN;
    this.heroMaglev = makeHeroMaglev();
    setOverlay(hud);
  },
  update(t) {
    this.t = t;
    const exterior = t < T_SWITCH;
    // ---- habitat spin ----
    cyl.rotation.z = exterior ? OMEGA * t : 0; cyl.updateMatrixWorld(true);
    space.visible = exterior || t < T_SWITCH + 0.01;
    interior.visible = t > 8.6;
    // ---- lights / fog / env ----
    const inside = t > 10.4;
    inLights.children.forEach(l => { if (l.isLight) l.intensity = inside ? (l.isAmbientLight ? 0.35 : 1.9) : 0; });
    SPACE.sunLight.intensity = inside ? 0 : 3.2; SPACE.amb.intensity = inside ? 0 : 0.25;
    FOG_IN.density = inside ? 8e-5 : 0;
    scene.background = inside ? FOG_IN.color : new THREE.Color(0x000000);
    const env = inside ? ENV_IN : ENV_OUT;
    for (const m of Object.values(shipParts.mats)) m.envMap = env;
    scene.environment = env;
    // ---- ship ----
    const fr = shipFrame(t);
    if (exterior && t < 9.0) {
      const focus = new THREE.Vector3(0, 0, 2600).lerp(new THREE.Vector3(0, 0, TUNNEL.z0), smooth(seg(t, 2.5, 7.0)));
      const df = focus.sub(fr.p).normalize();
      fr.f.copy(df.lerp(fr.f, smooth(seg(t, 7.6, 9.0)))).normalize();
      fr.right.crossVectors(fr.f, new THREE.Vector3(0, 1, 0)).normalize(); fr.u.crossVectors(fr.right, fr.f).normalize();
    }
    const spinRoll = exterior ? OMEGA * t * smooth(seg(t, 5.0, 8.6)) : 0;
    const m = new THREE.Matrix4().makeBasis(fr.right.clone().negate(), fr.u, fr.f); // ship local +x = left? keep right-handed: x = -right
    ship.position.copy(fr.p); ship.quaternion.setFromRotationMatrix(m);
    ship.rotateZ(spinRoll + fr.bank);
    // engine plume flicker
    shipParts.plumes.forEach((s, i) => { const k = 1 + 0.12 * Math.sin(t * 40 + i * 2); s.scale.setScalar((3.4 - (i % 3) * 0.8) * k); });
    // cockpit screen
    const range = exterior ? fr.p.distanceTo(new THREE.Vector3(0, 0, TUNNEL.z0)) : 0;
    drawScreen(t, { spinMatch: exterior ? smooth(seg(t, 5.0, 8.6)) : 1, relRoll: exterior ? -OMEGA * t * (1 - smooth(seg(t, 5.0, 8.6))) : 0, label: t < 9 ? 'HUB APPROACH' : t < 11 ? 'DOCKING CORRIDOR' : 'ISLAND THREE', range: t < 9 ? (range / 1000).toFixed(2) + ' km' : t < 11 ? 'CLEAR' : '101 kPa', rangeLabel: t < 9 ? 'RANGE TO HUB' : t < 11 ? 'CORRIDOR' : 'ATMOSPHERE', bar: t < 9 ? 1 - range / 16500 : 1 });
    this.heroMaglev.update(t);
    // ---- camera ----
    const cockpit = t < 13.8;
    const pull = smooth(seg(t, 13.8, 15.9));
    ship.updateMatrixWorld(true);
    const eye = ship.localToWorld(EYE.clone());
    const sv = new THREE.Vector3();
    if (t < 15.9) {
      // cockpit eye -> chase (straight back, through the canopy)
      const chaseLocal = new THREE.Vector3(0, lerp(2.25, 9, E.out(Math.min(1, pull * 1.6))), lerp(6.6, -52, E.in2(pull)));
      sv.copy(ship.localToWorld(chaseLocal));
    } else {
      const beta = mono(t, CB), d = mono(t, CD), h = mono(t, CH);
      sv.copy(fr.p).addScaledVector(fr.f, -Math.cos(beta) * d).addScaledVector(fr.right, Math.sin(beta) * d).addScaledVector(fr.u, h);
    }
    // gentle operator float
    sv.addScaledVector(fr.u, fbm(t * 0.4, 1.7) * (cockpit ? 0.04 : 1.2)).addScaledVector(fr.right, fbm(t * 0.35, 5.1) * (cockpit ? 0.04 : 1.4));
    if (!exterior && t > 15.9) { const r = Math.hypot(sv.x, sv.y), th = Math.atan2(sv.y, sv.x); const lx = R * (th + Math.PI / 2), alt = R - r; const need = height(lx, sv.z) + 22; if (alt < need) { const kk = (R - need) / r; sv.x *= kk; sv.y *= kk; } }
    camera.position.copy(sv);
    // look target
    let target;
    if (cockpit) {
      const ahead = fr.p.clone().addScaledVector(fr.f, 400);
      target = ahead;
      target.addScaledVector(fr.u, fbm(t * 0.6, 9) * 6 + (t > 11.2 ? -60 * smooth(seg(t, 11.6, 13.8)) : 0));
    } else {
      const la = mono(t, CL);
      target = fr.p.clone().addScaledVector(fr.f, la).addScaledVector(fr.u, mono(t, LOOKUP));
      if (t < 15.9) target = fr.p.clone().addScaledVector(fr.f, lerp(200, 120, pull));
      if (t > 47 && t < 56) target.add(this.heroMaglev.pos.clone().sub(fr.p).multiplyScalar(0.25 * smooth(seg(t, 47.5, 49)) * (1 - smooth(seg(t, 54, 56)))));
    }
    // camera up: ship up rolled (cockpit) or toward axis (chase)
    const camUp = cockpit || t < 15.9 ? fr.u.clone().applyAxisAngle(fr.f, spinRoll + fr.bank) : upAt(sv, t);
    camera.up.copy(camUp); camera.lookAt(target);
    camera.fov = cockpit ? 70 : lerp(70, 56, smooth(seg(t, 13.8, 17)));
    camera.near = cockpit || t < 16 ? 0.2 : 2; camera.far = 600000; camera.updateProjectionMatrix();
    // pilot visible only once outside the cockpit
    const inCock = t < 14.6;
    shipParts.pilot.forEach(o => o.visible = !inCock);
    shipParts.canopy.visible = !inCock;
    // cabin strobe in tunnel
    shipParts.cabinLight.intensity = (t > 9 && t < 11) ? 1.5 + Math.sin(t * 50) * 1.2 : 0.4;
    // ---- hero maglev ----
    this.heroMaglev.update(t);
    // ---- exterior movers ----
    if (exterior) for (const fn of extMovers) fn(t);
    // ---- exposure / flash ----
    grade.uniforms.flash.value = kf(t, [[10.6, 0], [11.05, 0.65, 'out'], [12.2, 0, 'out']]);
    grade.uniforms.fade.value = Math.max(1 - smooth(seg(t, 0, 1.4)), smooth(seg(t, 59.2, 60)));
    renderer.toneMappingExposure = exterior ? 1.05 : kf(t, [[10.4, 1.4], [12.5, 1.0]]);
    bloom.strength = exterior ? 0.7 : 0.3; bloom.threshold = exterior ? 0.8 : 0.93;
    this.maxDist = exterior ? 600000 : 16000;
    this.fr = fr; this.range = range; this.spinRoll = spinRoll;
  },
};

// a dedicated maglev the ship paces alongside (bottom valley)
function makeHeroMaglev() {
  const pod = new THREE.LatheGeometry([[0, -1], [0.35, -0.9], [0.5, -0.6], [0.52, 0], [0.5, 0.6], [0.35, 0.92], [0, 1]].map(p => new THREE.Vector2(p[0], p[1])), 28); pod.rotateX(Math.PI / 2);
  const cars = [], band = [], M = new THREE.Matrix4();
  for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(pod, MAT.pearl); m.matrixAutoUpdate = false; m.frustumCulled = false; interior.add(m); cars.push(m); const b = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), MAT.glowCyan); b.matrixAutoUpdate = false; b.frustumCulled = false; interior.add(b); band.push(b); }
  const o = { pos: new THREE.Vector3() };
  o.update = t => {
    const z0 = 7920 + 136 * (t - 48);
    for (let i = 0; i < 4; i++) { const z = z0 - i * 34; placeM(cars[i].matrix, 0, MAGLEV_X + 3.6, z, 27.5, 0, 6.4, 5.6, 16, 1); placeM(band[i].matrix, 0, MAGLEV_X + 3.6, z, 28.6, 0, 6.6, 0.9, 20, 1); cars[i].visible = band[i].visible = t > 44 && t < 60; }
    worldPos(0, MAGLEV_X + 3.6, z0 - 50, 27, 1, o.pos);
  };
  return o;
}

// ---------- HUD + titles (2D overlay) ----------
const proj = new THREE.Vector3();
function hud(g, t) {
  const W = 1920, H = 1080;
  const a = (1 - smooth(seg(t, 13.4, 14.2))) * smooth(seg(t, 0.8, 2.0));
  if (a > 0.01) {
    g.save(); g.globalAlpha = a; g.strokeStyle = 'rgba(140,225,255,0.85)'; g.fillStyle = 'rgba(160,230,255,0.95)'; g.lineWidth = 2;
    g.shadowColor = 'rgba(90,200,255,0.8)'; g.shadowBlur = 8;
    g.font = '500 20px Inter, sans-serif'; g.textAlign = 'center';
    g.fillText(t < 9 ? 'ISLAND THREE  ·  EARTH–MOON L5  ·  HUB APPROACH' : t < 11 ? 'DOCKING CORRIDOR  ·  HOLD CENTERLINE' : 'WELCOME TO ISLAND THREE', W / 2, 120);
    g.globalAlpha = a * 0.6; g.beginPath(); g.moveTo(W / 2 - 300, 134); g.lineTo(W / 2 + 300, 134); g.stroke(); g.globalAlpha = a;
    // target brackets on the hub
    if (t < 9.3) {
      proj.set(0, 0, TUNNEL.z0).applyMatrix4(cyl.matrixWorld).project(camera);
      const x = (proj.x * 0.5 + 0.5) * W, y = (-proj.y * 0.5 + 0.5) * H;
      const s = 40 + 20 * Math.sin(t * 3);
      g.beginPath();
      for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.moveTo(x + sx * s, y + sy * (s - 14)); g.lineTo(x + sx * s, y + sy * s); g.lineTo(x + sx * (s - 14), y + sy * s); }
      g.stroke();
      g.textAlign = 'left'; g.font = '600 18px Inter, sans-serif'; g.fillText('HUB  ' + (seq.range / 1000).toFixed(2) + ' km', x + s + 12, y - 4);
      g.font = '400 15px Inter, sans-serif'; g.fillText('CLOSING ' + Math.round(800 + 300 * Math.sin(t)) + ' m/s', x + s + 12, y + 16);
    }
    // spin match readout (left)
    const sm = t < T_SWITCH ? smooth(seg(t, 5.0, 8.6)) : 1;
    g.textAlign = 'left'; g.font = '600 16px Inter, sans-serif'; g.fillText('SPIN MATCH', 140, H - 230);
    g.strokeRect(140, H - 218, 220, 10); g.fillRect(140, H - 218, 220 * sm, 10);
    g.font = '400 15px Inter, sans-serif'; g.fillText((OMEGA * sm).toFixed(3) + ' / ' + OMEGA.toFixed(3) + ' rad/s', 140, H - 186);
    // attitude ladder (right)
    g.textAlign = 'right'; g.font = '600 16px Inter, sans-serif'; g.fillText(t < 9 ? 'ROLL SYNC' : t < 11 ? 'CORRIDOR' : 'GRAVITY 0.0 g → 1.0 g', W - 140, H - 230);
    for (let i = 0; i < 9; i++) { const yy = H - 210 + i * 8; g.globalAlpha = a * (0.3 + 0.7 * ((i + t * 6) % 9 < 1 ? 1 : 0.3)); g.beginPath(); g.moveTo(W - 300, yy); g.lineTo(W - 140, yy); g.stroke(); }
    g.globalAlpha = a;
    // center reticle
    g.beginPath(); g.arc(W / 2, H / 2, 18, 0, TAU); g.moveTo(W / 2 - 50, H / 2); g.lineTo(W / 2 - 26, H / 2); g.moveTo(W / 2 + 26, H / 2); g.lineTo(W / 2 + 50, H / 2); g.stroke();
    if (t > 9 && t < 11.2) { for (let i = 0; i < 4; i++) { const z = ((i / 4 + t * 1.4) % 1); const s = 60 + z * 380; g.globalAlpha = a * (1 - z); g.strokeRect(W / 2 - s, H / 2 - s * 0.56, s * 2, s * 1.12); } }
    g.restore();
  }
  // end title
  const ta = smooth(seg(t, 55.6, 57.0)) * (1 - smooth(seg(t, 59.2, 59.9)));
  if (ta > 0.01) {
    g.save(); g.globalAlpha = ta; g.textAlign = 'center'; g.fillStyle = '#ffffff'; g.shadowColor = 'rgba(20,40,70,0.5)'; g.shadowBlur = 24;
    g.font = '300 76px Inter, sans-serif'; const txt = 'ISLAND  THREE'; g.letterSpacing = '22px'; g.fillText(txt, 1920 / 2, 470);
    g.letterSpacing = '6px'; g.font = '400 22px Inter, sans-serif'; g.fillStyle = 'rgba(255,255,255,0.85)'; g.fillText('AN O’NEILL CYLINDER  ·  EARTH–MOON L5', 1920 / 2, 520);
    g.restore();
  }
}
