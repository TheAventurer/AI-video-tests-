// S1 — EXT. OVERSEAS HIGHWAY — GOLDEN HOUR. Extreme wide from a boat: truck + lagging pan.
'use strict';
const PAL_GOLD = {
  sky: [[0, '#5a7fa3'], [0.3, '#98a3bb'], [0.6, '#e2b19b'], [0.82, '#f6c387'], [1, '#ffe2a8']],
  cloudLit: '#ffd7a8', cloudMid: '#c9989a', cloudShadow: '#7d7696', cloudRim: '#fff0d4',
  keys: '#8a8598',
  sea: [[0, '#f3d2a4'], [0.04, '#c9bfa8'], [0.12, '#5a9ea4'], [0.3, '#2a8a96'], [0.6, '#27a6a2'], [1, '#3fbcae']],
  waveLight: '#ffe7c8', waveDark: '#16606d',
  pier: '#868894', pierLit: '#f2c79c', pierDark: '#535a6a', deck: '#8f8d9a', deckLit: '#f3d3ad', deckDark: '#5c6074', stain: '#3e504e', pole: '#4f5462', rim: '#ffe4bd',
};
const PEL_PAL = { body: '#7a6f62', belly: '#3b342f', wingLit: '#9b958b', wingFar: '#6a645c', primary: '#2a2623', rim: '#ffd6a2', head: '#efe5cd', crown: '#e9c46a', neck: '#5b3a28', bill: '#cda78d', pouch: '#8a7666', billTip: '#e2783a' };

const S1 = {
  name: 'establish', dur: 6.0, fadeIn: 1.0,
  grade: { lift: [0.035, 0.03, 0.05], gain: [1.02, 0.99, 0.95], contrast: 1.12, sat: 1.06, shadows: [-6, 4, 14], highs: [10, 4, -6], bloom: 0.5, halation: 0.3, vignette: 0.45 },
  HZ: 470, F: 2600, CAMH: 2.4,
  SUN: [-0.24, 0.096], // yaw, elevation (rad)
  A: [-700, 760], U: [0.80, -0.60],
  init() {
    const P = PAL_GOLD, HZ = this.HZ, F = this.F;
    this.margin = 520;
    // --- sky plate (infinite distance; pans with yaw) ---
    const sky = this.sky = mkCanvas(FW + this.margin * 2, FH); const x = ctxOf(sky);
    paintSkyGradient(x, sky.width, FH, HZ, P);
    const sx = this.margin + FW / 2 + F * Math.tan(this.SUN[0]), sy = HZ - F * Math.tan(this.SUN[1]);
    this.sunPlate = [sx, sy];
    x.fillStyle = rgrad(x, sx, sy, 0, 1100, [[0, '#fff4d8', 0.95], [0.06, '#ffe0a0', 0.75], [0.28, '#f8b878', 0.3], [0.7, '#e2a090', 0.08], [1, '#e2a090', 0]]);
    x.fillRect(0, 0, sky.width, HZ + 2);
    paintNoiseClouds(x, sky.width, HZ, { cloudLit: '#ffd39c', cloudMid: '#d99f93', cloudShadow: '#7e7898', cloudRim: '#fff1cf', cloudLow: '#e6aa8c' }, [sx, sy], [
      { y0: 0.0, y1: 0.45, sx: 560, sy: 40, thr: 0.6, amt: 0.1, sharp: 2.8, seed: 3, alpha: 0.85 },
      { y0: 0.6, y1: 0.98, sx: 240, sy: 62, thr: 0.5, amt: 0.16, sharp: 4.2, seed: 8 },
    ], { blur: 1.0, sunR: 650, lightOff: 9, highBias: 0.35 });
    x.fillStyle = vgrad(x, HZ - 110, HZ + 2, [[0, '#ffd9a0', 0], [1, '#ffe4b0', 0.8]]); x.fillRect(0, HZ - 110, sky.width, 112);
    // distant keys on the horizon (also at infinity for our purposes)
    paintKeysStrip(x, sky.width, HZ, { keys: mix(P.keys, '#f0c8a0', 0.3) }, 21, { maxH: 9 });
    paintKeysStrip(x, sky.width, HZ + 1, { keys: '#77768a' }, 24, { maxH: 13 });
    // --- sea plate (screen-space gradient; Fresnel: sky-colored far, turquoise near) ---
    const sea = this.sea = mkCanvas(FW + this.margin * 2, FH); const s = ctxOf(sea);
    paintSeaBase(s, sea.width, FH, HZ, P);
    texture(s, null, TEX.streak, 0.22, 3, 'soft-light');
    s.fillStyle = vgrad(s, HZ, HZ + 60, [[0, '#ffe2b0', 0.85], [1, '#ffe2b0', 0]]); s.fillRect(0, HZ, sea.width, 60);
    // --- world-space water detail ---
    const r = mulberry32(77);
    this.strokes = [];
    for (let i = 0; i < 3200; i++) {
      const z = Math.exp(lerp(Math.log(5), Math.log(420), r()));
      this.strokes.push({ x: lerp(-0.55 * z - 6, 0.85 * z + 38, r()), z, len: 0.6 + r() * 2.6, light: r() < 0.5, ph: r() * TAU, sp: 0.8 + r() * 1.5, a: 0.25 + r() * 0.5 });
    }
    this.patches = [];
    for (let i = 0; i < 70; i++) { const z = lerp(10, 260, r() ** 1.4); this.patches.push({ x: lerp(-0.5 * z - 10, 0.8 * z + 40, r()), z, rx: 4 + r() * 22, rz: 3 + r() * 14, sand: r() < 0.5 }); }
  },
  camAt(t) {
    const camX = 5.0 * t;
    const van = this.vanPos(t);
    const tgtYaw = tt => {
      const v = this.vanPos(tt), cx = 5.0 * tt;
      const yv = Math.atan2(v[0] - cx, v[2]);
      return tt < 0.55 ? this.yaw0 : yv - Math.atan((860 - FW / 2) / this.F);
    };
    if (this.yaw0 == null) { const v = this.vanPos(0); this.yaw0 = Math.atan2(v[0], v[2]) - Math.atan((440 - FW / 2) / this.F); }
    const yaw = spring(tgtYaw, t, 0.32, 0.72) + fbm1(t * 0.9 + 4) * 0.0025;
    const bob = Math.sin(t * 1.1) * 0.06 + fbm1(t * 0.7) * 0.05;
    const pitch = Math.sin(t * 0.9 + 1) * 0.0018;
    return Cam3([camX, this.CAMH + bob, 0], yaw, this.F, FW / 2, this.HZ, pitch);
  },
  vanPos(t) {
    const d = 800 + 22 * t;
    return [this.A[0] + this.U[0] * d - 0.6 * 3, 15, this.A[1] + this.U[1] * d - 0.8 * 3];
  },
  bridgePt(d, off, y) { // d along line, off along normal toward camera
    const nx = this.U[1], nz = -this.U[0];
    return [this.A[0] + this.U[0] * d + nx * off, y, this.A[1] + this.U[1] * d + nz * off];
  },
  draw(ctx, t) {
    const P = PAL_GOLD, HZ = this.HZ, F = this.F;
    const cam = this.camAt(t);
    const yawPx = F * Math.tan(cam.yaw);
    const roll = Math.sin(t * 0.8) * 0.0025;
    const z = 1 + 0.06 * E.sine(t / this.dur);
    ctx.translate(FW / 2, HZ); ctx.rotate(roll); ctx.scale(z, z); ctx.translate(-FW / 2, -HZ);
    const pitchPx = (cam.cy - HZ);
    // sky & sea plates
    ctx.drawImage(this.sky, -this.margin - yawPx, 0);
    ctx.drawImage(this.sea, -this.margin - yawPx * 0.0, 0);
    const sunX = this.sunPlate[0] - this.margin - yawPx, sunY = this.sunPlate[1];
    glow(ctx, sunX, sunY, 150, [255, 236, 190], 0.9, 'screen');
    ctx.fillStyle = '#fff9ea'; ctx.beginPath(); ctx.arc(sunX, sunY, 22, 0, TAU); ctx.fill();
    // sun path on water
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = lgrad(ctx, sunX - 200, 0, sunX + 200, 0, [[0, '#ffd090', 0], [0.5, '#ffe2b0', 0.45], [1, '#ffd090', 0]]);
    ctx.fillRect(sunX - 200, HZ, 400, FH - HZ);
    ctx.restore();
    sunGlitter(ctx, t, sunX, HZ, FH, [255, 236, 196], 1.1, 1.2);
    // far water: screen-space shimmer
    seaDetail(ctx, t, HZ, 0, HZ + 70, yawPx * 0.02, P, { n: 260, kNear: 1, kFar: 0.2, seed: 9 });
    // ground patches (sand / seagrass) projected
    for (const p of this.patches) {
      const q = cam.p(p.x, 0, p.z); if (q[3] < 3) continue;
      const rx = p.rx * q[2], ry = F * this.CAMH * p.rz / (q[3] * q[3]);
      if (q[0] + rx < -50 || q[0] - rx > FW + 50) continue;
      softEllipse(ctx, q[0], q[1], rx, Math.max(2, ry), p.sand ? '#b2f4dc' : '#0f4a4a', p.sand ? 0.5 : 0.55, 0.35);
    }
    // world strokes (waves) far->near
    this.drawStrokes(ctx, t, cam, 140, 420);
    // ---- raised highway (with broken mirror reflection) ----
    this.drawReflection(ctx, t, cam, z);
    this.drawBridge(ctx, t, cam);
    this.drawStrokes(ctx, t, cam, 60, 140);
    // ---- old viaduct ----
    this.drawViaduct(ctx, t, cam);
    this.drawStrokes(ctx, t, cam, 7, 60);
    // channel marker
    this.drawMarker(ctx, t, cam, 34, 46);
    // pelicans
    this.drawPelicans(ctx, t, cam);
    // veiling glare + anamorphic streak + ghosts
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    const vis = clamp(1 - Math.max(0, -sunX) / 400);
    ctx.fillStyle = rgrad(ctx, sunX, sunY, 0, 800, [[0, '#ffe6b8', 0.22 * vis], [0.5, '#ffc890', 0.05 * vis], [1, '#ffc890', 0]]);
    ctx.fillRect(-100, -100, FW + 200, FH + 200);
    ctx.fillStyle = lgrad(ctx, sunX - 1000, 0, sunX + 1000, 0, [[0, '#6fb8ff', 0], [0.45, '#9fd0ff', 0.2 * vis], [0.5, '#ffffff', 0.45 * vis], [0.55, '#9fd0ff', 0.2 * vis], [1, '#6fb8ff', 0]]);
    ctx.fillRect(sunX - 1000, sunY - 1.5, 2000, 3);
    const gcx = FW / 2, gcy = FH / 2;
    for (const [k, r, c, a] of [[0.55, 40, '#ffd0a0', 0.08], [1.25, 90, '#a0d0ff', 0.05], [1.7, 24, '#ffe0c0', 0.1], [2.2, 150, '#ffc080', 0.035]]) {
      const gx = sunX + (gcx - sunX) * k, gy = sunY + (gcy - sunY) * k;
      ctx.fillStyle = rgrad(ctx, gx, gy, 0, r, [[0, c, a * vis], [0.7, c, a * 0.6 * vis], [1, c, 0]]); ctx.beginPath(); ctx.arc(gx, gy, r, 0, TAU); ctx.fill();
    }
    ctx.restore();
  },
  drawReflection(ctx, t, cam, zoom) {
    if (!this.refl) { this.refl = mkCanvas(FW, FH); this.rx = ctxOf(this.refl); }
    const rx = this.rx; rx.setTransform(1, 0, 0, 1, 0, 0); rx.clearRect(0, 0, FW, FH);
    // mirror camera: flip y about the water plane
    const mc = Object.assign({}, cam); const self = this;
    mc.p = (x, y, z) => cam.p(x, -y, z);
    mc.toCam = (x, y, z) => cam.toCam(x, -y, z);
    rx.save(); this.drawBridge(rx, t, mc, true); rx.restore();
    if (!this.refl2) { this.refl2 = mkCanvas(FW, FH); this.rx2 = ctxOf(this.refl2); }
    const r2 = this.rx2; r2.setTransform(1, 0, 0, 1, 0, 0); r2.clearRect(0, 0, FW, FH);
    for (let y = this.HZ; y < FH; y += 3) {
      const depth = (y - this.HZ) / (FH - this.HZ);
      const off = Math.sin(y * 0.35 + t * 3.1) * (1 + depth * 9) + Math.sin(y * 0.11 - t * 1.7) * depth * 6;
      r2.drawImage(this.refl, 0, y, FW, 3, off, y, FW, 3);
    }
    ctx.save(); ctx.globalAlpha = 0.2; ctx.filter = 'brightness(0.55) saturate(0.8)';
    ctx.drawImage(this.refl2, 0, 0);
    ctx.restore();
  },
  drawStrokes(ctx, t, cam, z0, z1) {
    const P = PAL_GOLD;
    for (const s of this.strokes) {
      if (s.z < z0 || s.z >= z1) continue;
      const q = cam.p(s.x + Math.sin(t * 0.5 + s.ph) * 0.3, 0, s.z); if (q[3] < 2) continue;
      if (q[0] < -100 || q[0] > FW + 100) continue;
      const bob = Math.sin(t * s.sp * 2 + s.ph);
      const len = s.len * q[2] * 0.5, th = Math.max(0.5, F_thick(q[3]));
      ctx.fillStyle = rgba(s.light ? P.waveLight : P.waveDark, s.a * (0.45 + 0.55 * bob) * (s.light ? 0.7 : 0.55));
      if (q[3] < 40 && !s.light) {
        ctx.beginPath(); ctx.ellipse(q[0], q[1] + bob * th * 0.4, len, th * 1.6, 0, Math.PI, TAU); ctx.ellipse(q[0], q[1] + bob * th * 0.4 - th * 0.5, len * 0.92, th * 0.9, 0, TAU, Math.PI, true); ctx.fill();
      } else { ctx.beginPath(); ctx.ellipse(q[0], q[1] + bob * th * 0.4, len, th, 0, 0, TAU); ctx.fill(); }
    }
    function F_thick(z) { return 2600 * 3.2 * 0.12 / (z * z) * 1.0 + 0.3; }
  },
  drawBridge(ctx, t, cam, isRefl) {
    const P = PAL_GOLD;
    const D0 = 0, D1 = 1600, step = 36;
    // visible range of d: sample
    const items = [];
    for (let d = D0; d <= D1; d += step) {
      for (const off of [-4.5, 4.5]) items.push({ d, off, z: cam.toCam(...this.bridgePt(d, off, 0))[2] });
    }
    const colW = 1.9;
    const drawCol = (it) => {
      const b0 = cam.p(...this.bridgePt(it.d - colW / 2, it.off, 0)), b1 = cam.p(...this.bridgePt(it.d + colW / 2, it.off, 0));
      const t0 = cam.p(...this.bridgePt(it.d - colW / 2, it.off, 12.8)), t1 = cam.p(...this.bridgePt(it.d + colW / 2, it.off, 12.8));
      if (Math.max(b0[0], b1[0]) < -50 || Math.min(b0[0], b1[0]) > FW + 50 || b0[3] < 5) return;
      const p = polyPath([[t0[0], t0[1]], [t1[0], t1[1]], [b1[0], b1[1]], [b0[0], b0[1]]]);
      const w = b1[0] - b0[0];
      const g = ctx.createLinearGradient(b0[0], 0, b1[0], 0);
      g.addColorStop(0, rgba(P.pierLit)); g.addColorStop(0.3, rgba(P.pier)); g.addColorStop(1, rgba(P.pierDark));
      ctx.fillStyle = g; ctx.fill(p);
      // waterline stain + reflection
      const sh = b0[1] - t0[1];
      ctx.fillStyle = vgrad(ctx, b0[1] - sh * 0.12, b0[1], [[0, P.stain, 0], [1, P.stain, 0.8]]); ctx.fill(p);
      ctx.fillStyle = vgrad(ctx, b0[1], b0[1] + sh * 0.35, [[0, '#2f3d48', 0.35], [1, '#2f3d48', 0]]);
      ctx.fillRect(b0[0] + Math.sin(t * 2 + it.d) * 1.5, b0[1], w, sh * 0.35);
    };
    const far = items.filter(i => i.off > 0).sort((a, b) => b.z - a.z), near = items.filter(i => i.off < 0).sort((a, b) => b.z - a.z);
    far.forEach(drawCol);
    // pier cap beams
    for (let d = D0; d <= D1; d += step) {
      const a = cam.p(...this.bridgePt(d, 6, 12.8)), b = cam.p(...this.bridgePt(d, -6, 12.8)), a2 = cam.p(...this.bridgePt(d, 6, 11.4)), b2 = cam.p(...this.bridgePt(d, -6, 11.4));
      if (b[0] < -50 || a[0] > FW + 50 || b[3] < 5) continue;
      ctx.fillStyle = rgba(P.pierDark); ctx.fill(polyPath([[a[0], a[1]], [b[0], b[1]], [b2[0], b2[1]], [a2[0], a2[1]]]));
    }
    // underside of deck (visible from below)
    const ribbon = (off0, y0, off1, y1) => {
      const top = [], bot = [];
      for (let d = D0; d <= D1; d += 20) { const a = cam.p(...this.bridgePt(d, off0, y0)); const b = cam.p(...this.bridgePt(d, off1, y1)); if (a[3] < 5) continue; top.push([a[0], a[1]]); bot.push([b[0], b[1]]); }
      return polyPath(top.concat(bot.reverse()));
    };
    const under = ribbon(6.5, 12.8, -6.5, 12.8);
    ctx.fillStyle = rgba(mix(P.pierDark, '#3a3f52', 0.4)); ctx.fill(under);
    // girder lines on underside
    ctx.strokeStyle = rgba('#2c3040', 0.5); ctx.lineWidth = 1;
    for (const o of [-3, 0, 3]) { ctx.stroke(ribbon(o, 12.8, o + 0.15, 12.8)); }
    near.forEach(drawCol);
    // light poles on near parapet (behind near face top) + van (drawn before near face)
    const v = this.vanPos(t), vq = cam.p(v[0], v[1], v[2]);
    if (isRefl) { ctx.translate(0, vq[1] * 2); ctx.scale(1, -1); }
    const sc = 6 * vq[2] / 1000;
    const joint = Math.pow(Math.max(0, Math.sin(((22 * t) % 18) / 18 * Math.PI)), 30);
    VAN.draw(ctx, vq[0] - 500 * sc, vq[1], sc, {
      t, wheelAngle: t * 40, bounce: -joint * 8, detail: false, spinBlur: 1, lightsGlow: 0.8,
      L: { key: '#ffd0a0', keyK: 0.4, amb: '#a4aec8', ambK: 0.7, rim: '#fff3da', skyTop: '#a8b4cc', skyHor: '#ffd8a8', ground: '#8a8a96', horizonLine: '#ffe8c0', shadow: [40, 40, 60], rimDx: -8, rimDy: -8, rimA: 1 },
    });
    // near face (girder side) + parapet
    const face = ribbon(-6.5, 15.0, -6.5, 12.8);
    ctx.save();
    const fq0 = cam.p(...this.bridgePt(900, -6.5, 15)), fq1 = cam.p(...this.bridgePt(900, -6.5, 12.8));
    ctx.fillStyle = rgba(P.deck); ctx.fill(face);
    ctx.clip(face);
    // vertical gradient on face
    for (let d = D0; d <= D1; d += 120) { /* panel joints */
      const a = cam.p(...this.bridgePt(d, -6.5, 15)), b = cam.p(...this.bridgePt(d, -6.5, 12.8));
      ctx.strokeStyle = rgba(P.deckDark, 0.5); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    }
    ctx.restore();
    const parapet = ribbon(-6.5, 16.1, -6.5, 15.0);
    ctx.fillStyle = rgba(mix(P.deck, P.deckLit, 0.35)); ctx.fill(parapet);
    ctx.strokeStyle = rgba(P.rim, 0.9); ctx.lineWidth = 1.2; ctx.stroke(ribbon(-6.5, 16.1, -6.5, 16.1));
    // shadow line under parapet lip
    ctx.strokeStyle = rgba(P.deckDark, 0.6); ctx.lineWidth = 1.5; ctx.stroke(ribbon(-6.5, 15.0, -6.5, 15.0));
    // light poles
    for (let d = D0 + 18; d <= D1; d += 72) {
      const b = cam.p(...this.bridgePt(d, -6.2, 16.1)), tp = cam.p(...this.bridgePt(d, -6.2, 24));
      if (b[0] < -50 || b[0] > FW + 50 || b[3] < 5) continue;
      const w = Math.max(1.2, 0.35 * b[2]);
      ctx.fillStyle = rgba(P.pole); ctx.fillRect(b[0] - w / 2, tp[1], w, b[1] - tp[1]);
      ctx.fillRect(b[0] - w / 2, tp[1], 2.2 * b[2], Math.max(1, w * 0.8));
      ctx.fillStyle = rgba(P.rim, 0.7); ctx.fillRect(b[0] - w / 2, tp[1], Math.max(0.6, w * 0.3), b[1] - tp[1]);
    }
    // aerial haze on bridge
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = rgba('#ffcf98', 0.05); ctx.fill(face); ctx.fill(under);
    ctx.restore();
  },
  drawViaduct(ctx, t, cam) {
    const Z = 80, x0 = -150, x1 = -6, top = 5.6, spanW = 11.5;
    const stone = '#7f7270', litC = '#f0c9a0', dark = '#4a4250', stain = '#34463e';
    const P = (x, y) => cam.p(x, y, Z);
    const a = P(x0, 0), b = P(x1, 0);
    if (b[0] < -100 || a[0] > FW + 100) return;
    const k = a[2];
    // body (spandrel walls) as a single shape minus arch openings
    const body = new Path2D();
    const tl = P(x0, top - 0.8), br = P(x1 - spanW * 0.55, -0.2);
    body.rect(tl[0], tl[1], br[0] - tl[0], br[1] - tl[1]);
    const arches = new Path2D();
    for (let x = x0 + spanW / 2; x < x1 - spanW; x += spanW) {
      const c = P(x, 0.2); const R = spanW * 0.39 * k;
      arches.moveTo(c[0] + R, c[1]); arches.ellipse(c[0], c[1], R, R * 0.95, 0, 0, Math.PI, true); arches.closePath();
    }
    const comb = new Path2D(); comb.addPath(body); comb.addPath(arches);
    ctx.fillStyle = lgrad(ctx, 0, tl[1], 0, br[1], [[0, mix(stone, litC, 0.35)], [0.4, stone], [1, mix(stone, dark, 0.45)]]);
    ctx.fill(comb, 'evenodd');
    // see-through arches: bright water beyond (backlit)
    ctx.save(); ctx.clip(arches);
    ctx.fillStyle = vgrad(ctx, tl[1], br[1], [[0, '#ffe4b4', 0.0], [0.5, '#ffe4b4', 0.25], [1, '#ffeac0', 0.65]]); ctx.fill(arches);
    ctx.restore();
    ctx.strokeStyle = rgba(dark, 0.6); ctx.lineWidth = 2; ctx.stroke(arches);
    // sunlit edges on arch intrados (left side catches sun)
    ctx.strokeStyle = rgba(litC, 0.5); ctx.lineWidth = 1.2;
    for (let x = x0 + spanW / 2; x < x1 - spanW; x += spanW) { const c = P(x, 0.2); const R = spanW * 0.39 * k; ctx.beginPath(); ctx.ellipse(c[0], c[1], R - 1.5, R * 0.95 - 1.5, 0, Math.PI * 1.05, Math.PI * 1.45); ctx.stroke(); }
    // stains & waterline
    ctx.save(); ctx.clip(body);
    ctx.fillStyle = vgrad(ctx, br[1] - 1.4 * k, br[1], [[0, stain, 0], [1, stain, 0.9]]); ctx.fillRect(tl[0], br[1] - 1.4 * k, br[0] - tl[0], 1.4 * k);
    const r = mulberry32(5);
    for (let i = 0; i < 40; i++) { const xx = lerp(tl[0], br[0], r()); ctx.fillStyle = rgba(r() < 0.5 ? '#6d4a36' : '#3f3a38', 0.18); ctx.fillRect(xx, tl[1] + 0.9 * k, 1.2 + r() * 2, (1 + r() * 2.5) * k); }
    texture(ctx, null, TEX.blotch, 0.12, 1, 'soft-light');
    ctx.restore();
    // deck slab
    const s0 = P(x0, top), s1 = P(x1 - spanW * 0.55, top - 0.8);
    ctx.fillStyle = vgrad(ctx, s0[1], s1[1], [[0, '#f8d6aa'], [0.35, stone], [1, dark]]); ctx.fillRect(s0[0], s0[1], s1[0] - s0[0], s1[1] - s0[1]);
    // broken end: jagged stub + rebar
    const e = P(x1 - spanW * 0.55, top), eb = P(x1 - spanW * 0.55, -0.2);
    ctx.fillStyle = rgba(mix(stone, dark, 0.3));
    ctx.beginPath(); ctx.moveTo(e[0], e[1]); ctx.lineTo(e[0] + 0.9 * k, e[1] + 0.6 * k); ctx.lineTo(e[0] + 0.4 * k, e[1] + 1.4 * k); ctx.lineTo(e[0] + 1.1 * k, eb[1]); ctx.lineTo(e[0], eb[1]); ctx.fill();
    ctx.strokeStyle = rgba('#5a3626', 0.9); ctx.lineWidth = Math.max(1, 0.08 * k);
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(e[0] + 0.5 * k, e[1] + (0.15 + i * 0.13) * k); ctx.quadraticCurveTo(e[0] + 1.3 * k, e[1] - 0.1 * k + i * 0.1 * k, e[0] + (1.7 + i * 0.15) * k, e[1] + (0.4 + i * 0.25) * k); ctx.stroke(); }
    // vegetation on top
    for (let i = 0; i < 90; i++) {
      const xx = lerp(x0, x1 - spanW, r()), p = P(xx, top);
      const w = (0.4 + r() * 1.6) * k * 0.5, h = (0.2 + r() * 0.7) * k * 0.5;
      ctx.fillStyle = rgba(mix('#3c5634', '#9a9a4a', r() * 0.5)); ctx.beginPath(); ctx.ellipse(p[0], p[1], w, h, 0, Math.PI, TAU); ctx.fill();
      ctx.fillStyle = rgba('#ffd28e', 0.5); ctx.fillRect(p[0] - w * 0.9, p[1] - h, w * 0.5, 1.2);
    }
    // rim light along the top
    ctx.fillStyle = rgba('#ffe6c0', 0.9); ctx.fillRect(s0[0], s0[1] - 0.5, s1[0] - s0[0], 1.4);
    // reflection + foam at the waterline
    ctx.fillStyle = vgrad(ctx, br[1], br[1] + 2.6 * k, [[0, '#24363e', 0.5], [1, '#24363e', 0]]); ctx.fillRect(tl[0], br[1], e[0] + k - tl[0], 2.6 * k);
    ctx.strokeStyle = rgba('#fff4e0', 0.6); ctx.lineWidth = 1.6; ctx.beginPath();
    for (let x = tl[0]; x <= e[0] + k; x += 6) ctx.lineTo(x, br[1] + 1 + Math.sin(x * 0.06 + t * 3) * 1.3);
    ctx.stroke();
    // perched pelican on the broken end (silhouette, preening head turn)
    const pp = P(x1 - spanW * 0.55 - 1.2, top);
    const hs = 0.0072 * k;
    ctx.save(); ctx.translate(pp[0], pp[1]); ctx.scale(hs * 60, hs * 60);
    const look = smooth(seg(t, 2.2, 2.6)) - smooth(seg(t, 4.4, 4.9));
    ctx.fillStyle = '#2a2420';
    ctx.beginPath(); ctx.ellipse(0, -1.0, 0.8, 0.55, -0.3, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0.55, -1.7 - look * 0.08, 0.22, 0.2, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(0.6, -1.75); ctx.lineTo(0.62 + (1.5 - look * 2.6), -1.45 + look * 0.1); ctx.lineTo(0.6, -1.55); ctx.fill();
    ctx.lineWidth = 0.22; ctx.strokeStyle = '#2a2420'; ctx.beginPath(); ctx.moveTo(0.4, -1.2); ctx.quadraticCurveTo(0.7, -1.4, 0.55, -1.7); ctx.stroke();
    ctx.fillStyle = 'rgba(255,214,160,0.8)'; ctx.beginPath(); ctx.ellipse(-0.2, -1.45, 0.5, 0.08, -0.4, 0, TAU); ctx.fill();
    ctx.restore();
  },
  drawMarker(ctx, t, cam, X, Z) {
    const b = cam.p(X, -0.3, Z), tp = cam.p(X, 4.2, Z); const k = b[2];
    if (b[0] < -200 || b[0] > FW + 200) return;
    const w = 0.32 * k;
    ctx.fillStyle = lgrad(ctx, b[0] - w / 2, 0, b[0] + w / 2, 0, [[0, '#f4c890'], [0.25, '#6a5040'], [1, '#2e2420']]);
    ctx.fillRect(b[0] - w / 2, tp[1], w, b[1] - tp[1]);
    const wl = cam.p(X, 0, Z);
    ctx.fillStyle = rgba('#203028', 0.75); ctx.fillRect(b[0] - w / 2, wl[1] - 0.5 * k, w, 0.6 * k);
    // day marker
    const s = 1.3 * k, my = tp[1] + 0.15 * k;
    ctx.fillStyle = rgba('#2c6b46'); ctx.fillRect(b[0] - s / 2, my, s, s);
    ctx.lineWidth = 0.06 * k; ctx.strokeStyle = rgba('#e8e2d0'); ctx.strokeRect(b[0] - s / 2 + 0.1 * k, my + 0.1 * k, s - 0.2 * k, s - 0.2 * k);
    ctx.fillStyle = rgba('#e8e2d0'); ctx.font = `700 ${0.75 * k}px InterL`; ctx.textAlign = 'center'; ctx.fillText('27', b[0], my + 0.92 * k); ctx.textAlign = 'left';
    ctx.fillStyle = rgba('#ffe0b0', 0.6); ctx.fillRect(b[0] - s / 2, my, 0.06 * k, s);
    // reflection
    ctx.fillStyle = rgba('#2a2420', 0.3);
    for (let i = 0; i < 9; i++) ctx.fillRect(b[0] - w / 2 + Math.sin(t * 3 + i) * 0.06 * k, wl[1] + i * 0.25 * k, w, 0.16 * k);
    ctx.strokeStyle = rgba('#e8fff4', 0.5); ctx.lineWidth = 1.5;
    for (let i = 0; i < 3; i++) { const rr = ((t * 0.6 + i * 0.5) % 1.5 + 0.3) * k; ctx.globalAlpha = clamp(1 - rr / (1.8 * k)); ctx.beginPath(); ctx.ellipse(b[0], wl[1], rr, rr * 0.08, 0, 0, TAU); ctx.stroke(); }
    ctx.globalAlpha = 1;
  },
  drawPelicans(ctx, t, cam) {
    const birds = [
      { x0: 0.6, y: 2.3, z: 11, ph: 0.0, fl: [0.5, 1.9] },
      { x0: 3.4, y: 1.9, z: 14, ph: 1.7, fl: [2.6, 3.9] },
      { x0: 6.6, y: 2.0, z: 17.5, ph: 3.1, fl: [1.2, 2.5] },
      { x0: 10.0, y: 1.8, z: 21, ph: 4.4, fl: [3.6, 5.0] },
      { x0: 13.4, y: 1.7, z: 25, ph: 5.2, fl: [0.2, 1.4] },
    ];
    const order = birds.slice().sort((a, b) => b.z - a.z);
    for (const b of order) {
      const env = smooth(seg(t, b.fl[0], b.fl[0] + 0.35)) * (1 - smooth(seg(t, b.fl[1] - 0.35, b.fl[1])));
      const X = b.x0 + 4.7 * t + Math.sin(t * 0.8 + b.ph) * 0.15;
      const Y = b.y + Math.sin(t * 0.7 + b.ph) * 0.08 + env * 0.15 - t * 0.02;
      const q = cam.p(X, Y, b.z);
      const s = q[2] * 0.0072;
      const phase = t * TAU * 1.9 + b.ph;
      const o = { x: q[0], y: q[1], s, t, flap: env, phase: env > 0.01 ? phase : 0, yaw: 0.32, pitch: 0.34, pal: PEL_PAL, bank: Math.sin(t * 0.6 + b.ph) * 0.04 };
      const rq = cam.p(X, -Y, b.z);
      ctx.save(); ctx.globalAlpha = 0.16; ctx.translate(rq[0], rq[1]); ctx.scale(1, -1); ctx.translate(-rq[0], -rq[1]);
      drawPelican(ctx, { ...o, x: rq[0], y: rq[1] }); ctx.restore();
      drawPelican(ctx, o);
    }
  },
  overlay(ctx, t) {
    const a = smooth(seg(t, 1.0, 2.2)) * (1 - smooth(seg(t, 4.8, 5.8)));
    if (a <= 0) return;
    ctx.save(); ctx.globalAlpha = a;
    ctx.shadowColor = 'rgba(40,20,10,0.55)'; ctx.shadowBlur = 18;
    ctx.fillStyle = '#fff4e4'; ctx.font = '300 58px Fraunces';
    spacedText(ctx, 'Florida Keys, 2045', 150, 690, 4);
    ctx.font = '500 17px InterL'; ctx.fillStyle = 'rgba(255,240,225,0.85)';
    spacedText(ctx, 'OVERSEAS HIGHWAY  ·  MILE MARKER 61', 154, 728, 5);
    ctx.fillStyle = 'rgba(255,236,210,0.7)'; ctx.fillRect(154, 630, 46 * smooth(seg(t, 1.2, 2.4)), 1.5);
    ctx.restore();
  },
};
addShot(S1);
