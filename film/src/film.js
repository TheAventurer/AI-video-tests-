// ---------------------------------------------------------------------------
// Film timeline + frame renderer
// ---------------------------------------------------------------------------
'use strict';
const SHOTS = [];
function addShot(s) { SHOTS.push(s); }
const FILM = {
  init() {
    initTextures();
    POST.init();
    this.scene = mkCanvas(FW, FH); this.sctx = ctxOf(this.scene);
    this.aux = mkCanvas(FW, FH); this.actx = ctxOf(this.aux);
    this.out = mkCanvas(W, H); this.octx = ctxOf(this.out);
    let t = 0;
    for (const s of SHOTS) { s.start = t; t += s.dur; }
    this.total = t;
  },
  shotAt(t) {
    for (let i = 0; i < SHOTS.length; i++) { const s = SHOTS[i]; if (t < s.start + s.dur || i === SHOTS.length - 1) return i; }
  },
  ensure(s) { if (!s._init) { s.init && s.init(); s._init = true; } },
  drawShot(ctx, s, lt, t) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none';
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, FW, FH);
    ctx.save(); s.draw(ctx, lt, t); ctx.restore();
  },
  render(f) {
    const t = f / FPS;
    const i = this.shotAt(t), s = SHOTS[i];
    this.ensure(s);
    const lt = t - s.start;
    this.drawShot(this.sctx, s, lt, t);
    let grade = s.grade ? (typeof s.grade === 'function' ? s.grade(lt) : s.grade) : {};
    // cross dissolve from previous shot
    if (s.xfade && lt < s.xfade && i > 0) {
      const p = SHOTS[i - 1]; this.ensure(p);
      this.drawShot(this.actx, p, t - p.start, t);
      const a = smooth(lt / s.xfade);
      this.sctx.save(); this.sctx.globalAlpha = 1 - a; this.sctx.drawImage(this.aux, 0, 0); this.sctx.restore();
      const pg = p.grade ? (typeof p.grade === 'function' ? p.grade(t - p.start) : p.grade) : {};
      grade = blendGrade(pg, grade, a);
    }
    // fades to/from black
    let fade = 0;
    if (s.fadeIn && lt < s.fadeIn) fade = Math.max(fade, 1 - smooth(lt / s.fadeIn));
    if (s.fadeOut && lt > s.dur - s.fadeOut) fade = Math.max(fade, smooth((lt - (s.dur - s.fadeOut)) / s.fadeOut));
    if (fade > 0) { this.sctx.save(); this.sctx.setTransform(1, 0, 0, 1, 0, 0); this.sctx.fillStyle = `rgba(4,3,6,${fade})`; this.sctx.fillRect(0, 0, FW, FH); this.sctx.restore(); }
    if (s.overlay) { this.sctx.save(); this.sctx.setTransform(1, 0, 0, 1, 0, 0); s.overlay(this.sctx, lt, t); this.sctx.restore(); }
    POST.apply(this.scene, this.out, f, grade);
    return this.out;
  }
};
function blendGrade(a, b, t) {
  const r = {}; const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  const def = { vigColor: [30, 18, 28], lift: [0, 0, 0], gain: [1, 1, 1], gamma: [1, 1, 1], contrast: 1, sat: 1, shadows: [0, 0, 0], highs: [0, 0, 0], bloom: 0.55, halation: 0.25, vignette: 0.38, grain: 0.07, bloomT: 0.68 };
  for (const k of keys) {
    let va = a[k] == null ? def[k] : a[k], vb = b[k] == null ? def[k] : b[k];
    if (va == null) va = vb; if (vb == null) vb = va;
    if (Array.isArray(va)) r[k] = va.map((v, j) => lerp(v, vb[j], t)); else if (typeof va === 'number') r[k] = lerp(va, vb, t); else r[k] = t < 0.5 ? va : vb;
  }
  return r;
}
