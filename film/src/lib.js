// ---------------------------------------------------------------------------
// Core library: math, noise, easing, keyframes, springs, color, paint helpers
// ---------------------------------------------------------------------------
'use strict';
const W = 1920, H = 1080;
const FW = 1920, FH = 804;          // 2.39:1 film gate
const BAR = (H - FH) / 2;           // letterbox bar height
const FPS = 30;
const TAU = Math.PI * 2;

// ---------- math ----------
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
const invlerp = (a, b, x) => clamp((x - a) / (b - a));
const remap = (x, a, b, c, d) => lerp(c, d, invlerp(a, b, x));
const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const smoother = t => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const seg = (t, a, b) => clamp((t - a) / (b - a));
const fract = x => x - Math.floor(x);

const E = {
  lin: t => t,
  in: t => t * t * t,
  out: t => 1 - Math.pow(1 - t, 3),
  inOut: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
  in2: t => t * t,
  out2: t => 1 - (1 - t) * (1 - t),
  inOut2: t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2,
  sine: t => -(Math.cos(Math.PI * t) - 1) / 2,
  outSine: t => Math.sin(t * Math.PI / 2),
  inSine: t => 1 - Math.cos(t * Math.PI / 2),
  outBack: t => { const s = 1.70158; return 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2); },
  inBack: t => { const s = 1.70158; return (s + 1) * t * t * t - s * t * t; },
  out4: t => 1 - Math.pow(1 - t, 4),
  in4: t => t * t * t * t,
  out5: t => 1 - Math.pow(1 - t, 5),
  hold: t => 0,
};

// keyframe track: keys = [[time, value, easeName?], ...]  ease applies to segment arriving at that key
function kf(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (t <= k[0]) {
      const p = keys[i - 1];
      const u = (t - p[0]) / (k[0] - p[0]);
      const e = E[k[2] || 'inOut'](u);
      if (Array.isArray(p[1])) return p[1].map((v, j) => lerp(v, k[1][j], e));
      return lerp(p[1], k[1], e);
    }
  }
  return keys[keys.length - 1][1];
}

// damped spring following a target function: x'' = w^2 (target - x) - 2 z w x'
// deterministic: integrates from t0 to t each call (cheap)
function spring(fn, t, freq = 3, damp = 0.5, t0 = 0) {
  const w = TAU * freq, dt = 1 / 240;
  let x = fn(t0), v = 0, tt = t0;
  while (tt < t) {
    const h = Math.min(dt, t - tt);
    const a = w * w * (fn(tt) - x) - 2 * damp * w * v;
    v += a * h; x += v * h; tt += h;
  }
  return x;
}
// spring returning [x, v]
function springV(fn, t, freq = 3, damp = 0.5, t0 = 0) {
  const w = TAU * freq, dt = 1 / 240;
  let x = fn(t0), v = 0, tt = t0;
  while (tt < t) {
    const h = Math.min(dt, t - tt);
    const a = w * w * (fn(tt) - x) - 2 * damp * w * v;
    v += a * h; x += v * h; tt += h;
  }
  return [x, v];
}

// ---------- random / noise ----------
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function hash1(n) { n = Math.sin(n * 127.1 + 311.7) * 43758.5453123; return n - Math.floor(n); }
function hash2(x, y) { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123; return n - Math.floor(n); }

const PERM = (() => {
  const r = mulberry32(1337), p = [];
  for (let i = 0; i < 256; i++) p[i] = i;
  for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
  return new Uint8Array(p.concat(p));
})();
const G2 = [[1, 1], [-1, 1], [1, -1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]];
function perlin2(x, y) {
  const X = Math.floor(x) & 255, Y = Math.floor(y) & 255;
  x -= Math.floor(x); y -= Math.floor(y);
  const u = x * x * x * (x * (x * 6 - 15) + 10), v = y * y * y * (y * (y * 6 - 15) + 10);
  const g = (h, dx, dy) => { const q = G2[h & 7]; return q[0] * dx + q[1] * dy; };
  const aa = PERM[PERM[X] + Y], ab = PERM[PERM[X] + Y + 1], ba = PERM[PERM[X + 1] + Y], bb = PERM[PERM[X + 1] + Y + 1];
  return lerp(lerp(g(aa, x, y), g(ba, x - 1, y), u), lerp(g(ab, x, y - 1), g(bb, x - 1, y - 1), u), v);
}
const noise1 = x => perlin2(x, 0.5) * 1.4;
function fbm2(x, y, oct = 4) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < oct; i++) { s += a * perlin2(x * f, y * f); f *= 2.03; a *= 0.5; } return s; }
function fbm1(x, oct = 3) { return fbm2(x, 7.31, oct) * 1.4; }

// ---------- color ----------
function hex(h) {
  if (Array.isArray(h)) return h;
  h = h.replace('#', '');
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
function mix(a, b, t) { a = hex(a); b = hex(b); return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }
function rgba(c, a = 1) { c = hex(c); return `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`; }
function shade(c, k) { c = hex(c); return k < 0 ? mix(c, [0, 0, 0], -k) : mix(c, [255, 255, 255], k); }
function mulc(a, b) { a = hex(a); b = hex(b); return [a[0] * b[0] / 255, a[1] * b[1] / 255, a[2] * b[2] / 255]; }
// light a base color by a light color with intensity (simple multiplicative + ambient)
function lit(base, light, k, amb, ambK) {
  base = hex(base); light = hex(light); amb = hex(amb || [80, 100, 130]);
  const r = [], ak = ambK == null ? 0.35 : ambK;
  for (let i = 0; i < 3; i++) r[i] = clamp(base[i] * (light[i] / 255 * k + amb[i] / 255 * ak), 0, 255);
  return r;
}

// ---------- canvas helpers ----------
function mkCanvas(w, h) {
  const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h);
  return c;
}
function ctxOf(c) { return c.getContext('2d'); }

// closed smooth path through points (Catmull-Rom -> Bezier)
function smoothPath(pts, closed = true, tension = 0.5, path) {
  const p = path || new Path2D();
  const n = pts.length;
  if (n < 2) return p;
  p.moveTo(pts[0][0], pts[0][1]);
  const get = i => closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)];
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2);
    const k = tension / 3;
    p.bezierCurveTo(p1[0] + (p2[0] - p0[0]) * k, p1[1] + (p2[1] - p0[1]) * k,
      p2[0] - (p3[0] - p1[0]) * k, p2[1] - (p3[1] - p1[1]) * k, p2[0], p2[1]);
  }
  if (closed) p.closePath();
  return p;
}
function polyPath(pts, closed = true) {
  const p = new Path2D(); p.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) p.lineTo(pts[i][0], pts[i][1]);
  if (closed) p.closePath(); return p;
}
function ellipsePath(x, y, rx, ry, rot = 0) { const p = new Path2D(); p.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot, 0, TAU); return p; }
function rrectPath(x, y, w, h, r) { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; }
function shift(path, dx, dy, sx = 1, sy = 1) {
  const p = new Path2D(); p.addPath(path, new DOMMatrix([sx, 0, 0, sy, dx, dy])); return p;
}

// fill a region outside `inner` but inside `outer` (crescent): used for rim lights / form shadows
// light crescent on the side of (dx,dy): clip(path) then fill everything except path shifted by (-dx,-dy)
function crescent(ctx, path, dx, dy, color, blur = 0, bbox = [-3000, -3000, 6000, 6000], comp) {
  ctx.save();
  ctx.clip(path);
  const p = new Path2D(); p.rect(bbox[0], bbox[1], bbox[2], bbox[3]);
  p.addPath(path, new DOMMatrix([1, 0, 0, 1, -dx, -dy]));
  if (blur > 0.3) ctx.filter = `blur(${blur}px)`;
  if (comp) ctx.globalCompositeOperation = comp;
  ctx.fillStyle = color; ctx.fill(p, 'evenodd');
  ctx.restore();
}

// generic "painted form": base fill + gradient form shading + rim crescent + texture
// o = {base, dark, light(rim color), lx,ly (dir to key light), shadeK (0..1 offset), rim (px), rimBlur, ao}
function paintForm(ctx, path, o) {
  ctx.save();
  ctx.fillStyle = rgba(o.base); ctx.fill(path);
  if (o.grad) { // linear gradient across form along light dir
    const g = o.grad;
    const gr = ctx.createLinearGradient(g[0], g[1], g[2], g[3]);
    gr.addColorStop(0, rgba(o.dark, 0)); gr.addColorStop(g[4] == null ? 0.5 : g[4], rgba(o.dark, 0)); gr.addColorStop(1, rgba(o.dark, o.darkA == null ? 0.85 : o.darkA));
    ctx.save(); ctx.clip(path); ctx.fillStyle = gr; ctx.fill(path); ctx.restore();
  }
  if (o.shadow) { // crescent form shadow on side opposite light
    crescent(ctx, path, -o.lx * o.shadow, -o.ly * o.shadow, rgba(o.dark, o.darkA == null ? 0.8 : o.darkA), o.shadowBlur || 0, o.bbox);
  }
  if (o.tex) { ctx.save(); ctx.clip(path); ctx.globalAlpha = o.texA || 0.12; ctx.globalCompositeOperation = o.texComp || 'soft-light'; ctx.fillStyle = o.tex; ctx.fill(path); ctx.restore(); }
  if (o.rim) crescent(ctx, path, o.lx * o.rim, o.ly * o.rim, rgba(o.light, o.rimA == null ? 1 : o.rimA), o.rimBlur || 0, o.bbox);
  if (o.line) { ctx.lineWidth = o.lineW || 1.5; ctx.strokeStyle = rgba(o.line, o.lineA == null ? 0.6 : o.lineA); ctx.stroke(path); }
  ctx.restore();
}

function softEllipse(ctx, x, y, rx, ry, color, a = 0.5, inner = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, rx * inner, 0, 0, rx);
  g.addColorStop(0, rgba(color, a)); g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rx, 0, TAU); ctx.fill(); ctx.restore();
}
function glow(ctx, x, y, r, color, a = 1, comp = 'lighter') {
  ctx.save(); ctx.globalCompositeOperation = comp;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(color, a)); g.addColorStop(0.25, rgba(color, a * 0.45)); g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
}
function vgrad(ctx, y0, y1, stops) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  for (const s of stops) g.addColorStop(s[0], rgba(s[1], s[2] == null ? 1 : s[2]));
  return g;
}
function lgrad(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const s of stops) g.addColorStop(s[0], rgba(s[1], s[2] == null ? 1 : s[2]));
  return g;
}
function rgrad(ctx, x, y, r0, r1, stops, x1, y1) {
  const g = ctx.createRadialGradient(x1 == null ? x : x1, y1 == null ? y : y1, r0, x, y, r1);
  for (const s of stops) g.addColorStop(s[0], rgba(s[1], s[2] == null ? 1 : s[2]));
  return g;
}

// tapered stroke ("brush") along polyline with width function
function brush(ctx, pts, w0, w1, color, closedCap = true) {
  const n = pts.length; if (n < 2) return;
  const L = [], R = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    let dx = b[0] - a[0], dy = b[1] - a[1]; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
    const u = i / (n - 1);
    const w = (typeof w0 === 'function' ? w0(u) : lerp(w0, w1, u)) / 2;
    L.push([pts[i][0] - dy * w, pts[i][1] + dx * w]); R.push([pts[i][0] + dy * w, pts[i][1] - dx * w]);
  }
  const p = new Path2D(); p.moveTo(L[0][0], L[0][1]);
  for (let i = 1; i < n; i++) p.lineTo(L[i][0], L[i][1]);
  for (let i = n - 1; i >= 0; i--) p.lineTo(R[i][0], R[i][1]);
  p.closePath();
  if (color) { ctx.fillStyle = color; ctx.fill(p); }
  return p;
}
// quadratic bezier sample
function qbez(p0, p1, p2, n = 12) { const r = []; for (let i = 0; i <= n; i++) { const t = i / n, a = (1 - t) * (1 - t), b = 2 * (1 - t) * t, c = t * t; r.push([a * p0[0] + b * p1[0] + c * p2[0], a * p0[1] + b * p1[1] + c * p2[1]]); } return r; }
function cbez(p0, p1, p2, p3, n = 16) { const r = []; for (let i = 0; i <= n; i++) { const t = i / n, mt = 1 - t; r.push([mt * mt * mt * p0[0] + 3 * mt * mt * t * p1[0] + 3 * mt * t * t * p2[0] + t * t * t * p3[0], mt * mt * mt * p0[1] + 3 * mt * mt * t * p1[1] + 3 * mt * t * t * p2[1] + t * t * t * p3[1]]); } return r; }

// ---------- procedural textures ----------
const TEX = {};
function makeNoiseTex(size, scale, oct, seed, contrast = 1, stretchX = 1) {
  const c = mkCanvas(size, size), x = ctxOf(c), img = x.createImageData(size, size), d = img.data;
  const off = seed * 17.3;
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    // tileable via 4-sample blend
    const u = i / size, v = j / size;
    const f = (a, b) => fbm2(a * scale / stretchX + off, b * scale + off, oct);
    const n = f(u, v) * (1 - u) * (1 - v) + f(u - 1, v) * u * (1 - v) + f(u, v - 1) * (1 - u) * v + f(u - 1, v - 1) * u * v;
    const g = clamp(128 + n * 255 * contrast, 0, 255);
    const k = (j * size + i) * 4; d[k] = d[k + 1] = d[k + 2] = g; d[k + 3] = 255;
  }
  x.putImageData(img, 0, 0); return c;
}
function initTextures() {
  if (TEX.ready) return;
  TEX.paper = makeNoiseTex(256, 18, 5, 1, 1.3);
  TEX.blotch = makeNoiseTex(256, 4, 4, 2, 1.6);
  TEX.streak = makeNoiseTex(256, 10, 4, 3, 1.4, 6);
  TEX.fine = (() => { // fine grain speckle
    const s = 256, c = mkCanvas(s, s), x = ctxOf(c), img = x.createImageData(s, s), d = img.data, r = mulberry32(9);
    for (let k = 0; k < s * s * 4; k += 4) { const g = 128 + (r() - 0.5) * 120; d[k] = d[k + 1] = d[k + 2] = g; d[k + 3] = 255; }
    x.putImageData(img, 0, 0); return c;
  })();
  TEX.ready = true;
}
function pattern(ctx, tex, scale = 1, ox = 0, oy = 0, rot = 0) {
  const p = ctx.createPattern(tex, 'repeat');
  p.setTransform(new DOMMatrix().translate(ox, oy).rotate(rot).scale(scale));
  return p;
}
// overlay texture inside a path
function texture(ctx, path, tex, a = 0.15, scale = 1, comp = 'soft-light', ox = 0, oy = 0) {
  ctx.save(); if (path) ctx.clip(path);
  ctx.globalAlpha = a; ctx.globalCompositeOperation = comp;
  ctx.fillStyle = pattern(ctx, tex, scale, ox, oy);
  if (path) ctx.fill(path); else ctx.fillRect(-5000, -5000, 10000, 10000);
  ctx.restore();
}

// simple 2D transform helper
function withT(ctx, x, y, rot, sx, sy, fn) {
  ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); if (sx != null) ctx.scale(sx, sy == null ? sx : sy); fn(); ctx.restore();
}

// verlet rope precompute (for tethers/cables); returns function(t)->points
function ropeSim(n, len, anchorFn, endFn, dur, opts = {}) {
  const dt = 1 / 120, steps = Math.ceil(dur / dt) + 2, g = opts.gravity || 900, damp = opts.damp || 0.985;
  const segL = len / (n - 1), frames = [];
  let P = [], Pp = [];
  const a0 = anchorFn(0);
  for (let i = 0; i < n; i++) { P.push([a0[0], a0[1] + i * segL]); Pp.push([a0[0], a0[1] + i * segL]); }
  for (let s = 0; s < steps; s++) {
    const t = s * dt;
    for (let i = 1; i < n; i++) {
      const vx = (P[i][0] - Pp[i][0]) * damp, vy = (P[i][1] - Pp[i][1]) * damp;
      Pp[i] = [P[i][0], P[i][1]];
      P[i] = [P[i][0] + vx + (opts.wind ? opts.wind(t, i) : 0) * dt * dt, P[i][1] + vy + g * dt * dt];
    }
    const a = anchorFn(t); P[0] = [a[0], a[1]];
    const e = endFn ? endFn(t) : null;
    if (e) P[n - 1] = [e[0], e[1]];
    const curL = opts.lenFn ? opts.lenFn(t) / (n - 1) : segL;
    for (let it = 0; it < 12; it++) {
      for (let i = 0; i < n - 1; i++) {
        const A = P[i], B = P[i + 1]; const dx = B[0] - A[0], dy = B[1] - A[1]; const d = Math.hypot(dx, dy) || 1e-6;
        const diff = (d - curL) / d;
        const wA = i === 0 ? 0 : 0.5, wB = (i + 1 === n - 1 && e) ? 0 : 0.5;
        const s2 = wA + wB || 1;
        A[0] += dx * diff * wA / s2; A[1] += dy * diff * wA / s2;
        B[0] -= dx * diff * wB / s2; B[1] -= dy * diff * wB / s2;
      }
      P[0] = [a[0], a[1]]; if (e) P[n - 1] = [e[0], e[1]];
    }
    frames.push(P.map(q => [q[0], q[1]]));
  }
  return t => frames[clamp(Math.round(t / dt), 0, frames.length - 1)];
}

// text helper with letter spacing
function spacedText(ctx, str, x, y, spacing, align = 'left') {
  let w = 0; const ws = [];
  for (const ch of str) { const m = ctx.measureText(ch).width; ws.push(m); w += m + spacing; }
  w -= spacing;
  let cx = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  let i = 0;
  for (const ch of str) { ctx.fillText(ch, cx, y); cx += ws[i++] + spacing; }
  return w;
}

// ---------- simple pinhole camera (world: x right, y up, z forward) ----------
function Cam3(pos, yaw, f, cx, cy, pitch = 0) {
  const c = Math.cos(yaw), s = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  return {
    pos, yaw, f, cx, cy,
    toCam(x, y, z) {
      const dx = x - pos[0], dy = y - pos[1], dz = z - pos[2];
      const X = c * dx - s * dz, Z0 = s * dx + c * dz;
      const Y = cp * dy - sp * Z0, Z = sp * dy + cp * Z0;
      return [X, Y, Z];
    },
    p(x, y, z) { const q = this.toCam(x, y, z); const k = f / Math.max(0.01, q[2]); return [cx + q[0] * k, cy - q[1] * k, k, q[2]]; },
    dirX(yawW) { return cx + f * Math.tan(yawW - yaw); },
  };
}

// draw fn() into an offscreen layer with the same transform, then composite once with a blur filter
const _layers = [];
function layerBlur(ctx, blur, fn, alpha = 1, idx = 0) {
  if (!_layers[idx]) _layers[idx] = mkCanvas(ctx.canvas.width, ctx.canvas.height);
  const L = _layers[idx], lx = ctxOf(L);
  lx.setTransform(1, 0, 0, 1, 0, 0); lx.clearRect(0, 0, L.width, L.height);
  lx.setTransform(ctx.getTransform());
  fn(lx);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (blur > 0.3) ctx.filter = `blur(${blur}px)`;
  ctx.globalAlpha = alpha; ctx.drawImage(L, 0, 0); ctx.restore();
}
