import * as THREE from 'three';
import { camera } from './main.js';
import { worldPos } from './world.js';
const P = (x, z, h) => worldPos(0, x, z, h);
const shots = [
  [new THREE.Vector3(0, -150, 700), new THREE.Vector3(0, -300, 5000)],
  [P(-200, 900, 420), P(100, 2200, 0)],
  [P(-300, 2200, 230), P(0, 3200, 0)],
  [P(-500, 3700, 260), P(0, 4700, 120)],
  [P(100, 6600, 170), P(200, 7600, 0)],
  [P(-500, 9000, 140), P(-250, 9700, 30)],
  [P(0, 2600, 1400), new THREE.Vector3(0, 0, 0)],
];
export const debugSeq = { total: shots.length / 30, maxDist: 16000, update(t) { const s = shots[Math.round(t * 30)] || shots[0]; camera.position.copy(s[0]); camera.up.set(0, 1, 0); camera.lookAt(s[1]); camera.fov = 60; camera.updateProjectionMatrix(); } };
