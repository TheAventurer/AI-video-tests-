// S3–S7 — INT. VAN — the tech reviews a patient file; glance out at the water; back.
'use strict';
const TECH_SHIRT = [44, 78, 92];
const VANINT = {
  init() {
    if (this.ready) return; this.ready = true;
    // exterior plate: sky away from sun (belt of Venus), turquoise sea
    const ex = this.ext = mkCanvas(2600, 520); const x = ctxOf(ex);
    x.fillStyle = vgrad(x, 0, 250, [[0, '#7d9cc4'], [0.6, '#c7b2c4'], [0.9, '#f2c4ac'], [1, '#f8d6b4']]); x.fillRect(0, 0, 2600, 252);
    paintNoiseClouds(x, 2600, 250, { cloudLit: '#ffe2c8', cloudMid: '#e6bcc0', cloudShadow: '#9a9ab8', cloudRim: '#fff0dc' }, [-2000, 400], [
      { y0: 0.3, y1: 0.95, sx: 260, sy: 34, thr: 0.55, amt: 0.12, sharp: 3, seed: 31 }], { blur: 1.2 });
    paintKeysStrip(x, 2600, 250, { keys: '#8a8aa0' }, 51, { maxH: 8 });
    x.fillStyle = vgrad(x, 250, 520, [[0, '#cfd8cc'], [0.06, '#58b8b8'], [0.4, '#2fb2ac'], [1, '#48c8b6']]); x.fillRect(0, 250, 2600, 270);
    texture(x, null, TEX.streak, 0.3, 2, 'soft-light');
    const r = mulberry32(5);
    for (let i = 0; i < 500; i++) { const y = 252 + Math.pow(r(), 1.5) * 260, d = (y - 250) / 270; x.fillStyle = rgba(r() < 0.5 ? '#e8fff8' : '#167a7a', 0.25); x.beginPath(); x.ellipse(r() * 2600, y, 4 + d * 40 * r(), 0.6 + d * 2.5, 0, 0, TAU); x.fill(); }
  },
  // strobe: shadow bands from passing poles + barrier posts, sweeping left->right
  strobe(t) {
    const bands = [];
    const period = 0.62;
    for (let k = -1; k < 3; k++) {
      const ph = ((t / period) % 1 + 1) % 1;
      const x = (ph + k) * 2600 - 700;
      bands.push(x);
    }
    return bands;
  },
  keyAt(t, x) { // key light intensity at screen x
    let k = 1;
    for (const bx of this.strobe(t)) { const d = (x - bx) / 170; k -= 0.68 * Math.exp(-d * d); }
    k -= 0.06 * (0.5 + 0.5 * Math.sin(t * 60)); // fine flicker from rail posts
    return clamp(k, 0.3, 1);
  },
  draw(ctx, t, A, opts = {}) {
    this.init();
    const vib = Math.sin(t * 47) * 0.6 + Math.sin(t * 31 + 1) * 0.5;
    const bump = Math.pow(Math.max(0, Math.sin(((t + 0.3) % 0.82) / 0.82 * Math.PI)), 40) * 4;
    const cx = fbm1(t * 0.5 + 11) * 6, cy = fbm1(t * 0.6 + 3) * 4 + vib + bump;
    const z = opts.zoom || 1;
    ctx.translate(FW / 2, FH / 2); ctx.scale(z, z); ctx.translate(-FW / 2 + cx + (opts.panX || 0), -FH / 2 + cy + (opts.panY || 0));
    ctx.rotate(fbm1(t * 0.3 + 1) * 0.003);
    const travel = t * 22;
    // ---- window (exterior) ----
    const win = new Path2D();
    win.moveTo(170, 40); win.lineTo(1340, 40); win.lineTo(1340, 470); win.lineTo(60, 470); win.lineTo(110, 160); win.closePath();
    ctx.save(); ctx.clip(win);
    ctx.save(); ctx.filter = 'blur(2px)';
    const off = (travel * 14) % 1300;
    ctx.drawImage(this.ext, -1200 + off * 0.12, -60);
    ctx.restore();
    // sun on water sparkle
    sunGlitter(ctx, t, 600, 190, 470, [255, 250, 230], 0.5, 3, 21);
    // barrier rail streaks + passing light poles (very fast, motion blurred)
    ctx.fillStyle = vgrad(ctx, 360, 470, [[0, '#c8b8b0', 0.0], [0.2, '#b0a0a4', 0.9], [1, '#7c6e78', 1]]); ctx.fillRect(0, 380, FW, 100);
    const r = mulberry32(2);
    for (let i = 0; i < 30; i++) { ctx.fillStyle = rgba(r() < 0.5 ? '#f4e4d4' : '#5a4c58', 0.2); ctx.fillRect(0, 384 + r() * 86, FW, 1 + r() * 2); }
    ctx.fillStyle = rgba('#fff2dc', 0.7); ctx.fillRect(0, 378, FW, 3);
    for (const bx of this.strobe(t + 0.05)) {
      ctx.fillStyle = lgrad(ctx, bx - 120, 0, bx + 120, 0, [[0, '#3a3240', 0], [0.5, '#3a3240', 0.75], [1, '#3a3240', 0]]);
      ctx.fillRect(bx - 120, 0, 240, 480);
    }
    ctx.restore();
    // ---- cabin ----
    const cab = '#2a2a33', cabL = '#4a4652';
    // headliner
    ctx.fillStyle = vgrad(ctx, -40, 50, [[0, '#24222a'], [1, '#3a3842']]); ctx.fillRect(-100, -100, FW + 200, 145);
    // A-pillar (left) + windshield glow sliver
    ctx.fillStyle = rgba('#fff0d8'); ctx.beginPath(); ctx.moveTo(-100, -100); ctx.lineTo(120, -100); ctx.lineTo(0, 480); ctx.lineTo(-100, 480); ctx.fill();
    ctx.fillStyle = vgrad(ctx, 0, 480, [[0, '#2c2a32'], [1, '#3e3a44']]); ctx.beginPath(); ctx.moveTo(110, -100); ctx.lineTo(200, -100); ctx.lineTo(80, 480); ctx.lineTo(10, 480); ctx.fill();
    // window frame rubber
    ctx.strokeStyle = rgba('#141418'); ctx.lineWidth = 10; ctx.stroke(win);
    // door panel below window
    ctx.fillStyle = vgrad(ctx, 470, 804, [[0, '#3c3a44'], [0.1, '#2e2c36'], [1, '#1c1a22']]); ctx.fillRect(-100, 470, 1500, 400);
    ctx.fillStyle = rgba('#58546a', 0.6); ctx.fillRect(-100, 470, 1500, 4);
    // armrest + speaker grille
    ctx.fillStyle = rgba('#24222c'); ctx.beginPath(); ctx.roundRect(200, 560, 600, 50, 18); ctx.fill();
    ctx.fillStyle = rgba('#6a6680', 0.3); ctx.fillRect(210, 562, 580, 3);
    // B-pillar + seatbelt anchor (behind him, right)
    ctx.fillStyle = vgrad(ctx, 0, 804, [[0, '#3a3842'], [1, '#26242c']]); ctx.fillRect(1340, -100, 200, 1000);
    ctx.fillStyle = rgba('#18161c'); ctx.fillRect(1395, 150, 40, 70);
    // cargo bulkhead w/ straps & a hint of the equipment behind (bed rails, boxes)
    ctx.fillStyle = vgrad(ctx, 0, 804, [[0, '#2a2832'], [1, '#18161e']]); ctx.fillRect(1540, -100, 500, 1000);
    // partition window into the cargo bay: the assist robot sits stowed, head bowed, beside the strapped bed
    const pw = new Path2D(); pw.roundRect(1580, 70, 360, 330, 16);
    ctx.save(); ctx.clip(pw);
    ctx.fillStyle = '#121218'; ctx.fillRect(1580, 70, 360, 330);
    ctx.fillStyle = 'rgba(255,190,120,0.12)'; ctx.beginPath(); ctx.moveTo(1580, 70); ctx.lineTo(1700, 70); ctx.lineTo(1940, 400); ctx.lineTo(1800, 400); ctx.fill();
    ctx.fillStyle = '#28406a'; ctx.beginPath(); ctx.roundRect(1600, 250, 330, 140, 14); ctx.fill(); // blanket-wrapped bed
    ctx.fillStyle = 'rgba(120,150,200,0.3)'; ctx.fillRect(1600, 250, 330, 6);
    ctx.fillStyle = '#d8a040'; ctx.fillRect(1700, 250, 14, 140); ctx.fillRect(1840, 250, 14, 140);
    // robot: shoulders + bowed head
    ctx.fillStyle = '#c8c6c0'; ctx.beginPath(); ctx.ellipse(1720, 255, 90, 40, 0, Math.PI, TAU); ctx.fill();
    ctx.fillStyle = '#d4d2cc'; ctx.beginPath(); ctx.ellipse(1725, 178, 42, 46, 0.25, 0, TAU); ctx.fill();
    ctx.fillStyle = '#1a1c22'; ctx.beginPath(); ctx.ellipse(1740, 186, 30, 20, 0.25, 0, TAU); ctx.fill();
    glow(ctx, 1748, 190, 26, [90, 220, 255], 0.6 + 0.2 * Math.sin(t * 2), 'lighter');
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(1580, 70, 360, 330);
    ctx.strokeStyle = 'rgba(90,90,100,0.35)'; ctx.lineWidth = 1.2;
    for (let i = 0; i < 40; i++) { ctx.beginPath(); ctx.moveTo(1580 + i * 12, 70); ctx.lineTo(1580 + i * 12 - 330, 400); ctx.stroke(); ctx.beginPath(); ctx.moveTo(1580 + i * 12 - 330, 70); ctx.lineTo(1580 + i * 12, 400); ctx.stroke(); }
    ctx.restore();
    ctx.strokeStyle = '#3c3a46'; ctx.lineWidth = 8; ctx.stroke(pw);
    // key light on cabin surfaces (warm, strobed)
    ctx.save(); ctx.globalCompositeOperation = 'soft-light';
    for (let xx = 0; xx < FW; xx += 80) { ctx.fillStyle = rgba('#ffb060', 0.5 * this.keyAt(t, xx)); ctx.fillRect(xx, 470, 80, 400); ctx.fillRect(xx, -100, 80, 145); }
    ctx.restore();
    // ---- seat (passenger) behind him ----
    const sx = 1240;
    const seat = new Path2D(); seat.roundRect(sx - 180, 300, 330, 600, 60);
    ctx.fillStyle = vgrad(ctx, 300, 804, [[0, '#3a3640'], [1, '#232028']]); ctx.fill(seat);
    crescent(ctx, seat, -4, -2, rgba('#c8e8f0', 0.35), 1.5);
    const hr = new Path2D(); hr.roundRect(sx - 110, 110, 200, 150, 40);
    ctx.fillStyle = vgrad(ctx, 110, 260, [[0, '#46424e'], [1, '#2a2730']]); ctx.fill(hr);
    crescent(ctx, hr, -4, -3, rgba('#d8f0f4', 0.4), 1.5);
    ctx.fillStyle = rgba('#1a181e'); ctx.fillRect(sx - 60, 255, 14, 50); ctx.fillRect(sx + 30, 255, 14, 50);
    // ---- the tech ----
    this.drawTech(ctx, t, A);
    // ---- strobe shadow bands over interior (not over the window exterior) ----
    ctx.save();
    const notWin = new Path2D(); notWin.rect(-200, -200, FW + 400, FH + 400); notWin.addPath(win);
    ctx.clip(notWin, 'evenodd');
    ctx.globalCompositeOperation = 'multiply';
    for (const bx of this.strobe(t)) {
      ctx.fillStyle = lgrad(ctx, bx - 190, 0, bx + 190, 0, [[0, '#ffffff', 0], [0.35, '#6a5c78', 0.5], [0.5, '#4a4060', 0.75], [0.65, '#6a5c78', 0.5], [1, '#ffffff', 0]]);
      ctx.fillRect(bx - 190, -200, 380, FH + 400);
    }
    ctx.restore();
    // foreground: empty driver's seat bolster (soft, out of focus)
    if (!opts.noFG) {
      ctx.save(); ctx.filter = 'blur(16px)';
      ctx.fillStyle = '#16141a'; ctx.beginPath(); ctx.ellipse(-40, 760, 260, 330, 0.15, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,190,120,0.35)'; ctx.beginPath(); ctx.ellipse(170, 600, 30, 200, 0.15, 0, TAU); ctx.fill();
      ctx.restore();
    }
    // dust in the light beams
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    const rr = mulberry32(9);
    for (let i = 0; i < 60; i++) {
      const x0 = rr() * FW, y0 = rr() * FH, sp = 4 + rr() * 10;
      const xx = (x0 + Math.sin(t * 0.5 + i) * 20 + t * sp) % FW, yy = (y0 + Math.cos(t * 0.4 + i) * 15) % FH;
      ctx.fillStyle = rgba('#ffe0b0', 0.25 * this.keyAt(t, xx) * rr()); ctx.beginPath(); ctx.arc(xx, yy, 1 + rr() * 2, 0, TAU); ctx.fill();
    }
    ctx.restore();
  },
  drawTech(ctx, t, A) {
    const a = A(t);
    const hx = 1150 + (a.headX || 0), hy = 292 + (a.headY || 0) + a.breath * 2;
    const S = 1.32;
    const keyK = this.keyAt(t, hx);
    const Lt = {
      key: { dir: [0.85, -0.3], color: [255, 196, 130], k: 0.22 + 0.95 * keyK },
      fill: { color: [96, 120, 160], k: 0.5 },
      rim: { dir: [-0.9, -0.25], color: [206, 240, 250], a: 0.75 + 0.15 * (a.winLight || 0), w: 4 + 22 * (a.winLight || 0) },
    };
    const skin = SPEC_TECH.skin;
    // ---- torso (polo) ----
    const N = [hx + 10, hy + 160];
    const sh = TECH_SHIRT;
    const shirtLit = lit(sh, Lt.key.color, Lt.key.k * 0.9, Lt.fill.color, 0.6);
    const shirtSh = mix(lit(sh, Lt.key.color, 0.1, Lt.fill.color, 0.55), [10, 14, 24], 0.25);
    const br = a.breath * 4;
    const torso = new Path2D();
    torso.moveTo(N[0] - 70, N[1] - 6);
    torso.bezierCurveTo(N[0] - 170, N[1] + 10 - br, N[0] - 230, N[1] + 60, N[0] - 250, N[1] + 160); // far shoulder (his right)
    torso.lineTo(N[0] - 270, FH + 40); torso.lineTo(N[0] + 330, FH + 40);
    torso.lineTo(N[0] + 300, N[1] + 160);
    torso.bezierCurveTo(N[0] + 290, N[1] + 60, N[0] + 220, N[1] + 6 - br, N[0] + 80, N[1] - 4); // near shoulder (his left)
    torso.closePath();
    ctx.fillStyle = rgba(shirtLit); ctx.fill(torso);
    ctx.save(); ctx.clip(torso);
    crescent(ctx, torso, -Lt.key.dir[0] * 90, 0, rgba(shirtSh, 0.85), 30, [-400, -400, 3000, 2000]);
    // fabric folds: chest pull toward the arms, sleeve creases, belly folds
    ctx.strokeStyle = rgba(shirtSh, 0.55); ctx.lineCap = 'round';
    const fold = (pts, w) => { ctx.save(); ctx.filter = 'blur(2.5px)'; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); ctx.quadraticCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1]); ctx.stroke(); ctx.restore(); };
    fold([[N[0] - 40, N[1] + 120], [N[0] - 90, N[1] + 220], [N[0] - 160, N[1] + 280]], 6);
    fold([[N[0] + 60, N[1] + 140], [N[0] + 120, N[1] + 220], [N[0] + 200, N[1] + 250]], 5);
    fold([[N[0] - 10, N[1] + 300], [N[0] + 60, N[1] + 320], [N[0] + 150, N[1] + 310]], 7);
    fold([[N[0] + 170, N[1] + 60], [N[0] + 210, N[1] + 110], [N[0] + 230, N[1] + 180]], 5);
    ctx.strokeStyle = rgba(mix(shirtLit, [255, 230, 200], 0.3), 0.35);
    fold([[N[0] - 30, N[1] + 140], [N[0] - 80, N[1] + 230], [N[0] - 140, N[1] + 290]], 3);
    texture(ctx, null, TEX.fine, 0.18, 0.7, 'overlay');
    texture(ctx, null, TEX.blotch, 0.15, 1.5, 'soft-light');
    // company logo patch on his left chest (screen right)
    ctx.save(); ctx.translate(N[0] + 120, N[1] + 120); ctx.rotate(0.05);
    ctx.fillStyle = rgba(mix(shirtLit, [240, 236, 228], 0.75)); ctx.beginPath(); ctx.arc(0, 0, 20, 0, TAU); ctx.fill();
    ctx.fillStyle = rgba(shirtLit); ctx.fillRect(-4, -12, 8, 24); ctx.fillRect(-12, -4, 24, 8);
    ctx.strokeStyle = rgba([240, 150, 80]); ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, 0, 16, 0.3, 2.6); ctx.stroke();
    ctx.restore();
    ctx.restore();
    crescent(ctx, torso, Lt.rim.dir[0] * 5, Lt.rim.dir[1] * 5, rgba(Lt.rim.color, 0.55), 1.5, [-400, -400, 3000, 2000]);
    // neck
    const neck = new Path2D();
    neck.moveTo(hx - 50, hy + 60); neck.lineTo(hx + 48, hy + 70); neck.lineTo(N[0] + 66, N[1] + 10); neck.lineTo(N[0] - 64, N[1] + 6); neck.closePath();
    const skinLit = lit(skin, Lt.key.color, Lt.key.k, Lt.fill.color, Lt.fill.k);
    ctx.fillStyle = rgba(skinLit); ctx.fill(neck);
    ctx.save(); ctx.clip(neck); ctx.fillStyle = vgrad(ctx, hy + 80, N[1], [[0, SPEC_TECH.skinShadow, 0.95], [1, SPEC_TECH.skinShadow, 0.35]]); ctx.fill(neck);
    crescent(ctx, neck, -Lt.key.dir[0] * 30, 0, rgba(SPEC_TECH.skinShadow, 0.6), 8, [-400, -400, 3000, 2000]); ctx.restore();
    // polo collar (open, two buttons)
    ctx.fillStyle = rgba(mix(shirtLit, shirtSh, 0.2));
    ctx.beginPath(); ctx.moveTo(N[0] - 72, N[1] - 10); ctx.quadraticCurveTo(N[0] - 40, N[1] + 50, N[0] - 6, N[1] + 70); ctx.lineTo(N[0] - 30, N[1] + 30); ctx.lineTo(N[0] - 100, N[1] + 20); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(N[0] + 82, N[1] - 6); ctx.quadraticCurveTo(N[0] + 40, N[1] + 50, N[0] + 4, N[1] + 70); ctx.lineTo(N[0] + 34, N[1] + 30); ctx.lineTo(N[0] + 120, N[1] + 26); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = rgba(shirtSh, 0.8); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(N[0], N[1] + 70); ctx.lineTo(N[0] + 2, N[1] + 150); ctx.stroke();
    ctx.fillStyle = rgba([230, 226, 220], 0.8); for (const by of [95, 128]) { ctx.beginPath(); ctx.arc(N[0] + 8, N[1] + by, 3.2, 0, TAU); ctx.fill(); }
    // seatbelt: from far shoulder (screen-left high, B-pillar side) diagonally down to near hip
    const belt = brush(null, [[N[0] - 150, N[1] + 20], [N[0] - 40, N[1] + 200], [N[0] + 150, N[1] + 470]], 34, 34, null);
    ctx.fillStyle = rgba([40, 40, 48]); ctx.fill(belt);
    ctx.save(); ctx.clip(belt); ctx.strokeStyle = rgba([90, 90, 104], 0.6); ctx.lineWidth = 1.5;
    for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(N[0] - 150 + i * 4, N[1] + 20); ctx.lineTo(N[0] + 150 + i * 4, N[1] + 470); ctx.stroke(); }
    ctx.restore();
    crescent(ctx, belt, 2, -3, rgba([255, 210, 160], 0.5 * keyK), 1);
    // ---- head ----
    ctx.save(); ctx.translate(hx, hy); ctx.scale(S, S);
    drawHead(ctx, SPEC_TECH, Object.assign({ t }, a.pose), Lt);
    ctx.restore();
    // tablet glow on underside of face
    if (a.tabletGlow > 0) glow(ctx, hx - 60, hy + 70, 160, [140, 190, 255], 0.16 * a.tabletGlow, 'screen');
    // ---- arms + tablet + hands ----
    this.drawArmsTablet(ctx, t, a, N, Lt, shirtLit, shirtSh);
  },
  drawArmsTablet(ctx, t, a, N, Lt, shirtLit, shirtSh) {
    const skin = SPEC_TECH.skin, skinSh = SPEC_TECH.skinShadow;
    const skinLit = lit(skin, Lt.key.color, Lt.key.k, Lt.fill.color, Lt.fill.k);
    const T = a.tablet; // {x,y,ang}
    // near upper arm (his left, screen right) — sleeve
    const sh0 = [N[0] + 250, N[1] + 120], el = [N[0] + 230, N[1] + 400], hand0 = [T.x + 150, T.y + 30];
    const ua = brush(null, [sh0, [lerp(sh0[0], el[0], 0.5) + 14, lerp(sh0[1], el[1], 0.5)], el], 110, 92, null);
    ctx.fillStyle = rgba(shirtLit); ctx.fill(ua);
    crescent(ctx, ua, -40, 0, rgba(shirtSh, 0.75), 14, [-400, -400, 3000, 2000]);
    // forearm (skin) from sleeve to hand
    const fa = brush(null, [[el[0] - 10, el[1] - 40], [lerp(el[0], hand0[0], 0.5), lerp(el[1], hand0[1], 0.5) + 20], hand0], 74, 56, null);
    ctx.fillStyle = rgba(skinLit); ctx.fill(fa);
    crescent(ctx, fa, -24, -10, rgba(skinSh, 0.6), 10, [-400, -400, 3000, 2000]);
    crescent(ctx, fa, 3, -4, rgba([255, 210, 160], 0.4), 1.5, [-400, -400, 3000, 2000]);
    // sleeve hem over forearm
    ctx.fillStyle = rgba(mix(shirtLit, shirtSh, 0.3)); ctx.beginPath(); ctx.ellipse(el[0] + 4, el[1] - 10, 60, 26, -0.2, 0, TAU); ctx.fill();
    // ---- tablet (seen from the back, tilted toward his face) ----
    ctx.save(); ctx.translate(T.x, T.y); ctx.rotate(T.ang);
    const tb = new Path2D(); tb.roundRect(-150, -100, 300, 200, 18);
    ctx.fillStyle = rgba([44, 46, 54]); ctx.fill(tb);
    ctx.fillStyle = lgrad(ctx, -150, -100, 150, 100, [[0, [120, 124, 140], 0.5], [0.5, [60, 62, 72], 0], [1, [20, 20, 26], 0.4]]); ctx.fill(tb);
    // asset tag + camera bump + rugged case corners
    ctx.fillStyle = rgba([230, 226, 214], 0.85); ctx.fillRect(-40, 20, 80, 26);
    ctx.fillStyle = rgba([30, 30, 30], 0.6); for (let i = 0; i < 12; i++) ctx.fillRect(-34 + i * 6, 26, 2 + (i % 3), 14);
    ctx.fillStyle = rgba([24, 24, 30]); ctx.beginPath(); ctx.roundRect(-128, -82, 40, 40, 10); ctx.fill();
    ctx.fillStyle = rgba([80, 100, 130]); ctx.beginPath(); ctx.arc(-108, -62, 9, 0, TAU); ctx.fill();
    ctx.fillStyle = rgba([240, 140, 60], 0.9); for (const [cx, cy] of [[-150, -100], [150, -100], [-150, 100], [150, 100]]) { ctx.beginPath(); ctx.arc(cx * 0.94, cy * 0.9, 14, 0, TAU); ctx.fill(); }
    // screen glow spilling over the top edge
    ctx.fillStyle = rgba([170, 215, 255], 0.9 * a.tabletGlow); ctx.fillRect(-146, -104, 292, 5);
    crescent(ctx, tb, 0, -3, rgba([255, 210, 160], 0.6), 1);
    ctx.restore();
    // ---- hands on tablet edges ----
    const Ltk = Lt;
    // far hand (his right) on the left edge, thumb over the screen side
    drawHand(ctx, { x: T.x - 190, y: T.y + 40, ang: -0.35 + T.ang, s: 1.05, side: -1, skin, skinShadow: skinSh, Lt: Ltk, curl: [0.1 + (a.thumb || 0) * 0.4, 0.12, 0.16, 0.22, 0.3], spread: 0.6 });
    // near hand (his left) gripping the right edge
    drawHand(ctx, { x: T.x + 205, y: T.y + 70, ang: Math.PI + 0.3 + T.ang, s: 1.12, side: 1, skin, skinShadow: skinSh, Lt: Ltk, curl: [0.2, 0.1, 0.14, 0.2, 0.28], spread: 0.5 });
  },
};

// acting helpers
function saccades(t, t0, t1, rate, ampX, baseY) {
  // reading: eyes step left->right in quick saccades then sweep back
  const u = (t - t0) * rate, line = Math.floor(u), f = u - line;
  const step = Math.floor(f * 4) / 3, sub = (f * 4) % 1;
  const x = lerp(-ampX, ampX, clamp(step + E.out(clamp(sub * 5)) / 3 - 1 / 3));
  return { x: t < t0 || t > t1 ? 0 : x, y: baseY + (line % 2) * 0.04 };
}
function blinkAt(t, times, dur = 0.16) {
  let b = 0;
  for (const bt of times) { const u = (t - bt) / dur; if (u > 0 && u < 1) b = Math.max(b, u < 0.35 ? E.out(u / 0.35) : 1 - E.inOut((u - 0.35) / 0.65)); }
  return b;
}

// ---- S3: reading ----
const S3 = {
  name: 'int-reading', dur: 5.0,
  grade: { lift: [0.03, 0.03, 0.05], gain: [1.03, 0.99, 0.96], contrast: 1.12, sat: 1.04, shadows: [-4, 4, 12], highs: [10, 4, -4], bloom: 0.45, halation: 0.25, vignette: 0.5 },
  draw(ctx, t) {
    VANINT.draw(ctx, t, tt => {
      const sc = saccades(tt, 0.3, 4.6, 0.9, 0.28, 0.85);
      const nod = Math.sin(tt * 1.1) * 0.015;
      return {
        breath: Math.sin(tt * 1.6), tabletGlow: 1, headX: -6 * Math.sin(tt * 0.7), headY: 0,
        pose: { yaw: -0.42 + sc.x * 0.05, pitch: -0.3 + nod, roll: 0.06, lookX: -0.35 + sc.x, lookY: 0.85, blink: blinkAt(tt, [1.35, 3.9]), lid: 0.35, browIn: kf(tt, [[0, 0], [2.2, 0], [2.6, 0.25], [3.6, 0.25], [4.2, 0]]), browL: 0.05, browR: 0.05, smile: 0.05, squint: 0.1 },
        tablet: { x: 860, y: 640 + Math.sin(tt * 1.6) * 3, ang: -0.32 + Math.sin(tt * 0.8) * 0.01 },
        thumb: tt > 4.3 ? E.inOut(seg(tt, 4.3, 4.9)) : 0,
      };
    }, { zoom: lerp(1.0, 1.05, E.sine(t / 5)) });
  },
};
addShot(S3);

// ---- S4: INSERT — the patient file on the tablet ----
const S4 = {
  name: 'insert-tablet', dur: 2.6,
  grade: { lift: [0.03, 0.03, 0.05], gain: [1.02, 1.0, 0.98], contrast: 1.08, sat: 1.0, shadows: [-4, 4, 12], highs: [8, 4, -2], bloom: 0.35, halation: 0.15, vignette: 0.55 },
  init() {
    const ui = this.ui = mkCanvas(1100, 1500); const x = ctxOf(ui);
    const bg = '#f4f1ea', ink = '#1f2a33', mute = '#6b7680', teal = '#1d7f8a', line = '#dcd6cc';
    x.fillStyle = bg; x.fillRect(0, 0, 1100, 1500);
    // header
    x.fillStyle = '#16323c'; x.fillRect(0, 0, 1100, 96);
    x.fillStyle = '#e8f2f2'; x.font = '600 30px InterL'; x.fillText('KEYS HOME MEDICAL', 40, 58);
    x.fillStyle = '#9cc8cc'; x.font = '500 24px InterL'; x.fillText('Route 7  ·  Stop 4 of 6  ·  6:42 PM', 640, 58);
    // patient card
    x.fillStyle = '#ffffff'; x.beginPath(); x.roundRect(30, 126, 1040, 300, 22); x.fill();
    x.strokeStyle = line; x.lineWidth = 2; x.stroke();
    // portrait (drawn with the same rig as the real Margaret)
    x.save(); x.beginPath(); x.roundRect(60, 156, 220, 240, 18); x.clip();
    x.fillStyle = vgrad(x, 156, 396, [[0, '#cfe3e0'], [1, '#9cc4c0']]); x.fillRect(60, 156, 220, 240);
    x.fillStyle = '#b5728e'; x.beginPath(); x.ellipse(170, 420, 120, 80, 0, 0, TAU); x.fill();
    x.translate(172, 282); x.scale(0.82, 0.82);
    drawHead(x, SPEC_MAGGIE, { yaw: 0.12, smile: 0.55, squint: 0.2, lookX: 0.05, t: 0 }, { key: { dir: [0.6, -0.6], color: [255, 240, 226], k: 1.0 }, fill: { color: [180, 190, 210], k: 0.5 }, rim: { dir: [-0.8, -0.3], color: [255, 255, 255], a: 0.3 } });
    x.restore();
    x.fillStyle = ink; x.font = '600 44px InterL'; x.fillText('Margaret “Peggy” Albury', 310, 210);
    x.fillStyle = mute; x.font = '400 26px InterL'; x.fillText('81 yrs  ·  DOB 03/14/1964  ·  MRN 0047-2219', 312, 254);
    x.fillText('112 Seagrape Ln, Tavernier  ·  MM 91.8', 312, 292);
    const chip = (tx, xx, yy, c) => { x.font = '600 22px InterL'; const w = x.measureText(tx).width + 36; x.fillStyle = c; x.beginPath(); x.roundRect(xx, yy, w, 42, 21); x.fill(); x.fillStyle = '#fff'; x.fillText(tx, xx + 18, yy + 29); return w; };
    let cx = 312; cx += chip('OSA · CPAP 9 cmH₂O', cx, 330, teal) + 12; cx += chip('Fall risk', cx, 330, '#c4743a') + 12; chip('Hard of hearing (L)', cx, 330, '#6b6f86');
    // order
    x.fillStyle = mute; x.font = '600 22px InterL'; spacedText(x, 'TODAY’S ORDER', 40, 486, 3);
    const items = [['CPAP resupply', 'Nasal-pillow mask, cushions, filters, heated tube', 'Drone drop · ETA 4 min'], ['Hospital bed', 'Semi-electric, half rails, pressure mattress', 'Assist unit R-2 · in van'], ['Setup + fitting', 'Mask fit check, leak test, teach-back', 'Tech on site']];
    items.forEach((it, i) => {
      const y = 516 + i * 112;
      x.fillStyle = '#fff'; x.beginPath(); x.roundRect(30, y, 1040, 96, 16); x.fill(); x.strokeStyle = line; x.stroke();
      x.fillStyle = teal; x.beginPath(); x.arc(74, y + 48, 16, 0, TAU); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 4; x.beginPath(); x.moveTo(66, y + 48); x.lineTo(72, y + 55); x.lineTo(83, y + 41); x.stroke();
      x.fillStyle = ink; x.font = '600 30px InterL'; x.fillText(it[0], 110, y + 42);
      x.fillStyle = mute; x.font = '400 23px InterL'; x.fillText(it[1], 110, y + 76);
      x.fillStyle = teal; x.font = '500 22px InterL'; x.textAlign = 'right'; x.fillText(it[2], 1046, y + 42); x.textAlign = 'left';
    });
    // notes
    x.fillStyle = mute; x.font = '600 22px InterL'; spacedText(x, 'CARE NOTES', 40, 900, 3);
    x.fillStyle = '#fffaf0'; x.beginPath(); x.roundRect(30, 926, 1040, 420, 18); x.fill(); x.strokeStyle = '#eadfca'; x.stroke();
    const notes = ['Lives alone since her husband passed (2043).', 'Daughter in Orlando — calls Sundays.', 'Hard of hearing on the left: sit on her right side.', 'Full-face mask felt “like drowning.” Try pillows,', 'go slow, let her hold it first.', 'Grows orchids on the porch. Ask about them.'];
    x.font = '400 29px InterL';
    notes.forEach((n, i) => { x.fillStyle = i === 5 ? '#1d6a74' : ink; if (i === 5) x.font = '600 29px InterL'; x.fillText((i === 4 ? '   ' : '•  ') + n, 64, 986 + i * 52); });
    x.fillStyle = mute; x.font = 'italic 400 22px InterL'; x.fillText('— R. Morales, RRT · last visit 09/02', 64, 1310);
  },
  draw(ctx, t) {
    // background: his lap / polo, out of focus, strobing warm light
    ctx.fillStyle = '#1c2830'; ctx.fillRect(0, 0, FW, FH);
    ctx.save(); ctx.filter = 'blur(24px)';
    ctx.fillStyle = rgba(TECH_SHIRT); ctx.beginPath(); ctx.ellipse(1500, 500, 700, 500, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#8a5636'; ctx.beginPath(); ctx.ellipse(250, 820, 260, 120, -0.3, 0, TAU); ctx.fill();
    ctx.restore();
    const scroll = 560 * E.inOut(seg(t, 0.25, 1.7));
    const zoom = lerp(1.0, 1.06, t / this.dur);
    ctx.save();
    ctx.translate(960, 420); ctx.rotate(-0.06 + Math.sin(t * 1.3) * 0.004); ctx.scale(zoom, zoom); ctx.translate(-960, -420);
    // device body
    ctx.fillStyle = '#121418'; ctx.beginPath(); ctx.roundRect(330, -60, 1260, 960, 46); ctx.fill();
    ctx.fillStyle = '#e88a3c'; for (const [x, y] of [[340, -50], [1580, -50], [340, 890], [1580, 890]]) { ctx.beginPath(); ctx.arc(x, y, 40, 0, TAU); ctx.fill(); }
    // screen with UI (scrolling)
    ctx.save(); ctx.beginPath(); ctx.roundRect(380, -10, 1160, 860, 18); ctx.clip();
    ctx.drawImage(this.ui, 0, scroll * 1.0, 1100, 816, 380, -10, 1160, 860);
    // screen glare + strobe light sweeping across glass
    for (const bx of VANINT.strobe(t + 3)) {
      ctx.fillStyle = lgrad(ctx, bx - 300, 0, bx + 300, 0, [[0, '#ffe2b8', 0], [0.5, '#ffe2b8', 0.14], [1, '#ffe2b8', 0]]); ctx.fillRect(bx - 300, -20, 600, 900);
    }
    ctx.fillStyle = lgrad(ctx, 380, -10, 1200, 850, [[0, '#ffffff', 0.08], [0.4, '#ffffff', 0], [1, '#000000', 0.06]]); ctx.fillRect(380, -10, 1160, 860);
    ctx.restore();
    ctx.restore();
    // his thumb scrolling at the lower-left edge
    const th = E.inOut(seg(t, 0.2, 1.6));
    const tx = 470 + th * 30, ty = 720 - th * 240 - Math.sin(th * Math.PI) * 20;
    // thumb entering from the left edge (palm out of focus beyond the frame)
    const skinC = lit(SPEC_TECH.skin, [255, 200, 150], 0.95, [140, 170, 220], 0.55);
    ctx.save(); ctx.filter = 'blur(8px)'; ctx.fillStyle = rgba(mix(skinC, [30, 20, 20], 0.25)); ctx.beginPath(); ctx.ellipse(130, 820, 210, 150, -0.5, 0, TAU); ctx.fill(); ctx.restore();
    const thumbPts = qbez([150, 790], [tx - 150, ty + 90], [tx, ty]);
    const thumb = brush(null, thumbPts, u => lerp(96, 66, u) * (u > 0.85 ? Math.sqrt(1 - (u - 0.85) / 0.15 * 0.6) : 1), 0, null);
    ctx.fillStyle = rgba(skinC); ctx.fill(thumb);
    crescent(ctx, thumb, 0, 8, rgba(SPEC_TECH.skinShadow, 0.6), 8);
    crescent(ctx, thumb, -2, -6, 'rgba(190,225,255,0.55)', 2);
    const tang = Math.atan2(ty - thumbPts[10][1], tx - thumbPts[10][0]);
    ctx.save(); ctx.translate(tx - Math.cos(tang) * 26, ty - Math.sin(tang) * 26); ctx.rotate(tang);
    ctx.fillStyle = rgba(mix(skinC, [255, 226, 214], 0.45)); ctx.beginPath(); ctx.roundRect(-20, -19, 38, 32, [6, 16, 16, 6]); ctx.fill();
    ctx.strokeStyle = rgba(SPEC_TECH.skinShadow, 0.6); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-60, -22); ctx.quadraticCurveTo(-64, 0, -58, 22); ctx.stroke();
    ctx.restore();
    // shallow depth of field at frame edges
    ctx.save(); ctx.filter = 'blur(10px)'; ctx.globalAlpha = 0.85;
    const m = new Path2D(); m.rect(0, 0, FW, FH); m.ellipse(960, 400, 760, 420, 0, 0, TAU);
    ctx.clip(m, 'evenodd'); ctx.drawImage(ctx.canvas, 0, 0); ctx.restore();
  },
};
addShot(S4);

// ---- S5: a small smile, then he glances out at the water ----
const S5 = {
  name: 'int-glance', dur: 2.0,
  grade: S3.grade,
  draw(ctx, t) {
    VANINT.draw(ctx, t + 5, tt0 => {
      const tt = tt0 - 5;
      const turnT = 0.62;
      const yawTgt = u => u < turnT ? -0.42 : (u < turnT + 0.06 ? -0.38 : -0.78); // anticipation then turn
      const yaw = spring(yawTgt, tt, 2.2, 0.55);
      const pitch = spring(u => u < turnT ? -0.3 : 0.04, tt, 2.0, 0.6);
      const eyesX = tt < turnT - 0.1 ? -0.3 : -1;
      const eyesY = tt < turnT - 0.1 ? 0.85 : -0.1;
      const lookX = spring(() => 0, 0) + (tt < 0.5 ? -0.3 : kf(tt, [[0.5, -0.3], [0.58, -1, 'out'], [1.1, -0.85], [2.2, -0.7]]));
      return {
        breath: Math.sin(tt0 * 1.6), winLight: smooth(seg(tt, 0.55, 1.0)), tabletGlow: 1 - 0.5 * smooth(seg(tt, 0.6, 1.0)), headX: -10 * smooth(seg(tt, 0.6, 1.2)), headY: -6 * smooth(seg(tt, 0.6, 1.0)),
        pose: { yaw, pitch, roll: lerp(0.06, -0.02, smooth(seg(tt, 0.6, 1.1))), lookX, lookY: kf(tt, [[0.5, 0.85], [0.58, -0.05, 'out'], [2.2, 0]]), blink: blinkAt(tt, [0.66]), lid: lerp(0.35, 0.05, smooth(seg(tt, 0.55, 0.8))),
          smile: kf(tt, [[0, 0.05], [0.4, 0.42], [1.4, 0.28], [2.2, 0.18]]), squint: kf(tt, [[0, 0.1], [0.4, 0.3], [1.2, 0.12]]), browL: kf(tt, [[0, 0.05], [0.4, 0.2], [1.2, 0.1]]), browR: kf(tt, [[0, 0.05], [0.4, 0.25], [1.2, 0.12]]), browIn: 0.1 },
        tablet: { x: 860 + 6 * smooth(seg(tt, 0.6, 1.2)), y: 646 + 8 * smooth(seg(tt, 0.6, 1.2)), ang: -0.32 + 0.05 * smooth(seg(tt, 0.6, 1.2)) },
        thumb: 0,
      };
    }, { zoom: lerp(1.05, 1.12, E.inOut(seg(t, 0.4, 2.2))), panX: -40 * E.inOut(seg(t, 0.4, 2.2)) });
  },
};
addShot(S5);

// ---- S6: POV — the water through the window, pylons strobing past ----
const S6 = {
  name: 'pov-water', dur: 2.3,
  grade: { lift: [0.03, 0.035, 0.05], gain: [1.03, 1.0, 0.97], contrast: 1.1, sat: 1.08, shadows: [-4, 4, 10], highs: [8, 4, -4], bloom: 0.5, halation: 0.25, vignette: 0.5 },
  init() {
    VANINT.init();
    const P = PAL_GOLD;
    this.HZ = 300;
  },
  draw(ctx, t) {
    const HZ = this.HZ;
    const travel = (t + 7) * 22;
    const fy = Math.sin(t * 47) * 0.8;
    ctx.translate(0, fy);
    // sky
    ctx.fillStyle = vgrad(ctx, 0, HZ, [[0, '#7f9ec6'], [0.6, '#cdb4c4'], [1, '#f6d2b0']]); ctx.fillRect(0, 0, FW, HZ + 2);
    ctx.drawImage(VANINT.ext, -400 - (travel * 0.4) % 400, -10, 2600, 270);
    // sea, turquoise, lit by the low sun from behind the van
    ctx.fillStyle = vgrad(ctx, HZ, FH, [[0, '#d8dcc8'], [0.04, '#69c2bc'], [0.35, '#2fb4ab'], [1, '#43cdb7']]); ctx.fillRect(0, HZ, FW, FH - HZ);
    texture(ctx, new Path2D(`M0 ${HZ}H${FW}V${FH}H0Z`), TEX.streak, 0.3, 3, 'soft-light', -travel * 3, 0);
    // shallow flats: sand & seagrass with parallax by depth
    const r = mulberry32(17);
    for (let i = 0; i < 40; i++) {
      const y = HZ + 30 + Math.pow(r(), 0.8) * (FH - HZ), d = (y - HZ) / (FH - HZ);
      const x = ((r() * 5000 - travel * (8 + d * 90)) % 5000 + 5000) % 5000 - 1000;
      softEllipse(ctx, x, y, 80 + d * 500 * r(), 6 + d * 50, r() < 0.5 ? '#b0f2dc' : '#0f4c4c', 0.35, 0.3);
    }
    seaDetail(ctx, t, HZ, 0, FH, travel * 6, { waveLight: '#f4fff8', waveDark: '#1b7a7a' }, { n: 700, kNear: 4, kFar: 0.1, seed: 33 });
    sunGlitter(ctx, t, 1300, HZ, FH, [255, 250, 225], 0.8, 2.5, 7);
    // the old viaduct sliding by in the middle distance, half-submerged arches
    const vk = 14, vy = HZ + 26;
    ctx.save();
    for (let i = -2; i < 14; i++) {
      const x = i * 150 - (travel * vk * 0.06) % 150 + 200 - (travel * 0.7);
      const xx = ((x % 2400) + 2400) % 2400 - 300;
      if ((Math.floor((x - xx) / 2400) + i) % 9 === 4) continue;
      ctx.fillStyle = '#a38d80'; ctx.fillRect(xx, vy - 34, 150, 30);
      ctx.fillStyle = '#4c5a5e'; ctx.beginPath(); ctx.ellipse(xx + 75, vy, 52, 26, 0, Math.PI, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,228,190,0.5)'; ctx.fillRect(xx, vy - 34, 150, 3);
    }
    ctx.fillStyle = 'rgba(40,70,70,0.35)'; ctx.fillRect(0, vy - 4, FW, 10);
    ctx.restore();
    // a pelican gliding parallel, holding position (matches van speed)
    drawPelican(ctx, { x: 1180 + Math.sin(t * 0.8) * 30, y: 420 + Math.sin(t * 1.2) * 8, s: 1.6, t, flap: smooth(seg(t, 0.9, 1.2)) * (1 - smooth(seg(t, 1.8, 2.1))), phase: t * 12, yaw: 0.25, pitch: 0.4, pal: PEL_PAL });
    // near barrier + rail, motion-blurred
    ctx.fillStyle = vgrad(ctx, 620, FH, [[0, '#cbb4a8'], [0.1, '#9c8890'], [1, '#5e5060']]); ctx.fillRect(0, 620, FW, FH - 620);
    for (let i = 0; i < 40; i++) { ctx.fillStyle = rgba(r() < 0.5 ? '#ffe8d8' : '#3e3040', 0.15); ctx.fillRect(0, 624 + r() * 180, FW, 1 + r() * 3); }
    ctx.fillStyle = 'rgba(255,240,220,0.8)'; ctx.fillRect(0, 616, FW, 5);
    // light poles whipping past (strobe), shadows sweeping
    for (const bx of VANINT.strobe(t + 7)) {
      ctx.fillStyle = lgrad(ctx, bx - 150, 0, bx + 150, 0, [[0, '#2e2836', 0], [0.5, '#2e2836', 0.92], [1, '#2e2836', 0]]);
      ctx.fillRect(bx - 150, -50, 300, FH + 100);
    }
    // window frame edge + glass sheen
    ctx.fillStyle = vgrad(ctx, 0, 60, [[0, '#18161c'], [1, '#18161c', 0]]); ctx.fillRect(0, 0, FW, 60);
    ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.beginPath(); ctx.moveTo(200, 0); ctx.lineTo(520, 0); ctx.lineTo(240, FH); ctx.lineTo(-80, FH); ctx.fill();
  },
};
addShot(S6);

// ---- S7: back to the tablet, a small nod of resolve ----
const S7 = {
  name: 'int-back', dur: 1.6,
  grade: S3.grade,
  draw(ctx, t) {
    VANINT.draw(ctx, t + 9.5, tt0 => {
      const tt = tt0 - 9.5;
      const yaw = spring(u => u < 0.15 ? -0.74 : -0.42, tt, 2.0, 0.6, -0.4);
      const pitch = spring(u => u < 0.2 ? 0.02 : (u < 0.9 ? -0.3 : (u < 1.1 ? -0.38 : -0.3)), tt, 2.4, 0.55, -0.4);
      return {
        breath: Math.sin(tt0 * 1.6), winLight: 1 - smooth(seg(tt, 0.05, 0.5)), tabletGlow: lerp(0.5, 1, smooth(seg(tt, 0.1, 0.5))), headX: -10 * (1 - smooth(seg(tt, 0.1, 0.6))), headY: 0,
        pose: { yaw, pitch, roll: lerp(-0.02, 0.06, smooth(seg(tt, 0.1, 0.6))), lookX: kf(tt, [[0, -0.75], [0.1, -0.3, 'out']]), lookY: kf(tt, [[0, 0], [0.1, 0.85, 'out']]), blink: blinkAt(tt, [0.12]), lid: lerp(0.05, 0.3, smooth(seg(tt, 0.1, 0.4))),
          smile: kf(tt, [[0, 0.2], [0.9, 0.12], [1.2, 0.25]]), squint: 0.12, browL: 0.08, browR: 0.08, browIn: kf(tt, [[0, 0.05], [0.8, 0.2], [1.3, 0.05]]) },
        tablet: { x: 866, y: 654, ang: -0.27 },
        thumb: kf(tt, [[0.9, 0], [1.1, 0.8], [1.3, 0.2]]),
      };
    }, { zoom: lerp(1.08, 1.04, E.out(seg(t, 0, 1.6))), panX: -20 });
  },
};
addShot(S7);
