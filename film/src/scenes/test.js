// dev-only test sheets (index.html#name)
window.TESTS = {
  heads: {
    name: 'test-heads', dur: 1, grade: { bloom: 0.2, vignette: 0.1, grain: 0.03 },
    draw(ctx, t) {
      ctx.fillStyle = '#5a5a66'; ctx.fillRect(0, 0, FW, FH);
      const Lt = { key: { dir: [0.7, -0.5], color: [255, 214, 170], k: 1.0 }, fill: { color: [120, 140, 180], k: 0.55 }, rim: { dir: [-0.8, -0.4], color: [255, 230, 200], a: 0.8 } };
      const poses = [{ yaw: 0 }, { yaw: 0.35, lookX: 0.3 }, { yaw: -0.4, lookX: -0.4, pitch: 0.15 }, { yaw: 0.2, smile: 1, squint: 0.3, browL: 0.3, browR: 0.3 }, { yaw: -0.15, blink: 0.6, browIn: 0.8, pitch: -0.2, lookY: 0.8 }];
      poses.forEach((p, i) => { ctx.save(); ctx.translate(200 + i * 380, 230); ctx.scale(1.25, 1.25); drawHead(ctx, SPEC_TECH, p, Lt); ctx.restore(); });
      poses.forEach((p, i) => { ctx.save(); ctx.translate(200 + i * 380, 590); ctx.scale(1.25, 1.25); drawHead(ctx, SPEC_MAGGIE, Object.assign({ t }, p), Lt); ctx.restore(); });
    },
  },
};
