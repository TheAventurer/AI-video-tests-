import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { buildInterior, interior, chunks, movers } from './interior.js';
import { R, L, worldPos } from './world.js';
import { mkCanvas, clamp } from './util.js';

const W = 1920, H = 1080;
export const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, logarithmicDepthBuffer: true });
renderer.setSize(W, H); renderer.setPixelRatio(1); document.body.appendChild(renderer.domElement);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(55, W / H, 0.5, 600000);
export const cyl = new THREE.Group(); scene.add(cyl);

// ---------- environment maps ----------
function envFromCanvas(paint) {
  const c = mkCanvas(1024, 512), g = c.getContext('2d'); paint(g, 1024, 512);
  const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
  const pm = new THREE.PMREMGenerator(renderer); const e = pm.fromEquirectangular(t).texture; pm.dispose(); return e;
}
export const ENV_IN = envFromCanvas((g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, '#c8dcf2'); gr.addColorStop(0.35, '#a8c4e2'); gr.addColorStop(0.5, '#9cb2c6'); gr.addColorStop(0.55, '#6e8458'); gr.addColorStop(1, '#4a5a3a');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 3; i++) { g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(i * w / 3 + w / 12, 0, w / 6, h * 0.42); }
});

// ---------- interior lighting rig (one key per valley, from the opposite window) ----------
export const inLights = new THREE.Group(); cyl.add(inLights);
for (const k of [0, 1, 2]) {
  const a = -Math.PI / 2 + k * 2 * Math.PI / 3;
  const d = new THREE.DirectionalLight(0xfff0dc, 1.9);
  d.position.set(Math.cos(a + Math.PI) * 3000, Math.sin(a + Math.PI) * 3000, -1500); d.target.position.set(Math.cos(a) * R, Math.sin(a) * R, 1500);
  inLights.add(d); inLights.add(d.target);
}
inLights.add(new THREE.AmbientLight(0xdfe8f4, 0.35));
export const FOG_IN = new THREE.FogExp2(0xa9c3de, 8e-5);

// ---------- post ----------
const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
export const composer = new EffectComposer(renderer, rt);
composer.addPass(new RenderPass(scene, camera));
export const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.3, 0.5, 0.93); composer.addPass(bloom);
composer.addPass(new OutputPass());
export const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, time: { value: 0 }, vig: { value: 0.35 }, grain: { value: 0.05 }, ca: { value: 0.0012 }, lift: { value: new THREE.Vector3(0.012, 0.014, 0.02) }, tint: { value: new THREE.Vector3(1.0, 1.0, 1.0) }, flash: { value: 0 }, fade: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float time, vig, grain, ca, flash, fade; uniform vec3 lift, tint; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)) + time*17.0) * 43758.5453); }
    void main(){ vec2 d = vUv - 0.5; float r2 = dot(d,d);
      vec3 c; c.r = texture2D(tDiffuse, vUv - d*ca*r2*8.0).r; c.g = texture2D(tDiffuse, vUv).g; c.b = texture2D(tDiffuse, vUv + d*ca*r2*8.0).b;
      c = c * tint; c = lift + c * (1.0 - lift);
      c *= 1.0 - vig * smoothstep(0.08, 0.55, r2);
      float l = dot(c, vec3(0.299,0.587,0.114)); c += (h(gl_FragCoord.xy) - 0.5) * grain * (0.4 + 2.0*l*(1.0-l));
      c = mix(c, vec3(1.0), flash); c = mix(c, vec3(0.0), fade);
      gl_FragColor = vec4(c, 1.0); }`,
});
composer.addPass(grade);

// ---------- final 2D compositor (HUD/titles) ----------
const out = mkCanvas(W, H), og = out.getContext('2d');
export let overlayFn = null; export function setOverlay(f) { overlayFn = f; }

// ---------- manual culling ----------
const frustum = new THREE.Frustum(), pm = new THREE.Matrix4(), tmpS = new THREE.Sphere();
export function cull(maxDist = 14000) {
  camera.updateMatrixWorld(); pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); frustum.setFromProjectionMatrix(pm);
  const cp = camera.position;
  for (const c of chunks) { tmpS.copy(c.sphere).applyMatrix4(cyl.matrixWorld); c.mesh.visible = frustum.intersectsSphere(tmpS) && tmpS.center.distanceTo(cp) - tmpS.radius < maxDist; }
}

let SEQ = null;
window.boot = async () => {
  const mode = location.hash.slice(1);
  const env = ENV_IN; scene.environment = env;
  buildInterior(env); cyl.add(interior);
  if (mode === 'interior') {
    scene.fog = FOG_IN; scene.background = new THREE.Color(0xa9c3de);
    const { debugSeq } = await import('./debug.js'); SEQ = debugSeq;
  } else {
    const { seq } = await import('./sequence.js'); SEQ = seq; await SEQ.init();
  }
  return { total: SEQ.total };
};
window.dbg = (t) => { SEQ.update(t); const p = SEQ.fr.p, c = camera.position; return { ship: [p.x, p.y, p.z].map(v => +v.toFixed(1)), cam: [c.x, c.y, c.z].map(v => +v.toFixed(1)), f: [SEQ.fr.f.x, SEQ.fr.f.y, SEQ.fr.f.z].map(v => +v.toFixed(2)) }; };
window.renderFrame = (f, png, scale, q) => {
  const t = f / 30;
  SEQ.update(t);
  for (const m of movers) m(t);
  cull(SEQ.maxDist || 14000);
  grade.uniforms.time.value = t;
  composer.render();
  og.drawImage(renderer.domElement, 0, 0);
  if (overlayFn) overlayFn(og, t);
  if (png && scale && scale !== 1) { const c = mkCanvas(W * scale, H * scale); c.getContext('2d').drawImage(out, 0, 0, c.width, c.height); return c.toDataURL('image/png'); }
  return png ? out.toDataURL('image/png') : out.toDataURL('image/jpeg', q || 0.94);
};
