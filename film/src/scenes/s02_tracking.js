// S2 — EXT. BRIDGE — tracking medium shot alongside the van (drone over the water)
'use strict';
const S2 = {
  name: 'tracking', dur: 4.0,
  grade: { lift: [0.03, 0.028, 0.045], gain: [1.03, 0.99, 0.95], contrast: 1.14, sat: 1.05, shadows: [-6, 3, 14], highs: [10, 4, -6], bloom: 0.5, halation: 0.3, vignette: 0.45 },
  CY: 250, F: 1100, CAMH: 2.6, VZ: 6.5, SPEED: 22,
  init() {
    const HZ = this.CY;
    const sky = this.sky = mkCanvas(FW + 400, HZ + 4); const x = ctxOf(sky);
    x.fillStyle = vgrad(x, -260, HZ, [[0, '#6f8fb4'], [0.45, '#c6a6a8'], [0.8, '#f4be8a'], [1, '#ffe0a6']]);
    x.fillRect(0, 0, sky.width, HZ + 4);
    const sun = [230, 70];
    x.fillStyle = rgrad(x, sun[0], sun[1], 0, 800, [[0, '#fff6dc', 1], [0.07, '#ffe2a6', 0.8], [0.3, '#f8b878', 0.3], [1, '#f8b878', 0]]);
    x.fillRect(0, 0, sky.width, HZ + 4);
    paintNoiseClouds(x, sky.width, HZ, { cloudLit: '#ffd39c', cloudMid: '#d99f93', cloudShadow: '#857c9a', cloudRim: '#fff1cf', cloudLow: '#e6aa8c' }, sun, [
      { y0: 0.3, y1: 0.98, sx: 300, sy: 40, thr: 0.52, amt: 0.14, sharp: 3.6, seed: 17 },
    ], { blur: 1.0, sunR: 500, lightOff: 8, highBias: 0.2 });
    x.fillStyle = vgrad(x, HZ - 50, HZ + 2, [[0, '#ffe0a8', 0], [1, '#ffe6b4', 0.85]]); x.fillRect(0, HZ - 50, sky.width, 54);
    paintKeysStrip(x, sky.width, HZ + 1, { keys: '#8f879a' }, 41, { maxH: 7 });
    this.sun = sun;
    // sea band between horizon and far barrier
    const sea = this.sea = mkCanvas(FW + 400, 220); const s = ctxOf(sea);
    s.fillStyle = vgrad(s, 0, 220, [[0, '#f2d4a8'], [0.08, '#a9b6ac'], [0.3, '#3f97a0'], [1, '#2a8f96']]);
    s.fillRect(0, 0, sea.width, 220);
    texture(s, null, TEX.streak, 0.3, 2, 'soft-light');
    // concrete texture strip for barriers/road (tileable horizontally)
    const conc = this.conc = mkCanvas(1024, 64); const c = ctxOf(conc);
    c.fillStyle = '#8c8790'; c.fillRect(0, 0, 1024, 64);
    texture(c, null, TEX.blotch, 0.35, 1.5, 'soft-light');
    texture(c, null, TEX.paper, 0.12, 1.5, 'overlay');
    for (let i = 0; i < 16; i++) { c.fillStyle = 'rgba(60,50,60,0.25)'; c.fillRect(i * 64, 0, 2, 64); }
  },
  // suspension: expansion joints every 18m, wheelbase 3.6m
  susp(t) {
    const period = 18 / this.SPEED, lag = 3.6 / this.SPEED, off = 0.35;
    const bumpAt = (tt, d) => { const ph = ((tt - off - d) % period + period) % period; return ph < 0.045 ? Math.sin(ph / 0.045 * Math.PI) : 0; };
    const front = tt => bumpAt(tt, 0), rear = tt => bumpAt(tt, lag);
    const hf = spring(front, t, 2.1, 0.32), hr = spring(rear, t, 2.1, 0.32);
    return { heave: (hf + hr) / 2, pitch: (hf - hr), wf: front(t), wr: rear(t) };
  },
  draw(ctx, t) {
    const HZ = this.CY, F = this.F;
    // operator: slight drift + late push-in toward the passenger window (motivates the cut)
    const push = E.inOut(seg(t, 2.2, 4.0));
    const zoom = 1 + 0.55 * push + 0.03 * t / 4;
    const drift = fbm1(t * 0.5 + 2) * 18, vbob = fbm1(t * 0.8 + 9) * 6;
    const focusX = lerp(960, 1340, push), focusY = lerp(420, 330, push);
    ctx.translate(focusX, focusY); ctx.scale(zoom, zoom); ctx.translate(-focusX + drift, -focusY + vbob);
    ctx.rotate(fbm1(t * 0.4 + 5) * 0.004);
    const travel = this.SPEED * t; // meters
    // sky (very slow)
    ctx.drawImage(this.sky, -200 - travel * 0.3, -2);
    const sunX = this.sun[0] - 200 - travel * 0.3, sunY = this.sun[1];
    glow(ctx, sunX, sunY, 110, [255, 240, 200], 0.9, 'screen');
    ctx.fillStyle = '#fffaee'; ctx.beginPath(); ctx.arc(sunX, sunY, 18, 0, TAU); ctx.fill();
    // sea band (far, slow)
    const seaOff = (travel * F / 600) % 400;
    ctx.drawImage(this.sea, -seaOff, HZ);
    sunGlitter(ctx, t, sunX + 200, HZ, HZ + 120, [255, 236, 196], 0.9, 2.2, 8);
    seaDetail(ctx, t, HZ, 0, HZ + 160, travel * 10, { waveLight: '#ffe6c4', waveDark: '#1b6a72' }, { n: 300, kNear: 1.5, kFar: 0.2, seed: 12 });
    // far barrier (z=15) + far-side light poles (motion blurred)
    const zf = 15, fb = HZ + this.CAMH * F / zf, ft = HZ + (this.CAMH - 1.1) * F / zf;
    const kf = F / zf, offF = (travel * kf) % 1024;
    ctx.save(); ctx.beginPath(); ctx.rect(-200, ft, FW + 400, fb - ft); ctx.clip();
    for (let x = -offF - 1024; x < FW + 400; x += 1024) ctx.drawImage(this.conc, x, ft, 1024, fb - ft);
    ctx.fillStyle = vgrad(ctx, ft, fb, [[0, '#ffd9a8', 0.35], [0.2, '#6c6a7a', 0.2], [1, '#3c3c4c', 0.4]]); ctx.fillRect(-200, ft, FW + 400, fb - ft);
    ctx.restore();
    ctx.fillStyle = rgba('#ffe7c4', 0.9); ctx.fillRect(-200, ft - 1, FW + 400, 2);
    // steel rail on far barrier
    ctx.fillStyle = rgba('#4a4c58'); ctx.fillRect(-200, ft - 0.5 * kf, FW + 400, 0.09 * kf);
    ctx.fillStyle = rgba('#ffe0b8', 0.6); ctx.fillRect(-200, ft - 0.5 * kf, FW + 400, 1.2);
    const poleSp = 36 * kf, shutter = this.SPEED * kf / 60;
    for (let i = -2; i < 4; i++) {
      const px = ((i * poleSp - travel * kf) % (poleSp * 3) + poleSp * 3) % (poleSp * 3) - poleSp * 0.5;
      if (px < -300 || px > FW + 300) continue;
      ctx.save(); ctx.globalAlpha = 0.85;
      ctx.fillStyle = lgrad(ctx, px - shutter, 0, px + 0.25 * kf + shutter, 0, [[0, '#3b3d4a', 0], [0.3, '#3b3d4a', 1], [0.7, '#3b3d4a', 1], [1, '#3b3d4a', 0]]);
      ctx.fillRect(px - shutter, -200, 0.25 * kf + shutter * 2, ft + 200);
      ctx.restore();
    }
    // road surface: from far barrier base down to van ground & beyond
    const roadTop = fb, roadBot = HZ + this.CAMH * F / 3.5;
    ctx.fillStyle = vgrad(ctx, roadTop, roadBot, [[0, '#8f8486'], [0.5, '#a1928c'], [1, '#b8a296']]);
    ctx.fillRect(-200, roadTop, FW + 400, roadBot - roadTop);
    // warm sunlit bands on road between pole shadows (sun beyond -> shadows fall toward camera)
    ctx.save(); ctx.globalCompositeOperation = 'soft-light';
    ctx.fillStyle = rgba('#ffcf90', 0.5); ctx.fillRect(-200, roadTop, FW + 400, roadBot - roadTop); ctx.restore();
    for (let i = -2; i < 4; i++) {
      const px = ((i * poleSp - travel * kf) % (poleSp * 3) + poleSp * 3) % (poleSp * 3) - poleSp * 0.5;
      // shadow streaks across the road, slanted toward camera-right
      ctx.fillStyle = rgba('#3a3446', 0.16);
      ctx.beginPath(); ctx.moveTo(px - 4, roadTop); ctx.lineTo(px + 10, roadTop);
      const nx = 960 + (px - 960) * zf / 4;
      ctx.lineTo(nx + 160, roadBot); ctx.lineTo(nx + 40, roadBot); ctx.closePath(); ctx.fill();
    }
    // lane dash (z=10.5) + expansion joints (motion-blurred)
    const zl = 10.5, ly = HZ + this.CAMH * F / zl, kl = F / zl, dashSp = 12 * kl, dashL = 3 * kl;
    for (let x = -((travel * kl) % dashSp) - dashSp; x < FW + dashSp; x += dashSp) {
      ctx.fillStyle = rgba('#f4efe6', 0.75); ctx.beginPath();
      ctx.moveTo(x, ly - 0.07 * kl); ctx.lineTo(x + dashL, ly - 0.07 * kl); ctx.lineTo(x + dashL + 12, ly + 0.07 * kl); ctx.lineTo(x + 12, ly + 0.07 * kl); ctx.fill();
    }
    for (let j = -1; j < 3; j++) {
      const X = j * 18 - (travel % 18) + 9; // world x of joint relative to camera
      const xa = 960 + X * F / zf, xb = 960 + X * F / 3.5;
      if (Math.max(xa, xb) < -300 || Math.min(xa, xb) > FW + 300) continue;
      const smear = this.SPEED * F / 6.5 / 60;
      ctx.fillStyle = rgba('#3a3036', 0.4);
      ctx.beginPath(); ctx.moveTo(xa - 2, roadTop); ctx.lineTo(xa + 2 + smear * 0.4, roadTop); ctx.lineTo(xb + smear, roadBot); ctx.lineTo(xb - 6, roadBot); ctx.closePath(); ctx.fill();
    }
    // road streak texture (motion blur)
    const r = mulberry32(3);
    for (let i = 0; i < 90; i++) {
      const z = lerp(4, 15, r()), y = HZ + this.CAMH * F / z, k = F / z;
      const x = ((r() * 4000 - travel * k) % 4000 + 4000) % 4000 - 1000;
      ctx.fillStyle = rgba(r() < 0.5 ? '#6e6266' : '#d8c4b4', 0.18);
      ctx.fillRect(x, y, this.SPEED * k / 60 + 20, Math.max(1, 0.03 * k));
    }
    // ---- the van ----
    const sp = this.susp(t);
    const vs = 6 * F / this.VZ / 1000;
    const vx = 440, vy = HZ + this.CAMH * F / this.VZ;
    // van's shadow thrown toward camera (sun beyond)
    ctx.save(); ctx.filter = 'blur(14px)'; ctx.fillStyle = rgba('#2a2030', 0.55);
    ctx.beginPath(); ctx.moveTo(vx + 40 * vs, vy - 4); ctx.lineTo(vx + 1000 * vs, vy - 4); ctx.lineTo(vx + 1060 * vs, vy + 40); ctx.lineTo(vx + 90 * vs, vy + 40); ctx.fill(); ctx.restore();
    VAN.draw(ctx, vx, vy, vs, {
      t, wheelAngle: travel / 0.41, wf: -sp.wf * 5, wr: -sp.wr * 5, bounce: -sp.heave * 9, pitch: sp.pitch * 0.006, detail: true, spinBlur: 1, lightsGlow: 0.6,
      glint: ((t * 160) % 500) - 250,
      L: {
        key: '#ffcf96', keyK: 0.22, amb: '#b6c2dc', ambK: 0.86, rim: '#fff2d8', rimDx: -9, rimDy: -9, rimA: 1,
        skyTop: '#7f9cc4', skyHor: '#ffd9a6', horizonLine: '#fff2d2', ground: '#d4bca8', groundDark: '#4a4652', glass: [22, 26, 34], shadow: [30, 24, 30],
        rearGlow: 0.35,
        streaks: (c) => { // passing pole reflections sliding along the body
          for (let i = -2; i < 4; i++) {
            const px = ((i * poleSp - travel * kf) % (poleSp * 3) + poleSp * 3) % (poleSp * 3) - poleSp * 0.5;
            const lx = (px - vx) / vs;
            c.fillStyle = rgba('#2a2c38', 0.22); c.fillRect(lx - 30, -440, 50, 160);
          }
        },
      },
      interior: (c) => this.interior(c, t, sp),
    });
    // ---- near barrier (z=3.5) whipping by ----
    const zn = 3.5, nt = HZ + (this.CAMH - 1.1) * F / zn, kn = F / zn;
    const offN = (travel * kn) % 1024;
    ctx.save(); ctx.beginPath(); ctx.rect(-300, nt, FW + 600, FH + 200); ctx.clip();
    ctx.filter = 'blur(3px)';
    for (let x = -offN - 1024; x < FW + 600; x += 1024) ctx.drawImage(this.conc, x, nt, 1024, 300);
    ctx.filter = 'none';
    ctx.fillStyle = vgrad(ctx, nt, nt + 140, [[0, '#ffd8a8', 0.25], [0.15, '#40384a', 0.45], [1, '#1e1a26', 0.85]]); ctx.fillRect(-300, nt, FW + 600, 300);
    // horizontal smear streaks
    for (let i = 0; i < 40; i++) { const yy = nt + 4 + r() * 120; ctx.fillStyle = rgba(r() < 0.5 ? '#ffe0c0' : '#20182a', 0.08 + r() * 0.1); ctx.fillRect(-300, yy, FW + 600, 1 + r() * 3); }
    // barrier joints flicking past (heavily blurred)
    for (let j = -1; j < 4; j++) {
      const x = ((j * 4 * kn - travel * kn) % (kn * 16) + kn * 16) % (kn * 16) - kn * 2;
      ctx.fillStyle = lgrad(ctx, x - 160, 0, x + 160, 0, [[0, '#1a1420', 0], [0.5, '#1a1420', 0.35], [1, '#1a1420', 0]]); ctx.fillRect(x - 160, nt, 320, 300);
    }
    ctx.restore();
    ctx.fillStyle = rgba('#ffe6c4', 0.6); ctx.fillRect(-300, nt - 1, FW + 600, 2.5);
    // sun flare & veiling glare
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = rgrad(ctx, sunX, sunY, 0, 900, [[0, '#ffe6b8', 0.3], [0.4, '#ffc890', 0.07], [1, '#ffc890', 0]]); ctx.fillRect(-400, -400, FW + 800, FH + 800);
    ctx.fillStyle = lgrad(ctx, sunX - 1100, 0, sunX + 1100, 0, [[0, '#6fb8ff', 0], [0.45, '#9fd0ff', 0.2], [0.5, '#ffffff', 0.45], [0.55, '#9fd0ff', 0.2], [1, '#6fb8ff', 0]]);
    ctx.fillRect(sunX - 1100, sunY - 1.5, 2200, 3);
    ctx.restore();
  },
  // cabin seen through the passenger window (van-local coords)
  interior(c, t, sp) {
    // far (driver-side) window: bright golden light, sea flashing by
    c.fillStyle = vgrad(c, -404, -282, [[0, '#ffd9a0'], [0.6, '#ffc988'], [1, '#e8a870']]); c.fillRect(680, -420, 240, 150);
    // passing pylons across far window (strobe)
    for (let i = 0; i < 3; i++) { const x = 1000 - ((t * 900 + i * 240) % 720); c.fillStyle = rgba('#5a4040', 0.35); c.fillRect(x, -420, 30, 150); }
    // cabin darkness / roof liner
    c.fillStyle = vgrad(c, -404, -282, [[0, '#2a2026', 0.9], [0.25, '#2a2026', 0.25], [1, '#1e1820', 0.0]]); c.fillRect(680, -420, 240, 150);
    // empty driver's seat headrest (far side), steering wheel stowed flat
    c.fillStyle = rgba('#3a2e30'); c.beginPath(); c.roundRect(822, -372, 34, 46, 10); c.fill();
    c.fillStyle = rgba('#ffd8a0', 0.5); c.fillRect(823, -372, 3, 40);
    // tech: profile in passenger seat, reading (faces right), backlit + tablet glow
    const hb = -sp.heave * 4;
    const read = Math.sin(t * 1.3) * 0.02 + (t > 2.6 ? -0.03 * smooth(seg(t, 2.6, 3.0)) : 0);
    c.save(); c.translate(748, -312 + hb);
    const skin = '#2b1a16', shirt = '#16222a';
    // torso + shoulder (polo), seat back behind
    c.fillStyle = '#241c20'; c.beginPath(); c.roundRect(-70, -30, 34, 120, 12); c.fill();
    c.fillStyle = shirt; c.beginPath(); c.moveTo(-52, 90); c.bezierCurveTo(-56, 20, -40, 2, -12, -2); c.lineTo(22, 0); c.bezierCurveTo(50, 6, 64, 30, 66, 90); c.fill();
    crescent(c, (() => { const q = new Path2D(); q.moveTo(-52, 90); q.bezierCurveTo(-56, 20, -40, 2, -12, -2); q.lineTo(22, 0); q.bezierCurveTo(50, 6, 64, 30, 66, 90); q.closePath(); return q; })(), -3, -3, 'rgba(255,200,140,0.7)', 1, [-200, -200, 400, 400]);
    // neck
    c.fillStyle = skin; c.beginPath(); c.moveTo(-10, 2); c.lineTo(-6, -22); c.lineTo(12, -20); c.lineTo(16, 2); c.fill();
    // head, slight down-tilt while reading
    c.translate(4, -22); c.rotate(0.28 + read);
    const head = new Path2D();
    head.moveTo(-14, 4);
    head.bezierCurveTo(-26, -6, -30, -30, -24, -46);   // back of skull
    head.bezierCurveTo(-18, -62, 2, -68, 16, -62);     // crown
    head.bezierCurveTo(26, -57, 30, -48, 30, -40);     // forehead
    head.quadraticCurveTo(33, -36, 31, -32);           // brow ridge
    head.quadraticCurveTo(32, -26, 38, -18);           // nose bridge -> tip
    head.quadraticCurveTo(39, -15, 34, -14);           // nose underside
    head.quadraticCurveTo(32, -12, 33, -9);            // upper lip
    head.quadraticCurveTo(35, -6, 32, -4);             // lips
    head.quadraticCurveTo(33, -1, 30, 2);              // lower lip
    head.bezierCurveTo(31, 8, 26, 12, 18, 12);         // bearded chin
    head.bezierCurveTo(6, 12, -6, 10, -14, 4);         // jaw
    head.closePath();
    c.fillStyle = skin; c.fill(head);
    // cool tablet light on the face front, warm rim from the far window on the back
    crescent(c, head, 3.5, 2.5, 'rgba(140,190,255,0.55)', 1.5, [-100, -100, 200, 200]);
    crescent(c, head, -3, -2.5, 'rgba(255,205,140,0.95)', 0.8, [-100, -100, 200, 200]);
    // hair: short coils cap with fade
    c.save(); c.clip(head);
    c.fillStyle = '#0c0808'; c.beginPath(); c.moveTo(-30, -26); c.bezierCurveTo(-30, -60, 10, -76, 30, -50); c.lineTo(24, -44); c.bezierCurveTo(10, -58, -8, -52, -14, -34); c.bezierCurveTo(-16, -26, -22, -20, -30, -18); c.fill();
    for (let i = 0; i < 40; i++) { const a = -2.9 + i / 40 * 2.2, rr = 30 + (i % 3); c.fillStyle = 'rgba(255,200,140,0.18)'; c.beginPath(); c.arc(Math.cos(a) * rr - 2, Math.sin(a) * rr - 28, 1.2, 0, TAU); c.fill(); }
    // beard
    c.fillStyle = '#0e0a0a'; c.beginPath(); c.moveTo(-12, 2); c.bezierCurveTo(-4, -6, 8, -2, 14, -6); c.quadraticCurveTo(26, -8, 33, -8); c.lineTo(34, 4); c.bezierCurveTo(30, 14, 10, 16, -12, 2); c.fill();
    c.restore();
    // ear + eye
    c.fillStyle = '#231412'; c.beginPath(); c.ellipse(-8, -26, 5, 8, 0.2, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(255,200,140,0.5)'; c.lineWidth = 1; c.beginPath(); c.ellipse(-8, -26, 5, 8, 0.2, -2.2, 0.4); c.stroke();
    c.fillStyle = 'rgba(220,235,255,0.85)'; c.beginPath(); c.ellipse(24, -30, 2.6, 1.2, 0.3, 0, TAU); c.fill();
    c.fillStyle = '#050405'; c.beginPath(); c.arc(25, -29.6, 1.1, 0, TAU); c.fill();
    c.strokeStyle = '#050405'; c.lineWidth = 2; c.beginPath(); c.moveTo(19, -36); c.quadraticCurveTo(25, -38, 30, -35); c.stroke();
    c.restore();
    // hands + tablet (lower, catching window light), screen glow
    c.save(); c.translate(808, -292 + hb); c.rotate(-0.62);
    c.fillStyle = '#0d0d12'; c.beginPath(); c.roundRect(-34, -5, 68, 10, 3); c.fill();
    c.fillStyle = 'rgba(190,225,255,0.95)'; c.fillRect(-31, -5, 62, 3.5);
    c.fillStyle = '#2b1a16'; c.beginPath(); c.ellipse(-30, 3, 9, 6, 0.3, 0, TAU); c.fill(); c.beginPath(); c.ellipse(30, 3, 9, 6, -0.3, 0, TAU); c.fill();
    c.restore();
    glow(c, 800, -318 + hb, 70, [150, 200, 255], 0.4, 'screen');
  },
};
addShot(S2);
