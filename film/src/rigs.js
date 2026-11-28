// ---------------------------------------------------------------------------
// Full-body side-view rigs: stair gait, leg IK, assist robot, tech (walking/climbing)
// ---------------------------------------------------------------------------
'use strict';

function ik2(hip, foot, L1, L2, dir = 1) {
  let dx = foot[0] - hip[0], dy = foot[1] - hip[1];
  let d = Math.hypot(dx, dy); const maxD = (L1 + L2) * 0.999;
  if (d > maxD) { dx *= maxD / d; dy *= maxD / d; d = maxD; foot = [hip[0] + dx, hip[1] + dy]; }
  const a = Math.atan2(dy, dx);
  const cosK = clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1);
  const k = Math.acos(cosK);
  const ka = a - dir * k;
  const knee = [hip[0] + Math.cos(ka) * L1, hip[1] + Math.sin(ka) * L1];
  return { knee, foot };
}

// foot targets along the Tavernier stairs
function stairFootPts() {
  const G = TAV.GROUND, F = TAV.FLOOR, pts = [];
  for (let x = 250; x < 420; x += 34) pts.push([x, G]);
  for (let i = 1; i <= 9; i++) pts.push([430 + (i - 0.45) * 190 / 9, G - i * (G - 490) / 9]);
  pts.push([642, 490]); pts.push([676, 490]);
  for (let i = 1; i <= 9; i++) pts.push([700 + (i - 0.45) * 170 / 9, 490 - i * (490 - F) / 9]);
  for (let x = 900; x < 1300; x += 34) pts.push([x, F]);
  return pts;
}
// gait state at continuous step progress s; returns feet, hip, phase
function stairGait(pts, s, o = {}) {
  const N = pts.length - 1;
  const n = Math.floor(s), p = s - n;
  const P = i => pts[clamp(i, 0, N)];
  const stance = P(n), from = P(n - 1), to = P(n + 1);
  const pe = o.shape ? o.shape(p) : E.inOut(p);
  const clear = o.clear || 10;
  const rise = Math.max(0, from[1] - to[1]);
  const swing = [lerp(from[0], to[0], pe), lerp(from[1], to[1], E.out(Math.min(1, pe * 1.15))) - (clear + rise * 0.25) * Math.sin(Math.PI * clamp(pe))];
  const swingIsL = n % 2 === 0;
  const footL = swingIsL ? swing : stance, footR = swingIsL ? stance : swing;
  // hip rides over the stance foot, rising as weight transfers to the upper tread
  const lowY = Math.max(stance[1], to[1]), hiY = Math.min(stance[1], to[1]);
  const push = E.inOut(clamp((pe - 0.25) / 0.75));
  const hipX = lerp(lerp(from[0], stance[0], 0.5), lerp(stance[0], to[0], 0.5), pe) + (o.hipFwd || 0);
  const hipY = lerp(stance[1], lerp(stance[1], to[1], 0.85), push) - (o.legLen || 80) * 0.93;
  return { footL, footR, hip: [hipX, hipY], phase: p, pe, n, swingIsL, contact: p < 0.12 ? 1 - p / 0.12 : 0 };
}

// ================= ASSIST ROBOT (side view, facing right) =================
// st: {hip, footL, footR, lean, headTilt, headTurn, load:{ang, dy}, armLift, L (lighting), t}
function drawRobot(ctx, st) {
  const L = st.L, s = st.s || 1;
  const shell = lit([232, 230, 224], L.key, L.keyK, L.amb, L.ambK), shellD = lit([170, 172, 176], L.key, L.keyK * 0.5, L.amb, L.ambK);
  const joint = lit([58, 60, 68], L.key, L.keyK * 0.6, L.amb, L.ambK), jointD = [28, 30, 36];
  const teal = lit([30, 130, 140], L.key, L.keyK, L.amb, L.ambK);
  const bb = [-3000, -3000, 6000, 6000];
  const hip = st.hip, lean = st.lean || 0;
  const T1 = 46 * s, T2 = 44 * s;
  const seg2 = (a, b, w0, w1, col, dark, rimOn) => {
    const p = brush(null, [a, [lerp(a[0], b[0], 0.5), lerp(a[1], b[1], 0.5)], b], w0, w1, null);
    ctx.fillStyle = rgba(col); ctx.fill(p);
    crescent(ctx, p, -L.dir[0] * w0 * 0.35, -L.dir[1] * w0 * 0.35, rgba(dark, 0.55), w0 * 0.12, bb);
    if (rimOn) crescent(ctx, p, L.dir[0] * 2, L.dir[1] * 2, rgba(L.rim, 0.8), 0.6, bb);
    return p;
  };
  const leg = (foot, far) => {
    const k = ik2(hip, foot, T1, T2, -1).knee;
    const sh = far ? mix(shell, [60, 60, 80], 0.35) : shell, jo = far ? jointD : joint;
    seg2(hip, k, 24 * s, 20 * s, jo, jointD, false);
    seg2(k, foot, 19 * s, 15 * s, jo, jointD, false);
    // shells (thigh + shin covers)
    seg2([lerp(hip[0], k[0], 0.15), lerp(hip[1], k[1], 0.15)], [lerp(hip[0], k[0], 0.85), lerp(hip[1], k[1], 0.85)], 26 * s, 21 * s, sh, shellD, !far);
    seg2([lerp(k[0], foot[0], 0.12), lerp(k[1], foot[1], 0.12)], [lerp(k[0], foot[0], 0.78), lerp(k[1], foot[1], 0.78)], 21 * s, 16 * s, sh, shellD, !far);
    ctx.fillStyle = rgba(jo); ctx.beginPath(); ctx.arc(k[0], k[1], 9 * s, 0, TAU); ctx.fill();
    ctx.fillStyle = rgba(teal); ctx.beginPath(); ctx.arc(k[0], k[1], 3.5 * s, 0, TAU); ctx.fill();
    // foot (rubber sole)
    ctx.fillStyle = rgba(far ? jointD : joint); ctx.beginPath(); ctx.roundRect(foot[0] - 10 * s, foot[1] - 9 * s, 34 * s, 10 * s, 4 * s); ctx.fill();
    ctx.fillStyle = rgba([20, 20, 24]); ctx.fillRect(foot[0] - 10 * s, foot[1] - 2 * s, 34 * s, 3 * s);
    return k;
  };
  // far side first
  const neck = [hip[0] + Math.sin(lean) * 64 * s, hip[1] - Math.cos(lean) * 64 * s];
  const shoulder = [lerp(hip[0], neck[0], 0.86), lerp(hip[1], neck[1], 0.86)];
  const armChain = (far) => {
    const hand = st.hands[far ? 1 : 0];
    const el = ik2(shoulder, hand, 34 * s, 32 * s, 1).knee;
    const jc = far ? jointD : joint, sc = far ? mix(shell, [60, 60, 80], 0.35) : shell;
    seg2(shoulder, el, 18 * s, 15 * s, jc, jointD, false);
    seg2([lerp(shoulder[0], el[0], 0.12), lerp(shoulder[1], el[1], 0.12)], [lerp(shoulder[0], el[0], 0.82), lerp(shoulder[1], el[1], 0.82)], 21 * s, 17 * s, sc, shellD, !far);
    seg2(el, hand, 16 * s, 13 * s, sc, shellD, !far);
    ctx.fillStyle = rgba(jc); ctx.beginPath(); ctx.arc(el[0], el[1], 7 * s, 0, TAU); ctx.fill();
    ctx.fillStyle = rgba(far ? jointD : [40, 42, 48]); ctx.beginPath(); ctx.ellipse(hand[0], hand[1], 9 * s, 7 * s, 0.3, 0, TAU); ctx.fill();
  };
  leg(st.footR, true);
  armChain(true);
  // load (folded bed in blanket) held in front
  if (st.load) {
    const ld = st.load;
    ctx.save(); ctx.translate(ld.x, ld.y); ctx.rotate(ld.ang);
    const bx = new Path2D(); bx.roundRect(-20 * s, -50 * s, 118 * s, 66 * s, 10 * s);
    const blanket = lit([44, 72, 130], L.key, L.keyK, L.amb, L.ambK);
    ctx.fillStyle = rgba(blanket); ctx.fill(bx);
    ctx.save(); ctx.clip(bx);
    // quilted stitching
    ctx.strokeStyle = rgba(mix(blanket, [10, 20, 40], 0.4), 0.7); ctx.lineWidth = 1.2 * s;
    for (let i = -60; i < 140; i += 12) { ctx.beginPath(); ctx.moveTo(i * s, -60 * s); ctx.lineTo((i + 40) * s, 20 * s); ctx.stroke(); }
    crescent(ctx, bx, -L.dir[0] * 20 * s, -L.dir[1] * 16 * s, rgba([10, 16, 36], 0.5), 6 * s, bb);
    ctx.restore();
    crescent(ctx, bx, L.dir[0] * 3, L.dir[1] * 3, rgba(L.rim, 0.75), 0.8, bb);
    // bed rail ends + caster peeking out
    ctx.fillStyle = rgba(lit([190, 194, 200], L.key, L.keyK, L.amb, L.ambK)); ctx.fillRect(96 * s, -44 * s, 10 * s, 40 * s);
    ctx.fillStyle = rgba([30, 30, 34]); ctx.beginPath(); ctx.arc(100 * s, 10 * s, 6 * s, 0, TAU); ctx.fill();
    // orange straps
    ctx.fillStyle = rgba(lit([236, 140, 50], L.key, L.keyK, L.amb, L.ambK)); ctx.fillRect(10 * s, -52 * s, 9 * s, 70 * s); ctx.fillRect(66 * s, -52 * s, 9 * s, 70 * s);
    ctx.restore();
  }
  // torso
  ctx.save(); ctx.translate(hip[0], hip[1]); ctx.rotate(lean);
  const pelvis = new Path2D(); pelvis.roundRect(-20 * s, -18 * s, 40 * s, 30 * s, 10 * s);
  ctx.fillStyle = rgba(joint); ctx.fill(pelvis);
  const chest = new Path2D();
  chest.moveTo(-22 * s, -20 * s); chest.bezierCurveTo(-28 * s, -44 * s, -26 * s, -70 * s, -12 * s, -74 * s); chest.lineTo(10 * s, -74 * s);
  chest.bezierCurveTo(26 * s, -70 * s, 28 * s, -46 * s, 22 * s, -22 * s); chest.closePath();
  ctx.fillStyle = rgba(shell); ctx.fill(chest);
  crescent(ctx, chest, -L.dir[0] * 14 * s, -L.dir[1] * 10 * s, rgba(shellD, 0.85), 5 * s, bb);
  crescent(ctx, chest, L.dir[0] * 2.5, L.dir[1] * 2.5, rgba(L.rim, 0.9), 0.8, bb);
  // abdomen flex cover (fabric) with folds that compress on lean
  ctx.fillStyle = rgba(joint); ctx.fillRect(-18 * s, -26 * s, 36 * s, 10 * s);
  ctx.strokeStyle = rgba([90, 92, 100], 0.6); ctx.lineWidth = 1.2 * s; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-17 * s, (-24 + i * 3.2) * s); ctx.quadraticCurveTo(0, (-22 + i * 3.2 + lean * 10) * s, 17 * s, (-24 + i * 3.2) * s); ctx.stroke(); }
  // battery backpack + teal stripe + decal
  ctx.fillStyle = rgba(shellD); ctx.beginPath(); ctx.roundRect(-34 * s, -66 * s, 14 * s, 38 * s, 5 * s); ctx.fill();
  ctx.fillStyle = rgba(teal); ctx.fillRect(-23 * s, -50 * s, 46 * s, 5 * s);
  ctx.fillStyle = rgba([40, 60, 70], 0.8); ctx.font = `600 ${6 * s}px InterL`; ctx.fillText('R-2', -4 * s, -58 * s);
  // status light
  ctx.fillStyle = rgba([90, 230, 255]); ctx.beginPath(); ctx.arc(14 * s, -62 * s, 2 * s, 0, TAU); ctx.fill();
  // neck + head
  ctx.fillStyle = rgba(joint); ctx.fillRect(-6 * s, -84 * s, 12 * s, 12 * s);
  ctx.translate(0, -94 * s); ctx.rotate(st.headTilt || 0);
  const head = new Path2D(); head.ellipse(2 * s, -6 * s, 17 * s, 19 * s, 0, 0, TAU);
  ctx.fillStyle = rgba(shell); ctx.fill(head);
  crescent(ctx, head, -L.dir[0] * 8 * s, -L.dir[1] * 8 * s, rgba(shellD, 0.85), 3 * s, bb);
  crescent(ctx, head, L.dir[0] * 2, L.dir[1] * 2, rgba(L.rim, 0.9), 0.6, bb);
  // visor (faces direction of headTurn: +1 right, -1 left/toward camera)
  const hv = st.headTurn == null ? 1 : st.headTurn;
  const vx = 6 * s * hv;
  ctx.fillStyle = rgba([24, 26, 34]); ctx.beginPath(); ctx.ellipse(vx + 2 * s, -6 * s, 12 * s * (0.55 + 0.45 * Math.abs(hv)), 9 * s, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = rgba([255, 255, 255], 0.25); ctx.beginPath(); ctx.ellipse(vx, -10 * s, 7 * s, 2.5 * s, -0.2, 0, TAU); ctx.fill();
  // eye lights (soft, can "smile" by curving)
  const eyeC = [110, 235, 255];
  const blink = st.eyeBlink || 0;
  for (const e of (Math.abs(hv) > 0.6 ? [0] : [-1, 1])) {
    const ex = vx + 2 * s + e * 5 * s + hv * 3 * s, ey = -6 * s;
    ctx.strokeStyle = rgba(eyeC, 0.95); ctx.lineWidth = 2.2 * s; ctx.lineCap = 'round';
    ctx.beginPath();
    if (st.eyeSmile) ctx.arc(ex, ey + 2 * s, 3 * s, Math.PI * 1.15, Math.PI * 1.85); else { ctx.moveTo(ex - 2.5 * s, ey); ctx.lineTo(ex + 2.5 * s, ey); }
    if (blink < 0.5) ctx.stroke();
    glow(ctx, ex, ey, 10 * s, eyeC, 0.5, 'lighter');
  }
  ctx.restore();
  // near leg + arm
  leg(st.footL, false);
  armChain(false);
}

// ================= TECH (full body, side-ish view, facing right, can look back) =================
// st: {hip, footL, footR, lean, look (head yaw), pose (face), handNear, handFar, case: bool, L, t, s}
function drawTechBody(ctx, st) {
  const L = st.L, s = st.s || 1;
  const bb = [-3000, -3000, 6000, 6000];
  const skin = lit(SPEC_TECH.skin, L.key, L.keyK * 0.72, L.amb, L.ambK), skinD = mix(skin, SPEC_TECH.skinShadow, 0.6);
  const shirt = lit(TECH_SHIRT, L.key, L.keyK, L.amb, L.ambK), shirtD = mix(shirt, [10, 16, 26], 0.45);
  const pants = lit([84, 86, 80], L.key, L.keyK, L.amb, L.ambK), pantsD = mix(pants, [20, 20, 30], 0.5);
  const shoe = lit([46, 42, 40], L.key, L.keyK, L.amb, L.ambK);
  const hip = st.hip, lean = st.lean || 0;
  const T1 = 42 * s, T2 = 41 * s;
  const limb = (a, b, w0, w1, col, dark, rim = true) => {
    const p = brush(null, [a, [lerp(a[0], b[0], 0.5), lerp(a[1], b[1], 0.5)], b], w0, w1, null);
    ctx.fillStyle = rgba(col); ctx.fill(p);
    crescent(ctx, p, -L.dir[0] * w0 * 0.4, -L.dir[1] * w0 * 0.4, rgba(dark, 0.6), w0 * 0.15, bb);
    if (rim) crescent(ctx, p, L.dir[0] * 1.8, L.dir[1] * 1.8, rgba(L.rim, 0.75), 0.5, bb);
    return p;
  };
  const leg = (foot, far) => {
    const k = ik2(hip, foot, T1, T2, -1).knee;
    const pc = far ? mix(pants, [30, 30, 50], 0.35) : pants;
    limb(hip, k, 21 * s, 17 * s, pc, pantsD, !far);
    limb(k, [foot[0] - 2 * s, foot[1] - 6 * s], 17 * s, 14 * s, pc, pantsD, !far);
    // knee fold
    ctx.strokeStyle = rgba(pantsD, 0.6); ctx.lineWidth = 1.4 * s; ctx.beginPath(); ctx.moveTo(k[0] - 6 * s, k[1] - 2 * s); ctx.quadraticCurveTo(k[0], k[1] + 3 * s, k[0] + 6 * s, k[1]); ctx.stroke();
    ctx.fillStyle = rgba(far ? mix(shoe, [0, 0, 0], 0.3) : shoe); ctx.beginPath(); ctx.roundRect(foot[0] - 9 * s, foot[1] - 9 * s, 30 * s, 10 * s, [5 * s, 8 * s, 2 * s, 2 * s]); ctx.fill();
    ctx.fillStyle = rgba([230, 226, 220]); ctx.fillRect(foot[0] - 9 * s, foot[1] - 1.6 * s, 30 * s, 2.2 * s);
  };
  const neck = [hip[0] + Math.sin(lean) * 60 * s, hip[1] - Math.cos(lean) * 60 * s];
  const shoulder = [lerp(hip[0], neck[0], 0.88), lerp(hip[1], neck[1], 0.88)];
  const arm = (hand, far, carry) => {
    const el = ik2(shoulder, hand, 30 * s, 29 * s, 1).knee;
    const sc = far ? mix(shirt, [20, 30, 50], 0.35) : shirt;
    const sl = [lerp(shoulder[0], el[0], 0.55), lerp(shoulder[1], el[1], 0.55)];
    limb(el, hand, 12 * s, 10 * s, far ? mix(skin, [30, 20, 30], 0.35) : skin, skinD, !far);
    limb(shoulder, sl, 20 * s, 17 * s, sc, shirtD, !far);
    ctx.fillStyle = rgba(mix(sc, [10, 16, 26], 0.3)); ctx.beginPath(); ctx.ellipse(sl[0], sl[1], 9 * s, 4 * s, Math.atan2(el[1] - shoulder[1], el[0] - shoulder[0]) + Math.PI / 2, 0, TAU); ctx.fill();
    const hcol = far ? mix(skin, [30, 20, 30], 0.35) : skin;
    const ha = Math.atan2(hand[1] - el[1], hand[0] - el[0]);
    ctx.save(); ctx.translate(hand[0], hand[1]); ctx.rotate(ha);
    ctx.fillStyle = rgba(hcol); ctx.beginPath(); ctx.ellipse(3 * s, 0, 7 * s, 5 * s, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(1 * s, -4 * s, 4 * s, 2.2 * s, -0.6, 0, TAU); ctx.fill();
    ctx.strokeStyle = rgba(skinD, 0.7); ctx.lineWidth = 0.8 * s; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(5 * s, (-2 + k * 2) * s); ctx.lineTo(9.5 * s, (-2 + k * 2) * s); ctx.stroke(); }
    ctx.restore();
    if (carry) drawCPAPCase(ctx, hand[0], hand[1], s, L, st.t);
    return el;
  };
  leg(st.footR, true);
  arm(st.handFar, true, st.case === 'far');
  // torso (polo) 3/4 toward camera: shoulders, chest, collar, logo, lanyard badge
  ctx.save(); ctx.translate(hip[0], hip[1]); ctx.rotate(lean);
  const tor = new Path2D();
  tor.moveTo(-17 * s, 4 * s); tor.bezierCurveTo(-19 * s, -18 * s, -24 * s, -40 * s, -25 * s, -54 * s);
  tor.quadraticCurveTo(-22 * s, -62 * s, -8 * s, -63 * s); tor.lineTo(10 * s, -63 * s); tor.quadraticCurveTo(24 * s, -62 * s, 26 * s, -52 * s);
  tor.bezierCurveTo(24 * s, -38 * s, 20 * s, -18 * s, 18 * s, 4 * s); tor.closePath();
  ctx.fillStyle = rgba(shirt); ctx.fill(tor);
  crescent(ctx, tor, -L.dir[0] * 14 * s, -L.dir[1] * 6 * s, rgba(shirtD, 0.8), 4 * s, bb);
  crescent(ctx, tor, L.dir[0] * 2, L.dir[1] * 2, rgba(L.rim, 0.75), 0.6, bb);
  ctx.save(); ctx.clip(tor);
  ctx.strokeStyle = rgba(shirtD, 0.55); ctx.lineWidth = 1.6 * s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-14 * s, -46 * s); ctx.quadraticCurveTo(-4 * s, -36 * s, 8 * s, -42 * s); ctx.moveTo(-14 * s, -14 * s); ctx.quadraticCurveTo(0, -6 * s, 16 * s, -14 * s); ctx.moveTo(-18 * s, -2 * s); ctx.quadraticCurveTo(0, 2 * s, 18 * s, -4 * s); ctx.stroke();
  texture(ctx, null, TEX.fine, 0.15, 0.5, 'overlay');
  ctx.restore();
  // collar + placket
  ctx.fillStyle = rgba(mix(shirt, shirtD, 0.25)); ctx.beginPath(); ctx.moveTo(-10 * s, -63 * s); ctx.lineTo(-2 * s, -52 * s); ctx.lineTo(2 * s, -62 * s); ctx.lineTo(8 * s, -52 * s); ctx.lineTo(12 * s, -63 * s); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = rgba(shirtD, 0.8); ctx.lineWidth = 1.2 * s; ctx.beginPath(); ctx.moveTo(2 * s, -52 * s); ctx.lineTo(2 * s, -40 * s); ctx.stroke();
  // logo
  ctx.fillStyle = rgba(mix(shirt, [240, 236, 228], 0.75)); ctx.beginPath(); ctx.arc(12 * s, -46 * s, 3.4 * s, 0, TAU); ctx.fill();
  // lanyard + ID badge (swings with secondary motion)
  const sw = st.badge || 0;
  ctx.strokeStyle = rgba([30, 110, 120]); ctx.lineWidth = 1.4 * s; ctx.beginPath(); ctx.moveTo(-6 * s, -62 * s); ctx.quadraticCurveTo(-4 * s + sw * 2, -44 * s, -3 * s + sw * 4, -34 * s); ctx.moveTo(8 * s, -62 * s); ctx.quadraticCurveTo(4 * s + sw * 2, -44 * s, -1 * s + sw * 4, -34 * s); ctx.stroke();
  ctx.save(); ctx.translate(-2 * s + sw * 4, -34 * s); ctx.rotate(sw * 0.3);
  ctx.fillStyle = rgba([244, 242, 236]); ctx.fillRect(-4 * s, 0, 8 * s, 11 * s); ctx.fillStyle = rgba([30, 110, 120]); ctx.fillRect(-4 * s, 0, 8 * s, 3 * s);
  ctx.restore();
  // belt + pants top
  ctx.fillStyle = rgba(pantsD); ctx.fillRect(-17 * s, 0, 35 * s, 6 * s);
  ctx.restore();
  // neck
  ctx.fillStyle = rgba(skinD); ctx.fillRect(neck[0] - 5 * s, neck[1] - 10 * s, 11 * s, 12 * s);
  // head
  const hc = [neck[0] + 2 * s, neck[1] - 20 * s];
  ctx.save(); ctx.translate(hc[0], hc[1]); ctx.scale(0.155 * s, 0.155 * s);
  drawHead(ctx, SPEC_TECH, Object.assign({ t: st.t }, st.pose || {}), { key: { dir: L.dir, color: L.key, k: L.keyK }, fill: { color: L.amb, k: L.ambK }, rim: { dir: L.dir, color: L.rim, a: 0.8, w: 6 } });
  ctx.restore();
  // neck under head
  leg(st.footL, false);
  arm(st.handNear, false, st.case === 'near');
}
function drawCPAPCase(ctx, x, y, s, L, t) {
  const sw = Math.sin((t || 0) * 5) * 0.08;
  ctx.save(); ctx.translate(x, y); ctx.rotate(sw);
  const c = lit([70, 96, 120], L.key, L.keyK, L.amb, L.ambK);
  ctx.strokeStyle = rgba([30, 30, 36]); ctx.lineWidth = 2.5 * s; ctx.beginPath(); ctx.moveTo(-6 * s, 2 * s); ctx.quadraticCurveTo(0, -4 * s, 6 * s, 2 * s); ctx.stroke();
  const p = new Path2D(); p.roundRect(-20 * s, 3 * s, 40 * s, 28 * s, 6 * s);
  ctx.fillStyle = rgba(c); ctx.fill(p);
  crescent(ctx, p, -L.dir[0] * 6, -L.dir[1] * 6, rgba([20, 30, 40], 0.5), 2);
  crescent(ctx, p, L.dir[0] * 1.5, L.dir[1] * 1.5, rgba(L.rim, 0.8), 0.5);
  ctx.fillStyle = rgba([240, 236, 228], 0.85); ctx.fillRect(-12 * s, 12 * s, 24 * s, 8 * s);
  ctx.fillStyle = rgba([30, 120, 130]); ctx.font = `700 ${5 * s}px InterL`; ctx.fillText('CPAP', -8 * s, 18 * s);
  ctx.restore();
}
