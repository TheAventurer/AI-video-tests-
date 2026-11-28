# Florida Keys, 2045 — a 60-second animated short, built in code

Final film: `out/florida_keys_2045.mp4` (1920×1080, 30 fps, 2.39:1 letterbox, H.264 + AAC 48 kHz, 60.0 s).

Everything is drawn procedurally with Canvas 2D in headless Chromium (no image assets), rendered frame by
frame, then encoded with ffmpeg. Sound (score + design) is synthesized in Python.

## Layout
- `src/lib.js` – math, noise, easing/keyframes, damped springs (operator lag, follow-through), rope sim, paint helpers, pinhole camera
- `src/post.js` – bloom/halation, filmic LUT grade + split toning, vignette, grain
- `src/env.js` – sky, procedural clouds, sea, palms, foliage, bridge
- `src/chars.js` – van, pelican (3D wing rig), drone, package
- `src/people.js` – pseudo-3D head rig (yaw/pitch, brows, lids, gaze, blink, smile), hair, beard, age lines, hands, neck, CPAP mask
- `src/rigs.js` – stair gait with tread-based foot placement + 2-bone IK; assist robot and tech full-body rigs
- `src/scenes/` – the 16 shots; `src/film.js` – timeline, dissolves, grade per shot
- `audio/score.py` – original score (pad, felt piano, bass, mallets, bells) and sound design keyed to animation timings

## Rebuild
```
npm install                      # fonts (@fontsource)
python3 audio/score.py           # -> audio/mix.wav   (needs numpy, scipy)
node tools/render.js --frames all --out frames --workers 4 --q 0.95
ffmpeg -framerate 30 -i frames/%05d.jpg -i audio/mix.wav -c:v libx264 -preset slow -b:v 11M -pix_fmt yuv420p \
       -c:a aac -b:a 256k -shortest out/florida_keys_2045.mp4
```
Preview single frames: `node tools/render.js --frames t52.6 --png --scale 0.5 --out /tmp/preview`.
