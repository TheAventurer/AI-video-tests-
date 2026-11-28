// The shuttle: sleek white retro-futurist hull, gold trim, glass canopy, cockpit interior and pilot
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mkCanvas, TAU } from './util.js';

export const ship = new THREE.Group();     // origin at ship center; +z forward, +y up
export const EYE = new THREE.Vector3(0, 2.25, 6.6);
export const shipParts = {};

export function buildShip(env) {
  const std = o => new THREE.MeshStandardMaterial(Object.assign({ envMap: env, envMapIntensity: 1 }, o));
  const white = std({ color: 0xf4f2ee, roughness: 0.22, metalness: 0.15 });
  const gold = std({ color: 0xdcae58, roughness: 0.25, metalness: 1.0 });
  const dark = std({ color: 0x24272e, roughness: 0.5, metalness: 0.4 });
  const glass = std({ color: 0x9cc4e4, roughness: 0.02, metalness: 0.2, transparent: true, opacity: 0.18, envMapIntensity: 1.8, depthWrite: false });
  shipParts.mats = { white, gold, dark, glass };
  // fuselage (lathe around z)
  const prof = [[0, -15], [1.6, -14.6], [2.4, -12], [2.9, -6], [3.05, 0], [2.75, 5], [2.05, 9], [1.15, 12.4], [0.35, 14.6], [0, 15.2]].reverse().map(p => new THREE.Vector2(p[0], p[1]));
  const fg = new THREE.LatheGeometry(prof, 48); fg.rotateX(Math.PI / 2); fg.scale(1, 0.78, 1);
  const fus = new THREE.Mesh(fg, white); ship.add(fus);
  // gold belt + nose ring
  const belt = new THREE.Mesh(new THREE.TorusGeometry(3.02, 0.12, 8, 64), gold); belt.scale.set(1, 0.78, 1); belt.position.z = -1; ship.add(belt);
  const belt2 = belt.clone(); belt2.scale.set(0.92, 0.72, 1); belt2.position.z = 4.5; ship.add(belt2);
  // matte anti-glare panel on the nose ahead of the canopy
  const ag = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 12, 0, TAU, 0, 0.5), std({ color: 0x1c2028, roughness: 0.9, metalness: 0.1 }));
  ag.scale.set(1.5, 0.6, 3.4); ag.position.set(0, 1.62, 10.2); ag.rotation.x = 0.14; ship.add(ag);
  // delta wings with gold leading edges
  const ws = new THREE.Shape(); ws.moveTo(0, 3); ws.lineTo(12.5, -8.5); ws.lineTo(12.5, -11); ws.lineTo(0, -12.5); ws.closePath();
  for (const sx of [-1, 1]) {
    const wg = new THREE.ExtrudeGeometry(ws, { depth: 0.35, bevelEnabled: true, bevelThickness: 0.15, bevelSize: 0.2, bevelSegments: 2 });
    wg.rotateX(Math.PI / 2); wg.translate(0, -0.3, 0);
    const w = new THREE.Mesh(wg, white); w.scale.x = sx; w.rotation.z = sx * 0.06; w.position.set(sx * 1.6, -0.6, 0); ship.add(w);
    const le = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 15.1, 8), gold); le.position.set(sx * 7.9, -0.62, -2.6); le.rotation.set(Math.PI / 2, 0, 0); le.rotation.y = -sx * Math.atan2(12.5, 11.5); ship.add(le);
    // wingtip pods with nav lights
    const tip = new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 2.4, 4, 10), white); tip.rotation.x = Math.PI / 2; tip.position.set(sx * 14.2, -0.3 + sx * 0.06 * 14, -9.8); ship.add(tip);
    const nav = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshBasicMaterial({ color: sx < 0 ? 0xff3a30 : 0x40ff80 })); nav.position.set(sx * 14.2, -0.3 + sx * 0.84, -8.3); ship.add(nav);
    // canted twin fins
    const fs = new THREE.Shape(); fs.moveTo(0, 0); fs.lineTo(3.8, 0); fs.lineTo(5.6, 4.6); fs.lineTo(4.4, 4.6); fs.closePath();
    const fgeo = new THREE.ExtrudeGeometry(fs, { depth: 0.25, bevelEnabled: false }); fgeo.rotateY(Math.PI / 2);
    const fin = new THREE.Mesh(fgeo, white); fin.position.set(sx * 2.4, 0.8, -9.5); fin.rotation.z = -sx * 0.32; ship.add(fin);
    // engine nacelle + glow
    const nac = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.25, 7, 24, 1), white); nac.rotation.x = Math.PI / 2; nac.position.set(sx * 3.4, -0.2, -12); ship.add(nac);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.08, 0.12, 8, 32), gold); ring.position.set(sx * 3.4, -0.2, -15.5); ship.add(ring);
    const glow = new THREE.Mesh(new THREE.CircleGeometry(0.95, 24), new THREE.MeshBasicMaterial({ color: 0xbfe6ff })); glow.rotation.y = Math.PI; glow.position.set(sx * 3.4, -0.2, -15.52); ship.add(glow);
    (shipParts.exhaust = shipParts.exhaust || []).push(glow);
  }
  // exhaust plumes (additive sprites)
  const pt = (() => { const c = mkCanvas(128, 128), g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(220,240,255,1)'); gr.addColorStop(0.3, 'rgba(120,190,255,0.5)'); gr.addColorStop(1, 'rgba(60,120,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); return t; })();
  shipParts.plumes = [];
  for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: pt, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); s.position.set(sx * 3.4, -0.2, -16.2 - i * 2.2); s.scale.setScalar(3.4 - i * 0.8); ship.add(s); shipParts.plumes.push(s); }
  // canopy glass (bubble, no forward frame) + side sills + slim A-pillars
  const cg = new THREE.SphereGeometry(1, 48, 28, 0, TAU, 0, Math.PI / 2); cg.scale(1.3, 1.35, 2.6);
  const can = new THREE.Mesh(cg, glass); can.position.set(0, 1.85, 6.3); can.renderOrder = 10; ship.add(can); shipParts.canopy = can;
  const frameM = std({ color: 0xeeece6, roughness: 0.3, metalness: 0.2 });
  const cockpit = new THREE.Group(); ship.add(cockpit); shipParts.cockpit = cockpit;
  for (const sx of [-1, 1]) {
    const sill = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 3.0, 4, 10), frameM); sill.rotation.x = Math.PI / 2; sill.position.set(sx * 1.24, 1.86, 6.5); cockpit.add(sill);
    const pil = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(sx * 1.22, 1.88, 8.1), new THREE.Vector3(sx * 1.05, 3.15, 7.6), new THREE.Vector3(sx * 0.35, 3.2, 5.6)), 24, 0.055, 8, false), frameM);
    cockpit.add(pil);
  }
  const hoop = new THREE.Mesh(new THREE.TorusGeometry(1, 0.07, 8, 48, Math.PI), frameM); hoop.scale.set(1.3, 1.35, 1); hoop.position.set(0, 1.85, 4.9); ship.add(hoop);
  // dashboard: low curved console, top surface ~0.45 m below the eye
  const dashShape = new THREE.Shape(); dashShape.moveTo(-1.2, 0); dashShape.quadraticCurveTo(0, 0.16, 1.2, 0); dashShape.lineTo(1.2, -0.7); dashShape.lineTo(-1.2, -0.7); dashShape.closePath();
  const dg = new THREE.ExtrudeGeometry(dashShape, { depth: 0.75, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 3 });
  const dash = new THREE.Mesh(dg, std({ color: 0x2c3038, roughness: 0.6, metalness: 0.3 })); dash.position.set(0, 1.74, 7.45); cockpit.add(dash);
  const screenC = mkCanvas(1024, 256); shipParts.screenCanvas = screenC;
  const st = new THREE.CanvasTexture(screenC); st.colorSpace = THREE.SRGBColorSpace; shipParts.screenTex = st;
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.29), new THREE.MeshBasicMaterial({ map: st, toneMapped: false }));
  scr.position.set(0, 1.99, 7.62); scr.lookAt(new THREE.Vector3(0, 2.25 + 0.9, 6.6)); cockpit.add(scr); shipParts.screen = scr;
  // cockpit tub: dark floor/side consoles so the view below the dash is the cabin, not the hull interior
  const tubM = std({ color: 0x1e2128, roughness: 0.8, metalness: 0.2, side: THREE.DoubleSide });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3.6), tubM); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 1.05, 6.4); cockpit.add(floor);
  for (const sx of [-1, 1]) { const con = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 1.6), std({ color: 0x2a2e36, roughness: 0.6, metalness: 0.3 })); con.position.set(sx * 0.95, 1.72, 6.7); cockpit.add(con);
    for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.02, 0.05), new THREE.MeshBasicMaterial({ color: [0x7fe0ff, 0xffd38a, 0x60ff90][i % 3] })); b.position.set(sx * (0.88 + (i % 2) * 0.12), 1.84, 6.3 + i * 0.16); cockpit.add(b); } }
  // HUD combiner glass (faint)
  const comb = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.32), new THREE.MeshBasicMaterial({ color: 0x9fe0ff, transparent: true, opacity: 0.06, depthWrite: false }));
  comb.position.set(0, 2.03, 7.55); comb.rotation.x = -0.35; cockpit.add(comb);
  // seat + pilot (seen when the camera pulls out)
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.6, 0.35), std({ color: 0x3a3e48, roughness: 0.7 })); seat.position.set(0, 1.6, 5.3); seat.rotation.x = -0.25; ship.add(seat);
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.34, 24, 18), white); helmet.position.set(0, 2.28, 5.95); ship.add(helmet); shipParts.helmet = helmet;
  const visor = new THREE.Mesh(new THREE.SphereGeometry(0.345, 24, 12, -1.2, 2.4, 0.9, 1.0), std({ color: 0x1a2a44, roughness: 0.05, metalness: 0.9, envMapIntensity: 2 })); visor.position.copy(helmet.position); ship.add(visor);
  const shoulders = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.6, 4, 10), std({ color: 0x2f6f88, roughness: 0.6 })); shoulders.rotation.z = Math.PI / 2; shoulders.position.set(0, 1.82, 5.9); ship.add(shoulders);
  shipParts.pilot = [helmet, visor, shoulders, seat];
  // cabin light
  const cl = new THREE.PointLight(0x9fd8ff, 0.6, 6, 2); cl.position.set(0, 2.2, 7.2); ship.add(cl); shipParts.cabinLight = cl;
  return ship;
}

// update the dashboard screen UI
export function drawScreen(t, s) {
  const c = shipParts.screenCanvas, g = c.getContext('2d');
  g.fillStyle = '#05090f'; g.fillRect(0, 0, 1024, 256);
  g.strokeStyle = 'rgba(120,210,255,0.35)'; g.lineWidth = 2;
  // left: spin-match gauge
  g.save(); g.translate(150, 128);
  g.beginPath(); g.arc(0, 0, 90, 0, TAU); g.stroke();
  g.strokeStyle = '#7fe0ff'; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 90, -Math.PI / 2, -Math.PI / 2 + TAU * s.spinMatch); g.stroke();
  g.rotate(s.relRoll); g.strokeStyle = '#ffd38a'; g.lineWidth = 4; g.beginPath(); g.moveTo(-70, 0); g.lineTo(70, 0); g.moveTo(0, -20); g.lineTo(0, 20); g.stroke();
  g.restore();
  g.fillStyle = '#7fe0ff'; g.font = '600 22px sans-serif'; g.fillText('SPIN MATCH', 80, 250);
  // center: approach corridor
  g.save(); g.translate(512, 128);
  for (let i = 0; i < 6; i++) { const z = ((i / 6 + t * 0.6) % 1); const w = 30 + z * 200, h = 15 + z * 100; g.strokeStyle = `rgba(127,224,255,${z})`; g.strokeRect(-w / 2, -h / 2, w, h); }
  g.restore();
  g.fillStyle = '#ffd38a'; g.font = '600 26px sans-serif'; g.fillText(s.label, 420, 40);
  // right: range + bars
  g.fillStyle = '#7fe0ff'; g.font = '700 54px sans-serif'; g.fillText(s.range, 760, 120);
  g.font = '600 20px sans-serif'; g.fillText(s.rangeLabel, 760, 150);
  for (let i = 0; i < 12; i++) { g.fillStyle = i / 12 < s.bar ? '#7fe0ff' : 'rgba(127,224,255,0.2)'; g.fillRect(760 + i * 18, 180, 12, 34); }
  shipParts.screenTex.needsUpdate = true;
}
