// ---------------------------------------------------------------------------
// Post-processing: bloom/halation, film grade (LUT + split tone), vignette, grain
// ---------------------------------------------------------------------------
'use strict';
const POST = {
  init() {
    this.small = mkCanvas(FW / 4, FH / 4); this.sx = ctxOf(this.small);
    this.small2 = mkCanvas(FW / 8, FH / 8); this.sx2 = ctxOf(this.small2);
    this.tmp = mkCanvas(FW / 4, FH / 4); this.tx = ctxOf(this.tmp);
    // grain buffer (bigger than frame so we can offset per frame)
    const GW = FW + 64, GH = FH + 64; this.GW = GW;
    this.grain = new Int8Array(GW * GH);
    const r = mulberry32(42);
    // slightly clumpy grain: sum of fine + 2x2 blur
    const raw = new Float32Array(GW * GH);
    for (let i = 0; i < raw.length; i++) raw[i] = r() - 0.5;
    for (let y = 1; y < GH - 1; y++) for (let x = 1; x < GW - 1; x++) {
      const i = y * GW + x;
      const v = raw[i] * 0.6 + (raw[i - 1] + raw[i + 1] + raw[i - GW] + raw[i + GW]) * 0.18;
      this.grain[i] = clamp(Math.round(v * 200), -127, 127);
    }
  },
  // grade params
  makeLUT(g) {
    const key = JSON.stringify(g);
    if (this._lk === key) return this._lut;
    const lut = [new Uint8ClampedArray(256), new Uint8ClampedArray(256), new Uint8ClampedArray(256)];
    const lift = g.lift || [0, 0, 0], gain = g.gain || [1, 1, 1], gamma = g.gamma || [1, 1, 1];
    const con = g.contrast == null ? 1.0 : g.contrast, pivot = g.pivot || 0.45;
    for (let c = 0; c < 3; c++) for (let i = 0; i < 256; i++) {
      let x = i / 255;
      x = Math.pow(x, gamma[c]);
      // filmic-ish S-curve around pivot
      x = x < pivot ? pivot * Math.pow(x / pivot, con) : 1 - (1 - pivot) * Math.pow((1 - x) / (1 - pivot), con);
      x = lift[c] + x * (gain[c] - lift[c]);
      // soft shoulder
      if (x > 0.85) x = 0.85 + (1 - Math.exp(-(x - 0.85) * 5)) * 0.15 / 0.97;
      lut[c][i] = clamp(x, 0, 1) * 255;
    }
    this._lk = key; this._lut = lut; return lut;
  },
  apply(src, dst, frame, g) {
    g = g || {};
    const sctx = ctxOf(src);
    // ---- bloom / halation ----
    if (g.bloom !== 0) {
      const T = g.bloomT == null ? 0.68 : g.bloomT;
      // brightness(B) then contrast(C) maps x -> (x-T)/(1-T)
      const C = (1 + T) / (1 - T), B = 1 / (1 + T);
      const sx = this.sx; sx.save(); sx.clearRect(0, 0, FW / 4, FH / 4);
      sx.filter = `brightness(${B}) contrast(${C})`;
      sx.drawImage(src, 0, 0, FW / 4, FH / 4); sx.restore();
      const tx = this.tx; tx.save(); tx.clearRect(0, 0, FW / 4, FH / 4); tx.filter = 'blur(6px)'; tx.drawImage(this.small, 0, 0); tx.restore();
      const sx2 = this.sx2; sx2.save(); sx2.clearRect(0, 0, FW / 8, FH / 8); sx2.filter = 'blur(10px)'; sx2.drawImage(this.small, 0, 0, FW / 8, FH / 8); sx2.restore();
      sctx.save(); sctx.globalCompositeOperation = 'screen';
      sctx.globalAlpha = g.bloom == null ? 0.55 : g.bloom;
      sctx.drawImage(this.tmp, 0, 0, FW, FH);
      sctx.globalAlpha = (g.bloom == null ? 0.55 : g.bloom) * 0.9;
      sctx.drawImage(this.small2, 0, 0, FW, FH);
      // halation: warm tinted wide glow
      if (g.halation !== 0) {
        sctx.globalCompositeOperation = 'screen';
        sctx.globalAlpha = g.halation == null ? 0.25 : g.halation;
        sctx.filter = 'sepia(1) saturate(3) hue-rotate(-20deg)';
        sctx.drawImage(this.small2, 0, 0, FW, FH);
        sctx.filter = 'none';
      }
      sctx.restore();
    }
    // ---- vignette ----
    const vg = g.vignette == null ? 0.38 : g.vignette;
    if (vg > 0) {
      sctx.save(); sctx.globalCompositeOperation = 'multiply';
      const gr = sctx.createRadialGradient(FW / 2, FH * 0.48, FH * 0.35, FW / 2, FH * 0.5, FW * 0.62);
      gr.addColorStop(0, 'rgba(255,255,255,1)');
      const vc = g.vigColor || [30, 18, 28];
      gr.addColorStop(1, rgba(mix([255, 255, 255], vc, vg)));
      sctx.fillStyle = gr; sctx.fillRect(0, 0, FW, FH); sctx.restore();
    }
    // ---- pixel grade + grain ----
    const img = sctx.getImageData(0, 0, FW, FH), d = img.data;
    const lut = this.makeLUT(g);
    const sat = g.sat == null ? 1.0 : g.sat;
    const sh = g.shadows || [0, 0, 0], hi = g.highs || [0, 0, 0];
    const gr = this.grain, GW = this.GW;
    const ga = g.grain == null ? 0.07 : g.grain;
    const r = mulberry32(frame * 7919 + 13);
    const ox = Math.floor(r() * 60), oy = Math.floor(r() * 60);
    const L0 = lut[0], L1 = lut[1], L2 = lut[2];
    const sh0 = sh[0], sh1 = sh[1], sh2 = sh[2], hi0 = hi[0], hi1 = hi[1], hi2 = hi[2];
    for (let y = 0; y < FH; y++) {
      let gi = (y + oy) * GW + ox, k = y * FW * 4;
      for (let x = 0; x < FW; x++, k += 4, gi++) {
        let R = L0[d[k]], G = L1[d[k + 1]], B = L2[d[k + 2]];
        const l = (R * 0.2126 + G * 0.7152 + B * 0.0722) / 255;
        const ws = (1 - l) * (1 - l), wh = l * l;
        R += sh0 * ws + hi0 * wh; G += sh1 * ws + hi1 * wh; B += sh2 * ws + hi2 * wh;
        const Lm = l * 255;
        R = Lm + (R - Lm) * sat; G = Lm + (G - Lm) * sat; B = Lm + (B - Lm) * sat;
        const gn = gr[gi] * ga * (0.35 + 2.6 * l * (1 - l));
        d[k] = R + gn; d[k + 1] = G + gn; d[k + 2] = B + gn;
      }
    }
    const dctx = ctxOf(dst);
    dctx.fillStyle = '#000'; dctx.fillRect(0, 0, W, H);
    dctx.putImageData(img, 0, BAR);
  }
};
