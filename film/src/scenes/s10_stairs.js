// S10/S10b — the assist robot carries the hospital bed up two flights; the tech guides with the CPAP case.
'use strict';
const STAIRS = {
  pts: null,
  L(flip) { return { key: [255, 186, 120], keyK: 1.0, amb: [120, 136, 176], ambK: 0.55, rim: [255, 226, 186], dir: [flip ? 0.85 : -0.85, -0.4] }; },
  robotState(sR, t, extra = {}) {
    const pts = this.pts || (this.pts = stairFootPts());
    const shape = p => E.inOut(clamp((p - 0.08) / 0.74));
    const g = stairGait(pts, sR, { shape, clear: 12, legLen: 82, hipFwd: 4 });
    const p = g.phase;
    const settle = p > 0.82 ? Math.sin(Math.PI * (p - 0.82) / 0.18) * 4 : 0;
    const hip = [g.hip[0], g.hip[1] + settle];
    const lean = 0.08 + Math.sin(p * TAU) * 0.02 + (extra.leanAdd || 0);
    const shoulder = [hip[0] + Math.sin(lean) * 55, hip[1] - Math.cos(lean) * 55];
    return { g, hip, lean, shoulder };
  },
  drawRobotAt(ctx, sRfn, t, extra = {}) {
    const st = this.robotState(sRfn(t), t, extra);
    // load lag: spring on the hip's vertical motion (follow-through)
    const hipYf = tt => this.robotState(sRfn(tt), tt, extra).hip[1];
    const lagY = spring(hipYf, t, 2.6, 0.45, Math.max(0, t - 2)) - st.hip[1];
    const sh = st.shoulder;
    const ang = st.lean * 0.4 - lagY * 0.012 + (extra.loadAng || 0);
    const load = { x: sh[0] + 6, y: sh[1] + 40 + lagY * 0.6, ang };
    const hands = [[load.x + 40 * Math.cos(ang) - 14 * Math.sin(ang), load.y + 40 * Math.sin(ang) + 4], [load.x + 64 * Math.cos(ang), load.y + 64 * Math.sin(ang) - 2]];
    drawRobot(ctx, { s: 0.92, hip: st.hip, footL: st.g.footL, footR: st.g.footR, lean: st.lean, headTilt: extra.headTilt || 0.1 + Math.sin(t * 0.7) * 0.03, headTurn: extra.headTurn == null ? 1 : extra.headTurn, eyeSmile: extra.eyeSmile, eyeBlink: extra.eyeBlink, load, hands, L: this.L(), t });
    return st;
  },
  techState(sT, t, o = {}) {
    const pts = this.pts || (this.pts = stairFootPts());
    const g = stairGait(pts, sT, { shape: p => E.inOut(p), clear: 9, legLen: 78, hipFwd: 2 });
    const bob = Math.sin(g.phase * Math.PI) * -2;
    return { g, hip: [g.hip[0], g.hip[1] + bob] };
  },
  drawTechAt(ctx, sT, t, o) {
    const st = this.techState(sT, t, o);
    const lean = (o.lean || 0.1);
    const s = 0.95;
    const neck = [st.hip[0] + Math.sin(lean) * 57, st.hip[1] - Math.cos(lean) * 57];
    const sh = [lerp(st.hip[0], neck[0], 0.88), lerp(st.hip[1], neck[1], 0.88)];
    // case swings from the far hand (pendulum with lag)
    const handFar = [sh[0] + 6 + Math.sin(t * 4.2) * 2, sh[1] + 54];
    const handNear = o.gesture ? o.gesture(sh) : [sh[0] - 4 + Math.sin(st.g.phase * TAU) * 8, sh[1] + 54];
    drawTechBody(ctx, { s, hip: st.hip, footL: st.g.footL, footR: st.g.footR, lean, handNear, handFar, case: 'far', pose: o.pose, L: this.L(), t, badge: o.badge || 0 });
  },
};

// ---- S10: wide crane on the first flight ----
const S10 = {
  name: 'stairs-1', dur: 5.0,
  grade: { lift: [0.035, 0.03, 0.05], gain: [1.03, 0.99, 0.94], contrast: 1.12, sat: 1.06, shadows: [-6, 2, 14], highs: [12, 4, -8], bloom: 0.45, halation: 0.3, vignette: 0.45 },
  sR(t) { // robot: deliberate steps ~0.74s each, from the ground onto flight 1
    return 3.6 + t / 0.74;
  },
  sT(t) { return kf(t, [[0, 10.2], [1.4, 12.0], [2.9, 12.0], [4.3, 14.0], [5.0, 14.6]]); },
  draw(ctx, t) {
    // crane follows the robot with operator lag
    const rx = tt => STAIRS.robotState(this.sR(tt), tt).hip;
    const fx = spring(tt => rx(tt)[0] + 110, t, 0.45, 0.8), fyv = spring(tt => rx(tt)[1] - 85, t, 0.45, 0.8);
    const cam = { x: fx + fbm1(t * 0.5) * 4, y: fyv + fbm1(t * 0.6 + 2) * 3, z: lerp(1.95, 2.05, E.inOut(seg(t, 0, 5))) };
    TAV.draw(ctx, t + 5, cam, {
      kind: 'gold', lockerLED: 'green', lockerOpen: 0, bushX: 120,
      beforeRail: (c) => {
        // tech ahead on the stairs, turned back toward the robot, guiding
        const look = kf(t, [[0, 0.6], [0.6, -0.75], [2.9, -0.75], [3.4, 0.6], [4.4, 0.6], [4.8, -0.6]]);
        const gest = t2 => sh => {
          const g1 = smooth(seg(t2, 1.4, 1.8)) * (1 - smooth(seg(t2, 2.8, 3.2)));
          const wave = Math.sin(t2 * 7) * 6 * g1;
          return [sh[0] - 4 - g1 * 34, sh[1] + 54 - g1 * 30 + wave];
        };
        this.techFlip = true;
        c.save();
        const tst = STAIRS.techState(this.sT(t), t);
        STAIRS.drawTechAt(c, this.sT(t), t, { badge: Math.sin(t * 5.2) * 0.6, lean: 0.12 - 0.05 * smooth(seg(t, 1.3, 1.6)), gesture: gest(t), pose: { yaw: look, pitch: -0.12, lookX: look < 0 ? -0.6 : 0.3, lookY: 0.4, smile: 0.15, browIn: 0.15, blink: blinkAt(t, [0.5, 3.3]) } });
        c.restore();
        STAIRS.drawRobotAt(c, tt => this.sR(tt), t, { headTilt: 0.18 + Math.sin(t) * 0.03 });
      },
    });
  },
};
addShot(S10);

// ---- S10b: low angle at the top — pivot through the door, a nod between them ----
const S10b = {
  name: 'stairs-2', dur: 4.5,
  grade: S10.grade,
  sR(t) { return 19.0 + kf(t, [[0, 0], [3.6, 5.6, 'lin'], [4.6, 6.4, 'out']]); },
  draw(ctx, t) {
    const crane = E.inOut(seg(t, 0, 4.6));
    const cam = { x: lerp(790, 880, crane) + fbm1(t * 0.5 + 4) * 4, y: lerp(330, 300, crane) + fbm1(t * 0.6 + 7) * 3, z: lerp(2.15, 2.3, crane) };
    TAV.draw(ctx, t + 10, cam, {
      kind: 'gold', lockerLED: 'green', lockerOpen: 0,
      beforeRail: (c) => {
        // tech on the porch by the open door, facing left toward the robot (mirrored rig)
        const acks = smooth(seg(t, 3.2, 3.5)) * (1 - smooth(seg(t, 4.1, 4.4)));
        c.save(); c.translate(2 * 1010, 0); c.scale(-1, 1);
        const pts = STAIRS.pts || (STAIRS.pts = stairFootPts());
        const hipX = 1010, hipY = TAV.FLOOR - 74;
        const nod = Math.sin(seg(t, 3.5, 4.0) * Math.PI) * 0.18;
        const gestNear = sh => { const g = smooth(seg(t, 0.4, 0.8)) * (1 - smooth(seg(t, 2.6, 3.0))); const pat = Math.sin(t * 5.5) * 5 * g; return [sh[0] + 26 + g * 18, sh[1] + 40 - g * 22 + pat]; };
        drawTechBody(c, { s: 0.95, hip: [hipX, hipY], footL: [hipX + 10, TAV.FLOOR], footR: [hipX - 12, TAV.FLOOR], lean: 0.02, handNear: gestNear([hipX + 4, hipY - 50]), handFar: [hipX - 10, hipY + 2], case: 'far', badge: Math.sin(t * 3) * 0.3 + nod * 2, pose: { yaw: 0.75, pitch: -0.18 - nod, lookX: 0.4, lookY: 0.5, smile: 0.25 + acks * 0.3, browIn: 0.2 * (1 - acks), browL: acks * 0.2, browR: acks * 0.2, blink: blinkAt(t, [1.2, 3.6]) }, L: Object.assign(STAIRS.L(), { dir: [0.85, -0.4] }), t });
        c.restore();
        // door held open (screen door swings slightly)
        c.save(); c.fillStyle = rgba(lit(TAV.pal('gold').shutter, [255, 190, 120], 0.8, [120, 140, 180], 0.55)); c.globalAlpha = 0.9;
        c.beginPath(); c.moveTo(1056, 160); c.lineTo(1110 + Math.sin(t * 1.5) * 3, 150); c.lineTo(1110 + Math.sin(t * 1.5) * 3, TAV.FLOOR + 6); c.lineTo(1056, TAV.FLOOR); c.fill(); c.restore();
        // robot: climbs the last treads, then head turns toward the tech: acknowledgment
        const turn = smooth(seg(t, 3.0, 3.4));
        STAIRS.drawRobotAt(c, tt => this.sR(tt), t, { headTurn: lerp(1, 0.2, turn), headTilt: 0.1 + turn * 0.22 - smooth(seg(t, 3.9, 4.3)) * 0.12, eyeSmile: t > 3.3, eyeBlink: (t > 3.25 && t < 3.33) ? 1 : 0, loadAng: -0.06 * turn });
      },
    });
  },
};
addShot(S10b);
