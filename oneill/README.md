# Island Three — an O'Neill cylinder flythrough (60 s, built in code)

Final film: `out/island_three.mp4` (1920×1080, 30 fps, H.264 + AAC 48 kHz, 60.0 s).

A Three.js (WebGL) world rendered frame by frame in headless Chromium (SwiftShader), encoded with ffmpeg.
Score and sound design are synthesized in Python. No external assets: every model, texture and sound is procedural.

## The film
| time | beat |
|---|---|
| 0–9 s | Cockpit POV: approach the spinning cylinder (mirror petals, agricultural ring, Earth). The ship rolls to match the habitat's spin. |
| 9–11 s | Through the hub docking tunnel; airlock to atmosphere. |
| 11–14 s | Reveal: three land valleys and three window strips wrapping overhead. |
| 14–16 s | Camera pulls back through the canopy to a third-person chase. |
| 16–21 s | The stepped industrial end cap: factories on each terrace ring, lit cliffs, steam. |
| 21–31 s | Industry → logistics: rail yards, container stacks, gantries, freight maglevs, cargo-drone lanes. |
| 31–40 s | Goods & services: a retro-futurist spire city (flown through a cleared corridor, under the great arch). |
| 40–47 s | Rural & forest: farm patchwork, hills, river, lakes. |
| 47–55 s | Small towns among farms and forests, linked by an elevated maglev — the ship paces a train. |
| 55–60 s | The camera swings round to look back down the whole cylinder; title. |

## Layout
- `src/world.js` — dimensions (R = 2 km, L = 11 km), zones, masks, terrain, ground texture painter, placement in valley coords
- `src/interior.js` — ground valleys, windows, stepped end caps, all zone content, water, clouds, traffic, steam
- `src/exterior.js` — stars, sun, Earth, hull, mirror petals, agricultural ring, hub, docking tunnel, space traffic
- `src/ship.js` — the shuttle, cockpit interior and dash display
- `src/sequence.js` — flight paths, spin-match and frame switch, cameras, lighting/fog/exposure, HUD and titles
- `src/main.js` — renderer, post (bloom, grade, grain, vignette), manual chunk culling
- `audio/score.py` — score (pads, choir, celesta, plucks) + sound design keyed to the timeline

## Rebuild
```
npm install
python3 audio/score.py
node tools/render.js --frames all --out frames --workers 4 --q 0.95
ffmpeg -framerate 30 -i frames/%05d.jpg -i audio/mix.wav -c:v libx264 -preset slow -b:v 12M -pix_fmt yuv420p -c:a aac -b:a 256k -shortest out/island_three.mp4
```
