// Tavernier stilt-house set: S8 (van pulls up, drone arrives), S9 (porch drop). Also used by stairs + end card.
'use strict';
const TAV = {
  GROUND: 650, FLOOR: 330, EAVE: 118,
  pal(kind) {
    if (kind === 'dusk') return {
      kind, sky: [[0, '#1f2c52'], [0.45, '#4a4a78'], [0.75, '#b0708a'], [0.92, '#f0a070'], [1, '#ffc890']],
      sun: null, key: [255, 150, 110], keyK: 0.25, amb: [90, 100, 150], ambK: 0.6, rim: [255, 170, 130],
      siding: [242, 222, 160], trim: [244, 238, 226], shutter: [52, 140, 146], roof: [180, 184, 190], conc: [182, 174, 164], wood: [150, 124, 98], ground: [190, 176, 156],
      cloudLit: '#f4a888', cloudMid: '#9a6a8a', cloudShadow: '#4a4a74', cloudRim: '#ffc8a0', water: [[0, '#d48a78'], [0.3, '#5a5a86'], [1, '#2a3458']], leafLit: [90, 110, 80], leafDark: [20, 34, 34], windowGlow: 1,
    };
    return {
      kind, sky: [[0, '#5e86b0'], [0.4, '#b4a6b8'], [0.7, '#f0b48c'], [0.9, '#ffcf8c'], [1, '#ffe2a8']],
      sun: [140, 330], key: [255, 190, 120], keyK: 1.0, amb: [120, 140, 180], ambK: 0.55, rim: [255, 226, 180],
      siding: [242, 222, 160], trim: [244, 238, 226], shutter: [52, 140, 146], roof: [180, 184, 190], conc: [182, 174, 164], wood: [158, 130, 100], ground: [214, 200, 178],
      cloudLit: '#ffd8a4', cloudMid: '#d8a29a', cloudShadow: '#8a809e', cloudRim: '#fff0d0', water: [[0, '#f2d0a4'], [0.2, '#5aaab0'], [1, '#2a9a9e']], leafLit: [150, 170, 70], leafDark: [30, 70, 50], windowGlow: 0,
    };
  },
  init(kind) {
    this.plates = this.plates || {};
    if (this.plates[kind]) return this.plates[kind];
    const P = this.pal(kind);
    const W2 = 2600, sky = mkCanvas(W2, 700), x = ctxOf(sky);
    x.fillStyle = vgrad(x, 0, 560, P.sky); x.fillRect(0, 0, W2, 700);
    if (P.sun) { x.fillStyle = rgrad(x, P.sun[0], P.sun[1], 0, 900, [[0, '#fff4d8', 1], [0.06, '#ffdc9c', 0.8], [0.3, '#f8a870', 0.3], [1, '#f8a870', 0]]); x.fillRect(0, 0, W2, 700); }
    paintNoiseClouds(x, W2, 560, P, P.sun || [200, 600], [
      { y0: 0.05, y1: 0.5, sx: 520, sy: 44, thr: 0.6, amt: 0.1, sharp: 2.6, seed: 61, alpha: 0.8 },
      { y0: 0.55, y1: 0.98, sx: 280, sy: 60, thr: 0.52, amt: 0.14, sharp: 3.6, seed: 62 }], { blur: 1, sunR: 700, highBias: 0.3 });
    if (kind === 'dusk') { const r = mulberry32(3); for (let i = 0; i < 120; i++) { x.fillStyle = rgba([255, 250, 240], r() * 0.8 * (1 - r())); x.beginPath(); x.arc(r() * W2, r() * 260, r() * 1.4 + 0.3, 0, TAU); x.fill(); } }
    // far water + raised US-1 embankment with seawall + mangroves
    x.fillStyle = vgrad(x, 540, 700, P.water); x.fillRect(0, 540, W2, 160);
    paintKeysStrip(x, W2, 541, { keys: kind === 'dusk' ? '#2c3048' : '#7c8a8a' }, 71, { maxH: 12 });
    // raised highway embankment far back
    x.fillStyle = kind === 'dusk' ? '#3a3a58' : '#a69c9c'; x.fillRect(0, 556, W2, 10);
    x.fillStyle = kind === 'dusk' ? '#2a2a44' : '#8c8488'; x.fillRect(0, 566, W2, 8);
    for (let i = 0; i < 40; i++) { x.fillStyle = kind === 'dusk' ? '#3a3a58' : '#968c90'; x.fillRect(i * 70, 546, 1.5, 12); }
    this.plates[kind] = { sky, P }; return this.plates[kind];
  },
  // world draw. cam: {x,y,z} world point at screen center and zoom. t: time. o: dynamic state
  draw(ctx, t, cam, o = {}) {
    const kind = o.kind || 'gold';
    const { sky, P } = this.init(kind);
    const G = this.GROUND, F = this.FLOOR;
    // sky plate with mild parallax
    ctx.save();
    const par = (k) => { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.translate(FW / 2, FH / 2); ctx.scale(lerp(1, cam.z, k), lerp(1, cam.z, k)); ctx.translate(-(lerp(1100, cam.x, k)), -(lerp(380, cam.y, k))); };
    par(0.15); ctx.fillStyle = rgba(hex(P.water[P.water.length - 1][1])); ctx.fillRect(-2000, 600, 7000, 3000); ctx.drawImage(sky, -100, -40);
    if (P.sun) { glow(ctx, P.sun[0] - 100, P.sun[1] - 40, 140, [255, 240, 200], 0.9, 'screen'); ctx.fillStyle = '#fff8e8'; ctx.beginPath(); ctx.arc(P.sun[0] - 100, P.sun[1] - 40, 20, 0, TAU); ctx.fill(); }
    // distant stilt houses (mid parallax)
    par(0.45);
    const r = mulberry32(5);
    const dof = Math.max(0, (cam.z - 1.3) * 3.5);
    layerBlur(ctx, dof, ctx => {
    for (let i = 0; i < 9; i++) {
      const hx = -400 + i * 380 + r() * 120, hw = 120 + r() * 80, hy = 560 - 40 - r() * 20;
      const pastel = [[240, 190, 170], [180, 220, 200], [240, 230, 180], [190, 210, 235]][i % 4];
      const c = kind === 'dusk' ? [62, 62, 92] : mix(pastel, [235, 190, 170], 0.45);
      ctx.fillStyle = rgba(mix(c, [40, 40, 60], 0.3)); for (let k = 0; k < 4; k++) ctx.fillRect(hx + k * hw / 3.2, hy, 5, 70);
      ctx.fillStyle = rgba(c); ctx.fillRect(hx, hy - 60, hw, 60);
      ctx.fillStyle = rgba(mix(c, [255, 255, 255], 0.2)); ctx.beginPath(); ctx.moveTo(hx - 8, hy - 60); ctx.lineTo(hx + hw / 2, hy - 100); ctx.lineTo(hx + hw + 8, hy - 60); ctx.fill();
      if (kind === 'dusk' && r() < 0.6) { ctx.fillStyle = rgba([255, 200, 120], 0.9); ctx.fillRect(hx + hw * 0.3, hy - 40, 14, 16); glow(ctx, hx + hw * 0.3 + 7, hy - 32, 30, [255, 180, 100], 0.4); }
      ctx.fillStyle = rgba(mix(c, [40, 50, 70], 0.4)); ctx.fillRect(hx + hw * 0.2, hy - 44, 16, 20); ctx.fillRect(hx + hw * 0.6, hy - 44, 16, 20);
      ctx.fillStyle = rgba(mix(c, [60, 60, 80], 0.25)); ctx.fillRect(hx - 6, hy, hw + 12, 6);
      paintBush(ctx, hx + hw * 0.5, 590, 200, 40, { leafDark: P.leafDark, leafLit: mix(P.leafLit, [150, 150, 170], 0.4) }, 40 + i, t, { leaf: 9, n: 50 });
    }
    paintPalm(ctx, 300, 640, 560, 0.12, t, this.palmPal(P), 3, { litSide: -1, wind: tt => 0.6 + 0.4 * fbm1(tt * 0.6) });
    }, 1, 2);
    // seawall + canal edge behind the street
    ctx.fillStyle = kind === 'dusk' ? '#3c3c58' : '#c8bcae'; ctx.fillRect(-1000, 600, 4000, 22);
    ctx.fillStyle = kind === 'dusk' ? '#5a5a78' : '#efe2cc'; ctx.fillRect(-1000, 598, 4000, 4);
    ctx.restore();
    // ---- main plane ----
    ctx.save();
    ctx.translate(FW / 2, FH / 2); ctx.scale(cam.z, cam.z); ctx.translate(-cam.x, -cam.y);
    // ground: street + crushed-coral yard
    ctx.fillStyle = vgrad(ctx, 620, 900, [[0, mix(P.ground, [120, 110, 120], 0.3)], [0.15, P.ground], [1, mix(P.ground, [80, 70, 70], 0.2)]]); ctx.fillRect(-1000, 620, 4000, 500);
    texture(ctx, new Path2D('M-1000 620H3000V1200H-1000Z'), TEX.paper, 0.35, 1.2, 'soft-light');
    // street edge & curb
    ctx.fillStyle = rgba(mix(P.ground, [60, 60, 70], 0.4)); ctx.fillRect(-1000, 700, 4000, 260);
    ctx.fillStyle = rgba(mix(P.ground, [255, 255, 255], 0.2)); ctx.fillRect(-1000, 696, 4000, 6);
    ctx.fillStyle = rgba([240, 220, 140], 0.6); for (let i = -10; i < 40; i++) ctx.fillRect(i * 160, 800, 80, 5);
    // house shadow on ground (sun from left -> shadow to the right)
    ctx.save(); ctx.filter = 'blur(10px)'; ctx.fillStyle = rgba([40, 30, 60], kind === 'dusk' ? 0.25 : 0.4);
    ctx.beginPath(); ctx.moveTo(700, G - 4); ctx.lineTo(1650, G - 4); ctx.lineTo(2300, G + 40); ctx.lineTo(1100, G + 44); ctx.fill(); ctx.restore();
    this.drawHouse(ctx, t, P, o);
    ctx.restore();
  },
  palmPal(P) { return { trunk: mix([150, 126, 100], P.key, 0.1), trunkDark: [80, 62, 52], trunkLit: mix([230, 190, 140], P.rim, 0.4), nut: [110, 90, 40], frond: mix([70, 110, 50], P.leafDark, 0.3), frondLit: mix([170, 180, 70], P.rim, 0.25), frondDark: P.leafDark, rachis: [150, 150, 80] }; },
  drawHouse(ctx, t, P, o) {
    const G = this.GROUND, F = this.FLOOR, EV = this.EAVE;
    const L = (c, k) => lit(c, P.key, (k == null ? 1 : k) * P.keyK, P.amb, P.ambK);
    const H0 = 880, H1 = 1620; // house body x-range
    // ---- piles + bracing ----
    const piles = [720, 900, 1080, 1260, 1440, 1600];
    for (const px of piles) {
      const p = new Path2D(); p.rect(px - 13, F + 22, 26, G - F - 20);
      ctx.fillStyle = lgrad(ctx, px - 13, 0, px + 13, 0, [[0, L(P.conc, 1.1)], [0.35, L(P.conc, 0.6)], [1, L(P.conc, 0.25)]]); ctx.fill(p);
      // storm high-water mark + algae stain
      ctx.fillStyle = rgba([90, 100, 80], 0.45); ctx.fillRect(px - 13, G - 120, 26, 4);
      ctx.fillStyle = vgrad(ctx, G - 116, G, [[0, [110, 100, 80], 0.25], [1, [70, 70, 60], 0.45]]); ctx.fillRect(px - 13, G - 116, 26, 116);
    }
    ctx.strokeStyle = rgba(L(P.wood, 0.5)); ctx.lineWidth = 9;
    for (let i = 0; i < piles.length - 1; i++) { ctx.beginPath(); ctx.moveTo(piles[i], F + 40); ctx.lineTo(piles[i + 1], G - 60); ctx.stroke(); }
    // under-house: lattice, kayak, bike, a water heater on a platform
    ctx.fillStyle = rgba([60, 50, 60], 0.35); ctx.fillRect(900, F + 22, 720, G - F - 22);
    ctx.fillStyle = rgba(L([235, 200, 60], 0.7)); ctx.beginPath(); ctx.ellipse(1240, F + 70, 160, 16, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = rgba([160, 120, 30]); ctx.fillRect(1100, F + 66, 280, 6);
    ctx.strokeStyle = rgba([40, 40, 48], 0.8); ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(1470, G - 36, 34, 0, TAU); ctx.arc(1560, G - 36, 34, 0, TAU); ctx.moveTo(1470, G - 36); ctx.lineTo(1510, G - 80); ctx.lineTo(1560, G - 36); ctx.stroke();
    // ---- floor platform / fascia ----
    ctx.fillStyle = rgba(L(P.trim, 0.7)); ctx.fillRect(660, F, H1 - 660 + 20, 24);
    ctx.fillStyle = rgba([60, 50, 60], 0.35); ctx.fillRect(660, F + 20, H1 - 660 + 20, 6);
    // ---- walls (gable end faces camera) ----
    const wall = new Path2D(); wall.rect(H0, EV, H1 - H0, F - EV);
    const sidC = L(P.siding, 0.9);
    ctx.fillStyle = lgrad(ctx, H0, 0, H1, 0, [[0, mix(sidC, P.rim, 0.25)], [0.5, sidC], [1, mix(sidC, [60, 60, 90], 0.25)]]); ctx.fill(wall);
    // lap siding lines
    ctx.save(); ctx.clip(wall);
    for (let y = EV + 14; y < F; y += 15) { ctx.fillStyle = rgba(mix(sidC, [80, 60, 50], 0.35), 0.55); ctx.fillRect(H0, y, H1 - H0, 2); ctx.fillStyle = rgba([255, 255, 255], 0.12); ctx.fillRect(H0, y + 2, H1 - H0, 1); }
    texture(ctx, null, TEX.blotch, 0.18, 1.2, 'soft-light');
    // eave shadow on wall
    ctx.fillStyle = vgrad(ctx, EV, EV + 50, [[0, [40, 30, 50], 0.45], [1, [40, 30, 50], 0]]); ctx.fillRect(H0, EV, H1 - H0, 50);
    ctx.restore();
    // gable
    const gable = new Path2D(); gable.moveTo(H0 - 10, EV); gable.lineTo((H0 + H1) / 2, EV - 150); gable.lineTo(H1 + 10, EV); gable.closePath();
    ctx.fillStyle = rgba(mix(sidC, [255, 240, 220], 0.08)); ctx.fill(gable);
    ctx.save(); ctx.clip(gable); for (let x = H0; x < H1; x += 16) { ctx.fillStyle = rgba(mix(sidC, [80, 60, 50], 0.3), 0.5); ctx.fillRect(x, EV - 160, 2, 160); } ctx.restore();
    // gable vent
    ctx.fillStyle = rgba(L(P.trim, 0.8)); ctx.beginPath(); ctx.moveTo((H0 + H1) / 2 - 40, EV - 20); ctx.lineTo((H0 + H1) / 2, EV - 70); ctx.lineTo((H0 + H1) / 2 + 40, EV - 20); ctx.fill();
    // metal roof edges (5V crimp) with sky reflection
    const roofEdge = (x0, y0, x1, y1) => { const b = brush(null, [[x0, y0], [x1, y1]], 16, 16, null); ctx.fillStyle = lgrad(ctx, x0, y0, x1, y1, [[0, mix(P.roof, P.rim, 0.5)], [1, mix(P.roof, [90, 90, 120], 0.3)]]); ctx.fill(b); ctx.fillStyle = rgba(P.rim, 0.8); ctx.fillRect(Math.min(x0, x1), Math.min(y0, y1) - 9, 0, 0); };
    roofEdge(H0 - 40, EV + 14, (H0 + H1) / 2, EV - 160); roofEdge((H0 + H1) / 2, EV - 160, H1 + 40, EV + 14);
    ctx.strokeStyle = rgba(P.rim, 0.9); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(H0 - 40, EV + 5); ctx.lineTo((H0 + H1) / 2, EV - 169); ctx.stroke();
    ctx.fillStyle = rgba(L(P.trim, 0.8)); ctx.fillRect(H0 - 6, EV, 10, F - EV); ctx.fillRect(H1 - 4, EV, 10, F - EV);
    // ---- windows with Bahama shutters ----
    const win = (wx, wy, ww, wh, glowK) => {
      ctx.fillStyle = rgba(L(P.trim, 0.85)); ctx.fillRect(wx - 8, wy - 8, ww + 16, wh + 16);
      const g = new Path2D(); g.rect(wx, wy, ww, wh);
      ctx.fillStyle = glowK ? vgrad(ctx, wy, wy + wh, [[0, [255, 190, 110]], [1, [240, 150, 80]]]) : vgrad(ctx, wy, wy + wh, [[0, [70, 90, 110]], [1, [40, 50, 66]]]); ctx.fill(g);
      if (!glowK) { ctx.fillStyle = rgba(P.rim, 0.25); ctx.beginPath(); ctx.moveTo(wx, wy + wh * 0.6); ctx.lineTo(wx + ww * 0.5, wy); ctx.lineTo(wx + ww * 0.75, wy); ctx.lineTo(wx, wy + wh); ctx.fill(); }
      ctx.fillStyle = rgba(L(P.trim, 0.8)); ctx.fillRect(wx + ww / 2 - 3, wy, 6, wh); ctx.fillRect(wx, wy + wh / 2 - 3, ww, 6);
      // propped Bahama shutter above
      ctx.save(); ctx.translate(wx - 14, wy - 10); ctx.transform(1, 0, 0.0, 1, 0, 0);
      const sh = new Path2D(); sh.moveTo(0, 0); sh.lineTo(ww + 28, 0); sh.lineTo(ww + 40, -46); sh.lineTo(-12, -46); sh.closePath();
      ctx.fillStyle = rgba(L(P.shutter, 0.9)); ctx.fill(sh);
      ctx.strokeStyle = rgba(mix(L(P.shutter, 0.9), [10, 20, 30], 0.4)); ctx.lineWidth = 2; for (let k = 6; k < 46; k += 7) { ctx.beginPath(); ctx.moveTo(-12 + k * 0.26, -k); ctx.lineTo(ww + 40 - k * 0.26, -k); ctx.stroke(); }
      ctx.restore();
      ctx.fillStyle = rgba([30, 30, 40], 0.3); ctx.fillRect(wx - 8, wy - 8, ww + 16, 20);
      if (glowK) glow(ctx, wx + ww / 2, wy + wh / 2, ww * 1.6, [255, 170, 90], 0.5 * glowK);
    };
    win(1130, 170, 110, 120, P.windowGlow); win(1380, 170, 110, 120, P.windowGlow * 0.7);
    // front door (on porch)
    ctx.fillStyle = rgba(L(P.trim, 0.8)); ctx.fillRect(946, 150, 110, F - 150);
    ctx.fillStyle = rgba(L(P.shutter, 0.8)); ctx.fillRect(956, 160, 90, F - 160);
    ctx.fillStyle = rgba(L([170, 200, 210], 0.7)); ctx.fillRect(968, 172, 66, 60);
    ctx.fillStyle = rgba([220, 190, 120]); ctx.beginPath(); ctx.arc(1034, 250, 4, 0, TAU); ctx.fill();
    // house number + small sign
    ctx.fillStyle = rgba([40, 40, 50], 0.8); ctx.font = '600 20px InterL'; ctx.fillText('112', 1070, 170);
    // ---- porch: deck + railing across the front, hanging orchids ----
    this.drawOrchids(ctx, t, P, o);
    // ---- the stairs (two flights + landing) ----
    this.drawStairs(ctx, t, P, o, 'back');
    // locker
    this.drawLocker(ctx, t, P, o);
    if (o.beforeRail) o.beforeRail(ctx);
    // porch railing
    const railTop = F - 70;
    ctx.fillStyle = rgba(L(P.trim, 0.9)); ctx.fillRect(860, railTop, H1 - 860 + 20, 9);
    ctx.fillStyle = rgba(L(P.trim, 0.75));
    for (let x = 866; x < H1 + 10; x += 22) ctx.fillRect(x, railTop + 6, 7, F - railTop - 6);
    ctx.fillStyle = rgba(P.rim, 0.8); ctx.fillRect(860, railTop, H1 - 860 + 20, 2);
    this.drawStairs(ctx, t, P, o, 'front');
    if (o.front) o.front(ctx);
    // ---- foreground: sea grape + mailbox + utility wire ----
    paintBush(ctx, o.bushX || 330, G + 10, 260, 90, { leafDark: P.leafDark, leafLit: P.leafLit }, 9, t, { leaf: 13, n: 90, sway: 2, litSide: -0.6 });
    paintBush(ctx, 1840, G + 20, 300, 120, { leafDark: P.leafDark, leafLit: P.leafLit }, 12, t, { leaf: 14, n: 110, sway: 2, litSide: -0.6 });
    ctx.fillStyle = rgba(L([200, 200, 205], 0.8)); ctx.fillRect(600, G - 90, 8, 90); ctx.fillStyle = rgba(L([70, 120, 130], 0.9)); ctx.beginPath(); ctx.roundRect(584, G - 120, 44, 32, 8); ctx.fill();
    // utility pole & sagging wires (sway)
    ctx.fillStyle = rgba(L([120, 100, 80], 0.6)); ctx.fillRect(2000, -200, 14, G + 200);
    ctx.strokeStyle = rgba([30, 30, 40], 0.6); ctx.lineWidth = 2;
    for (let k = 0; k < 3; k++) { const sag = 70 + k * 10 + Math.sin(t * 1.3 + k) * 4; ctx.beginPath(); ctx.moveTo(-400, -60 + k * 22); ctx.quadraticCurveTo(800, -60 + k * 22 + sag * 2, 2007, -150 + k * 22); ctx.stroke(); }
  },
  drawOrchids(ctx, t, P, o) {
    const F = this.FLOOR;
    const wash = o.wash || 0;
    for (const [hx, ph] of [[1120, 0], [1290, 1.3], [1470, 2.1]]) {
      const sw = Math.sin(t * 1.1 + ph) * 0.03 + wash * (Math.sin(t * 9 + ph) * 0.12 + 0.08);
      ctx.save(); ctx.translate(hx, this.EAVE + 4); ctx.rotate(sw);
      ctx.strokeStyle = rgba([60, 50, 40], 0.8); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-14, 60); ctx.moveTo(0, 0); ctx.lineTo(14, 60); ctx.stroke();
      ctx.fillStyle = rgba(lit([120, 80, 50], P.key, P.keyK, P.amb, P.ambK)); ctx.beginPath(); ctx.moveTo(-18, 60); ctx.lineTo(18, 60); ctx.lineTo(12, 82); ctx.lineTo(-12, 82); ctx.fill();
      // leaves + flower spray (overlapping action: spike lags the basket)
      ctx.fillStyle = rgba(lit([60, 110, 60], P.key, P.keyK, P.amb, P.ambK)); for (const a of [-0.6, 0.4, 0.9]) { ctx.beginPath(); ctx.ellipse(Math.cos(a) * 16, 62 + Math.sin(a) * 4, 16, 5, a, 0, TAU); ctx.fill(); }
      const lag = Math.sin(t * 1.1 + ph - 0.6) * 0.06 + wash * Math.sin(t * 9 + ph - 0.8) * 0.2;
      ctx.translate(4, 60); ctx.rotate(-0.5 - lag);
      ctx.strokeStyle = rgba([80, 110, 60]); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(20, -30, 40, -26); ctx.stroke();
      for (let k = 0; k < 5; k++) {
        const fx = 10 + k * 7.5, fy = -14 - Math.sin(k / 4 * 2.6) * 14;
        ctx.fillStyle = rgba(lit(ph > 1 ? [232, 120, 190] : [250, 244, 250], P.key, P.keyK, P.amb, P.ambK));
        for (let pi = 0; pi < 5; pi++) { const a = pi / 5 * TAU + k; ctx.beginPath(); ctx.ellipse(fx + Math.cos(a) * 4, fy + Math.sin(a) * 4, 4.5, 2.6, a, 0, TAU); ctx.fill(); }
        ctx.fillStyle = rgba([240, 200, 60]); ctx.beginPath(); ctx.arc(fx, fy, 1.6, 0, TAU); ctx.fill();
      }
      ctx.restore();
    }
  },
  // stairs geometry: flight1 (430,G)->(620,490), landing 620..700 @490, flight2 (700,490)->(870,F)
  stairY(x) {
    const G = this.GROUND, F = this.FLOOR;
    if (x <= 430) return G; if (x <= 620) return lerp(G, 490, (x - 430) / 190);
    if (x <= 700) return 490; if (x <= 870) return lerp(490, F, (x - 700) / 170); return F;
  },
  stepY(x) { // quantized to treads
    const G = this.GROUND, F = this.FLOOR;
    if (x <= 430) return G;
    if (x <= 620) { const n = 9, i = Math.min(n, Math.ceil((x - 430) / (190 / n))); return G - i * (G - 490) / n; }
    if (x <= 700) return 490;
    if (x <= 870) { const n = 9, i = Math.min(n, Math.ceil((x - 700) / (170 / n))); return 490 - i * (490 - F) / n; }
    return F;
  },
  drawStairs(ctx, t, P, o, layer) {
    const G = this.GROUND, F = this.FLOOR;
    const L = (c, k) => lit(c, P.key, (k == null ? 1 : k) * P.keyK, P.amb, P.ambK);
    const wood = L(P.wood, 0.9), woodD = L(P.wood, 0.35);
    if (layer === 'back') {
      // far stringer + posts
      ctx.strokeStyle = rgba(woodD); ctx.lineWidth = 12;
      ctx.beginPath(); ctx.moveTo(430, G - 8); ctx.lineTo(620, 482); ctx.lineTo(700, 482); ctx.lineTo(870, F - 8); ctx.stroke();
      ctx.fillStyle = rgba(woodD); ctx.fillRect(616, 490, 12, G - 490); ctx.fillRect(694, 490, 12, G - 490);
      // treads
      const tread = (x, y, w) => { ctx.fillStyle = rgba(wood); ctx.fillRect(x, y - 5, w, 7); ctx.fillStyle = rgba(P.rim, 0.5); ctx.fillRect(x, y - 5, w, 1.5); ctx.fillStyle = rgba([40, 30, 40], 0.4); ctx.fillRect(x, y + 2, w, 3); };
      for (let i = 1; i <= 9; i++) tread(430 + (i - 1) * 190 / 9, G - i * (G - 490) / 9, 190 / 9 + 2);
      ctx.fillStyle = rgba(wood); ctx.fillRect(620, 486, 84, 10);
      for (let i = 1; i <= 9; i++) tread(700 + (i - 1) * 170 / 9, 490 - i * (490 - F) / 9, 170 / 9 + 2);
      return;
    }
    // near stringer + handrail (in front of characters)
    ctx.fillStyle = rgba(wood);
    const str = new Path2D(); str.moveTo(420, G + 4); str.lineTo(620, 494); str.lineTo(700, 494); str.lineTo(872, F + 4); str.lineTo(872, F + 24); str.lineTo(700, 512); str.lineTo(620, 512); str.lineTo(420, G + 24); str.closePath();
    ctx.fill(str); ctx.fillStyle = rgba(P.rim, 0.6); ctx.fillRect(0, 0, 0, 0);
    crescent(ctx, str, 0, -3, rgba(P.rim, 0.7), 0.8);
    // handrail + balusters
    const hr = (x0, y0, x1, y1) => { ctx.strokeStyle = rgba(wood); ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(x0, y0 - 80); ctx.lineTo(x1, y1 - 80); ctx.stroke(); ctx.strokeStyle = rgba(P.rim, 0.6); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x0, y0 - 84); ctx.lineTo(x1, y1 - 84); ctx.stroke(); ctx.strokeStyle = rgba(L(P.wood, 0.7)); ctx.lineWidth = 4; for (let u = 0; u <= 1.001; u += 1 / 8) { const x = lerp(x0, x1, u), y = lerp(y0, y1, u); ctx.beginPath(); ctx.moveTo(x, y - 78); ctx.lineTo(x, y); ctx.stroke(); } };
    hr(430, G, 620, 490); hr(620, 490, 700, 490); hr(700, 490, 868, F);
    ctx.fillStyle = rgba(L(P.wood, 0.6)); ctx.fillRect(424, G - 92, 12, 92); ctx.fillRect(864, F - 92, 12, 92);
  },
  drawLocker(ctx, t, P, o) {
    const F = this.FLOOR, lx = 892, ly = F - 2;
    const L = (c, k) => lit(c, P.key, (k == null ? 1 : k) * P.keyK, P.amb, P.ambK);
    if (o.inLocker) o.inLocker(ctx);
    // box
    ctx.fillStyle = rgba(L([150, 160, 166], 0.8)); ctx.beginPath(); ctx.roundRect(lx, ly - 66, 92, 66, 6); ctx.fill();
    crescent(ctx, (() => { const q = new Path2D(); q.roundRect(lx, ly - 66, 92, 66, 6); return q; })(), -3, -2, rgba(P.rim, 0.6), 0.8);
    ctx.fillStyle = rgba(L([110, 118, 124], 0.6)); ctx.fillRect(lx, ly - 30, 92, 4);
    ctx.fillStyle = rgba([30, 40, 50]); ctx.fillRect(lx + 10, ly - 22, 30, 10);
    const led = o.lockerLED || 'amber';
    ctx.fillStyle = led === 'green' ? '#6dff9a' : '#ffb040'; ctx.beginPath(); ctx.arc(lx + 76, ly - 17, 3.2, 0, TAU); ctx.fill();
    glow(ctx, lx + 76, ly - 17, 16, led === 'green' ? [100, 255, 150] : [255, 180, 60], 0.7);
    ctx.fillStyle = rgba([40, 50, 60], 0.7); ctx.font = '600 8px InterL'; ctx.fillText('PARCEL', lx + 46, ly - 40);
    // lid (hinged at back-top-right), opens upward
    const open = o.lockerOpen || 0;
    ctx.save(); ctx.translate(lx + 92, ly - 66); ctx.rotate(-open * 1.7);
    ctx.fillStyle = rgba(L([170, 180, 186], 0.9)); ctx.beginPath(); ctx.roundRect(-96, -10, 100, 12, 4); ctx.fill();
    ctx.fillStyle = rgba(P.rim, 0.7); ctx.fillRect(-96, -10, 100, 2);
    ctx.restore();
    if (open > 0.05) { ctx.fillStyle = rgba([20, 24, 30], 0.8 * open); ctx.fillRect(lx + 4, ly - 68, 84, 6); }
  },
};

// ================= S8: Tavernier wide — van pulls up, drone arrives =================
const S8 = {
  name: 'tavernier-wide', dur: 5.6,
  grade: { lift: [0.035, 0.03, 0.05], gain: [1.03, 0.99, 0.94], contrast: 1.12, sat: 1.06, shadows: [-6, 2, 14], highs: [12, 4, -8], bloom: 0.45, halation: 0.3, vignette: 0.45 },
  vanX(t) { // decelerating approach, stops at t=2.9
    const T = 2.9, v0 = 520, x1 = 1240;
    const u = clamp(t / T); return x1 - v0 * T / 2 * (1 - u) * (1 - u);
  },
  vanDecel(t) { const T = 2.9; return t < T ? 1 : 0; },
  droneAt(t) {
    const p = cbez([2300, -300], [1900, -220], [1200, -20], [948, 80], 60);
    const u = E.out2(seg(t, 0.8, 5.0));
    const idx = u * 60, i0 = Math.floor(idx), f = idx - i0;
    const a = p[Math.min(60, i0)], b = p[Math.min(60, i0 + 1)];
    return [lerp(a[0], b[0], f) + Math.sin(t * 1.7) * 3 * u, lerp(a[1], b[1], f) + Math.sin(t * 2.3) * 4 * u];
  },
  draw(ctx, t) {
    const tilt = E.inOut(seg(t, 3.2, 5.6));
    const cam = { x: lerp(1100, 1050, tilt) + fbm1(t * 0.4) * 6, y: lerp(400, 330, tilt) + fbm1(t * 0.5 + 3) * 4, z: lerp(0.98, 1.12, E.sine(t / this.dur)) };
    const drone = this.droneAt(t), dprev = this.droneAt(t - 0.05), dprev2 = this.droneAt(t - 0.1);
    const ax = (drone[0] - 2 * dprev[0] + dprev2[0]) / 0.0025;
    const vxd = (drone[0] - dprev[0]) / 0.05;
    const dTilt = clamp(vxd * 0.0006 + ax * -0.00012, -0.35, 0.35);
    const pitchT = tt => (tt < 2.9 ? clamp(seg(tt, 0.2, 0.6), 0, 1) : 0) * 1.0;
    const pitch = spring(pitchT, t, 1.4, 0.38);
    const vx = this.vanX(t), wheelAng = vx / 39;
    TAV.draw(ctx, t, cam, {
      kind: 'gold', lockerLED: 'amber', lockerOpen: smooth(seg(t, 4.8, 5.5)) * 0.9, wash: clamp(1 - Math.abs(drone[1] - 150) / 300) * 0.6,
      front: (c) => {
        // the van (in front of the stairs, at the street)
        c.save(); c.filter = 'blur(10px)'; c.fillStyle = 'rgba(40,30,50,0.45)'; c.beginPath(); c.ellipse(vx, TAV.GROUND + 94, 300, 16, 0, 0, TAU); c.fill(); c.beginPath(); c.moveTo(vx - 250, TAV.GROUND + 90); c.lineTo(vx + 280, TAV.GROUND + 90); c.lineTo(vx + 520, TAV.GROUND + 120); c.lineTo(vx - 50, TAV.GROUND + 120); c.fill(); c.restore();
        VAN.draw(c, vx - 280, TAV.GROUND + 92, 0.56, {
          t, wheelAngle: wheelAng, bounce: pitch * 6, pitch: pitch * 0.02, detail: true, spinBlur: t < 2.0 ? 1 : 0, lightsGlow: 0.6,
          L: { key: '#ffc888', keyK: 0.75, amb: '#a8b4d0', ambK: 0.6, rim: '#fff0d4', rimDx: -7, rimDy: -5, skyTop: '#8aa4c8', skyHor: '#ffd8a8', ground: '#d8c8b0', groundDark: '#5a5260', glass: [26, 30, 38], shadow: [40, 30, 50], rearGlow: 0.15 },
          interior: (cc) => { cc.fillStyle = 'rgba(255,200,140,0.35)'; cc.fillRect(690, -404, 210, 122); cc.fillStyle = '#2b1a16'; cc.beginPath(); cc.ellipse(770, -350, 26, 32, 0, 0, TAU); cc.fill(); },
        });
        // drone + its shadow
        drawDrone(c, { x: drone[0], y: drone[1], s: 0.3, t, tilt: dTilt, L: { key: [255, 200, 140], amb: [140, 150, 180], rim: [255, 230, 190] } });
      },
    });
  },
};
addShot(S8);

// ================= S9: the drone drop at the porch locker =================
const S9 = {
  name: 'drone-drop', dur: 4.6,
  grade: S8.grade,
  init() {
    this.dronePos = t => {
      const base = [948 + Math.sin(t * 1.9) * 2.5, 78 + Math.sin(t * 2.6) * 2];
      // anticipation dip then climb away up-right
      const dip = kf(t, [[3.25, 0], [3.45, 8, 'out'], [3.6, 6]]);
      const up = E.in2(seg(t, 3.5, 4.6));
      return [base[0] + up * 520, base[1] + dip - up * 420];
    };
    const lenFn = t => kf(t, [[0, 28], [0.35, 28], [1.7, 160, 'inOut'], [2.25, 160], [2.7, 26, 'in2']]);
    this.lenFn = lenFn;
    const winch = t => { const d = this.dronePos(t); return [d[0], d[1] + 22]; };
    const box = [938, 268];
    this.rope = ropeSim(10, 160, t => winch(t), t => {
      if (t < 1.55) return null;
      if (t < 2.25) { // guided into the locker
        const p = this.ropeFree ? this.ropeFree(t) : box; return [lerp(p[0], box[0], smooth(seg(t, 1.55, 1.75))), lerp(p[1], box[1], smooth(seg(t, 1.55, 1.75)))];
      }
      return null;
    }, 4.6, { lenFn: t => Math.max(12, lenFn(t)), gravity: 700, damp: 0.99, wind: (t, i) => Math.sin(t * 7 + i) * 900 + 400 });
    this.ropeFree = t => { const w = winch(t); return [w[0], w[1] + lenFn(t)]; };
  },
  draw(ctx, t) {
    const follow = E.in2(seg(t, 3.5, 4.6));
    const cam = { x: lerp(905, 1040, follow) + fbm1(t * 0.6) * 4, y: lerp(196, 120, follow) + fbm1(t * 0.7 + 3) * 3, z: lerp(2.55, 2.45, t / this.dur) };
    const drone = this.dronePos(t);
    const pts = this.rope(t);
    const placed = t > 1.75, released = t > 2.25;
    const end = pts[pts.length - 1], pre = pts[pts.length - 2];
    const ang = Math.atan2(end[0] - pre[0], end[1] - pre[1]);
    const lidOpen = kf(t, [[0, 0.95], [2.45, 0.95], [2.85, 0, 'in2'], [2.95, 0.08, 'out'], [3.05, 0, 'in2']]);
    const wash = clamp(1 - (drone[1] - 78) / 260) * (t < 4.2 ? 1 : 0.4);
    const pkgPos = placed ? [938, 268 - 34 + (t < 2.0 ? (1 - smooth(seg(t, 1.75, 2.0))) * -6 : 0)] : end;
    const drawPkg = (c) => drawPackage(c, pkgPos[0], pkgPos[1] - 4, 0.36, placed ? 0 : -ang * 0.9, { key: [255, 196, 130], amb: [140, 150, 180], rim: [255, 226, 180] });
    TAV.draw(ctx, t, cam, {
      kind: 'gold', lockerLED: t > 3.15 ? 'green' : 'amber', lockerOpen: lidOpen, wash,
      inLocker: (c) => { if (placed) drawPkg(c); },
      front: (c) => {
        // tether
        if (!released || this.lenFn(t) > 14) {
          c.strokeStyle = 'rgba(40,40,46,0.9)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
          const last = released ? pts.length : pts.length;
          for (let i = 1; i < last; i++) c.lineTo(pts[i][0], pts[i][1]); c.stroke();
          // hook
          const hk = released ? pts[pts.length - 1] : end;
          c.fillStyle = '#e88a3c'; c.beginPath(); c.arc(hk[0], hk[1] - 2, 3, 0, TAU); c.fill();
        }
        if (!placed) drawPkg(c);
        // rotor downwash: leaves/dust swirling in the air near the porch
        if (wash > 0.05) {
          const r = mulberry32(7);
          for (let i = 0; i < 30; i++) {
            const a = r() * TAU + t * (2 + r() * 3), rad = 30 + r() * 120;
            const px = drone[0] + Math.cos(a) * rad, py = drone[1] + 120 + Math.sin(a) * rad * 0.4 + ((t * 80 + r() * 200) % 160);
            c.fillStyle = rgba(r() < 0.5 ? [255, 230, 190] : [120, 150, 80], 0.5 * wash * r()); c.beginPath(); c.ellipse(px, py, 1.8, 0.8, a, 0, TAU); c.fill();
          }
        }
        drawDrone(c, { x: drone[0], y: drone[1], s: 0.24, t, tilt: kf(t, [[3.3, 0], [3.45, -0.05], [3.8, 0.28], [4.6, 0.32]]) + Math.sin(t * 2.1) * 0.015, L: { key: [255, 200, 140], amb: [140, 150, 180], rim: [255, 230, 190] } });
        // foreground palm fronds whipping in the rotor wash (very near, soft)
        layerBlur(c, 6, lc => paintPalm(lc, 1290, 640, 520, -0.02, t, TAV.palmPal(TAV.pal('gold')), 21, { litSide: -1, wind: tt => 0.6 + wash * 2.2 + 0.3 * fbm1(tt * 2), swayAmp: 1 + wash * 2, frondScale: 1.1 }), 1, 1);
      },
    });
  },
};
addShot(S9);
