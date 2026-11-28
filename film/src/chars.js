// ---------------------------------------------------------------------------
// Vehicles, birds, machines
// ---------------------------------------------------------------------------
'use strict';

// ================= VAN =================
// Side view, facing right. Local units: length 1000, ground y=0, roof ~ -440.
// L = lighting {amb, key, rim, skyTop, skyHor, ground, shade(0..1 side in shade), interior(fn)}
const VAN = {
  bodyPath() {
    if (this._body) return this._body;
    const p = new Path2D();
    p.moveTo(14, -40);
    p.bezierCurveTo(2, -60, 0, -100, 0, -140);
    p.lineTo(-2, -385);
    p.bezierCurveTo(-2, -420, 10, -434, 40, -435);
    p.lineTo(770, -440);
    p.bezierCurveTo(800, -440, 812, -432, 822, -418);
    p.lineTo(922, -268);
    p.bezierCurveTo(935, -252, 960, -240, 984, -228);
    p.bezierCurveTo(1000, -220, 1006, -205, 1006, -180);
    p.lineTo(1008, -100);
    p.bezierCurveTo(1008, -70, 1000, -50, 985, -40);
    p.lineTo(900, -42);
    p.arc(808, -70, 92, -0.31, Math.PI + 0.31, true);
    p.lineTo(267, -42);
    p.arc(175, -70, 92, -0.31, Math.PI + 0.31, true);
    p.closePath();
    this._body = p; return p;
  },
  winFront() {
    const p = new Path2D();
    p.moveTo(690, -404); p.lineTo(812, -404); p.lineTo(898, -282); p.lineTo(690, -282); p.closePath(); return p;
  },
  draw(ctx, x, y, s, o) {
    // o: {t, wheelAngle, bounce (px local), pitch (rad), L, detail, interior(ctx), blur}
    const L = o.L;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    // contact shadow
    ctx.save(); ctx.filter = `blur(${Math.max(1, 6 * s * 4)}px)`;
    ctx.fillStyle = rgba(L.shadow || [10, 20, 30], 0.6); ctx.beginPath(); ctx.ellipse(500, 2, 560, 18, 0, 0, TAU); ctx.fill(); ctx.restore();
    // wheels (unsprung)
    for (const wx of [175, 808]) this.wheel(ctx, wx, -70 + (wx < 500 ? (o.wr || 0) : (o.wf || 0)), 70, o.wheelAngle || 0, L, o.spinBlur || 0);
    // sprung body
    ctx.save(); ctx.translate(500, -70 + (o.bounce || 0)); ctx.rotate(o.pitch || 0); ctx.translate(-500, 70);
    const body = this.bodyPath();
    const bb = [-50, -500, 1120, 520];
    // base paint: cool shade vs lit
    const base = L.body || [236, 234, 228];
    const sideC = lit(base, L.key, L.keyK == null ? 0.5 : L.keyK, L.amb, L.ambK == null ? 0.55 : L.ambK);
    ctx.fillStyle = rgba(sideC); ctx.fill(body);
    ctx.save(); ctx.clip(body);
    // environment reflection: sky above the shoulder, horizon line, ground below
    const refl = ctx.createLinearGradient(0, -440, 0, -30);
    refl.addColorStop(0, rgba(L.skyTop, 0.55));
    refl.addColorStop(0.28, rgba(L.skyHor, 0.55));
    refl.addColorStop(0.33, rgba(L.horizonLine || L.skyHor, 0.75));
    refl.addColorStop(0.36, rgba(L.groundDark || [40, 50, 60], 0.35));
    refl.addColorStop(0.7, rgba(L.ground, 0.25));
    refl.addColorStop(1, rgba(L.groundDark || [30, 30, 40], 0.55));
    ctx.fillStyle = refl; ctx.fillRect(-20, -460, 1060, 440);
    // volume: top edge rolls toward sky, lower body tucks under into shadow
    const vol = ctx.createLinearGradient(0, -440, 0, -40);
    vol.addColorStop(0, rgba([255, 255, 255], 0.28)); vol.addColorStop(0.07, rgba([255, 255, 255], 0.05)); vol.addColorStop(0.12, rgba([0, 0, 0], 0));
    vol.addColorStop(0.78, rgba([0, 0, 0], 0)); vol.addColorStop(0.9, rgba([10, 10, 30], 0.18)); vol.addColorStop(1, rgba([10, 10, 30], 0.4));
    ctx.fillStyle = vol; ctx.fillRect(-20, -460, 1060, 440);
    // front corner roll-off and rear corner
    const fr = ctx.createLinearGradient(880, 0, 1008, 0); fr.addColorStop(0, rgba([0, 0, 0], 0)); fr.addColorStop(1, rgba([20, 20, 40], 0.3));
    ctx.fillStyle = fr; ctx.fillRect(880, -460, 140, 440);
    const rc = ctx.createLinearGradient(0, 0, 60, 0); rc.addColorStop(0, rgba(L.rim, 0.18)); rc.addColorStop(1, rgba(L.rim, 0));
    ctx.fillStyle = rc; ctx.fillRect(-10, -460, 70, 440);
    // moving reflection streaks (light poles etc.)
    if (L.streaks) L.streaks(ctx);
    // rear-to-front gradient (light from behind)
    if (L.rearGlow) { const g = ctx.createLinearGradient(0, 0, 1000, 0); g.addColorStop(0, rgba(L.key, L.rearGlow)); g.addColorStop(0.35, rgba(L.key, 0)); ctx.fillStyle = g; ctx.fillRect(-20, -460, 1060, 440); }
    // livery stripe
    const st = new Path2D();
    st.moveTo(-10, -150); st.bezierCurveTo(300, -150, 600, -170, 1010, -232); st.lineTo(1010, -196); st.bezierCurveTo(620, -128, 300, -108, -10, -106); st.closePath();
    ctx.fillStyle = rgba(lit(L.teal || [20, 120, 130], L.key, L.keyK == null ? 0.5 : L.keyK, L.amb, 0.6)); ctx.fill(st);
    const st2 = new Path2D();
    st2.moveTo(-10, -166); st2.bezierCurveTo(300, -166, 600, -186, 1010, -250); st2.lineTo(1010, -243); st2.bezierCurveTo(600, -179, 300, -159, -10, -159); st2.closePath();
    ctx.fillStyle = rgba(lit([240, 150, 80], L.key, 0.6, L.amb, 0.6)); ctx.fill(st2);
    // panel seams
    ctx.strokeStyle = rgba([20, 26, 34], 0.35); ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(680, -420); ctx.lineTo(680, -60); ctx.moveTo(905, -270); ctx.bezierCurveTo(930, -200, 925, -150, 915, -60);
    ctx.moveTo(420, -425); ctx.lineTo(420, -45); ctx.moveTo(662, -425); ctx.lineTo(662, -45); ctx.stroke();
    ctx.strokeStyle = rgba([20, 26, 34], 0.25); ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(420, -300); ctx.lineTo(662, -300); ctx.stroke(); // slide rail
    ctx.strokeStyle = rgba([255, 255, 255], 0.25); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(422, -298); ctx.lineTo(660, -298); ctx.stroke();
    // shoulder crease
    ctx.strokeStyle = rgba([255, 255, 255], 0.35); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(10, -286); ctx.lineTo(920, -280); ctx.stroke();
    ctx.strokeStyle = rgba([0, 0, 0], 0.12); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(10, -282); ctx.lineTo(920, -276); ctx.stroke();
    // door handles
    ctx.fillStyle = rgba([30, 34, 40], 0.6); ctx.fillRect(640, -262, 26, 7); ctx.fillRect(700, -262, 30, 7);
    // logo + text
    if (o.detail !== false) {
      ctx.save();
      const tc = rgba(lit([16, 70, 86], L.key, 0.5, L.amb, 0.7));
      // logo mark: circle + frond + cross
      ctx.translate(140, -330); ctx.scale(0.9, 0.9);
      ctx.fillStyle = tc; ctx.beginPath(); ctx.arc(0, 0, 48, 0, TAU); ctx.fill();
      ctx.fillStyle = rgba(sideC); ctx.fillRect(-9, -30, 18, 60); ctx.fillRect(-30, -9, 60, 18);
      ctx.strokeStyle = rgba([240, 150, 80]); ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, 40, 0.3, 2.6); ctx.stroke();
      ctx.restore();
      ctx.fillStyle = tc;
      ctx.font = '600 37px InterL'; spacedText(ctx, 'KEYS HOME MEDICAL', 206, -318, 2);
      ctx.font = '500 15.5px InterL'; ctx.fillStyle = rgba(lit([40, 80, 90], L.key, 0.5, L.amb, 0.7), 0.9);
      spacedText(ctx, 'HOME MEDICAL EQUIPMENT · RESPIRATORY · MOBILITY', 208, -288, 1.2);
      ctx.font = '600 22px InterL'; spacedText(ctx, 'UNIT 24', 40, -200, 3);
      ctx.font = '500 13px InterL'; ctx.fillStyle = rgba([40, 60, 70], 0.6); spacedText(ctx, 'AUTOMATED VEHICLE · PERMIT 4471', 440, -210, 1.5);
    }
    texture(ctx, null, TEX.paper, 0.08, 2, 'soft-light');
    ctx.restore(); // end clip
    // window
    const win = this.winFront();
    ctx.fillStyle = rgba(L.glass || [30, 40, 50]); ctx.fill(win);
    ctx.save(); ctx.clip(win);
    if (o.interior) o.interior(ctx);
    const gl = ctx.createLinearGradient(690, -404, 860, -282);
    gl.addColorStop(0, rgba(L.skyTop, 0.35)); gl.addColorStop(0.5, rgba(L.skyHor, 0.15)); gl.addColorStop(1, rgba(L.skyHor, 0.05));
    ctx.fillStyle = gl; ctx.fill(win);
    // glass streak reflection
    ctx.fillStyle = rgba([255, 255, 255], 0.12);
    ctx.beginPath(); ctx.moveTo(720 + (o.glint || 0), -404); ctx.lineTo(760 + (o.glint || 0), -404); ctx.lineTo(700 + (o.glint || 0), -282); ctx.lineTo(660 + (o.glint || 0), -282); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = rgba([20, 24, 30], 0.9); ctx.lineWidth = 7; ctx.stroke(win);
    // windshield sliver
    ctx.fillStyle = rgba(mix(L.glass || [30, 40, 50], L.skyHor, 0.4));
    ctx.beginPath(); ctx.moveTo(822, -418); ctx.lineTo(922, -268); ctx.lineTo(912, -268); ctx.lineTo(814, -414); ctx.fill();
    // lights
    ctx.fillStyle = rgba([255, 236, 200]); ctx.fillRect(968, -214, 38, 9);
    ctx.fillStyle = rgba([190, 30, 30]); ctx.fillRect(-3, -330, 9, 170);
    if (o.lightsGlow) { glow(ctx, 990, -210, 70, [255, 220, 170], o.lightsGlow); glow(ctx, 2, -250, 50, [255, 40, 30], o.lightsGlow * 0.5); }
    // roof sensors (lidar puck + camera pods)
    ctx.fillStyle = rgba([34, 36, 42]);
    ctx.beginPath(); ctx.roundRect(724, -462, 84, 24, 8); ctx.fill();
    ctx.fillStyle = rgba([70, 90, 110], 0.8); ctx.fillRect(732, -456, 68, 8);
    ctx.fillStyle = rgba(L.rim, 0.8); ctx.fillRect(726, -462, 80, 2);
    ctx.fillStyle = rgba([40, 42, 48]); ctx.beginPath(); ctx.roundRect(900, -312, 22, 14, 5); ctx.fill();
    ctx.fillStyle = rgba([40, 42, 48]); ctx.beginPath(); ctx.roundRect(24, -449, 60, 12, 5); ctx.fill();
    // rim light (sun behind/above)
    crescent(ctx, body, L.rimDx == null ? -4 : L.rimDx, L.rimDy == null ? -5 : L.rimDy, rgba(L.rim, L.rimA == null ? 0.95 : L.rimA), 1.2, bb);
    crescent(ctx, body, 0, 18, rgba([10, 14, 20], 0.35), 8, bb);
    if (L.shadowBands) L.shadowBands(ctx, body);
    ctx.restore(); // sprung
    ctx.restore();
  },
  wheel(ctx, x, y, r, ang, L, blur) {
    ctx.save(); ctx.translate(x, y);
    // arch liner (deep shadow)
    ctx.fillStyle = rgba([10, 10, 14]); ctx.beginPath(); ctx.arc(0, 0, r + 20, Math.PI * 1.02, -0.02 * Math.PI); ctx.lineTo(r + 20, 6); ctx.lineTo(-r - 20, 6); ctx.fill();
    // tire with sidewall shading
    ctx.fillStyle = rgrad(ctx, 0, 0, r * 0.6, r, [[0, '#2a2a30'], [0.7, '#202024'], [0.92, '#141416'], [1, '#0c0c0e']]);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
    ctx.strokeStyle = rgba(L.rim, 0.35); ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, 0, r - 1.5, -2.6, -1.0); ctx.stroke();
    // rim
    const rr = r * 0.6;
    const rimC = lit([178, 182, 188], L.key, 0.5, L.amb, 0.65);
    ctx.fillStyle = rgba([24, 24, 28]); ctx.beginPath(); ctx.arc(0, 0, rr, 0, TAU); ctx.fill();
    // brake disc behind spokes
    ctx.fillStyle = rgba([90, 84, 80]); ctx.beginPath(); ctx.arc(0, 0, rr * 0.78, 0, TAU); ctx.fill();
    ctx.fillStyle = rgba([150, 50, 40]); ctx.beginPath(); ctx.roundRect(-rr * 0.75, -rr * 0.35, rr * 0.3, rr * 0.7, 4); ctx.fill();
    if (blur < 0.5) {
      ctx.save(); ctx.rotate(ang);
      ctx.fillStyle = rgba(rimC);
      for (let i = 0; i < 6; i++) { ctx.save(); ctx.rotate(i / 6 * TAU); ctx.beginPath(); ctx.moveTo(rr * 0.2, -5); ctx.lineTo(rr * 0.96, -12); ctx.lineTo(rr * 0.96, 12); ctx.lineTo(rr * 0.2, 5); ctx.fill(); ctx.restore(); }
      ctx.restore();
    } else {
      // rotational motion blur: spokes become a translucent disc with faint radial smears
      ctx.fillStyle = rgba(rimC, 0.62); ctx.beginPath(); ctx.arc(0, 0, rr * 0.96, 0, TAU); ctx.fill();
      ctx.save(); ctx.rotate(ang * 0.07);
      for (let i = 0; i < 12; i++) { ctx.strokeStyle = rgba(i % 2 ? [40, 40, 46] : rimC, 0.12); ctx.lineWidth = rr * 0.6; ctx.beginPath(); ctx.arc(0, 0, rr * 0.6, i / 12 * TAU, i / 12 * TAU + 0.35); ctx.stroke(); }
      ctx.restore();
    }
    ctx.strokeStyle = rgba(rimC); ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, rr * 0.97, 0, TAU); ctx.stroke();
    ctx.strokeStyle = rgba([255, 255, 255], 0.35); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, rr * 0.97, -2.5, -1.2); ctx.stroke();
    ctx.fillStyle = rgba([60, 62, 68]); ctx.beginPath(); ctx.arc(0, 0, rr * 0.2, 0, TAU); ctx.fill();
    ctx.fillStyle = rgba([20, 120, 130]); ctx.beginPath(); ctx.arc(0, 0, rr * 0.1, 0, TAU); ctx.fill();
    ctx.restore();
  }
};

// ================= BROWN PELICAN (3D-ish rig) =================
// p: {x,y,s, t, flap(0 glide..1), phase, yaw, pitch, pal, bank}
function drawPelican(ctx, o) {
  const pal = o.pal;
  const yaw = o.yaw == null ? 0.35 : o.yaw, pitch = o.pitch == null ? 0.45 : o.pitch;
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const bank = o.bank || 0;
  // flap angle (rad) inner/outer with follow-through lag
  const ph = o.phase || 0;
  const flapAmp = o.flap || 0;
  const fa = t => Math.sin(t) * 0.7 * flapAmp;
  const innerA = fa(ph) - 0.06 + bank, outerA = fa(ph - 0.9) * 0.9 + 0.05;
  const bob = -Math.sin(ph - 0.4) * 4 * flapAmp;
  const P = (x, y, z) => { // body coords -> screen
    const x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
    return [x1, -(y * cp) + z1 * sp + bob];
  };
  // wing points in wing-local (x along body, z out). rotate around x at shoulder by innerA; outer part by innerA+outerA
  const wingPts = (side) => {
    const s = side; // +1 near (toward camera, z>0), -1 far
    const rot = (x, y, z, a, pivotZ, pivotY) => { const dz = z - pivotZ, dy = y - pivotY; return [x, pivotY + dy * Math.cos(a) + dz * Math.sin(a), pivotZ - dy * Math.sin(a) + dz * Math.cos(a)]; };
    const LE = [[6, 4, 8], [14, 8, 46], [10, 7, 80], [2, 0, 108], [-10, -9, 136]];
    const TE = [[-14, -8, 132], [-22, -6, 126], [-28, -4, 118], [-31, -1, 108], [-30, 5, 80], [-28, 6, 46], [-22, 3, 10]];
    const tr = (pt, i, isLE) => {
      let [x, y, z] = pt;
      // inner rotation about shoulder
      let q = rot(x, y, z, innerA, 8, 4);
      if (z > 78) { // outer section rotates further about wrist
        const wr = rot(10, 6, 80, innerA, 8, 4);
        const dz = q[2] - wr[2], dy = q[1] - wr[1];
        q = [q[0], wr[1] + dy * Math.cos(outerA) + dz * Math.sin(outerA), wr[2] - dy * Math.sin(outerA) + dz * Math.cos(outerA)];
      }
      return P(q[0], q[1], q[2] * s);
    };
    return { le: LE.map((p, i) => tr(p, i, true)), te: TE.map((p, i) => tr(p, i, false)) };
  };
  const drawWing = (side) => {
    const w = wingPts(side);
    const pts = w.le.concat(w.te);
    const path = smoothPath(pts, true, 0.35);
    const near = side > 0;
    const coverts = near ? pal.wingLit : pal.wingFar;
    ctx.fillStyle = rgba(coverts); ctx.fill(path);
    // dark primaries at the outer section + secondaries trailing
    ctx.save(); ctx.clip(path);
    const tip = w.le[4], wr = w.le[2];
    const g = ctx.createLinearGradient(wr[0], wr[1], tip[0], tip[1]);
    g.addColorStop(0, rgba(pal.primary, 0)); g.addColorStop(0.25, rgba(pal.primary, 0.95)); g.addColorStop(1, rgba(pal.primary, 1));
    ctx.fillStyle = g; ctx.fill(path);
    // trailing-edge dark band
    ctx.strokeStyle = rgba(pal.primary, 0.75); ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(w.te[3][0], w.te[3][1]); for (let i = 4; i < w.te.length; i++) ctx.lineTo(w.te[i][0], w.te[i][1]); ctx.stroke();
    ctx.restore();
    // primary "fingers"
    ctx.strokeStyle = rgba(pal.primary); ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const a = w.le[4], b = w.te[i];
      const ex = a[0] + (b[0] - a[0]) * 0.2 + (a[0] - w.le[3][0]) * 0.25, ey = a[1] + (b[1] - a[1]) * 0.2 + (a[1] - w.le[3][1]) * 0.25;
      ctx.lineWidth = 3.2 - i * 0.4; ctx.beginPath(); ctx.moveTo(lerp(a[0], b[0], 0.5), lerp(a[1], b[1], 0.5)); ctx.lineTo(ex + (b[0] - a[0]) * 0.3, ey + (b[1] - a[1]) * 0.3); ctx.stroke();
    }
    if (near) crescent(ctx, path, -2, -2.5, rgba(pal.rim, 0.85), 0.6, [-300, -300, 600, 600]);
  };
  ctx.save(); ctx.translate(o.x, o.y); ctx.scale(o.s, o.s); if (o.flip) ctx.scale(-1, 1);
  drawWing(-1);
  // body
  const B = (x, y) => P(x, -y, 0);
  const bodyPts = [B(-52, 2), B(-40, -4), B(-15, -9), B(12, -11), B(30, -10), B(38, -4), B(36, 6), B(20, 12), B(-10, 12), B(-36, 8)];
  const body = smoothPath(bodyPts, true, 0.5);
  paintForm(ctx, body, { base: pal.body, dark: pal.belly, lx: 0, ly: -1, shadow: 6, shadowBlur: 2, light: pal.rim, rim: 2, rimBlur: 0.5, bbox: [-300, -300, 600, 600] });
  // folded neck (chestnut) + head
  const neck = smoothPath([B(22, -9), B(34, -16), B(44, -15), B(46, -6), B(38, 2), B(28, 0)], true, 0.5);
  ctx.fillStyle = rgba(pal.neck); ctx.fill(neck);
  const head = smoothPath([B(36, -22), B(48, -26), B(58, -20), B(58, -12), B(46, -10), B(36, -14)], true, 0.5);
  paintForm(ctx, head, { base: pal.head, dark: mix(pal.head, pal.belly, 0.4), lx: 0, ly: -1, shadow: 3, shadowBlur: 1, light: pal.rim, rim: 1.5, bbox: [-300, -300, 600, 600] });
  ctx.fillStyle = rgba(pal.crown); ctx.beginPath(); const hc = B(48, -24); ctx.ellipse(hc[0], hc[1], 7, 2.5, 0, 0, TAU); ctx.fill();
  // bill + pouch resting on neck
  const bill = smoothPath([B(54, -20), B(80, -15), B(108, -8), B(114, -6), B(110, -3), B(80, -6), B(56, -11)], true, 0.3);
  ctx.fillStyle = rgba(pal.bill); ctx.fill(bill);
  const pouch = smoothPath([B(56, -11), B(80, -6), B(104, -4), B(90, 1), B(66, 0)], true, 0.5);
  ctx.fillStyle = rgba(pal.pouch); ctx.fill(pouch);
  const tipP = B(112, -6); ctx.fillStyle = rgba(pal.billTip); ctx.beginPath(); ctx.arc(tipP[0], tipP[1], 2.4, 0, TAU); ctx.fill();
  const eye = B(53, -19); ctx.fillStyle = rgba([20, 16, 12]); ctx.beginPath(); ctx.arc(eye[0], eye[1], 1.6, 0, TAU); ctx.fill();
  // tail + feet
  ctx.fillStyle = rgba(pal.belly); const tl = smoothPath([B(-50, 0), B(-64, -2), B(-66, 4), B(-50, 7)], true, 0.5); ctx.fill(tl);
  drawWing(1);
  ctx.restore();
}

// ================= DELIVERY DRONE =================
// front-ish 3/4 view hexacopter with ducted rotors. o: {x,y,s,t,tilt,spin, L}
function drawDrone(ctx, o) {
  const L = o.L, t = o.t;
  ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.tilt || 0); ctx.scale(o.s, o.s);
  const bodyC = lit([236, 236, 232], L.key, 0.6, L.amb, 0.6), darkC = lit([50, 54, 60], L.key, 0.5, L.amb, 0.7), orange = lit([240, 120, 50], L.key, 0.6, L.amb, 0.6);
  // arms + ducts (back row first, smaller/higher)
  const ducts = [[-165, -34, 0.72, 1], [165, -34, 0.72, 1], [-225, 4, 0.82, 0], [225, 4, 0.82, 0]];
  const back = ducts.filter(d => d[3]), front = ducts.filter(d => !d[3]);
  const drawDuct = (d, i) => {
    const [dx, dy, sc] = d;
    ctx.save(); ctx.translate(dx, dy); ctx.scale(sc, sc);
    // arm
    ctx.strokeStyle = rgba(darkC); ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(-dx * 0.6 / sc, 10); ctx.lineTo(0, 0); ctx.stroke();
    // duct ring (ellipse seen from slightly above)
    ctx.fillStyle = rgba(bodyC); ctx.beginPath(); ctx.ellipse(0, 0, 70, 22, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = rgba(darkC); ctx.beginPath(); ctx.ellipse(0, -3, 60, 16, 0, 0, TAU); ctx.fill();
    // spinning rotor blur disc
    ctx.save(); ctx.beginPath(); ctx.ellipse(0, -3, 58, 15, 0, 0, TAU); ctx.clip();
    ctx.fillStyle = rgba([180, 186, 190], 0.22); ctx.fillRect(-60, -20, 120, 40);
    const a = (t * 47 + i * 1.3) % TAU;
    for (let k = 0; k < 2; k++) {
      const aa = a + k * Math.PI;
      ctx.strokeStyle = rgba([30, 32, 36], 0.35); ctx.lineWidth = 9;
      ctx.beginPath(); ctx.moveTo(0, -3); ctx.lineTo(Math.cos(aa) * 58, -3 + Math.sin(aa) * 15); ctx.stroke();
    }
    ctx.restore();
    // duct front lip (lower half drawn over)
    ctx.strokeStyle = rgba(bodyC); ctx.lineWidth = 10; ctx.beginPath(); ctx.ellipse(0, 2, 66, 19, 0, 0.05, Math.PI - 0.05); ctx.stroke();
    ctx.strokeStyle = rgba(orange); ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, 8, 66, 19, 0, 0.3, Math.PI - 0.3); ctx.stroke();
    ctx.strokeStyle = rgba(L.rim, 0.8); ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, 0, 70, 22, 0, Math.PI + 0.3, TAU - 0.3); ctx.stroke();
    ctx.restore();
  };
  back.forEach((d, i) => drawDuct(d, i));
  // fuselage
  const fus = new Path2D(); fus.moveTo(-150, 0); fus.bezierCurveTo(-150, -50, -60, -62, 0, -62); fus.bezierCurveTo(60, -62, 150, -50, 150, 0); fus.bezierCurveTo(150, 50, 80, 74, 0, 74); fus.bezierCurveTo(-80, 74, -150, 50, -150, 0); fus.closePath();
  paintForm(ctx, fus, { base: bodyC, dark: lit([150, 156, 165], L.key, 0.5, L.amb, 0.6), lx: 0, ly: -1, shadow: 30, shadowBlur: 10, light: L.rim, rim: 4, rimBlur: 1, bbox: [-300, -300, 600, 600] });
  ctx.save(); ctx.clip(fus); ctx.fillStyle = rgba(orange); ctx.fillRect(-160, 22, 320, 10); ctx.restore();
  ctx.fillStyle = rgba(darkC); ctx.beginPath(); ctx.roundRect(-50, -12, 100, 26, 10); ctx.fill();
  ctx.fillStyle = rgba([120, 220, 160], 0.9); ctx.beginPath(); ctx.arc(-30, 1, 4, 0, TAU); ctx.fill();
  ctx.fillStyle = rgba(darkC); ctx.font = '700 15px InterL'; ctx.textAlign = 'center'; ctx.fillText('KHM AIR', 0, 50); ctx.textAlign = 'left';
  // nav lights
  const blink = (Math.sin(t * 9) > 0.6) ? 1 : 0.2;
  glow(ctx, -118, 20, 26, [255, 60, 50], 0.8 * blink); glow(ctx, 118, 20, 26, [80, 255, 120], 0.8 * blink);
  // winch housing
  ctx.fillStyle = rgba(darkC); ctx.beginPath(); ctx.roundRect(-24, 58, 48, 22, 6); ctx.fill();
  front.forEach((d, i) => drawDuct(d, i + 2));
  ctx.restore();
}

// cardboard package with label (center top at x,y)
function drawPackage(ctx, x, y, s, rot, L) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  const card = lit([196, 150, 100], L.key, 0.65, L.amb, 0.6);
  const front = new Path2D(); front.rect(-60, 12, 120, 80);
  const top = new Path2D(); top.moveTo(-60, 12); top.lineTo(-40, 0); top.lineTo(78, 0); top.lineTo(60, 12); top.closePath();
  const side = new Path2D(); side.moveTo(60, 12); side.lineTo(78, 0); side.lineTo(78, 78); side.lineTo(60, 92); side.closePath();
  ctx.fillStyle = rgba(card); ctx.fill(front);
  ctx.fillStyle = rgba(shade(card, 0.18)); ctx.fill(top);
  ctx.fillStyle = rgba(shade(card, -0.25)); ctx.fill(side);
  ctx.fillStyle = rgba([60, 120, 160], 0.85); ctx.fillRect(-60, 44, 120, 9); // tape
  ctx.fillStyle = rgba([245, 245, 240]); ctx.fillRect(-48, 58, 62, 26);
  ctx.fillStyle = rgba([30, 30, 30], 0.8); ctx.font = '700 9px InterL'; ctx.fillText('CPAP SUPPLIES', -45, 69);
  ctx.fillStyle = rgba([30, 30, 30], 0.5); for (let i = 0; i < 9; i++) ctx.fillRect(-45 + i * 5, 74, 2 + (i % 3), 7);
  ctx.fillStyle = rgba([210, 40, 40]); ctx.fillRect(22, 60, 22, 22); ctx.fillStyle = '#fff'; ctx.fillRect(30, 63, 6, 16); ctx.fillRect(25, 68, 16, 6);
  crescent(ctx, front, -2, -3, rgba(L.rim, 0.7), 0.5, [-200, -200, 400, 400]);
  ctx.restore();
}
