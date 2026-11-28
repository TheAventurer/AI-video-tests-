// ---------------------------------------------------------------------------
// People: pseudo-3D head rig with expressions, hair, beard, wrinkles; hands; torso
// Head local units: eye line y=0, crown ~ -122, chin ~ +96. x right, y down, z toward viewer.
// ---------------------------------------------------------------------------
'use strict';

const SPEC_TECH = {
  name: 'tech',
  skin: [150, 92, 62], skinShadow: [92, 50, 36], skinWarm: [176, 86, 58], lip: [118, 66, 56], lipDark: [78, 40, 36],
  iris: [70, 40, 24], brow: [26, 18, 16], lash: [18, 12, 12], white: [236, 226, 214],
  widthK: 1.0, jawK: 1.0, chinY: 0,
  noseW: 1.18, noseLen: 1.0, lipFull: 1.25, eyeH: 0.95, eyeW: 1.0,
  hair: 'tech', beard: true, age: 0,
};
const SPEC_MAGGIE = {
  name: 'maggie',
  skin: [226, 172, 146], skinShadow: [160, 100, 92], skinWarm: [228, 132, 110], lip: [186, 104, 104], lipDark: [130, 66, 70],
  iris: [86, 104, 96], brow: [150, 136, 128], lash: [80, 64, 60], white: [236, 226, 218],
  widthK: 0.94, jawK: 0.9, chinY: -4,
  noseW: 0.95, noseLen: 0.98, lipFull: 0.8, eyeH: 0.9, eyeW: 0.96,
  hair: 'maggie', beard: false, age: 1,
};

const HEAD = {
  slices: [ // y, w, front depth, back depth
    [-124, 0, 20, 30], [-116, 34, 34, 44], [-100, 56, 50, 64], [-78, 66, 58, 78], [-50, 71, 62, 84], [-20, 72, 62, 82],
    [0, 70, 60, 78], [22, 67, 58, 68], [44, 61, 56, 52], [62, 52, 54, 34], [78, 40, 52, 22], [90, 24, 48, 12], [97, 8, 44, 6],
  ],
  rot(p, P) { // yaw then pitch, returns [x,y,z]
    const [x, y, z] = p;
    const cy = Math.cos(P.yaw), sy = Math.sin(P.yaw), cp = Math.cos(P.pitch), sp = Math.sin(P.pitch);
    const x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
    const y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
    return [x1, y2, z2];
  },
  outline(spec, P) {
    const R = [], L = [];
    for (const s of this.slices) {
      let [y, w, f, b] = s;
      const jaw = y > 30 ? lerp(1, spec.jawK, (y - 30) / 67) : 1;
      w *= spec.widthK * jaw; if (y > 80) y += spec.chinY * (y - 80) / 17;
      const a = P.yaw;
      const xr = Math.sqrt((w * Math.cos(a)) ** 2 + ((a > 0 ? f : b) * Math.sin(a)) ** 2);
      const xl = -Math.sqrt((w * Math.cos(a)) ** 2 + ((a > 0 ? b : f) * Math.sin(a)) ** 2);
      const zc = (f - b) / 2 * 0; // center shift
      const shift = Math.sin(a) * (f - b) * 0.5;
      const yy = y * Math.cos(P.pitch) - (f * 0.5) * Math.sin(P.pitch) * (y > 30 ? 1 : 0.6);
      R.push([xr + shift * 0.0, yy]); L.push([xl + shift * 0.0, yy]);
    }
    return smoothPath(R.concat(L.reverse()), true, 0.5);
  },
};

// main head draw. P: pose, Lt: lighting. Origin = eye-line center.
function drawHead(ctx, spec, P, Lt) {
  P = Object.assign({ yaw: 0, pitch: 0, roll: 0, lookX: 0, lookY: 0, blink: 0, lid: 0, squint: 0, browL: 0, browR: 0, browIn: 0, furrow: 0, smile: 0, open: 0, t: 0, cheek: 0 }, P);
  const pr = p => HEAD.rot(p, P);
  const k = Lt.key, kd = k.dir;
  const skinLit = lit(spec.skin, k.color, k.k, Lt.fill.color, Lt.fill.k);
  const skinSh = mix(lit(spec.skinShadow, k.color, k.k * 0.25, Lt.fill.color, Lt.fill.k * 1.1), spec.skinShadow, 0.3);
  const bb = [-400, -400, 800, 800];
  ctx.save(); ctx.rotate(P.roll);
  const head = HEAD.outline(spec, P);
  // ---- back hair / bun (behind head) ----
  if (spec.hair === 'maggie') hairMaggie(ctx, spec, P, Lt, 'back');
  // ---- ears (behind face plane) ----
  for (const side of [-1, 1]) {
    const e = pr([side * 70 * spec.widthK, 14, -6]);
    const vis = side * Math.sin(P.yaw) < 0.25; // far ear hidden when turned away
    const facing = Math.cos(P.yaw) * 0.8 + 0.2 - side * Math.sin(P.yaw) * 0.9;
    if (facing < 0.05) continue;
    const ew = 12 * clamp(facing, 0.15, 1.2) + 4, eh = 26;
    const ep = new Path2D(); ep.ellipse(e[0] + side * 3, e[1], ew, eh, side * 0.12, 0, TAU);
    ctx.fillStyle = rgba(mix(skinLit, skinSh, side * kd[0] < 0 ? 0.55 : 0.15)); ctx.fill(ep);
    ctx.strokeStyle = rgba(skinSh, 0.8); ctx.lineWidth = 2.2; ctx.beginPath(); ctx.ellipse(e[0] + side * 3, e[1] + 2, ew * 0.55, eh * 0.65, side * 0.12, side > 0 ? -1.6 : 1.6 - Math.PI, side > 0 ? 1.4 : Math.PI - 1.4 + Math.PI); ctx.stroke();
    crescent(ctx, ep, Lt.rim.dir[0] * 2, Lt.rim.dir[1] * 2, rgba(Lt.rim.color, Lt.rim.a * 0.8), 0.8, bb);
    if (spec.name === 'maggie' && P.earring !== false) { ctx.fillStyle = rgba([246, 240, 226]); ctx.beginPath(); ctx.arc(e[0] + side * 4, e[1] + eh * 0.85, 4.2, 0, TAU); ctx.fill(); ctx.fillStyle = rgba([255, 255, 255], 0.9); ctx.beginPath(); ctx.arc(e[0] + side * 3, e[1] + eh * 0.82, 1.4, 0, TAU); ctx.fill(); }
  }
  // ---- head base ----
  ctx.fillStyle = rgba(skinLit); ctx.fill(head);
  ctx.save(); ctx.clip(head);
  // broad form shading: big soft shadow on the side away from key light
  crescent(ctx, head, -kd[0] * 46, -kd[1] * 40, rgba(skinSh, 0.92), 18, bb);
  // warm subsurface terminator
  crescent(ctx, head, -kd[0] * 30, -kd[1] * 26, rgba(spec.skinWarm, 0.22), 14, bb);
  // cheek blush
  for (const side of [-1, 1]) { const c = pr([side * 40, 26, 44]); softEllipse(ctx, c[0], c[1], 26, 16, spec.skinWarm, 0.22 + P.smile * 0.12); }
  // eye sockets AO
  for (const side of [-1, 1]) { const c = pr([side * 30, -4, 50]); softEllipse(ctx, c[0], c[1], 30, 22, spec.skinShadow, 0.32); }
  // under-jaw / neck shadow top
  const ch = pr([0, 100, 30]); softEllipse(ctx, ch[0], ch[1] + 8, 70, 18, spec.skinShadow, 0.5);
  // forehead + cheekbone sheen
  const fh = pr([kd[0] * 22, -66, 60]); softEllipse(ctx, fh[0], fh[1], 36, 22, mix(skinLit, [255, 240, 220], 0.4), 0.35);
  for (const side of [-1, 1]) { if (side * kd[0] < -0.2) continue; const cb = pr([side * 46, 16, 42]); softEllipse(ctx, cb[0], cb[1], 16, 9, mix(skinLit, [255, 236, 210], 0.45), 0.3); }
  // side planes of the face (front/side plane break)
  for (const side of [-1, 1]) {
    const lightSide = side * kd[0] > 0;
    const a = pr([side * 52, -30, 44]), b = pr([side * 56, 20, 40]), c = pr([side * 44, 66, 34]);
    ctx.save(); ctx.filter = 'blur(7px)';
    ctx.strokeStyle = rgba(lightSide ? mix(skinLit, [255, 236, 210], 0.25) : skinSh, lightSide ? 0.22 : 0.4); ctx.lineWidth = 16;
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(b[0], b[1], c[0], c[1]); ctx.stroke();
    ctx.restore();
    // cheek hollow under cheekbone
    const h = pr([side * 46, 42, 40]); softEllipse(ctx, h[0], h[1], 18, 10, spec.skinShadow, lightSide ? 0.12 : 0.28);
  }
  // jaw underside shadow band
  const jw = pr([0, 90, 40]); softEllipse(ctx, jw[0], jw[1] + 6, 60, 14, spec.skinShadow, 0.35);
  // temple shadow
  for (const side of [-1, 1]) { const tp = pr([side * 64, -30, 24]); softEllipse(ctx, tp[0], tp[1], 14, 22, spec.skinShadow, 0.22); }
  texture(ctx, null, TEX.paper, 0.12, 0.6, 'soft-light');
  texture(ctx, null, TEX.blotch, 0.12, 0.8, 'soft-light');
  ctx.restore();
  // rim
  crescent(ctx, head, Lt.rim.dir[0] * (Lt.rim.w || 4), Lt.rim.dir[1] * (Lt.rim.w || 4), rgba(Lt.rim.color, Lt.rim.a * ((Lt.rim.w || 4) > 8 ? 0.55 : 1)), 1.2 + Math.max(0, (Lt.rim.w || 4) - 4) * 0.6, bb);
  // ---- age lines (behind features) ----
  if (spec.age) ageLines(ctx, spec, P, pr, skinSh);
  // ---- beard ----
  if (spec.beard) beardTech(ctx, spec, P, Lt, pr, head);
  // ---- nose ----
  drawNose(ctx, spec, P, Lt, pr, skinLit, skinSh);
  // ---- mouth ----
  drawMouth(ctx, spec, P, Lt, pr, skinLit, skinSh);
  if (spec.beard) mustacheTech(ctx, spec, P, Lt, pr);
  // ---- eyes + brows ----
  for (const side of [-1, 1]) drawEye(ctx, spec, P, Lt, pr, side, skinLit, skinSh);
  for (const side of [-1, 1]) drawBrow(ctx, spec, P, Lt, pr, side);
  // ---- hair ----
  if (spec.hair === 'tech') hairTech(ctx, spec, P, Lt, head, pr);
  if (spec.hair === 'maggie') hairMaggie(ctx, spec, P, Lt, 'front', head, pr);
  if (P.attach) P.attach(ctx, pr, Lt);
  ctx.restore();
}

// nasal-pillow CPAP mask drawn in head space (fit 0..1 = on face)
function drawNasalMask(ctx, pr, Lt, o = {}) {
  const sil = lit([214, 226, 232], Lt.key.color, Lt.key.k, Lt.fill.color, Lt.fill.k), silD = mix(sil, [90, 110, 130], 0.4);
  const strap = lit([70, 80, 96], Lt.key.color, Lt.key.k * 0.8, Lt.fill.color, Lt.fill.k);
  const tight = o.tight == null ? 1 : o.tight;
  // headgear: strap from the frame across each cheek up above the ears
  for (const sd of [-1, 1]) {
    const a = pr([sd * 20, 44, 62]), b = pr([sd * 52, 22 - tight * 2, 40]), c = pr([sd * 70, -8, 4]);
    const vis = sd * Math.sin(pr([1, 0, 0])[0] > pr([0, 0, 0])[0] ? 0 : 0);
    const back = pr([sd * 60, -40, -40]);
    ctx.strokeStyle = rgba(strap); ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(b[0], b[1], c[0], c[1]); ctx.stroke();
    ctx.strokeStyle = rgba(Lt.rim.color, 0.4); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(a[0], a[1] - 3); ctx.quadraticCurveTo(b[0], b[1] - 3, c[0], c[1] - 3); ctx.stroke();
  }
  // frame + pillows under the nose
  const n = pr([0, 44, 74]), l = pr([-16, 46, 66]), r = pr([16, 46, 66]);
  const fr = new Path2D(); fr.moveTo(l[0] - 6, l[1]); fr.quadraticCurveTo(n[0], n[1] + 12, r[0] + 6, r[1]); fr.quadraticCurveTo(n[0], n[1] - 2, l[0] - 6, l[1]); fr.closePath();
  ctx.fillStyle = rgba(sil, 0.92); ctx.fill(fr);
  for (const p of [pr([-7, 41, 72]), pr([7, 41, 72])]) { ctx.fillStyle = rgba(mix(sil, [255, 255, 255], 0.3), 0.85); ctx.beginPath(); ctx.ellipse(p[0], p[1], 6, 4.5, 0, 0, TAU); ctx.fill(); }
  ctx.strokeStyle = rgba(silD, 0.8); ctx.lineWidth = 1.2; ctx.stroke(fr);
  // swivel elbow + soft ribbed tube curving down and away to the side
  const e = pr([0, 54, 80]);
  ctx.fillStyle = rgba(mix(sil, [200, 220, 230], 0.5)); ctx.beginPath(); ctx.ellipse(e[0], e[1], 8, 7, 0, 0, TAU); ctx.fill();
  const sway = o.sway || 0;
  const side = o.tubeSide || 1;
  const tube = cbez([e[0], e[1] + 4], [e[0] + side * 10 + sway, e[1] + 40], [e[0] + side * 60 + sway, e[1] + 70], [e[0] + side * 120 + sway * 2, e[1] + 170], 22);
  const tc = mix(sil, [150, 180, 200], 0.25);
  ctx.strokeStyle = rgba(mix(tc, [60, 80, 100], 0.4), 0.9); ctx.lineWidth = 17; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(tube[0][0], tube[0][1]); for (const q of tube) ctx.lineTo(q[0], q[1]); ctx.stroke();
  ctx.strokeStyle = rgba(tc, 0.95); ctx.lineWidth = 13; ctx.beginPath(); ctx.moveTo(tube[0][0], tube[0][1]); for (const q of tube) ctx.lineTo(q[0], q[1]); ctx.stroke();
  ctx.lineWidth = 1.6;
  for (let i = 1; i < tube.length; i++) { const q = tube[i], q0 = tube[i - 1]; const dx = q[0] - q0[0], dy = q[1] - q0[1], Lq = Math.hypot(dx, dy) || 1; ctx.strokeStyle = rgba(silD, 0.55); ctx.beginPath(); ctx.moveTo(q[0] - dy / Lq * 6.5, q[1] + dx / Lq * 6.5); ctx.lineTo(q[0] + dy / Lq * 6.5, q[1] - dx / Lq * 6.5); ctx.stroke(); }
  ctx.strokeStyle = rgba([255, 255, 255], 0.45); ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(tube[0][0] - 4, tube[0][1]); for (const q of tube) ctx.lineTo(q[0] - 4, q[1] - 1); ctx.stroke();
}

function drawEye(ctx, spec, P, Lt, pr, side, skinLit, skinSh) {
  const c = pr([side * 30, 0, 52]);
  const facing = Math.cos(P.yaw + side * 0.55) * 1.05;
  if (facing < 0.08) return;
  const w = 15 * spec.eyeW * clamp(facing, 0.2, 1.1), h = 10.5 * spec.eyeH * Math.cos(P.pitch * 0.5);
  const sq = clamp(P.squint + P.smile * 0.45 + P.cheek * 0.3);
  const lidDrop = clamp(P.lid + (side < 0 ? P.lidL || 0 : P.lidR || 0));
  const open = clamp(1 - P.blink) * (1 - lidDrop * 0.55);
  const tilt = side * 1.5;
  const ix = c[0] - side * w, ox = c[0] + side * w;
  const iy = c[1] + 1.5, oy = c[1] - tilt * 0.3 - 1;
  const upY = c[1] - h * (0.25 + 0.8 * open) + 2 * (1 - open);
  const loY = c[1] + h * (0.62 - sq * 0.4);
  const apex = c[0] + side * w * 0.12;
  const lowApex = c[0] + side * w * 0.05;
  const eye = new Path2D();
  eye.moveTo(ix, iy);
  eye.bezierCurveTo(lerp(ix, apex, 0.4), upY, lerp(apex, ox, 0.5), upY, ox, oy);
  eye.bezierCurveTo(lerp(ox, lowApex, 0.35), loY, lerp(lowApex, ix, 0.5), loY, ix, iy);
  eye.closePath();
  // socket/lid skin crease above
  ctx.strokeStyle = rgba(skinSh, 0.55); ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(lerp(ix, c[0], 0.2), c[1] - h * 0.9 - 3); ctx.quadraticCurveTo(apex, c[1] - h * 1.55 - 4 * open, lerp(ox, c[0], -0.05), oy - h * 0.7); ctx.stroke();
  if (open > 0.06) {
    ctx.save(); ctx.clip(eye);
    ctx.fillStyle = rgba(spec.white); ctx.fill(eye);
    // iris
    const lx = clamp(P.lookX, -1, 1) * w * 0.55 + P.yaw * w * 0.15, ly = clamp(P.lookY, -1, 1) * h * 0.35;
    const ir = 7.4 * (spec.eyeH > 0.92 ? 1.03 : 1);
    const icx = c[0] + lx, icy = c[1] + ly + 0.5;
    ctx.fillStyle = rgrad(ctx, icx, icy, 1, ir, [[0, mix(spec.iris, [0, 0, 0], 0.4)], [0.55, spec.iris], [1, mix(spec.iris, [0, 0, 0], 0.55)]]);
    ctx.beginPath(); ctx.ellipse(icx, icy, ir * clamp(facing, 0.5, 1), ir, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = rgba([10, 8, 8]); ctx.beginPath(); ctx.ellipse(icx, icy, 3.3 * clamp(facing, 0.5, 1), 3.4, 0, 0, TAU); ctx.fill();
    // upper lid shadow on eyeball
    ctx.fillStyle = vgrad(ctx, upY, upY + h * 0.9, [[0, skinSh, 0.6], [1, skinSh, 0]]); ctx.fill(eye);
    // catchlights (toward key light)
    const kd = Lt.key.dir;
    ctx.fillStyle = rgba([255, 255, 255], 0.95); ctx.beginPath(); ctx.arc(icx + kd[0] * 3, icy - 2.6 + kd[1] * 1.2, 1.9, 0, TAU); ctx.fill();
    ctx.fillStyle = rgba([255, 255, 255], 0.4); ctx.beginPath(); ctx.arc(icx - kd[0] * 2.5, icy + 2.4, 0.9, 0, TAU); ctx.fill();
    if (Lt.eyeGlow) { ctx.fillStyle = rgba(Lt.eyeGlow, 0.5); ctx.beginPath(); ctx.arc(icx + 2, icy + 1, 2.6, 0, TAU); ctx.fill(); }
    ctx.restore();
  }
  // lid skin when partially closed (blink): fill above lid line
  // upper lid line (lashes)
  ctx.save();
  const lidW = 2.8 + open * 0.8;
  ctx.strokeStyle = rgba(spec.lash); ctx.lineWidth = lidW; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ix + side * 1, iy - 0.5); ctx.bezierCurveTo(lerp(ix, apex, 0.4), upY, lerp(apex, ox, 0.5), upY, ox + side * 2, oy - 0.5); ctx.stroke();
  // outer lashes flick
  ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ox + side * 4, oy - 3); ctx.stroke();
  // lower lid
  ctx.strokeStyle = rgba(mix(skinSh, spec.lash, 0.3), 0.55); ctx.lineWidth = 1.3;
  ctx.beginPath(); ctx.moveTo(ix + side * 2, iy + 1); ctx.bezierCurveTo(lerp(ix, lowApex, 0.5), loY + 1, lerp(lowApex, ox, 0.6), loY + 1, ox, oy + 1); ctx.stroke();
  // lower lid fat / under-eye (age + smile)
  ctx.strokeStyle = rgba(skinSh, 0.25 + spec.age * 0.25 + sq * 0.15); ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(ix + side * 3, iy + 5); ctx.quadraticCurveTo(c[0], loY + 7 + spec.age * 3, ox - side * 2, oy + 6); ctx.stroke();
  ctx.restore();
}

function drawBrow(ctx, spec, P, Lt, pr, side) {
  const raise = (side < 0 ? P.browL : P.browR);
  const inn = pr([side * 10, -19 - raise * 8 - P.browIn * 9 + P.furrow * 4, 62]);
  const mid = pr([side * 30, -25 - raise * 10 - P.browIn * 3, 60]);
  const out = pr([side * 50, -18 - raise * 7 + P.browIn * 3, 44]);
  const facing = Math.cos(P.yaw + side * 0.6);
  if (facing < 0.05) return;
  inn[0] += side * P.furrow * -3;
  const pts = qbez([inn[0], inn[1]], [mid[0], mid[1] - 2], [out[0], out[1]], 14);
  const thick = spec.name === 'tech' ? 7.5 : 4.2;
  brush(ctx, pts, u => thick * (1.1 - u * 0.75) * clamp(facing + 0.2, 0.4, 1), 0, rgba(spec.brow, spec.name === 'tech' ? 0.95 : 0.8));
  // hair strokes
  ctx.strokeStyle = rgba(spec.brow, 0.5); ctx.lineWidth = 0.9;
  for (let i = 0; i < 10; i++) { const p = pts[Math.min(13, i + 2)]; ctx.beginPath(); ctx.moveTo(p[0], p[1] + 2); ctx.lineTo(p[0] + side * 3, p[1] - 2); ctx.stroke(); }
}

function drawNose(ctx, spec, P, Lt, pr, skinLit, skinSh) {
  const W = spec.noseW, Ln = spec.noseLen;
  const bridge = pr([0, -6, 62]), tip = pr([0, 34 * Ln, 84]), base = pr([0, 41 * Ln, 70]);
  const wl = pr([-14 * W, 37 * Ln, 64]), wr = pr([14 * W, 37 * Ln, 64]);
  const kd = Lt.key.dir;
  // nose side shadow (on the side away from light / yaw-hidden side)
  const sideSh = kd[0] > 0 ? -1 : 1;
  const sbase = sideSh > 0 ? wr : wl;
  const sb = pr([sideSh * 8, 0, 58]);
  ctx.fillStyle = rgba(skinSh, 0.5);
  ctx.save(); ctx.filter = 'blur(3px)';
  ctx.beginPath(); ctx.moveTo(sb[0], sb[1]); ctx.quadraticCurveTo(tip[0] + sideSh * 6, tip[1] - 14, sbase[0] + sideSh * 2, sbase[1]); ctx.lineTo(sbase[0] - sideSh * 6, sbase[1] + 2); ctx.quadraticCurveTo(tip[0] + sideSh * 1, tip[1] - 10, bridge[0] + sideSh * 2, bridge[1] + 6); ctx.fill();
  ctx.restore();
  // profile bump when turned: draw the nose silhouette shape
  const ya = Math.abs(P.yaw);
  if (ya > 0.2) {
    const s = Math.sign(P.yaw);
    // far-side nose plane in shadow + contour edge where the nose overlaps the far cheek
    const farWing = s > 0 ? wl : wr;
    ctx.save(); ctx.filter = 'blur(2px)';
    ctx.fillStyle = rgba(skinSh, 0.55 * clamp((ya - 0.2) * 3));
    ctx.beginPath(); ctx.moveTo(bridge[0] - s * 2, bridge[1] + 4); ctx.quadraticCurveTo(tip[0] + s * 1, tip[1] - 16, tip[0] - s * 2, tip[1] + 2); ctx.lineTo(farWing[0], farWing[1] + 2); ctx.quadraticCurveTo(farWing[0] - s * 4, tip[1] - 16, bridge[0] - s * 7, bridge[1] + 10); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = rgba(mix(skinSh, [30, 14, 10], 0.3), 0.55 * clamp((ya - 0.2) * 3)); ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(bridge[0] - s * 3, bridge[1] + 12); ctx.quadraticCurveTo(tip[0] - s * 1, tip[1] - 14, tip[0] - s * 4, tip[1] + 3); ctx.stroke();
  }
  // nose tip ball + wings
  const tipC = mix(skinLit, spec.skinWarm, 0.18);
  softEllipse(ctx, tip[0], tip[1] - 2, 12 * W, 10, tipC, 0.75, 0.4);
  for (const [wing, sd] of [[wl, -1], [wr, 1]]) {
    const vis = Math.cos(P.yaw + sd * 0.8);
    if (vis < 0.1) continue;
    ctx.strokeStyle = rgba(skinSh, 0.75); ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(wing[0] + sd * 2, wing[1] - 8); ctx.quadraticCurveTo(wing[0] + sd * 5, wing[1] + 2, wing[0] - sd * 2, wing[1] + 4); ctx.stroke();
    // nostril
    ctx.fillStyle = rgba(mix(skinSh, [20, 10, 10], 0.5), 0.85);
    ctx.beginPath(); ctx.ellipse(lerp(wing[0], base[0], 0.45), base[1] - 0.5, 4.4 * W * vis, 2.2, sd * 0.25, 0, TAU); ctx.fill();
  }
  // highlight on bridge and tip
  softEllipse(ctx, lerp(bridge[0], tip[0], 0.55) + kd[0] * 3, lerp(bridge[1], tip[1], 0.55), 3.5, 12, [255, 240, 220], 0.28);
  softEllipse(ctx, tip[0] + kd[0] * 4, tip[1] - 5, 4, 3, [255, 246, 230], 0.55);
  // under-nose AO
  softEllipse(ctx, base[0], base[1] + 6, 16, 5, spec.skinShadow, 0.35);
}

function drawMouth(ctx, spec, P, Lt, pr, skinLit, skinSh) {
  const sm = P.smile, op = P.open, F = spec.lipFull;
  const cL = pr([-22 - sm * 4, 59 - sm * 7, 54]), cR = pr([22 + sm * 4, 59 - sm * 7, 54]);
  const mid = pr([0, 59 + op * 2, 64]);
  const topC = pr([0, 52 - 3 * F, 66]), pkL = pr([-7, 52.5 - 3 * F, 65]), pkR = pr([7, 52.5 - 3 * F, 65]);
  const botC = pr([0, 66 + op * 9 + 4 * F, 61]);
  const visL = Math.cos(P.yaw - 0.7), visR = Math.cos(P.yaw + 0.7);
  // upper lip
  const up = new Path2D();
  up.moveTo(cL[0], cL[1]);
  up.bezierCurveTo(lerp(cL[0], pkL[0], 0.5), pkL[1] + 2, pkL[0] - 2, pkL[1], pkL[0], pkL[1]);
  up.quadraticCurveTo(topC[0], topC[1] + 2.5, pkR[0], pkR[1]);
  up.bezierCurveTo(pkR[0] + 2, pkR[1], lerp(pkR[0], cR[0], 0.5), pkR[1] + 2, cR[0], cR[1]);
  up.bezierCurveTo(lerp(cR[0], mid[0], 0.5), mid[1] - 1 - sm * 2, lerp(mid[0], cL[0], 0.5), mid[1] - 1 - sm * 2, cL[0], cL[1]);
  up.closePath();
  const lo = new Path2D();
  const lineL = [lerp(cL[0], mid[0], 0.5), mid[1] + op * 3 - sm * 1.5], lineR = [lerp(mid[0], cR[0], 0.5), mid[1] + op * 3 - sm * 1.5];
  lo.moveTo(cL[0], cL[1]);
  lo.bezierCurveTo(lineL[0], lineL[1], lineR[0], lineR[1], cR[0], cR[1]);
  lo.bezierCurveTo(lerp(cR[0], botC[0], 0.4), botC[1] - 1, lerp(botC[0], cL[0], 0.6), botC[1] - 1, cL[0], cL[1]);
  lo.closePath();
  // mouth interior when open
  if (op > 0.04) {
    const inn = new Path2D();
    inn.moveTo(cL[0] + 2, cL[1]);
    inn.bezierCurveTo(lerp(cL[0], mid[0], 0.5), mid[1] - 1 - sm * 2, lerp(mid[0], cR[0], 0.5), mid[1] - 1 - sm * 2, cR[0] - 2, cR[1]);
    inn.bezierCurveTo(lineR[0], lineR[1] + op * 6, lineL[0], lineL[1] + op * 6, cL[0] + 2, cL[1]);
    ctx.fillStyle = rgba([50, 20, 22]); ctx.fill(inn);
    ctx.save(); ctx.clip(inn); ctx.fillStyle = rgba([236, 228, 214], 0.9); ctx.fillRect(cL[0], mid[1] - 4 - sm * 2, cR[0] - cL[0], 4 + op * 2); ctx.restore();
  }
  const lipC = lit(spec.lip, Lt.key.color, Lt.key.k, Lt.fill.color, Lt.fill.k);
  ctx.fillStyle = rgba(mix(lipC, spec.lipDark, 0.35)); ctx.fill(up);
  ctx.fillStyle = rgba(lipC); ctx.fill(lo);
  // lower lip highlight & shadow below
  softEllipse(ctx, botC[0] + Lt.key.dir[0] * 4, lerp(mid[1], botC[1], 0.45), 9, 3, [255, 236, 226], 0.4);
  softEllipse(ctx, botC[0], botC[1] + 5, 18, 5, spec.skinShadow, 0.35);
  // mouth line (darkest)
  ctx.strokeStyle = rgba(mix(spec.lipDark, [20, 8, 8], 0.5), 0.9); ctx.lineWidth = 2; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cL[0] - 1, cL[1] + 0.5); ctx.bezierCurveTo(lerp(cL[0], mid[0], 0.5), mid[1] - 1 - sm * 2, lerp(mid[0], cR[0], 0.5), mid[1] - 1 - sm * 2, cR[0] + 1, cR[1] + 0.5); ctx.stroke();
  // corner dimples / smile creases
  ctx.strokeStyle = rgba(skinSh, 0.35 + sm * 0.35); ctx.lineWidth = 1.6;
  if (visL > 0.1) { ctx.beginPath(); ctx.moveTo(cL[0] - 2, cL[1] - 4); ctx.quadraticCurveTo(cL[0] - 5 - sm * 3, cL[1], cL[0] - 2, cL[1] + 5); ctx.stroke(); }
  if (visR > 0.1) { ctx.beginPath(); ctx.moveTo(cR[0] + 2, cR[1] - 4); ctx.quadraticCurveTo(cR[0] + 5 + sm * 3, cR[1], cR[0] + 2, cR[1] + 5); ctx.stroke(); }
  // philtrum
  ctx.strokeStyle = rgba(skinSh, 0.25); ctx.lineWidth = 1.2;
  const ph = pr([0, 45, 70]); ctx.beginPath(); ctx.moveTo(ph[0] - 4, ph[1] - 4); ctx.lineTo(pkL[0] + 1, pkL[1] - 1); ctx.moveTo(ph[0] + 4, ph[1] - 4); ctx.lineTo(pkR[0] - 1, pkR[1] - 1); ctx.stroke();
  // nasolabial folds (deepen with smile/age)
  ctx.strokeStyle = rgba(skinSh, 0.18 + sm * 0.3 + spec.age * 0.2); ctx.lineWidth = 2;
  for (const sd of [-1, 1]) {
    if (Math.cos(P.yaw + sd * 0.9) < 0.1) continue;
    const a = pr([sd * 20, 36, 60]), b = pr([sd * (29 + sm * 5), 62 - sm * 4, 50]);
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(a[0] + sd * (10 + sm * 4), lerp(a[1], b[1], 0.4), b[0], b[1]); ctx.stroke();
  }
}

function ageLines(ctx, spec, P, pr, skinSh) {
  ctx.save(); ctx.lineCap = 'round';
  const sm = clamp(P.smile + P.squint * 0.6);
  // forehead lines
  ctx.strokeStyle = rgba(skinSh, 0.18 + P.browIn * 0.1 + (P.browL + P.browR) * 0.06); ctx.lineWidth = 1.4;
  for (let i = 0; i < 3; i++) { const a = pr([-34, -50 - i * 9, 62]), b = pr([0, -53 - i * 9, 66]), c = pr([34, -50 - i * 9, 62]); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(b[0], b[1] - 2, c[0], c[1]); ctx.stroke(); }
  // crow's feet
  for (const sd of [-1, 1]) {
    if (Math.cos(P.yaw + sd * 0.7) < 0.15) continue;
    const o = pr([sd * 50, 2, 38]);
    ctx.strokeStyle = rgba(skinSh, 0.2 + sm * 0.4); ctx.lineWidth = 1.1;
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(o[0], o[1] + i * 5); ctx.quadraticCurveTo(o[0] + sd * 6, o[1] + i * 6 - 1, o[0] + sd * (10 + sm * 3), o[1] + i * 8 - 2); ctx.stroke(); }
    // cheek rise fold under eye
    const u = pr([sd * 28, 16, 50]);
    ctx.strokeStyle = rgba(skinSh, 0.15 + sm * 0.25); ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(u[0] - sd * 12, u[1] - 2); ctx.quadraticCurveTo(u[0], u[1] + 4, u[0] + sd * 12, u[1] - 4); ctx.stroke();
  }
  // marionette / jowl hints
  ctx.strokeStyle = rgba(skinSh, 0.18); ctx.lineWidth = 1.4;
  for (const sd of [-1, 1]) { if (Math.cos(P.yaw + sd * 0.9) < 0.1) continue; const a = pr([sd * 28, 66, 50]), b = pr([sd * 30, 82, 42]); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(a[0] + sd * 2, lerp(a[1], b[1], 0.5), b[0], b[1]); ctx.stroke(); }
  // age spots
  const r = mulberry32(4);
  for (let i = 0; i < 9; i++) { const p = pr([(r() - 0.5) * 100, -70 + r() * 70, 58]); softEllipse(ctx, p[0], p[1], 3 + r() * 3, 2 + r() * 2, [170, 110, 80], 0.18); }
  ctx.restore();
}

function hairTech(ctx, spec, P, Lt, head, pr) {
  // hairline in 3D, projected; hair = head ∩ region above hairline
  const hl = [];
  const pts3 = [[-72, 14, -14], [-68, -4, -4], [-66, -24, 4], [-62, -36, 10], [-56, -48, 34], [-40, -60, 50], [-20, -68, 58], [0, -70, 62], [20, -68, 58], [40, -60, 50], [56, -48, 34], [62, -36, 10], [66, -24, 4], [68, -4, -4], [72, 14, -14]];
  for (const p of pts3) { const q = pr(p); hl.push([q[0], q[1]]); }
  const region = new Path2D();
  region.moveTo(hl[0][0], hl[0][1]);
  for (let i = 1; i < hl.length; i++) region.lineTo(hl[i][0], hl[i][1]);
  region.lineTo(hl[hl.length - 1][0] + 60, hl[hl.length - 1][1] + 40); region.lineTo(hl[hl.length - 1][0] + 60, -260); region.lineTo(hl[0][0] - 60, -260); region.lineTo(hl[0][0] - 60, hl[0][1] + 40); region.closePath();
  // slightly bigger head outline for hair volume
  const vol = shift(head, 0, -2, 1.018, 1.012);
  ctx.save(); ctx.clip(region);
  const hc = [22, 16, 15];
  ctx.fillStyle = rgba(hc); ctx.fill(vol);
  ctx.clip(vol);
  // fade at sides (skin shows through)
  const kd = Lt.key.dir;
  for (const sd of [-1, 1]) { const s = pr([sd * 68, -10, 10]); softEllipse(ctx, s[0], s[1] + 6, 26, 34, mix(spec.skin, hc, 0.55), 0.55); }
  // coil texture
  ctx.globalAlpha = 0.5; ctx.fillStyle = pattern(ctx, TEX.fine, 0.5); ctx.globalCompositeOperation = 'overlay'; ctx.fill(vol); ctx.globalCompositeOperation = 'source-over';
  const r = mulberry32(11);
  for (let i = 0; i < 900; i++) {
    const a = r() * TAU, rr = r();
    const p = pr([Math.cos(a) * 74 * Math.sqrt(rr), -66 - Math.sin(a) * 58 * Math.sqrt(rr) + 4, 34]);
    const lightness = clamp(0.5 + ((p[0] * kd[0] + p[1] * kd[1]) / 110));
    ctx.fillStyle = rgba(mix([8, 6, 6], [110, 84, 72], lightness * 0.7), 0.45); ctx.beginPath(); ctx.arc(p[0] + (r() - 0.5) * 4, p[1] + (r() - 0.5) * 4, 0.7 + r() * 0.9, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // sheen band toward key light
  const top = pr([kd[0] * 30, -92, 30]); softEllipse(ctx, top[0], top[1], 40, 14, Lt.key.color, 0.25);
  ctx.restore();
  // hairline soft edge
  ctx.strokeStyle = rgba(hc, 0.45); ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(hl[1][0], hl[1][1]); for (let i = 2; i < hl.length - 1; i++) ctx.lineTo(hl[i][0], hl[i][1]); ctx.stroke();
  crescent(ctx, vol, Lt.rim.dir[0] * 3.5, Lt.rim.dir[1] * 3.5, rgba(Lt.rim.color, Lt.rim.a * 0.8), 1.2, [-400, -400, 800, 800]);
}

function beardTech(ctx, spec, P, Lt, pr, head) {
  // beard: lower face band along jaw, from sideburns to chin
  const outer = [], inner = [];
  const o3 = [[-70, 16, -14], [-66, 40, 0], [-56, 66, 20], [-38, 86, 38], [-16, 98, 46], [0, 100, 48], [16, 98, 46], [38, 86, 38], [56, 66, 20], [66, 40, 0], [70, 16, -14]];
  const i3 = [[66, 16, -4], [60, 40, 18], [46, 56, 38], [32, 68, 52], [18, 74, 60], [0, 76, 62], [-18, 74, 60], [-32, 68, 52], [-46, 56, 38], [-60, 40, 18], [-66, 16, -4]];
  for (const p of o3) { const q = pr(p); outer.push([q[0], q[1]]); }
  for (const p of i3) { const q = pr(p); inner.push([q[0], q[1]]); }
  const path = smoothPath(outer.concat(inner), true, 0.35);
  const bc = [30, 20, 18];
  ctx.save(); ctx.clip(head);
  ctx.save(); ctx.filter = 'blur(2.5px)'; ctx.fillStyle = rgba(bc, 0.82); ctx.fill(path); ctx.restore();
  // stubble halo above the beard line
  ctx.save(); ctx.filter = 'blur(6px)'; ctx.strokeStyle = rgba(bc, 0.25); ctx.lineWidth = 10; ctx.stroke(path); ctx.restore();
  ctx.clip(path);
  const r = mulberry32(21);
  for (let i = 0; i < 380; i++) { const x = (r() - 0.5) * 150, y = 10 + r() * 95; ctx.fillStyle = rgba(r() < 0.5 ? [8, 6, 6] : [110, 80, 64], 0.35); ctx.fillRect(x, y, 1.6, 2.6); }
  crescent(ctx, path, -Lt.key.dir[0] * 20, -Lt.key.dir[1] * 20, rgba([0, 0, 0], 0.35), 8, [-400, -400, 800, 800]);
  ctx.restore();
  ctx.save(); ctx.clip(head); crescent(ctx, head, Lt.rim.dir[0] * 3, Lt.rim.dir[1] * 3, rgba(Lt.rim.color, Lt.rim.a * 0.5), 1, [-400, -400, 800, 800]); ctx.restore();
}
function mustacheTech(ctx, spec, P, Lt, pr) {
  const sm = P.smile;
  const a = pr([-26 - sm * 3, 58 - sm * 6, 52]), b = pr([-10, 45, 66]), c = pr([0, 47, 68]), d = pr([10, 45, 66]), e = pr([26 + sm * 3, 58 - sm * 6, 52]);
  const m = new Path2D();
  m.moveTo(a[0], a[1]); m.quadraticCurveTo(b[0] - 6, b[1] - 2, c[0], c[1] - 1); m.quadraticCurveTo(d[0] + 6, d[1] - 2, e[0], e[1]);
  m.quadraticCurveTo(d[0] + 4, d[1] + 8, c[0], c[1] + 5); m.quadraticCurveTo(b[0] - 4, b[1] + 8, a[0], a[1]); m.closePath();
  ctx.fillStyle = rgba([28, 18, 16], 0.85); ctx.fill(m);
  const r = mulberry32(3); ctx.save(); ctx.clip(m);
  for (let i = 0; i < 60; i++) { ctx.fillStyle = rgba([120, 90, 70], 0.3); ctx.fillRect(lerp(a[0], e[0], r()), lerp(b[1] - 4, a[1], r()), 1.2, 2.4); }
  ctx.restore();
}

function hairMaggie(ctx, spec, P, Lt, layer, head, pr) {
  const t = P.t || 0;
  const prr = p => HEAD.rot(p, P);
  const hcLit = lit([214, 210, 206], Lt.key.color, Lt.key.k, Lt.fill.color, Lt.fill.k);
  const hcSh = mix(hcLit, [96, 94, 110], 0.45);
  if (layer === 'back') {
    // low bun at the back + back hair mass
    const bun = prr([0, -10, -96]);
    const bunVis = Math.abs(Math.sin(P.yaw)) > 0.15 || true;
    const mass = new Path2D();
    const pts = [];
    for (let i = 0; i <= 16; i++) { const a = Math.PI + i / 16 * Math.PI; const q = prr([Math.cos(a) * 80 * spec.widthK, -36 + Math.sin(a) * 92, -40]); pts.push([q[0], q[1]]); }
    pts.push([prr([76, 30, -50])[0], prr([76, 30, -50])[1]]); pts.push([prr([-76, 30, -50])[0], prr([-76, 30, -50])[1]]);
    ctx.fillStyle = rgba(hcSh); ctx.fill(smoothPath(pts, true, 0.4));
    if (bunVis) {
      const bp = new Path2D(); bp.ellipse(bun[0] + Math.sin(P.yaw) * -20, bun[1] + 10, 40, 32, 0, 0, TAU);
      ctx.fillStyle = rgba(mix(hcLit, hcSh, 0.4)); ctx.fill(bp);
      ctx.save(); ctx.clip(bp); ctx.strokeStyle = rgba(hcSh, 0.7); ctx.lineWidth = 1.2;
      for (let i = 0; i < 10; i++) { ctx.beginPath(); ctx.ellipse(bun[0] + Math.sin(P.yaw) * -20, bun[1] + 10, 40 - i * 3.5, 32 - i * 3, 0.3, 0.4 + i * 0.3, 3.4 + i * 0.3); ctx.stroke(); }
      ctx.restore();
      crescent(ctx, bp, Lt.rim.dir[0] * 3, Lt.rim.dir[1] * 3, rgba(Lt.rim.color, Lt.rim.a), 1, [-400, -400, 800, 800]);
    }
    return;
  }
  // front: soft set hairstyle — volume on top, waves swept back, covering the top of the ears
  const hl3 = [[-80, 26, -26], [-76, 4, 0], [-70, -24, 22], [-58, -50, 40], [-36, -66, 54], [-10, -72, 60], [14, -70, 60], [38, -64, 52], [58, -48, 40], [70, -24, 22], [76, 4, 0], [80, 26, -26]];
  const hl = hl3.map(p => { const q = prr(p); return [q[0], q[1]]; });
  const outerPts = [];
  for (let i = 0; i <= 24; i++) {
    const a = Math.PI * (1 + i / 24);
    const wave = 1 + 0.035 * Math.sin(i * 1.9) ;
    const up = Math.sin(Math.PI * i / 24);
    const q = prr([Math.cos(a) * (86 + up * 4) * spec.widthK * wave, -34 + Math.sin(a) * (96 + up * 12) * wave, -6]);
    outerPts.push([q[0], q[1]]);
  }
  const shape = smoothPath(hl.concat(outerPts.reverse()), true, 0.4);
  ctx.fillStyle = rgba(hcLit); ctx.fill(shape);
  ctx.save(); ctx.clip(shape);
  crescent(ctx, shape, -Lt.key.dir[0] * 26, -Lt.key.dir[1] * 22, rgba(hcSh, 0.8), 12, [-400, -400, 800, 800]);
  // wave bands: alternating light/shadow ridges sweeping back
  const r = mulberry32(8);
  for (let w = 0; w < 5; w++) {
    const yy = -70 - w * 10;
    const p0 = prr([-70, yy + 30, 30]), p1 = prr([0, yy - 6, 64]), p2 = prr([70, yy + 30, 30]);
    ctx.save(); ctx.filter = 'blur(4px)';
    ctx.strokeStyle = rgba(w % 2 ? hcSh : [255, 252, 246], w % 2 ? 0.35 : 0.4); ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.quadraticCurveTo(p1[0], p1[1], p2[0], p2[1]); ctx.stroke(); ctx.restore();
  }
  // strand lines following the flow
  for (let i = 0; i < 90; i++) {
    const u = r();
    const a0 = hl[Math.min(hl.length - 1, Math.floor(u * (hl.length - 1)))];
    const back = prr([(u - 0.5) * 120, -116 + Math.abs(u - 0.5) * 60, -30]);
    const sway = Math.sin(t * 1.3 + i) * 0.5;
    ctx.strokeStyle = rgba(r() < 0.55 ? mix(hcLit, [255, 255, 255], 0.5) : hcSh, 0.25 + r() * 0.35); ctx.lineWidth = 0.7 + r() * 1.2;
    ctx.beginPath(); ctx.moveTo(a0[0], a0[1]); ctx.bezierCurveTo(lerp(a0[0], back[0], 0.3) + (r() - 0.5) * 12, lerp(a0[1], back[1], 0.5) - 14, lerp(a0[0], back[0], 0.7) + sway, back[1] + 6, back[0], back[1]); ctx.stroke();
  }
  const sh = prr([Lt.key.dir[0] * 34, -90, 46]); softEllipse(ctx, sh[0], sh[1], 46, 14, [255, 250, 240], 0.32);
  ctx.restore();
  crescent(ctx, shape, Lt.rim.dir[0] * 4, Lt.rim.dir[1] * 4, rgba(Lt.rim.color, Lt.rim.a), 1.4, [-400, -400, 800, 800]);
  // soft hairline edge (fine baby hairs over forehead)
  ctx.strokeStyle = rgba(hcLit, 0.5); ctx.lineWidth = 0.8;
  for (let i = 2; i < hl.length - 2; i++) { const p = hl[i]; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(p[0] + k * 3 - 6, p[1] - 2); ctx.quadraticCurveTo(p[0] + k * 3 - 4, p[1] + 3, p[0] + k * 3 - 1, p[1] + 4); ctx.stroke(); } }
  // flyaways with secondary motion (backlit)
  ctx.strokeStyle = rgba(Lt.rim.color, 0.6); ctx.lineWidth = 0.7;
  for (let i = 0; i < 11; i++) {
    const p0 = prr([-80 + i * 16, -104 + Math.abs(i - 5) * 6, 4]);
    const sw = Math.sin(t * 2.1 + i * 1.3) * 4 + Math.sin(t * 3.7 + i) * 1.5;
    ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.bezierCurveTo(p0[0] + sw, p0[1] - 10, p0[0] + 8 + sw * 1.5, p0[1] - 16, p0[0] + 12 + sw * 2, p0[1] - 12); ctx.stroke();
  }
}

// ---------------------------------------------------------------------------
// HAND. Back-of-hand / side views. o: {x,y,ang,s, side(+1 right hand), curl:[t,i,m,r,p] (0..1), spread, skin, Lt, view:'back'|'palm'}
// Local: wrist at (0,0), fingers pointing +x.
// ---------------------------------------------------------------------------
function drawHand(ctx, o) {
  const Lt = o.Lt, sd = o.side || 1;
  const skin = lit(o.skin, Lt.key.color, Lt.key.k, Lt.fill.color, Lt.fill.k);
  const sh = mix(skin, o.skinShadow || mix(o.skin, [40, 20, 20], 0.5), 0.55);
  const curl = o.curl || [0.2, 0.2, 0.25, 0.3, 0.35];
  ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.ang || 0); ctx.scale(o.s || 1, (o.s || 1) * sd);
  // palm
  const palm = new Path2D();
  palm.moveTo(-6, -20); palm.bezierCurveTo(14, -26, 50, -26, 62, -22); palm.bezierCurveTo(70, -8, 70, 14, 64, 24);
  palm.bezierCurveTo(48, 28, 20, 28, 4, 22); palm.bezierCurveTo(-8, 14, -10, -8, -6, -20); palm.closePath();
  // fingers (behind palm order: pinky first)
  const fingers = [
    { base: [60, 20], len: [17, 12, 10], w: 9.5, c: curl[4], a: 0.22 },
    { base: [64, 8], len: [21, 15, 11], w: 10.5, c: curl[3], a: 0.08 },
    { base: [66, -5], len: [24, 16, 12], w: 11, c: curl[2], a: -0.02 },
    { base: [64, -17], len: [22, 15, 11], w: 10.5, c: curl[1], a: -0.12 },
  ];
  const drawFinger = (f, idx) => {
    let x = f.base[0], y = f.base[1], a = f.a + (o.spread || 0) * (idx - 1.5) * -0.12;
    const segs = [];
    for (let i = 0; i < 3; i++) {
      const bend = f.c * [1.0, 1.25, 0.9][i];
      a += bend;
      const nx = x + Math.cos(a) * f.len[i], ny = y + Math.sin(a) * f.len[i];
      segs.push([[x, y], [nx, ny], f.w * (1 - i * 0.1)]);
      x = nx; y = ny;
    }
    for (let i = 0; i < 3; i++) {
      const [p0, p1, w] = segs[i];
      ctx.lineCap = 'round'; ctx.strokeStyle = rgba(mix(skin, sh, 0.15 + i * 0.08)); ctx.lineWidth = w;
      ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke();
      // knuckle crease
      ctx.strokeStyle = rgba(sh, 0.5); ctx.lineWidth = 1;
      const dx = p1[0] - p0[0], dy = p1[1] - p0[1], L = Math.hypot(dx, dy) || 1;
      ctx.beginPath(); ctx.moveTo(p0[0] - dy / L * w * 0.3, p0[1] + dx / L * w * 0.3); ctx.lineTo(p0[0] + dy / L * w * 0.3, p0[1] - dx / L * w * 0.3); ctx.stroke();
    }
    // nail
    const [q0, q1, w] = segs[2];
    if (o.view !== 'palm') {
      const ang = Math.atan2(q1[1] - q0[1], q1[0] - q0[0]);
      ctx.save(); ctx.translate(lerp(q0[0], q1[0], 0.62), lerp(q0[1], q1[1], 0.62)); ctx.rotate(ang);
      ctx.fillStyle = rgba(mix(skin, [255, 220, 210], 0.35), 0.9); ctx.beginPath(); ctx.ellipse(0, 0, w * 0.42, w * 0.3, 0, 0, TAU); ctx.fill();
      ctx.restore();
    }
    // top-edge light
    ctx.strokeStyle = rgba(Lt.rim.color, Lt.rim.a * 0.5); ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(segs[0][0][0], segs[0][0][1] - f.w * 0.42); for (const sg of segs) ctx.lineTo(sg[1][0], sg[1][1] - sg[2] * 0.42); ctx.stroke();
  };
  fingers.forEach((f, i) => drawFinger(f, i));
  // palm on top
  ctx.fillStyle = rgba(skin); ctx.fill(palm);
  ctx.save(); ctx.clip(palm);
  ctx.fillStyle = lgrad(ctx, 0, -26, 0, 28, [[0, [255, 255, 255], 0.12], [0.5, skin, 0], [1, sh, 0.6]]); ctx.fill(palm);
  // tendons / knuckles
  ctx.strokeStyle = rgba(sh, 0.3); ctx.lineWidth = 1.4;
  for (const yy of [-15, -4, 7, 18]) { ctx.beginPath(); ctx.moveTo(10, yy * 0.5); ctx.quadraticCurveTo(36, yy * 0.8, 60, yy); ctx.stroke(); }
  for (const yy of [-17, -5, 8, 20]) softEllipse(ctx, 61, yy, 6, 4, [255, 230, 210], 0.25);
  ctx.restore();
  crescent(ctx, palm, 0, -3, rgba(Lt.rim.color, Lt.rim.a * 0.7), 1, [-200, -200, 400, 400]);
  // thumb (from palm side bottom)
  const tc = curl[0];
  let tx = 14, ty = 20, ta = 0.9 - tc * 0.9;
  const tsegs = [[26, 13], [18, 11.5], [14, 10.5]];
  for (let i = 0; i < 3; i++) {
    const nx = tx + Math.cos(ta) * tsegs[i][0], ny = ty + Math.sin(ta) * tsegs[i][0];
    ctx.lineCap = 'round'; ctx.strokeStyle = rgba(i === 0 ? mix(skin, sh, 0.2) : skin); ctx.lineWidth = tsegs[i][1];
    ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(nx, ny); ctx.stroke();
    tx = nx; ty = ny; ta -= (0.35 + tc * 0.5) * (i === 0 ? 1 : 0.7);
  }
  ctx.restore();
}

// tapered, shaded neck under a head drawn at (hx,hy) with scale S
function drawNeck(ctx, hx, hy, S, spec, Lt, o = {}) {
  const top = hy + (o.top || 58) * S, bot = hy + (o.len || 190) * S;
  const w0 = (o.w0 || 44) * S, w1 = (o.w1 || 70) * S, dx = (o.dx || 0) * S;
  const p = new Path2D();
  p.moveTo(hx - w0 + dx * 0.2, top); p.bezierCurveTo(hx - w0 * 1.02, lerp(top, bot, 0.5), hx - w1 * 0.9 + dx, lerp(top, bot, 0.75), hx - w1 * 1.6 + dx, bot);
  p.lineTo(hx + w1 * 1.6 + dx, bot); p.bezierCurveTo(hx + w1 * 0.9 + dx, lerp(top, bot, 0.75), hx + w0 * 1.02, lerp(top, bot, 0.5), hx + w0 + dx * 0.2, top); p.closePath();
  const skin = lit(spec.skin, Lt.key.color, Lt.key.k * 0.75, Lt.fill.color, Lt.fill.k);
  ctx.fillStyle = rgba(skin); ctx.fill(p);
  ctx.save(); ctx.clip(p);
  ctx.fillStyle = vgrad(ctx, top, top + (bot - top) * 0.45, [[0, spec.skinShadow, 0.85], [1, spec.skinShadow, 0]]); ctx.fill(p);
  crescent(ctx, p, -Lt.key.dir[0] * 22 * S, 0, rgba(spec.skinShadow, 0.55), 10 * S, [-3000, -3000, 6000, 6000]);
  ctx.strokeStyle = rgba(spec.skinShadow, 0.3); ctx.lineWidth = 3 * S;
  for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(hx + sd * w0 * 0.7, top + 20 * S); ctx.quadraticCurveTo(hx + sd * w0 * 0.3, lerp(top, bot, 0.6), hx + sd * 8 * S + dx * 0.5, bot - 10 * S); ctx.stroke(); }
  softEllipse(ctx, hx + dx * 0.7, bot - 14 * S, 14 * S, 8 * S, spec.skinShadow, 0.4);
  if (spec.age) { ctx.strokeStyle = rgba(spec.skinShadow, 0.25); ctx.lineWidth = 1.5 * S; for (let i = 0; i < 2; i++) { ctx.beginPath(); ctx.moveTo(hx - w0 * 0.8, top + (40 + i * 22) * S); ctx.quadraticCurveTo(hx, top + (48 + i * 22) * S, hx + w0 * 0.8, top + (40 + i * 22) * S); ctx.stroke(); } }
  ctx.restore();
  crescent(ctx, p, Lt.rim.dir[0] * 3 * S, Lt.rim.dir[1] * 2 * S, rgba(Lt.rim.color, Lt.rim.a * 0.6), 1.5, [-3000, -3000, 6000, 6000]);
}
