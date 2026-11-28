// S11–S14 — INT. MARGARET'S BEDROOM — SUNSET. The fitting; she smiles, he nods. End card at dusk.
'use strict';
const MAG_CARD = [176, 128, 170], MAG_GOWN = [236, 214, 200];
const ROOM = {
  // jalousie light bands: key light from the window (left), intensity at (x,y)
  bandK(t, x, y) {
    const v = (y - (x - 700) * 0.18) / 34 + Math.sin(t * 0.6) * 0.05;
    const f = fract(v);
    const band = smooth(seg(f, 0.15, 0.3)) * (1 - smooth(seg(f, 0.7, 0.85)));
    const env = smooth(seg(y, 80, 160)) * (1 - smooth(seg(y, 560, 640))) * smooth(seg(x, 420, 640));
    const dapple = 0.85 + 0.15 * fbm2(x * 0.004 + t * 0.15, y * 0.004);
    return clamp(0.25 + 0.75 * band * env * dapple);
  },
  Lt(t, x, y, o = {}) {
    const k = this.bandK(t, x, y);
    return {
      key: { dir: o.keyDir || [-0.9, -0.15], color: [255, 168, 104], k: (o.keyBase == null ? 0.3 : o.keyBase) + 0.85 * k },
      fill: { color: o.fill || [150, 110, 140], k: o.fillK || 0.55 },
      rim: { dir: o.rimDir || [-0.9, -0.2], color: [255, 196, 140], a: 0.85, w: o.rimW || 4 },
      eyeGlow: null,
    };
  },
  drawSet(ctx, t, o = {}) {
    // back wall (warm plaster), light bands, decor
    ctx.fillStyle = vgrad(ctx, 0, 640, [[0, '#86565a'], [0.6, '#a2685e'], [1, '#8a5a56']]); ctx.fillRect(-200, -200, FW + 400, 840);
    texture(ctx, null, TEX.blotch, 0.25, 2, 'soft-light');
    // wainscot
    ctx.fillStyle = '#e8d6c4'; ctx.globalAlpha = 0.18; ctx.fillRect(-200, 470, FW + 400, 160); ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(255,230,210,0.25)'; ctx.fillRect(-200, 468, FW + 400, 4);
    // framed photos (her late husband with his boat; a wedding photo), shelf with conch shell
    const frame = (x, y, w, h, fn) => { ctx.fillStyle = '#3a2620'; ctx.fillRect(x - 8, y - 8, w + 16, h + 16); ctx.fillStyle = '#d8c4a8'; ctx.fillRect(x, y, w, h); ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); fn(x, y, w, h); ctx.restore(); };
    frame(1300, 110, 120, 90, (x, y, w, h) => { ctx.fillStyle = '#8fb4c0'; ctx.fillRect(x, y, w, h * 0.55); ctx.fillStyle = '#3c7a8a'; ctx.fillRect(x, y + h * 0.55, w, h); ctx.fillStyle = '#f0ece4'; ctx.beginPath(); ctx.moveTo(x + 20, y + 60); ctx.lineTo(x + 90, y + 60); ctx.lineTo(x + 80, y + 72); ctx.lineTo(x + 28, y + 72); ctx.fill(); ctx.fillStyle = '#4a3a30'; ctx.fillRect(x + 50, y + 34, 8, 26); ctx.beginPath(); ctx.arc(x + 54, y + 30, 6, 0, TAU); ctx.fill(); });
    frame(1470, 150, 80, 100, (x, y, w, h) => { ctx.fillStyle = '#c8b8a0'; ctx.fillRect(x, y, w, h); ctx.fillStyle = '#5a4a40'; ctx.beginPath(); ctx.arc(x + 28, y + 40, 10, 0, TAU); ctx.fill(); ctx.fillRect(x + 18, y + 50, 20, 40); ctx.fillStyle = '#f4f0ea'; ctx.beginPath(); ctx.arc(x + 54, y + 42, 10, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(x + 42, y + 95); ctx.lineTo(x + 66, y + 95); ctx.lineTo(x + 60, y + 52); ctx.lineTo(x + 48, y + 52); ctx.fill(); });
    // doorway on the right with the robot waiting (out of focus)
    layerBlur(ctx, 7, c => {
      c.fillStyle = '#2a1c24'; c.fillRect(1640, 40, 300, 600);
      c.fillStyle = '#e8d6c4'; c.fillRect(1626, 30, 14, 610); c.fillRect(1626, 30, 320, 14);
      c.fillStyle = 'rgba(255,170,110,0.25)'; c.fillRect(1640, 44, 300, 596);
      // robot standing, hands folded with the blanket
      c.fillStyle = '#b8b2ac'; c.beginPath(); c.ellipse(1790, 150, 42, 46, 0, 0, TAU); c.fill();
      c.fillStyle = '#1a1c24'; c.beginPath(); c.ellipse(1786, 156, 30, 20, 0, 0, TAU); c.fill();
      c.fillStyle = '#c4beb8'; c.beginPath(); c.roundRect(1730, 200, 120, 190, 30); c.fill();
      c.fillStyle = '#2a4070'; c.beginPath(); c.roundRect(1736, 300, 110, 50, 12); c.fill();
      c.fillStyle = '#3a3c44'; c.fillRect(1750, 390, 30, 250); c.fillRect(1800, 390, 30, 250);
      c.fillStyle = 'rgba(255,190,130,0.5)'; c.fillRect(1730, 200, 8, 190);
    }, 1, 3);
    glow(ctx, 1778, 156, 30, [110, 235, 255], 0.35 + 0.1 * Math.sin(t * 2), 'lighter');
    // light bands across the wall
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < 9; i++) {
      const y0 = 150 + i * 34 + Math.sin(t * 0.6) * 1.5;
      ctx.fillStyle = lgrad(ctx, 500, 0, 1700, 0, [[0, '#ff9a50', 0], [0.2, '#ffa860', 0.42], [0.8, '#ff9050', 0.32], [1, '#ff9050', 0]]);
      ctx.beginPath(); ctx.moveTo(560, y0 - 20); ctx.lineTo(1640, y0 + 175); ctx.lineTo(1640, y0 + 191); ctx.lineTo(560, y0 - 6); ctx.fill();
    }
    ctx.restore();
    // floor (wood planks) catching sunlight
    ctx.fillStyle = vgrad(ctx, 620, 804, [[0, '#5a3a30'], [1, '#3a2420']]); ctx.fillRect(-200, 620, FW + 400, 300);
    for (let i = 0; i < 12; i++) { ctx.fillStyle = 'rgba(20,10,10,0.35)'; ctx.fillRect(-200, 630 + i * 16 + i * i * 0.8, FW + 400, 1.5); }
    ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = lgrad(ctx, 0, 0, 1400, 0, [[0, '#ff9a50', 0.35], [1, '#ff9a50', 0]]); ctx.beginPath(); ctx.moveTo(-200, 640); ctx.lineTo(900, 690); ctx.lineTo(700, 804); ctx.lineTo(-200, 804); ctx.fill(); ctx.restore();
    // ---- the hospital bed (raised head at right), patchwork quilt ----
    const bedTop = 520;
    ctx.fillStyle = '#c8ccd2'; ctx.fillRect(1020, bedTop + 60, 920, 30); // frame
    ctx.fillStyle = '#9aa0a8'; ctx.fillRect(1060, bedTop + 90, 16, 140); ctx.fillRect(1860, bedTop + 90, 16, 140);
    ctx.fillStyle = '#2a2a30'; for (const x of [1068, 1868]) { ctx.beginPath(); ctx.arc(x, bedTop + 236, 12, 0, TAU); ctx.fill(); }
    // mattress + quilt
    const quilt = new Path2D(); quilt.moveTo(1000, bedTop + 4); quilt.quadraticCurveTo(1300, bedTop - 14, 1940, bedTop - 6); quilt.lineTo(1940, bedTop + 70); quilt.lineTo(1000, bedTop + 74); quilt.closePath();
    ctx.fillStyle = '#e8e0d8'; ctx.fill(quilt);
    ctx.save(); ctx.clip(quilt);
    const qc = ['#3f7f94', '#e0866a', '#f2d4a0', '#6aa38c', '#c86a74', '#f4ece0'];
    for (let i = 0; i < 26; i++) for (let j = 0; j < 4; j++) { ctx.fillStyle = qc[(i * 3 + j * 5) % 6]; ctx.globalAlpha = 0.85; ctx.fillRect(1000 + i * 38, bedTop - 20 + j * 24, 38, 24); }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.setLineDash([4, 4]); for (let i = 0; i < 26; i++) { ctx.beginPath(); ctx.moveTo(1000 + i * 38, bedTop - 20); ctx.lineTo(1000 + i * 38, bedTop + 80); ctx.stroke(); } ctx.setLineDash([]);
    ctx.fillStyle = vgrad(ctx, bedTop - 20, bedTop + 74, [[0, '#ffb070', 0.35], [0.4, '#000000', 0], [1, '#200810', 0.45]]); ctx.fill(quilt);
    ctx.restore();
    // raised head section + pillow
    ctx.fillStyle = '#d8dce2'; ctx.beginPath(); ctx.moveTo(1700, bedTop + 2); ctx.lineTo(1940, bedTop - 160); ctx.lineTo(1940, bedTop + 10); ctx.fill();
    ctx.fillStyle = '#f4eee6'; ctx.beginPath(); ctx.ellipse(1840, bedTop - 90, 110, 46, -0.55, 0, TAU); ctx.fill();
    // half rail (lowered) + bed remote hanging
    ctx.strokeStyle = '#b8bec6'; ctx.lineWidth = 6; ctx.strokeRect(1560, bedTop + 20, 260, 40);
    ctx.fillStyle = '#e8ecf0'; ctx.beginPath(); ctx.roundRect(1600, bedTop + 66, 34, 64, 8); ctx.fill();
    // nightstand + CPAP machine with soft display
    ctx.fillStyle = '#5a3a2c'; ctx.fillRect(1470 - 140, bedTop - 50, 0, 0);
  },
  drawCPAP(ctx, t, x, y, on) {
    ctx.fillStyle = '#4a3026'; ctx.fillRect(x - 90, y + 30, 190, 190); // nightstand
    ctx.fillStyle = 'rgba(255,180,120,0.2)'; ctx.fillRect(x - 90, y + 30, 190, 6);
    const m = new Path2D(); m.roundRect(x - 70, y - 40, 140, 72, 14);
    ctx.fillStyle = '#e4e6ea'; ctx.fill(m);
    crescent(ctx, m, -6, -3, 'rgba(255,190,140,0.8)', 1);
    ctx.fillStyle = '#20262e'; ctx.beginPath(); ctx.roundRect(x - 50, y - 26, 60, 34, 6); ctx.fill();
    if (on > 0) { ctx.fillStyle = rgba([120, 220, 255], on); ctx.font = '600 13px InterL'; ctx.fillText('9.0', x - 40, y - 4); glow(ctx, x - 20, y - 9, 40, [100, 200, 255], 0.35 * on, 'lighter'); }
    ctx.fillStyle = 'rgba(160,200,230,0.6)'; ctx.beginPath(); ctx.roundRect(x + 22, y - 30, 38, 54, 8); ctx.fill(); // humidifier tank
    ctx.fillStyle = 'rgba(200,230,255,0.5)'; ctx.fillRect(x + 26, y - 4, 30, 24);
  },
};

// ---------- seated Margaret (3/4, facing screen-left) ----------
function drawMaggieSeated(ctx, t, o) {
  const H = o.head, S = o.scale;
  const Lt = ROOM.Lt(t, H[0], H[1], { keyDir: [-0.9, -0.2], rimDir: [-0.9, -0.2] });
  const card = lit(MAG_CARD, Lt.key.color, Lt.key.k * 0.8, Lt.fill.color, Lt.fill.k), cardD = mix(card, [40, 20, 40], 0.45);
  const gown = lit(MAG_GOWN, Lt.key.color, Lt.key.k * 0.8, Lt.fill.color, Lt.fill.k);
  const skin = lit(SPEC_MAGGIE.skin, Lt.key.color, Lt.key.k, Lt.fill.color, Lt.fill.k);
  const br = (o.breath || 0) * 3 * S;
  const N = [H[0] + 14 * S, H[1] + 132 * S];
  // body: cardigan over gown, seated, slight forward lean toward him
  const body = new Path2D();
  body.moveTo(N[0] - 56 * S, N[1] - br); body.bezierCurveTo(N[0] - 130 * S, N[1] + 6 * S, N[0] - 150 * S, N[1] + 120 * S, N[0] - 136 * S, N[1] + 300 * S);
  body.lineTo(N[0] + 190 * S, N[1] + 320 * S); body.bezierCurveTo(N[0] + 196 * S, N[1] + 120 * S, N[0] + 160 * S, N[1] + 6 * S, N[0] + 74 * S, N[1] - br);
  body.closePath();
  ctx.fillStyle = rgba(card); ctx.fill(body);
  ctx.save(); ctx.clip(body);
  crescent(ctx, body, 70 * S, 0, rgba(cardD, 0.8), 20 * S);
  // knit texture + gown V
  ctx.fillStyle = pattern(ctx, TEX.fine, 0.6); ctx.globalAlpha = 0.18; ctx.globalCompositeOperation = 'overlay'; ctx.fill(body); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  const v = new Path2D(); v.moveTo(N[0] - 40 * S, N[1] - 4 * S); v.lineTo(N[0] + 60 * S, N[1] - 4 * S); v.lineTo(N[0] + 20 * S, N[1] + 170 * S); v.closePath();
  ctx.fillStyle = rgba(gown); ctx.fill(v);
  ctx.save(); ctx.clip(v); const r = mulberry32(3); for (let i = 0; i < 40; i++) { ctx.fillStyle = rgba(lit([210, 120, 140], Lt.key.color, Lt.key.k * 0.8, Lt.fill.color, Lt.fill.k), 0.6); ctx.beginPath(); ctx.arc(N[0] - 40 * S + r() * 100 * S, N[1] + r() * 170 * S, 3.5 * S, 0, TAU); ctx.fill(); } ctx.restore();
  // cardigan front edges + buttons
  ctx.strokeStyle = rgba(cardD, 0.8); ctx.lineWidth = 6 * S; ctx.beginPath(); ctx.moveTo(N[0] - 40 * S, N[1]); ctx.lineTo(N[0] + 14 * S, N[1] + 200 * S); ctx.moveTo(N[0] + 60 * S, N[1]); ctx.lineTo(N[0] + 26 * S, N[1] + 200 * S); ctx.stroke();
  // fabric folds
  ctx.strokeStyle = rgba(cardD, 0.5); ctx.lineWidth = 3 * S;
  for (const [a, b, c] of [[[-110, 120], [-80, 180], [-40, 240]], [[150, 100], [120, 170], [140, 260]], [[-60, 260], [20, 280], [120, 270]]]) { ctx.beginPath(); ctx.moveTo(N[0] + a[0] * S, N[1] + a[1] * S); ctx.quadraticCurveTo(N[0] + b[0] * S, N[1] + b[1] * S, N[0] + c[0] * S, N[1] + c[1] * S); ctx.stroke(); }
  ctx.restore();
  crescent(ctx, body, -4 * S, -2 * S, rgba(Lt.rim.color, 0.7), 1.5);
  // neck
  ctx.fillStyle = rgba(skin); ctx.beginPath(); ctx.moveTo(N[0] - 40 * S, N[1] - 50 * S); ctx.lineTo(N[0] + 48 * S, N[1] - 50 * S); ctx.lineTo(N[0] + 58 * S, N[1] + 4 * S); ctx.lineTo(N[0] - 46 * S, N[1] + 4 * S); ctx.fill();
  softEllipse(ctx, N[0], N[1] - 50 * S, 50 * S, 18 * S, SPEC_MAGGIE.skinShadow, 0.6);
  // small gold cross necklace
  ctx.strokeStyle = 'rgba(230,190,110,0.8)'; ctx.lineWidth = 1.5 * S; ctx.beginPath(); ctx.moveTo(N[0] - 30 * S, N[1] - 6 * S); ctx.quadraticCurveTo(N[0] + 4 * S, N[1] + 40 * S, N[0] + 40 * S, N[1] - 6 * S); ctx.stroke();
  ctx.fillStyle = 'rgba(240,200,120,0.9)'; ctx.fillRect(N[0] + 2 * S, N[1] + 26 * S, 4 * S, 12 * S); ctx.fillRect(N[0] - 2 * S, N[1] + 29 * S, 12 * S, 3.5 * S);
  // head
  ctx.save(); ctx.translate(H[0], H[1]); ctx.scale(S, S);
  drawHead(ctx, SPEC_MAGGIE, Object.assign({ t }, o.pose), Lt);
  ctx.restore();
  return { Lt, N, skin, card, cardD };
}
function maggieArms(ctx, t, o, base) {
  // arms from shoulders to hand targets, sleeves (cardigan) + hands
  const S = o.scale, N = base.N, Lt = base.Lt;
  for (const [side, hand, hang] of [[1, o.handR, o.angR], [-1, o.handL, o.angL]]) {
    if (!hand) continue;
    const sh = [N[0] + (side > 0 ? 150 : -120) * S, N[1] + 40 * S];
    const el = ik2(sh, hand, 96 * S, 88 * S, side > 0 ? -1 : 1).knee;
    const ua = brush(null, [sh, el], 62 * S, 50 * S, null); ctx.fillStyle = rgba(side > 0 ? base.card : mix(base.card, [40, 20, 40], 0.15)); ctx.fill(ua);
    crescent(ctx, ua, 0, 10 * S, rgba(base.cardD, 0.6), 6 * S);
    const fa = brush(null, [el, hand], 50 * S, 36 * S, null); ctx.fillStyle = rgba(base.card); ctx.fill(fa);
    crescent(ctx, fa, 0, 8 * S, rgba(base.cardD, 0.6), 5 * S);
    crescent(ctx, fa, -3 * S, -3 * S, rgba(Lt.rim.color, 0.6), 1);
    drawHand(ctx, { x: hand[0], y: hand[1], ang: hang, s: 0.95 * S * 1.4, side: side > 0 ? 1 : -1, skin: SPEC_MAGGIE.skin, skinShadow: SPEC_MAGGIE.skinShadow, Lt, curl: o.curl || [0.3, 0.35, 0.4, 0.45, 0.5] });
  }
}
// ---------- kneeling tech (3/4, facing screen-right) ----------
function drawTechKneel(ctx, t, o) {
  const H = o.head, S = o.scale;
  const Lt = ROOM.Lt(t, H[0] - 60, H[1], { keyDir: [-0.9, -0.2], rimDir: [-0.9, -0.2], fill: [190, 120, 110], fillK: 0.7, keyBase: 0.15 });
  const shirt = lit(TECH_SHIRT, Lt.key.color, Lt.key.k * 0.8, Lt.fill.color, Lt.fill.k), shirtD = mix(shirt, [10, 14, 26], 0.45);
  const skin = lit(SPEC_TECH.skin, Lt.key.color, Lt.key.k, Lt.fill.color, Lt.fill.k);
  const N = [H[0] - 20 * S, H[1] + 150 * S];
  const br = (o.breath || 0) * 3 * S;
  const body = new Path2D();
  body.moveTo(N[0] - 80 * S, N[1] - br); body.bezierCurveTo(N[0] - 220 * S, N[1] + 20 * S, N[0] - 250 * S, N[1] + 160 * S, N[0] - 240 * S, N[1] + 340 * S);
  body.lineTo(N[0] + 170 * S, N[1] + 360 * S); body.bezierCurveTo(N[0] + 180 * S, N[1] + 160 * S, N[0] + 150 * S, N[1] + 20 * S, N[0] + 60 * S, N[1] - br); body.closePath();
  ctx.fillStyle = rgba(shirt); ctx.fill(body);
  ctx.save(); ctx.clip(body);
  crescent(ctx, body, 90 * S, 0, rgba(shirtD, 0.75), 24 * S);
  ctx.strokeStyle = rgba(shirtD, 0.5); ctx.lineWidth = 4 * S;
  for (const [a, b, c] of [[[-150, 140], [-100, 200], [-40, 220]], [[60, 120], [100, 200], [140, 260]], [[-120, 300], [-20, 280], [100, 300]]]) { ctx.beginPath(); ctx.moveTo(N[0] + a[0] * S, N[1] + a[1] * S); ctx.quadraticCurveTo(N[0] + b[0] * S, N[1] + b[1] * S, N[0] + c[0] * S, N[1] + c[1] * S); ctx.stroke(); }
  texture(ctx, null, TEX.fine, 0.15, 0.6, 'overlay');
  ctx.restore();
  crescent(ctx, body, -7 * S, -4 * S, rgba(Lt.rim.color, 0.9), 2.5);
  // shoulder blade / deltoid form
  softEllipse(ctx, N[0] - 150 * S, N[1] + 60 * S, 80 * S, 50 * S, mix(shirt, [255, 200, 150], 0.25), 0.35);
  softEllipse(ctx, N[0] + 110 * S, N[1] + 50 * S, 60 * S, 40 * S, mix(shirt, [255, 255, 255], 0.1), 0.25);
  // collar + logo
  ctx.fillStyle = rgba(mix(shirt, shirtD, 0.2)); ctx.beginPath(); ctx.moveTo(N[0] - 70 * S, N[1] - 10 * S); ctx.lineTo(N[0] - 10 * S, N[1] + 50 * S); ctx.lineTo(N[0] + 60 * S, N[1] - 8 * S); ctx.lineTo(N[0] + 30 * S, N[1] + 26 * S); ctx.lineTo(N[0] - 10 * S, N[1] + 70 * S); ctx.lineTo(N[0] - 50 * S, N[1] + 24 * S); ctx.fill();
  ctx.fillStyle = rgba(mix(shirt, [240, 236, 228], 0.7)); ctx.beginPath(); ctx.arc(N[0] + 80 * S, N[1] + 110 * S, 16 * S, 0, TAU); ctx.fill();
  ctx.fillStyle = rgba(shirt); ctx.fillRect(N[0] + 76 * S, N[1] + 100 * S, 8 * S, 20 * S); ctx.fillRect(N[0] + 70 * S, N[1] + 106 * S, 20 * S, 8 * S);
  // neck
  ctx.fillStyle = rgba(mix(skin, SPEC_TECH.skinShadow, 0.5)); ctx.beginPath(); ctx.moveTo(N[0] - 44 * S, N[1] - 70 * S); ctx.lineTo(N[0] + 40 * S, N[1] - 66 * S); ctx.lineTo(N[0] + 44 * S, N[1] + 2 * S); ctx.lineTo(N[0] - 50 * S, N[1]); ctx.fill();
  ctx.save(); ctx.translate(H[0], H[1]); ctx.scale(S, S);
  drawHead(ctx, SPEC_TECH, Object.assign({ t }, o.pose), Lt);
  ctx.restore();
  return { Lt, N, skin, shirt, shirtD };
}
function techArms(ctx, t, o, base) {
  const S = o.scale, N = base.N, Lt = base.Lt;
  for (const [side, hand, hang, curl] of [[1, o.handR, o.angR, o.curlR], [-1, o.handL, o.angL, o.curlL]]) {
    if (!hand) continue;
    const sh = [N[0] + (side > 0 ? 130 : -190) * S, N[1] + 50 * S];
    const el = ik2(sh, hand, 100 * S, 94 * S, side > 0 ? -1 : 1).knee;
    const ua = brush(null, [sh, el], 72 * S, 60 * S, null); ctx.fillStyle = rgba(side > 0 ? base.shirt : mix(base.shirt, [10, 14, 26], 0.3)); ctx.fill(ua);
    crescent(ctx, ua, 0, 10 * S, rgba(base.shirtD, 0.6), 6 * S);
    const mid = [lerp(sh[0], el[0], 0.62), lerp(sh[1], el[1], 0.62)];
    const fa = brush(null, [mid, el, hand], 50 * S, 38 * S, null); ctx.fillStyle = rgba(side > 0 ? base.skin : mix(base.skin, [20, 10, 20], 0.25)); ctx.fill(fa);
    const sleeve = brush(null, [sh, mid], 74 * S, 66 * S, null); ctx.fillStyle = rgba(side > 0 ? base.shirt : mix(base.shirt, [10, 14, 26], 0.3)); ctx.fill(sleeve);
    crescent(ctx, fa, 0, 8 * S, rgba(SPEC_TECH.skinShadow, 0.55), 5 * S);
    crescent(ctx, fa, -3 * S, -3 * S, rgba(Lt.rim.color, 0.6), 1);
    drawHand(ctx, { x: hand[0], y: hand[1], ang: hang, s: S * 1.45, side: side > 0 ? 1 : -1, skin: SPEC_TECH.skin, skinShadow: SPEC_TECH.skinShadow, Lt, curl: curl || [0.3, 0.4, 0.45, 0.5, 0.55] });
  }
}
// simple arm: shoulder -> elbow -> hand, sleeve covers upper arm (+ part of forearm for cardigan)
function armSE(ctx, sh, el, hand, o) {
  const S = o.S;
  const ua = brush(null, [sh, [lerp(sh[0], el[0], 0.5), lerp(sh[1], el[1], 0.5) + 4 * S], el], o.uw0 * S, o.uw1 * S, null);
  ctx.fillStyle = rgba(o.sleeve); ctx.fill(ua);
  crescent(ctx, ua, o.shDir[0] * 14 * S, o.shDir[1] * 14 * S, rgba(o.sleeveD, 0.6), 6 * S);
  crescent(ctx, ua, o.rimDir[0] * 3 * S, o.rimDir[1] * 3 * S, rgba(o.rim, 0.6), 1);
  const cuff = [lerp(el[0], hand[0], o.cuff || 0), lerp(el[1], hand[1], o.cuff || 0)];
  const fa = brush(null, [el, hand], o.fw0 * S, o.fw1 * S, null);
  ctx.fillStyle = rgba(o.skin); ctx.fill(fa);
  crescent(ctx, fa, o.shDir[0] * 10 * S, o.shDir[1] * 10 * S, rgba(o.skinD, 0.55), 5 * S);
  crescent(ctx, fa, o.rimDir[0] * 2.5 * S, o.rimDir[1] * 2.5 * S, rgba(o.rim, 0.6), 1);
  if (o.cuff) { const sl = brush(null, [el, cuff], (o.fw0 + 10) * S, (o.fw0 + 6) * S, null); ctx.fillStyle = rgba(o.sleeve); ctx.fill(sl); crescent(ctx, sl, o.shDir[0] * 8 * S, o.shDir[1] * 8 * S, rgba(o.sleeveD, 0.5), 4 * S); }
  // elbow fold
  ctx.strokeStyle = rgba(o.sleeveD, 0.6); ctx.lineWidth = 2 * S; ctx.beginPath(); ctx.arc(el[0], el[1], 10 * S, 0.5, 2.2); ctx.stroke();
}

// mask in hand (screen space) + hose to the machine
function drawMaskObject(ctx, x, y, s, ang, Lt) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(s, s);
  const sil = lit([214, 226, 232], Lt.key.color, Lt.key.k, Lt.fill.color, Lt.fill.k);
  ctx.strokeStyle = rgba(lit([70, 80, 96], Lt.key.color, Lt.key.k, Lt.fill.color, Lt.fill.k)); ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-26, 0); ctx.bezierCurveTo(-60, -10, -70, -50, -40, -70); ctx.moveTo(26, 0); ctx.bezierCurveTo(60, -10, 70, -50, 40, -70); ctx.stroke();
  const fr = new Path2D(); fr.moveTo(-28, 0); fr.quadraticCurveTo(0, 18, 28, 0); fr.quadraticCurveTo(0, -6, -28, 0); fr.closePath();
  ctx.fillStyle = rgba(sil, 0.95); ctx.fill(fr);
  for (const px of [-9, 9]) { ctx.fillStyle = rgba(mix(sil, [255, 255, 255], 0.35), 0.9); ctx.beginPath(); ctx.ellipse(px, -4, 8, 6, 0, 0, TAU); ctx.fill(); }
  crescent(ctx, fr, -2, -2, rgba(Lt.rim.color, 0.8), 0.6);
  ctx.fillStyle = rgba(mix(sil, [200, 220, 230], 0.5)); ctx.beginPath(); ctx.ellipse(0, 14, 9, 8, 0, 0, TAU); ctx.fill();
  ctx.restore();
}
function drawHose(ctx, a, b, sag, t, Lt) {
  const mid = [lerp(a[0], b[0], 0.5) + Math.sin(t * 1.3) * 6, Math.max(a[1], b[1]) + sag + Math.sin(t * 1.7) * 4];
  const pts = qbez(a, mid, b, 30);
  const c = lit([206, 214, 222], Lt.key.color, Lt.key.k, Lt.fill.color, Lt.fill.k);
  ctx.strokeStyle = rgba(c); ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (const p of pts) ctx.lineTo(p[0], p[1]); ctx.stroke();
  ctx.strokeStyle = rgba(mix(c, [80, 90, 110], 0.4), 0.6); ctx.lineWidth = 1.4;
  for (let i = 1; i < pts.length; i++) { const p = pts[i], q = pts[i - 1]; const dx = p[0] - q[0], dy = p[1] - q[1], L = Math.hypot(dx, dy) || 1; ctx.beginPath(); ctx.moveTo(p[0] - dy / L * 7, p[1] + dx / L * 7); ctx.lineTo(p[0] + dy / L * 7, p[1] - dx / L * 7); ctx.stroke(); }
  ctx.strokeStyle = rgba(Lt.rim.color, 0.5); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1] - 7); for (const p of pts) ctx.lineTo(p[0], p[1] - 7); ctx.stroke();
}

// ================= S11: the fitting (two-shot) =================
const S11 = {
  name: 'bedroom-wide', dur: 5.0, fadeIn: 0,
  grade: { lift: [0.04, 0.025, 0.04], gain: [1.04, 0.98, 0.92], contrast: 1.1, sat: 1.06, shadows: [0, -2, 10], highs: [14, 4, -10], bloom: 0.5, halation: 0.35, vignette: 0.5, vigColor: [40, 10, 20] },
  draw(ctx, t) {
    const push = E.inOut(seg(t, 0, 5));
    const z = lerp(1.9, 2.0, push), cx = lerp(990, 995, push), cy = lerp(400, 395, push);
    ctx.translate(FW / 2, FH / 2); ctx.scale(z, z); ctx.translate(-cx + fbm1(t * 0.4) * 2, -cy + fbm1(t * 0.5 + 2) * 1.5);
    ROOM.drawSet(ctx, t);
    ROOM.drawCPAP(ctx, t, 1470, 430, 0);
    // timing
    const give = E.inOut(seg(t, 1.5, 2.5)), lift = E.inOut(seg(t, 3.9, 5.0));
    const lookAt = kf(t, [[0, 0], [2.6, 0], [3.0, 1], [3.8, 1], [4.0, 0]]);
    // mask position: in his hands -> handed to her -> raised toward her nose
    const mask = [lerp(lerp(950, 1010, give), 1080, lift), lerp(lerp(470, 476, give), 420, lift) + Math.sin(t * 1.5) * 2];
    const breath = Math.sin(t * 1.4);
    // ---- poses ----
    const mPose = { yaw: -0.42 + 0.06 * lookAt, pitch: lerp(-0.22, 0.04, lookAt) - 0.1 * give * (1 - lookAt), lookX: lerp(-0.5, -0.9, lookAt), lookY: lerp(0.7, -0.1, lookAt), browIn: lerp(0.55, 0.25, smooth(seg(t, 2.8, 3.6))), smile: kf(t, [[0, 0], [2.9, 0.05], [3.5, 0.3], [5, 0.25]]), squint: 0.1, blink: blinkAt(t, [1.1, 2.8, 4.6]), lid: 0.12 };
    const tPose = { yaw: 0.42, pitch: lerp(-0.12, -0.02, lookAt) - 0.08 * Math.sin(seg(t, 3.0, 3.6) * Math.PI), lookX: lerp(0.4, 0.8, lookAt) - 0.2 * give * (1 - lookAt), lookY: lerp(0.5, 0.0, lookAt), smile: kf(t, [[0, 0.3], [3.2, 0.42], [5, 0.35]]), squint: 0.15, browL: 0.15, browR: 0.12, browIn: 0.1, blink: blinkAt(t, [0.6, 3.3]) };
    const MH = [1200, 300 + breath * 1.5], TH = [770, 330 + breath * 1.2];
    const S = 0.6;
    const MN = [MH[0] + 14 * S, MH[1] + 132 * S], TN = [TH[0] - 20 * S, TH[1] + 150 * S];
    const mLt = ROOM.Lt(t, MH[0], MH[1], { keyDir: [-0.9, -0.2], rimDir: [-0.9, -0.2] });
    const tLt = ROOM.Lt(t, TH[0] - 60, TH[1], { keyDir: [-0.9, -0.2], rimDir: [-0.9, -0.2], fill: [190, 120, 110], fillK: 0.7, keyBase: 0.15 });
    const mCard = lit(MAG_CARD, mLt.key.color, mLt.key.k * 0.8, mLt.fill.color, mLt.fill.k), mCardD = mix(mCard, [40, 20, 40], 0.45);
    const mSkin = mix(lit(SPEC_MAGGIE.skin, mLt.key.color, mLt.key.k * 0.7, mLt.fill.color, mLt.fill.k), SPEC_MAGGIE.skin, 0.25);
    const tShirt = lit(TECH_SHIRT, tLt.key.color, tLt.key.k * 0.8, tLt.fill.color, tLt.fill.k), tShirtD = mix(tShirt, [10, 14, 26], 0.45);
    const tSkin = mix(lit(SPEC_TECH.skin, tLt.key.color, tLt.key.k * 0.55, tLt.fill.color, tLt.fill.k * 0.8), SPEC_TECH.skin, 0.3);
    const hisR = [mask[0] - 30 + give * 10, mask[1] + 28 + 30 * lift], hisL = [mask[0] - 66, mask[1] + 44 - give * 10 + 50 * lift];
    const herL = [lerp(1110, mask[0] + 30, give), lerp(600, mask[1] + 26, give)], herR = [lerp(1170, mask[0] + 62, give), lerp(610, mask[1] + 40, give)];
    // far arms (behind bodies)
    armSE(ctx, [TN[0] - 40 * S, TN[1] + 60 * S], [TN[0] - 10 * S, TN[1] + 250 * S], hisL, { S, sleeve: mix(tShirt, [10, 14, 26], 0.3), sleeveD: tShirtD, skin: mix(tSkin, [20, 10, 20], 0.25), skinD: SPEC_TECH.skinShadow, rim: tLt.rim.color, shDir: [0.6, 0.6], rimDir: [-0.8, -0.4], uw0: 70, uw1: 56, fw0: 46, fw1: 36 });
    drawHand(ctx, { x: hisL[0], y: hisL[1], ang: -0.4, s: S * 1.45, side: -1, skin: SPEC_TECH.skin, skinShadow: SPEC_TECH.skinShadow, Lt: tLt, curl: [0.3, 0.45, 0.5, 0.55, 0.6] });
    armSE(ctx, [MN[0] + 90 * S, MN[1] + 50 * S], [MN[0] + 70 * S, MN[1] + 250 * S], herR, { S, sleeve: mix(mCard, [40, 20, 40], 0.2), sleeveD: mCardD, skin: mSkin, skinD: SPEC_MAGGIE.skinShadow, rim: mLt.rim.color, shDir: [0.6, 0.6], rimDir: [-0.8, -0.4], uw0: 60, uw1: 50, fw0: 38, fw1: 30, cuff: 0.7 });
    // bodies + heads
    const mb = drawMaggieSeated(ctx, t, { head: MH, scale: S, pose: mPose, breath });
    drawHose(ctx, [1400, 420], [mask[0] + 10, mask[1] + 12], 140, t, mb.Lt);
    const tb = drawTechKneel(ctx, t, { head: TH, scale: S, pose: tPose, breath });
    // near arms + hands + mask
    armSE(ctx, [TN[0] + 80 * S, TN[1] + 70 * S], [TN[0] + 130 * S, TN[1] + 250 * S], hisR, { S, sleeve: tShirt, sleeveD: tShirtD, skin: tSkin, skinD: SPEC_TECH.skinShadow, rim: tLt.rim.color, shDir: [0.6, 0.6], rimDir: [-0.8, -0.4], uw0: 80, uw1: 64, fw0: 48, fw1: 36 });
    drawHand(ctx, { x: hisR[0], y: hisR[1], ang: -0.6, s: S * 1.45, side: 1, skin: SPEC_TECH.skin, skinShadow: SPEC_TECH.skinShadow, Lt: tLt, curl: [0.4, 0.5, 0.6, 0.65, 0.7] });
    drawMaskObject(ctx, mask[0], mask[1], 0.9, lerp(0.1, -0.15, give), mb.Lt);
    armSE(ctx, [MN[0] - 100 * S, MN[1] + 50 * S], [MN[0] - 130 * S, MN[1] + 250 * S], herL, { S, sleeve: mCard, sleeveD: mCardD, skin: mSkin, skinD: SPEC_MAGGIE.skinShadow, rim: mLt.rim.color, shDir: [0.6, 0.6], rimDir: [-0.8, -0.4], uw0: 62, uw1: 52, fw0: 38, fw1: 30, cuff: 0.7 });
    drawHand(ctx, { x: herL[0], y: herL[1], ang: Math.PI + 0.6, s: S * 1.35, side: -1, skin: SPEC_MAGGIE.skin, skinShadow: SPEC_MAGGIE.skinShadow, Lt: mLt, curl: [0.3, 0.5, 0.55, 0.6, 0.6] });
    // dust motes in the sunbeams
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    const r = mulberry32(13);
    for (let i = 0; i < 90; i++) { const x = (r() * FW + t * (6 + r() * 8)) % FW, y = (r() * FH + Math.sin(t * 0.5 + i) * 12) % FH; const k = ROOM.bandK(t, x, y); ctx.fillStyle = rgba([255, 214, 160], 0.5 * k * r()); ctx.beginPath(); ctx.arc(x, y, 1 + r() * 2, 0, TAU); ctx.fill(); }
    ctx.restore();
  },
};
addShot(S11);

// soft background for close-ups: the room, defocused
function roomBG(ctx, t, ox, oy, z) {
  layerBlur(ctx, 14, c => { c.save(); c.translate(FW / 2, FH / 2); c.scale(z, z); c.translate(-ox, -oy); ROOM.drawSet(c, t); ROOM.drawCPAP(c, t, 1470, 430, 0); c.restore(); }, 1, 4);
}
// sunlight jalousie bands falling across a close-up
function bandsOverlay(ctx, t, a = 0.22, ang = 0.18, sp = 60, y0 = 0) {
  ctx.save(); ctx.globalCompositeOperation = 'soft-light';
  for (let i = -6; i < 20; i++) {
    const y = y0 + i * sp + Math.sin(t * 0.6) * 3;
    ctx.fillStyle = lgrad(ctx, 0, 0, FW, 0, [[0, '#ffb070', a * 1.6], [0.6, '#ffb070', a], [1, '#ffb070', a * 0.4]]);
    ctx.beginPath(); ctx.moveTo(-100, y); ctx.lineTo(FW + 100, y + FW * ang); ctx.lineTo(FW + 100, y + FW * ang + sp * 0.45); ctx.lineTo(-100, y + sp * 0.45); ctx.fill();
  }
  ctx.restore();
}

// ================= S12: CU — the mask settles; his hand adjusts the strap; air on =================
const S12 = {
  name: 'cu-fit', dur: 2.8,
  grade: { lift: [0.04, 0.025, 0.04], gain: [1.04, 0.98, 0.92], contrast: 1.08, sat: 1.05, shadows: [0, -2, 10], highs: [14, 4, -10], bloom: 0.5, halation: 0.35, vignette: 0.55, vigColor: [40, 10, 20] },
  draw(ctx, t) {
    const z = lerp(1.0, 1.04, t / this.dur);
    roomBG(ctx, t, 1150, 330, 2.2);
    ctx.translate(FW / 2, FH / 2); ctx.scale(z, z); ctx.translate(-FW / 2, -FH / 2);
    const fit = E.out(seg(t, 0, 0.8));
    const tight = E.inOut(seg(t, 1.0, 1.5));
    const airOn = t > 1.85;
    const breath = airOn ? Math.sin((t - 1.85) * 3.2) : 0;
    const S = 2.55, H = [1020, 300 + breath * 3];
    const Lt = ROOM.Lt(t, 1180, 280, { keyDir: [-0.9, -0.2], rimDir: [-0.9, -0.2], keyBase: 0.3 });
    Lt.key.k = Math.min(Lt.key.k, 0.95);
    const mCard = lit(MAG_CARD, Lt.key.color, Lt.key.k * 0.8, Lt.fill.color, Lt.fill.k);
    // shoulders (cardigan) at bottom
    const sh = new Path2D(); sh.moveTo(560, 900); sh.bezierCurveTo(640, 760, 840, 740, 1040, 740); sh.bezierCurveTo(1260, 740, 1460, 780, 1540, 900); sh.closePath();
    drawNeck(ctx, H[0] + 10, H[1], S, SPEC_MAGGIE, Lt, { top: 50, len: 185, w0: 40, w1: 58, dx: 8 });
    ctx.fillStyle = rgba(mCard); ctx.fill(sh); crescent(ctx, sh, 30, 0, rgba(mix(mCard, [40, 20, 40], 0.5), 0.7), 20); crescent(ctx, sh, -5, -3, rgba(Lt.rim.color, 0.7), 2);
    const pose = { yaw: -0.36, pitch: -0.04, roll: 0.03, lookX: kf(t, [[0, -0.2], [0.9, -0.6], [2.2, -0.7]]), lookY: kf(t, [[0, 0.5], [0.9, 0.1]]), blink: Math.max(blinkAt(t, [0.35]), airOn ? E.inOut(seg(t, 1.9, 2.05)) * (1 - E.inOut(seg(t, 2.25, 2.5))) : 0),
      browIn: kf(t, [[0, 0.45], [1.0, 0.35], [1.95, 0.3], [2.1, 0.0], [2.8, 0.1]]), browL: airOn ? 0.25 * smooth(seg(t, 1.95, 2.2)) : 0, browR: airOn ? 0.3 * smooth(seg(t, 1.95, 2.2)) : 0, smile: kf(t, [[0, 0.05], [2.3, 0.05], [2.8, 0.18]]), squint: 0.1, t,
      attach: (c, pr, L) => { c.save(); c.translate(0, (1 - fit) * 60); c.globalAlpha = clamp(fit * 3); drawNasalMask(c, pr, L, { tight, sway: Math.sin(t * 2) * 4 }); c.restore(); } };
    ctx.save(); ctx.translate(H[0], H[1]); ctx.scale(S, S); drawHead(ctx, SPEC_MAGGIE, pose, Lt); ctx.restore();
    // his hand reaching in from the left, pinching the strap tab at her cheek (anticipation pull, then press)
    const reach = E.inOut(seg(t, 0.5, 1.0)), leave = E.inOut(seg(t, 1.7, 2.3));
    const tug = kf(t, [[1.0, 0], [1.15, -10, 'out'], [1.4, 8, 'inOut'], [1.55, 0]]);
    const hx = lerp(240, 640, reach) - leave * 500 + tug, hy = lerp(520, 452, reach) + leave * 60;
    const tLt = { key: { dir: [-0.9, -0.2], color: [255, 170, 110], k: 0.8 }, fill: { color: [190, 130, 120], k: 0.7 }, rim: { dir: [-0.9, -0.3], color: [255, 200, 150], a: 0.8 } };
    const arm = brush(null, [[hx - 520, hy + 70], [hx - 240, hy + 30], [hx, hy]], 120, 86, null);
    ctx.fillStyle = rgba(lit(SPEC_TECH.skin, [255, 170, 110], 0.55, [190, 130, 120], 0.7)); ctx.fill(arm);
    crescent(ctx, arm, 0, 16, rgba(SPEC_TECH.skinShadow, 0.6), 10); crescent(ctx, arm, -3, -4, rgba([255, 200, 150], 0.7), 2);
    drawHand(ctx, { x: hx, y: hy, ang: -0.35, s: 2.9, side: 1, skin: SPEC_TECH.skin, skinShadow: SPEC_TECH.skinShadow, Lt: tLt, curl: [0.5, 0.55, 0.75, 0.9, 1.0] });
    // her fingers lightly holding the mask frame, then letting go
    const hold = 1 - E.inOut(seg(t, 1.3, 1.9));
    if (hold > 0.01) drawHand(ctx, { x: 1190 + 30 * (1 - hold), y: 560 + 200 * (1 - hold), ang: -2.4, s: 2.8, side: -1, skin: SPEC_MAGGIE.skin, skinShadow: SPEC_MAGGIE.skinShadow, Lt, curl: [0.4, 0.6, 0.7, 0.75, 0.8] });
    bandsOverlay(ctx, t, 0.2);
    // CPAP display light spill (cool) once air is on
    if (airOn) glow(ctx, 1700, 760, 300, [100, 190, 255], 0.12 * smooth(seg(t, 1.85, 2.2)), 'screen');
  },
};
addShot(S12);

// ================= S13: CU — she breathes, looks up at him, and smiles =================
const S13 = {
  name: 'cu-smile', dur: 2.9,
  grade: S12.grade,
  draw(ctx, t) {
    roomBG(ctx, t, 1250, 300, 2.6);
    const z = lerp(1.0, 1.05, E.sine(t / this.dur));
    ctx.translate(FW / 2, FH / 2); ctx.scale(z, z); ctx.translate(-FW / 2, -FH / 2);
    const breath = Math.sin(t * 2.4);
    const S = 2.75, H = [990, 330 + breath * 3];
    const Lt = ROOM.Lt(t, 1180, 280, { keyDir: [-0.9, -0.25], rimDir: [-0.9, -0.2], keyBase: 0.35 });
    Lt.key.k = Math.min(Lt.key.k, 0.95);
    const mCard = lit(MAG_CARD, Lt.key.color, Lt.key.k * 0.8, Lt.fill.color, Lt.fill.k);
    drawNeck(ctx, H[0] + 10, H[1], S, SPEC_MAGGIE, Lt, { top: 50, len: 170, w0: 40, w1: 58, dx: 6 });
    const sh = new Path2D(); sh.moveTo(500, 900); sh.bezierCurveTo(600, 780, 820, 770, 1010, 770 - breath * 4); sh.bezierCurveTo(1240, 770 - breath * 4, 1460, 800, 1560, 900); sh.closePath();
    ctx.fillStyle = rgba(mCard); ctx.fill(sh); crescent(ctx, sh, 30, 0, rgba(mix(mCard, [40, 20, 40], 0.5), 0.7), 20); crescent(ctx, sh, -5, -3, rgba(Lt.rim.color, 0.7), 2);
    const smileT = smooth(seg(t, 1.25, 2.0));
    const pose = { yaw: -0.24 + smileT * 0.03, pitch: kf(t, [[0, -0.12], [1.0, 0.02], [2.9, 0.04]]), roll: smileT * 0.07, t,
      lookX: kf(t, [[0, -0.2], [0.95, -0.2], [1.05, -0.75, 'out'], [2.9, -0.7]]), lookY: kf(t, [[0, 0.4], [1.0, 0.4], [1.1, -0.1, 'out']]),
      blink: Math.max(kf(t, [[0, 0.85], [0.75, 0.85], [0.95, 0, 'out']]), blinkAt(t, [2.45])), lid: 0.08,
      smile: kf(t, [[0, 0.1], [1.2, 0.12], [1.9, 0.92, 'out'], [2.9, 0.85]]), squint: kf(t, [[0, 0.1], [1.25, 0.1], [2.0, 0.55, 'out'], [2.9, 0.5]]), cheek: smileT * 0.5,
      browIn: kf(t, [[0, 0.2], [1.1, 0.15], [1.6, 0.35], [2.9, 0.25]]), browL: smileT * 0.2, browR: smileT * 0.25,
      attach: (c, pr, L) => drawNasalMask(c, pr, L, { tight: 1, sway: Math.sin(t * 2) * 3 }) };
    ctx.save(); ctx.translate(H[0], H[1]); ctx.scale(S, S); drawHead(ctx, SPEC_MAGGIE, pose, Lt); ctx.restore();
    bandsOverlay(ctx, t, 0.22, 0.2, 64, 30);
    // warm glow rim on her silver hair from the window
    glow(ctx, 760, 160, 260, [255, 180, 120], 0.12, 'screen');
  },
};
addShot(S13);

// ================= S14: CU — he sees it, and nods =================
const S14 = {
  name: 'cu-nod', dur: 2.3,
  grade: S12.grade,
  draw(ctx, t) {
    roomBG(ctx, t, 700, 300, 2.6);
    const z = lerp(1.03, 1.0, E.out(t / this.dur));
    ctx.translate(FW / 2, FH / 2); ctx.scale(z, z); ctx.translate(-FW / 2, -FH / 2);
    const S = 2.6, H = [910, 330];
    const Lt = { key: { dir: [0.9, -0.2], color: [255, 176, 120], k: 0.75 }, fill: { color: [200, 130, 120], k: 0.6 }, rim: { dir: [-0.9, -0.25], color: [255, 196, 140], a: 0.9, w: 6 } };
    const shirt = lit(TECH_SHIRT, Lt.key.color, 0.6, Lt.fill.color, 0.7);
    drawNeck(ctx, H[0] - 8, H[1], S, SPEC_TECH, Lt, { top: 62, len: 165, w0: 50, w1: 66, dx: -6 });
    const sh = new Path2D(); sh.moveTo(300, 900); sh.bezierCurveTo(420, 770, 700, 740, 910, 740); sh.bezierCurveTo(1140, 740, 1400, 790, 1520, 900); sh.closePath();
    ctx.fillStyle = rgba(shirt); ctx.fill(sh); crescent(ctx, sh, 30, 0, rgba(mix(shirt, [10, 14, 26], 0.5), 0.7), 20); crescent(ctx, sh, -6, -3, rgba(Lt.rim.color, 0.8), 2);
    ctx.fillStyle = rgba(mix(shirt, [10, 14, 26], 0.2)); ctx.beginPath(); ctx.moveTo(780, 742); ctx.lineTo(910, 830); ctx.lineTo(1040, 742); ctx.lineTo(990, 790); ctx.lineTo(910, 850); ctx.lineTo(830, 790); ctx.fill();
    // nod: anticipation (slight lift) -> down -> up past rest -> settle (spring)
    const nodT = tt => tt < 0.55 ? 0 : tt < 0.68 ? 0.05 : tt < 1.05 ? -0.24 : 0;
    const pitch = spring(nodT, t, 2.3, 0.42) - 0.04;
    const pose = { yaw: 0.36, pitch, roll: -0.03, t, lookX: 0.6, lookY: -0.05 - pitch * 0.6,
      blink: blinkAt(t, [0.98], 0.22), smile: kf(t, [[0, 0.25], [0.5, 0.3], [1.1, 0.62, 'out'], [2.3, 0.55]]), squint: kf(t, [[0, 0.15], [1.1, 0.4], [2.3, 0.35]]),
      browL: kf(t, [[0, 0.1], [0.6, 0.3], [1.2, 0.15]]), browR: kf(t, [[0, 0.1], [0.6, 0.28], [1.2, 0.14]]), browIn: 0.12, cheek: 0.3 };
    ctx.save(); ctx.translate(H[0], H[1] - pitch * 40); ctx.scale(S, S); drawHead(ctx, SPEC_TECH, pose, Lt); ctx.restore();
    bandsOverlay(ctx, t, 0.16, 0.2, 64, 0);
  },
};
addShot(S14);

// ================= END: dusk exterior, the window glowing; title =================
const SEND = {
  name: 'end', dur: 3.8, xfade: 0.8, fadeOut: 0.7,
  grade: { lift: [0.03, 0.03, 0.06], gain: [1.0, 0.98, 1.0], contrast: 1.1, sat: 1.05, shadows: [-4, 0, 16], highs: [12, 4, -6], bloom: 0.55, halation: 0.35, vignette: 0.55 },
  draw(ctx, t) {
    const pull = E.out(seg(t, 0, 3.8));
    const cam = { x: lerp(1200, 1150, pull), y: lerp(300, 330, pull), z: lerp(1.25, 1.0, pull) };
    TAV.draw(ctx, t + 40, cam, {
      kind: 'dusk', lockerLED: 'green', lockerOpen: 0,
      front: (c) => {
        VAN.draw(c, 1240 - 280, TAV.GROUND + 92, 0.56, { t, wheelAngle: 0, detail: true, spinBlur: 0, lightsGlow: 0,
          L: { key: '#ff9a70', keyK: 0.2, amb: '#6a72a0', ambK: 0.75, rim: '#ffb890', skyTop: '#3a4a78', skyHor: '#e8907a', ground: '#7a6a70', groundDark: '#2a2838', glass: [20, 22, 34], shadow: [20, 16, 30] } });
        // porch light on
        glow(c, 900, 140, 120, [255, 200, 130], 0.5, 'screen');
        c.fillStyle = '#ffe4b0'; c.beginPath(); c.arc(900, 140, 6, 0, TAU); c.fill();
      },
    });
  },
  overlay(ctx, t) {
    const a1 = smooth(seg(t, 0.5, 1.4)), a2 = smooth(seg(t, 1.5, 2.4));
    ctx.save(); ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(10,8,20,0.6)'; ctx.shadowBlur = 24;
    ctx.fillStyle = `rgba(255,244,230,${a1})`; ctx.font = 'italic 500 60px Cormorant';
    ctx.fillText('The tools will change.', FW / 2, 120);
    ctx.fillStyle = `rgba(255,236,214,${a2})`; ctx.font = 'italic 600 60px Cormorant';
    ctx.fillText('The care stays human.', FW / 2, 196);
    ctx.restore();
  },
};
addShot(SEND);
