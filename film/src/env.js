// ---------------------------------------------------------------------------
// Environment painters: sky, clouds, sea, islands, bridges, palms, foliage
// ---------------------------------------------------------------------------
'use strict';

// ---------- sky ----------
function paintSkyGradient(ctx, w, h, horizon, pal) {
  ctx.fillStyle = vgrad(ctx, 0, horizon, pal.sky);
  ctx.fillRect(0, 0, w, horizon + 2);
}
// cumulus cloud with sun lighting; sdx,sdy = direction toward the sun
function paintCloud(ctx, cx, cy, cw, ch, seed, pal, sdx, sdy, opts = {}) {
  const r = mulberry32(seed);
  const p = new Path2D();
  const n = opts.puffs || Math.round(8 + cw / 40);
  const puffs = [];
  for (let i = 0; i < n; i++) {
    const u = (i + r() * 0.6) / n;
    const env = Math.sin(Math.PI * u);
    const rad = ch * (0.25 + 0.55 * env * (0.6 + r() * 0.5));
    const px = cx - cw / 2 + u * cw;
    const py = cy - rad * (0.35 + r() * 0.4) * (opts.tall || 1);
    puffs.push([px, py, rad]);
  }
  // secondary small puffs on top
  for (let i = 0; i < n * 0.6; i++) {
    const q = puffs[Math.floor(r() * puffs.length)];
    const a = -Math.PI / 2 + (r() - 0.5) * 2.2;
    puffs.push([q[0] + Math.cos(a) * q[2] * 0.7, q[1] + Math.sin(a) * q[2] * 0.6, q[2] * (0.3 + r() * 0.35)]);
  }
  for (const q of puffs) { p.moveTo(q[0] + q[2] * (opts.stretch || 1.25), q[1]); p.ellipse(q[0], q[1], q[2] * (opts.stretch || 1.25), q[2], 0, 0, TAU); }
  // flat-ish base
  const base = new Path2D(); base.rect(cx - cw, cy, cw * 2, ch * 2);
  ctx.save();
  // clip off bottom for a flatter base
  const clipP = new Path2D(); clipP.rect(cx - cw, cy - ch * 3, cw * 2, ch * 3 + ch * 0.12); ctx.clip(clipP);
  const bb = [cx - cw, cy - ch * 3, cw * 2, ch * 4];
  ctx.fillStyle = vgrad(ctx, cy - ch * 1.2, cy + ch * 0.1, [[0, pal.cloudLit], [0.55, pal.cloudMid], [1, pal.cloudShadow]]);
  ctx.fill(p);
  crescent(ctx, p, sdx * ch * 0.18, sdy * ch * 0.18, rgba(pal.cloudLit, 0.9), ch * 0.06, bb);
  crescent(ctx, p, sdx * ch * 0.05, sdy * ch * 0.05, rgba(pal.cloudRim, 0.95), 1.5, bb);
  crescent(ctx, p, -sdx * ch * 0.25, -sdy * ch * 0.1 + ch * 0.15, rgba(pal.cloudShadow, 0.55), ch * 0.1, bb);
  texture(ctx, p, TEX.blotch, 0.22, 1.2, 'soft-light', cx, cy);
  ctx.restore();
}
function paintCirrus(ctx, x, y, len, seed, color, a) {
  const r = mulberry32(seed);
  ctx.save(); ctx.filter = 'blur(3px)';
  for (let i = 0; i < 14; i++) {
    const yy = y + (r() - 0.5) * 40, xx = x + (r() - 0.5) * len * 0.4, L = len * (0.3 + r() * 0.7);
    const pts = []; for (let k = 0; k <= 10; k++) pts.push([xx + k / 10 * L, yy + Math.sin(k / 10 * 3 + i) * 4 - k * 1.2]);
    brush(ctx, pts, u => Math.sin(u * Math.PI) * (4 + r() * 8), 0, rgba(color, a * (0.3 + r() * 0.6)));
  }
  ctx.restore();
}

// ---------- distant islands (mangrove keys) ----------
function paintKeysStrip(ctx, w, horizon, pal, seed, opts = {}) {
  const r = mulberry32(seed);
  let x = -50;
  while (x < w + 50) {
    const len = 120 + r() * 420, gap = 60 + r() * 380;
    const hgt = 6 + r() * (opts.maxH || 14);
    const pts = [[x, horizon + 1]];
    for (let k = 0; k <= 16; k++) {
      const u = k / 16; const env = Math.pow(Math.sin(Math.PI * u), 0.5);
      pts.push([x + u * len, horizon - env * hgt * (0.75 + 0.5 * r())]);
    }
    pts.push([x + len, horizon + 1]);
    ctx.fillStyle = rgba(pal.keys);
    ctx.fill(smoothPath(pts, true, 0.4));
    // occasional stilt house / tower
    if (r() < 0.5) {
      const hx = x + len * (0.2 + r() * 0.6), hh = 5 + r() * 4;
      ctx.fillStyle = rgba(pal.keys);
      ctx.fillRect(hx, horizon - hgt - hh - 3, 9 + r() * 6, hh);
      ctx.beginPath(); ctx.moveTo(hx - 2, horizon - hgt - hh - 3); ctx.lineTo(hx + 6, horizon - hgt - hh - 8); ctx.lineTo(hx + 16, horizon - hgt - hh - 3); ctx.fill();
      ctx.fillRect(hx + 1, horizon - hgt - 3, 1.2, hgt + 3); ctx.fillRect(hx + 9, horizon - hgt - 3, 1.2, hgt + 3);
    }
    if (r() < 0.15) { const tx = x + len * r(); ctx.fillRect(tx, horizon - hgt - 40, 1.5, 40); ctx.fillStyle = rgba([255, 80, 60], 0.8); ctx.fillRect(tx - 0.5, horizon - hgt - 41, 2.5, 2.5); }
    x += len + gap;
  }
}

// ---------- sea ----------
// base gradient for open water given horizon
function paintSeaBase(ctx, w, h, horizon, pal) {
  ctx.fillStyle = vgrad(ctx, horizon, h, pal.sea);
  ctx.fillRect(0, horizon, w, h - horizon);
}
// shimmering wave dashes with perspective parallax. cam = horizontal camera offset at k=1 depth (y=y1)
function seaDetail(ctx, t, horizon, y1, h, cam, pal, opts = {}) {
  const r = mulberry32(opts.seed || 5);
  const N = opts.n || 900;
  const period = 2600;
  const kNear = opts.kNear || 3, kFar = opts.kFar || 0.05;
  for (let i = 0; i < N; i++) {
    const v = Math.pow(r(), 1.6);             // more strokes toward horizon (perspective)
    const y = horizon + 2 + v * (h - horizon);
    const depth = (y - horizon) / (h - horizon); // 0 far .. 1 near
    const k = lerp(kFar, kNear, depth);
    const gx = r() * period;
    let x = ((gx - cam * k) % period + period) % period - 300;
    if (x > FW + 40) continue;
    const len = (4 + r() * 22) * (0.3 + depth * 2.6);
    const thick = 0.6 + depth * 3.2;
    const ph = r() * TAU;
    const bob = Math.sin(t * (1.2 + r()) + ph);
    const isLight = r() < 0.55;
    const a = (0.12 + 0.3 * r()) * (0.5 + 0.5 * bob);
    ctx.fillStyle = rgba(isLight ? pal.waveLight : pal.waveDark, a);
    ctx.beginPath(); ctx.ellipse(x + bob * 2 * depth, y + bob * depth * 1.5, len, thick, 0, 0, TAU); ctx.fill();
  }
}
// sun glitter path under sunX
function sunGlitter(ctx, t, sunX, horizon, h, color, intensity = 1, width = 1, seed = 3) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const r = mulberry32(seed);
  for (let i = 0; i < 700; i++) {
    const v = Math.pow(r(), 1.3);
    const y = horizon + 1 + v * (h - horizon);
    const depth = (y - horizon) / (h - horizon);
    const spread = (30 + depth * 420) * width;
    const dx = (r() + r() + r() - 1.5) * spread;
    const ph = r() * 50, sp = 2 + r() * 5;
    const tw = Math.max(0, Math.sin(t * sp + ph)) ** 6;
    if (tw < 0.05) continue;
    const env = Math.exp(-Math.pow(dx / spread, 2) * 2);
    const a = tw * env * intensity * (0.5 + 0.5 * (1 - depth));
    const sz = 1 + depth * 5 * r();
    ctx.fillStyle = rgba(color, Math.min(1, a));
    ctx.beginPath(); ctx.ellipse(sunX + dx, y, sz * 2.2, Math.max(0.6, sz * 0.45), 0, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

// ---------- concrete raised highway (side elevation) ----------
// draws one bridge layer, offset by cam (k=1). deckY = top of deck; waterY = water level at bridge depth
function paintRaisedBridge(ctx, cam, deckY, waterY, pal, opts = {}) {
  const span = opts.span || 230, x0 = -(cam % span) - span;
  const deckH = opts.deckH || 22;
  // piers
  for (let x = x0; x < FW + span; x += span) {
    const idx = Math.round((x + cam) / span);
    const pw = opts.pierW || 15, gap = opts.pierGap || 26;
    for (const off of [-gap / 2 - pw, gap / 2]) {
      const px = x + off;
      const g = ctx.createLinearGradient(px, 0, px + pw, 0);
      g.addColorStop(0, rgba(pal.pierLit)); g.addColorStop(0.35, rgba(pal.pier)); g.addColorStop(1, rgba(pal.pierDark));
      ctx.fillStyle = g; ctx.fillRect(px, deckY + deckH, pw, waterY - deckY - deckH);
      // tide stain band near the water
      ctx.fillStyle = vgrad(ctx, waterY - 26, waterY, [[0, pal.pierDark, 0], [1, pal.stain, 0.85]]);
      ctx.fillRect(px, waterY - 26, pw, 26);
    }
    // pier cap beam
    ctx.fillStyle = rgba(pal.pierDark); ctx.fillRect(x - gap / 2 - pw - 6, deckY + deckH, gap + pw * 2 + 12, 8);
    ctx.fillStyle = rgba(pal.pierLit, 0.5); ctx.fillRect(x - gap / 2 - pw - 6, deckY + deckH, gap + pw * 2 + 12, 1.5);
    // light pole on deck
    if (opts.poles !== false && idx % 2 === 0) {
      const lx = x + 4;
      ctx.fillStyle = rgba(pal.pole); ctx.fillRect(lx, deckY - 58, 2.2, 58);
      ctx.fillRect(lx - 14, deckY - 58, 16, 2);
      ctx.fillStyle = rgba(pal.pierLit, 0.8); ctx.fillRect(lx, deckY - 58, 0.8, 58);
    }
  }
  // deck girder
  ctx.fillStyle = vgrad(ctx, deckY, deckY + deckH, [[0, pal.deckLit], [0.25, pal.deck], [1, pal.deckDark]]);
  ctx.fillRect(0, deckY, FW, deckH);
  // parapet + rail
  ctx.fillStyle = rgba(pal.deckLit); ctx.fillRect(0, deckY - 7, FW, 7);
  ctx.fillStyle = rgba(pal.rim, 0.9); ctx.fillRect(0, deckY - 7, FW, 1.3);
  ctx.fillStyle = rgba(pal.pole, 0.8); ctx.fillRect(0, deckY - 12, FW, 1.4);
  for (let x = -(cam % 18); x < FW; x += 18) ctx.fillRect(x, deckY - 12, 1, 5);
  // drip shadow under deck
  ctx.fillStyle = vgrad(ctx, deckY + deckH, deckY + deckH + 14, [[0, pal.pierDark, 0.7], [1, pal.pierDark, 0]]);
  ctx.fillRect(0, deckY + deckH, FW, 14);
}

// ---------- coconut palm ----------
// base at (x,y), trunk height h, lean, wind(t) gust factor; detailed fronds with leaflets
function paintPalm(ctx, x, y, h, lean, t, pal, seed = 1, opts = {}) {
  const r = mulberry32(seed);
  const wind = opts.wind || (tt => 0.5 + 0.5 * fbm1(tt * 0.6 + seed));
  const sway = (fbm1(t * 0.5 + seed * 3) * 0.6 + Math.sin(t * 1.3 + seed) * 0.4) * (opts.swayAmp || 1);
  // trunk curve
  const topX = x + lean * h + sway * h * 0.025, topY = y - h;
  const c1 = [x + lean * h * 0.15, y - h * 0.45];
  const trunk = qbez([x, y], c1, [topX, topY], 20);
  const tw = opts.trunkW || h * 0.05;
  const tp = brush(null, trunk, u => tw * (1.25 - u * 0.45), 0, null);
  ctx.fillStyle = rgba(pal.trunk); ctx.fill(tp);
  // trunk rings + side lighting
  ctx.save(); ctx.clip(tp);
  for (let i = 0; i < trunk.length - 1; i++) {
    const a = trunk[i];
    ctx.fillStyle = rgba(pal.trunkDark, 0.5);
    ctx.fillRect(a[0] - tw, a[1], tw * 2, 1.5 + h * 0.004);
  }
  ctx.translate(0, 0);
  const lg = ctx.createLinearGradient(x - tw, 0, x + tw, 0);
  const lit = opts.litSide || 1; // +1 light from right
  lg.addColorStop(lit > 0 ? 1 : 0, rgba(pal.trunkLit, 0.9)); lg.addColorStop(0.5, rgba(pal.trunkLit, 0)); lg.addColorStop(lit > 0 ? 0 : 1, rgba(pal.trunkDark, 0.6));
  ctx.restore();
  crescent(ctx, tp, lit * tw * 0.35, 0, rgba(pal.trunkLit, 0.85), 1);
  crescent(ctx, tp, -lit * tw * 0.5, 0, rgba(pal.trunkDark, 0.6), 2);
  // coconuts
  ctx.fillStyle = rgba(pal.nut);
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(topX + (i - 1.5) * tw * 0.45, topY + tw * 0.6 + (i % 2) * tw * 0.2, tw * 0.32, 0, TAU); ctx.fill(); }
  // fronds
  const nF = opts.fronds || 13;
  const fronds = [];
  for (let i = 0; i < nF; i++) {
    const ang0 = -Math.PI / 2 + (i / (nF - 1) - 0.5) * 3.6 + (r() - 0.5) * 0.25;
    fronds.push({ ang0, len: h * (0.42 + r() * 0.16) * (opts.frondScale || 1), droop: 0.9 + r() * 0.6, ph: r() * TAU, back: Math.abs(Math.cos(ang0)) < 0.35 && r() < 0.5 });
  }
  fronds.sort((a, b) => (a.back ? -1 : 1) - (b.back ? -1 : 1));
  for (const f of fronds) {
    const segs = 14, pts = [];
    let ax = topX, ay = topY, ang = f.ang0;
    const wv = wind(t);
    for (let k = 0; k <= segs; k++) {
      const u = k / segs;
      pts.push([ax, ay]);
      // gravity droop increases along frond; wind wave propagates base->tip (overlapping action)
      const flutter = Math.sin(t * 5.5 - u * 4 + f.ph) * 0.05 * wv * u + fbm1(t * 1.7 - u * 1.5 + f.ph) * 0.18 * wv * u;
      const side = Math.cos(ang) > 0 ? 1 : -1;
      ang += side * f.droop * 0.09 * (0.4 + u) + flutter + sway * 0.015;
      ax += Math.cos(ang) * f.len / segs; ay += Math.sin(ang) * f.len / segs;
    }
    // rachis
    ctx.strokeStyle = rgba(f.back ? pal.frondDark : pal.rachis); ctx.lineWidth = Math.max(1, tw * 0.18); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (const p of pts) ctx.lineTo(p[0], p[1]); ctx.stroke();
    // leaflets
    const nL = opts.leaflets || 26;
    for (let k = 2; k < nL; k++) {
      const u = k / nL, idx = u * segs, i0 = Math.floor(idx), fr = idx - i0;
      const a = pts[i0], b = pts[Math.min(segs, i0 + 1)];
      const px = lerp(a[0], b[0], fr), py = lerp(a[1], b[1], fr);
      const dir = Math.atan2(b[1] - a[1], b[0] - a[0]);
      const ll = f.len * 0.26 * Math.sin(Math.PI * (0.15 + u * 0.85)) * (0.8 + 0.2 * Math.sin(k * 7.1));
      const flick = Math.sin(t * 9 + k * 1.7 + f.ph) * 0.12 * wv;
      for (const s of [-1, 1]) {
        const la = dir + s * (0.55 + 0.25 * u) + 0.6 + flick * s; // leaflets hang down
        const ex = px + Math.cos(la) * ll, ey = py + Math.sin(la) * ll + ll * 0.35;
        const mx = px + Math.cos(la) * ll * 0.5, my = py + Math.sin(la) * ll * 0.5 - ll * 0.05;
        const lighter = (s > 0) === (lit > 0);
        ctx.strokeStyle = rgba(f.back ? pal.frondDark : (lighter ? pal.frondLit : pal.frond), f.back ? 0.95 : 1);
        ctx.lineWidth = Math.max(0.8, tw * 0.13 * (1 - u * 0.5));
        ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo(mx, my, ex, ey); ctx.stroke();
      }
    }
  }
}

// ---------- foliage clump (sea grape / mangrove) ----------
function paintBush(ctx, x, y, w, h, pal, seed, t = 0, opts = {}) {
  const r = mulberry32(seed);
  const n = opts.n || Math.round(w * h / 300);
  for (let i = 0; i < n; i++) {
    const u = r(), v = r();
    const px = x + (u - 0.5) * w * (1 - v * 0.3), py = y - v * h;
    const rad = (opts.leaf || 6) * (0.6 + r() * 0.8);
    const sw = Math.sin(t * 2 + i) * (opts.sway || 0) * v;
    const lightness = v * 0.6 + (opts.litSide || 0) * (u - 0.5) + r() * 0.3;
    ctx.fillStyle = rgba(mix(pal.leafDark, pal.leafLit, clamp(lightness)));
    ctx.beginPath(); ctx.ellipse(px + sw, py, rad, rad * 0.75, r() * 3, 0, TAU); ctx.fill();
  }
}

// ---------- procedural noise clouds (computed once at half-res) ----------
// layers: [{y0,y1 (fraction of horizon), sx, sy, thr, amt, seed}]
function paintNoiseClouds(ctx, w, horizon, pal, sun, layers, opts = {}) {
  const S = opts.res || 2;
  const cw = Math.ceil(w / S), ch = Math.ceil(horizon / S);
  const dens = new Float32Array(cw * ch);
  for (const L of layers) {
    for (let j = 0; j < ch; j++) {
      const hy = (j * S) / horizon;
      const band = smooth(seg(hy, L.y0, L.y0 + (L.y1 - L.y0) * 0.35)) * (1 - smooth(seg(hy, L.y1 - (L.y1 - L.y0) * 0.35, L.y1)));
      if (band <= 0) continue;
      for (let i = 0; i < cw; i++) {
        const X = i * S, Y = j * S;
        let n = fbm2(X / L.sx + L.seed * 13.7, Y / L.sy + L.seed * 7.1, L.oct || 5);
        n += 0.35 * fbm2(X / (L.sx * 0.3) + 50, Y / (L.sy * 0.4) + 9, 3); // detail
        const d = clamp((n * 0.5 + 0.5 - L.thr + band * L.amt) * (L.sharp || 3.2)) * band;
        const k = j * cw + i; dens[k] = Math.max(dens[k], d * (L.alpha || 1));
      }
    }
  }
  const img = ctx.createImageData(cw, ch), D = img.data;
  const [sx, sy] = sun; const off = opts.lightOff || 10;
  for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
    const k = j * cw + i, d = dens[k]; if (d <= 0.001) continue;
    const X = i * S, Y = j * S;
    let dx = sx - X, dy = sy - Y; const dist = Math.hypot(dx, dy) || 1; dx /= dist; dy /= dist;
    const i2 = clamp(Math.round(i + dx * off), 0, cw - 1), j2 = clamp(Math.round(j + dy * off), 0, ch - 1);
    const d2 = dens[j2 * cw + i2];
    const hy0 = (j * S) / horizon;
    const litK = clamp(0.55 + (d - d2) * 1.6 + (opts.highBias || 0) * clamp(1 - hy0 * 1.8));           // facing the sun = lit
    const near = Math.exp(-dist / (opts.sunR || 700));     // proximity to sun
    const edge = clamp(1 - d * 1.6) * near;                // thin edges near sun glow (silver lining)
    const hy = Y / horizon;
    const base = mix(pal.cloudShadow, pal.cloudMid, clamp(litK * 1.1));
    let c = mix(base, pal.cloudLit, clamp((litK - 0.55) * 2.2));
    c = mix(c, pal.cloudRim, clamp(edge * 1.4 + near * 0.25));
    c = mix(c, pal.cloudLow || pal.cloudMid, clamp((hy - 0.75) * 2) * 0.4);
    const o = k * 4; D[o] = c[0]; D[o + 1] = c[1]; D[o + 2] = c[2]; D[o + 3] = clamp(d * 1.15) * 255 * (opts.alpha || 1);
  }
  const tmp = mkCanvas(cw, ch); ctxOf(tmp).putImageData(img, 0, 0);
  ctx.save(); ctx.imageSmoothingQuality = 'high'; if (opts.blur) ctx.filter = `blur(${opts.blur}px)`;
  ctx.drawImage(tmp, 0, 0, cw * S, ch * S); ctx.restore();
}
