import * as THREE from 'three';
export function perfScene(scene) {
  const R = 2000, L = 11000;
  const g = new THREE.CylinderGeometry(R, R, L, 256, 400, true); g.rotateX(Math.PI / 2); g.translate(0, 0, L / 2);
  const m = new THREE.MeshStandardMaterial({ color: 0x5a8a4a, side: THREE.BackSide, roughness: 0.9 });
  scene.add(new THREE.Mesh(g, m));
  const tg = new THREE.ConeGeometry(6, 18, 7); tg.translate(0, 9, 0);
  const n = 120000, im = new THREE.InstancedMesh(tg, new THREE.MeshStandardMaterial({ color: 0x2f6a30 }), n);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
  for (let i = 0; i < n; i++) { const th = -Math.PI / 2 + (Math.random() - 0.5) * 1.0, z = Math.random() * L; p.set(Math.cos(th) * R, Math.sin(th) * R, z); q.setFromAxisAngle(new THREE.Vector3(0, 0, 1), th + Math.PI / 2); M.compose(p, q, s); im.setMatrixAt(i, M); }
  scene.add(im);
  const bg = new THREE.BoxGeometry(30, 200, 30); bg.translate(0, 100, 0);
  const bm = new THREE.InstancedMesh(bg, new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.2, roughness: 0.3 }), 3000);
  for (let i = 0; i < 3000; i++) { const th = -Math.PI / 2 + (Math.random() - 0.5) * 0.8, z = 3000 + Math.random() * 3000; p.set(Math.cos(th) * R, Math.sin(th) * R, z); q.setFromAxisAngle(new THREE.Vector3(0, 0, 1), th + Math.PI / 2); M.compose(p, q, s); bm.setMatrixAt(i, M); }
  scene.add(bm);
}
