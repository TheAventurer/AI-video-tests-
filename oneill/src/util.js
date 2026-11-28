// shared math / noise / keyframes
export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, t) => a + (b - a) * t;
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
export const smoother = t => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
export const E = {
  lin: t => t, inOut: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
  out: t => 1 - Math.pow(1 - t, 3), in: t => t * t * t, sine: t => -(Math.cos(Math.PI * t) - 1) / 2,
  out2: t => 1 - (1 - t) * (1 - t), in2: t => t * t, inOut2: t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2,
};
export function kf(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (t <= k[0]) {
      const p = keys[i - 1], u = (t - p[0]) / (k[0] - p[0]), e = E[k[2] || 'inOut'](u);
      if (Array.isArray(p[1])) return p[1].map((v, j) => lerp(v, k[1][j], e));
      return lerp(p[1], k[1], e);
    }
  }
  return keys[keys.length - 1][1];
}
// monotone cubic (smooth, no overshoot) interpolation through [t, v] keys
export function mono(t, keys) {
  const n = keys.length;
  if (t <= keys[0][0]) return keys[0][1];
  if (t >= keys[n - 1][0]) return keys[n - 1][1];
  let i = 0; while (keys[i + 1][0] < t) i++;
  const x0 = keys[i][0], x1 = keys[i + 1][0], y0 = keys[i][1], y1 = keys[i + 1][1];
  const sl = (a, b) => (keys[b][1] - keys[a][1]) / (keys[b][0] - keys[a][0]);
  const d = j => { if (j === 0) return sl(0, 1); if (j === n - 1) return sl(n - 2, n - 1); const a = sl(j - 1, j), b = sl(j, j + 1); return a * b <= 0 ? 0 : 2 * a * b / (a + b); };
  const h = x1 - x0, u = (t - x0) / h, m0 = d(i) * h, m1 = d(i + 1) * h;
  const h00 = 2 * u ** 3 - 3 * u ** 2 + 1, h10 = u ** 3 - 2 * u ** 2 + u, h01 = -2 * u ** 3 + 3 * u ** 2, h11 = u ** 3 - u ** 2;
  return h00 * y0 + h10 * m0 + h01 * y1 + h11 * m1;
}
export function spring(fn, t, freq = 1, damp = 0.7, t0 = 0) {
  const w = TAU * freq, dt = 1 / 120; let x = fn(t0), v = 0, tt = t0;
  while (tt < t) { const h = Math.min(dt, t - tt); const a = w * w * (fn(tt) - x) - 2 * damp * w * v; v += a * h; x += v * h; tt += h; }
  return x;
}
export function rng(seed) {
  let a = seed | 0;
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const P = (() => { const r = rng(1337), p = []; for (let i = 0; i < 256; i++) p[i] = i; for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } return new Uint8Array(p.concat(p)); })();
const G = [[1, 1], [-1, 1], [1, -1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]];
export function noise2(x, y) {
  const X = Math.floor(x) & 255, Y = Math.floor(y) & 255; x -= Math.floor(x); y -= Math.floor(y);
  const u = x * x * x * (x * (x * 6 - 15) + 10), v = y * y * y * (y * (y * 6 - 15) + 10);
  const g = (h, dx, dy) => { const q = G[h & 7]; return q[0] * dx + q[1] * dy; };
  const aa = P[P[X] + Y], ab = P[P[X] + Y + 1], ba = P[P[X + 1] + Y], bb = P[P[X + 1] + Y + 1];
  return lerp(lerp(g(aa, x, y), g(ba, x - 1, y), u), lerp(g(ab, x, y - 1), g(bb, x - 1, y - 1), u), v);
}
export function fbm(x, y, o = 4) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * noise2(x * f, y * f); f *= 2.03; a *= 0.5; } return s; }
export const hex = h => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
export const mixc = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
export function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
