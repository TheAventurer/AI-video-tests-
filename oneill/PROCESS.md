# Island Three — tools and process

A 60-second flythrough of an O'Neill cylinder (Island Three style), made entirely in code.
No AI image/video generators, no Blender or game engine, no stock footage, models, textures or sound samples.

**Output:** `out/island_three.mp4` — 1920×1080, 30 fps, 1,800 frames, 60.000 s, H.264 video + AAC stereo audio, 84.6 MB.

---

## What I used

### Software and libraries
- **Three.js 0.160.0** (npm) — the 3D engine (WebGL) for the whole world, ship and cameras.
- **Node.js 22** — runs the render driver.
- **Playwright + headless Chromium** — a browser with no window that runs the Three.js scene and hands back each frame.
- **SwiftShader (via ANGLE)** — software GPU inside Chromium; the container has no graphics card, so WebGL2 runs on the CPU.
- **Python 3.13 + NumPy 2.5 + SciPy 1.18** — synthesizes the music and every sound effect.
- **ffmpeg 6.1** — encodes the frames and audio into the MP4 (libx264 two-pass, AAC).
- **Pillow** — builds contact sheets of frames for review.
- **Inter font** (installed on the system) — HUD text and the end title.

### Machine
- Cloud Linux container: 4 CPU cores, 15 GB RAM, no GPU.

### Three.js features
- `WebGLRenderer` with a logarithmic depth buffer (the scene spans from 0.2 m cockpit details to stars 450 km away).
- `MeshStandardMaterial` (physically based shading) for nearly everything.
- Environment reflections: `PMREMGenerator` from equirectangular maps painted on a canvas (one for space, one for the interior).
- Lighting: one sun light outside; inside, three directional lights (one per land valley, shining in from the opposite window) plus ambient light.
- `FogExp2` for atmospheric haze inside the cylinder.
- Geometry built from code: `LatheGeometry` (spires, ship fuselage, maglev pods), `ExtrudeGeometry` (wings, fins, rounded towers, dashboard), `TubeGeometry`, `CapsuleGeometry`, tori, rings, and custom `BufferGeometry` for the ground and the end-cap rings.
- `InstancedMesh` for repeated objects: **240,186 instances in 399 groups** (trees, buildings, containers, factories, pylons, vehicles). The scene holds about **10.1 million triangles** in total.
- `Sprite`s for clouds, steam, the sun glare and engine exhaust; `Points` for 9,000 stars.
- A custom `ShaderMaterial` for Earth's atmosphere rim, and `onBeforeCompile` to add fine noise to the ground.
- `mergeGeometries` (BufferGeometryUtils) to build multi-part tower shapes.
- Post-processing (`EffectComposer`): `RenderPass` → `UnrealBloomPass` (glow) → `OutputPass` (ACES filmic tone mapping) → a custom `ShaderPass` for color lift, film grain, vignette, slight chromatic aberration, the white flash at the tunnel exit, and fades.

### Techniques written by hand
- **Procedural textures** painted with the HTML Canvas 2D API: the 2048×8192 ground map (factory lots, rail yards, city plazas, field patchwork, river, lakes, roads), window strips, hull panels, mirror petals, Earth (continents, oceans and clouds from noise), the tunnel walls, end-cap walls with lit windows and waterfalls, and the dashboard display.
- **Perlin noise / fractal noise** (own implementation) for terrain hills, forest placement, Earth's continents and camera float.
- **Valley coordinate system:** everything is placed in "across × along × height" coordinates and wrapped onto the inside of the cylinder, so buildings and trees point toward the axis (which is "up" inside a spinning habitat).
- **Masks** shared between the ground painter and object placement (forest, river, lakes, towns, maglev corridor, a cleared flight corridor through the city) so trees and buildings line up with what's painted on the ground.
- **Manual culling:** objects are split into chunks along the cylinder; each frame, chunks outside the camera's view or beyond the haze are skipped.
- **Camera animation:** keyframed paths smoothed with monotone cubic interpolation; spring smoothing; an orbit system (angle, distance and height around the ship); terrain clearance so the camera never goes underground.
- **Spin matching:** the habitat rotates at 0.13 rad/s (exaggerated so the spin is visible). The ship rolls to match it, then inside the tunnel the scene switches from the space frame to the habitat's frame with no visible jump.
- **HUD and title:** drawn on a 2D canvas over each finished frame.

### Sound (all synthesized in `audio/score.py`)
- **Music** (E major, 100 bpm): detuned saw-wave pads, a choir-like "aah" made from filtered saw clusters, celesta-style bells, plucked synths, bass and a soft kick; convolution reverb with a generated impulse response.
- **Sound effects:**
  - Space and approach: space drone, cockpit fans, HUD beeps, comms chirps, thruster puffs, the spin-lock tone.
  - Docking: the docking clunk, a light-ring whoosh per ring, the airlock roar.
  - Flight: the ship's turbine and jet noise.
  - Zones: industrial clangs and steam hiss, freight-maglev pass-bys, drone swarms, flying-car whooshes, the arch whoosh, the passenger-maglev hum.
  - Countryside: wind, birdsong, river.
- **Mix:** levels checked per section numerically (music vs. effects vs. ambience) and with a spectrogram, then soft-limited.

---

## Process

1. **Test the pipeline.** Confirmed WebGL2 works in headless Chromium through SwiftShader and timed it: about 1 s/frame at 1080p with 120k instances, MSAA and bloom. Decided Three.js was the right tool, because the land wraps overhead and needs real 3D.
2. **Build the render driver** (`tools/render.js`). It serves the project over a local web server, opens four browser pages as parallel workers, renders each frame, saves JPEGs, and retries a frame if it fails.
3. **Design the world** (`src/world.js`). Set the cylinder to 2 km radius and 11 km long, with three land valleys and three window strips. Laid out the zones along the length:
   - stepped industrial end cap: 0–620 m
   - industry: 620–1,600 m
   - logistics: 1,600–3,400 m
   - city: 3,400–6,000 m
   - rural and forest: 6,000–8,200 m
   - towns linked by maglev: 8,200–11,000 m
4. **Build the interior** (`src/interior.js`) and review it from fixed debug cameras.
5. **Build the exterior and ship** (`src/exterior.js`, `src/ship.js`):
   - Exterior: hull, mirror petals, agricultural ring, docking hub and tunnel, Earth, stars, space traffic.
   - Ship and cockpit: shuttle, dashboard display, canopy frame, pilot.
6. **Choreograph** (`src/sequence.js`):
   - Paths: the approach path, the tunnel, and the interior flight path through every zone.
   - Cameras: the cockpit camera, the pull-back through the canopy, the orbiting chase camera, and the final look-back.
   - Switches over time: lighting, fog and exposure; the HUD; the end title.
7. **Review loop.** I rendered keyframes from every part of the timeline, looked at them, fixed what was wrong and rendered again. That took about eight rounds before the full render (see the list below).
8. **Score and sound design.** Synthesized the audio, then rebalanced it after measuring per-section levels (the space drone was too loud at first).
9. **Full render.** All 1,800 frames on four workers took 3,274 s (about 55 minutes).
10. **Review the encoded film** with a one-frame-per-second contact sheet. This caught the camera flying down an arch tube. I fixed it and re-rendered the affected 631 frames (1,610 s).
11. **Encode.** ffmpeg two-pass H.264 at 11 Mbps plus AAC 256 kbps, sized to stay under GitHub's 100 MB file limit.
12. **Commit** the source, audio and MP4 to the branch.

## Problems found in review and how they were fixed
- **Ground texture upside-down along the length** (fields under factories): canvas textures are flipped vertically by default; turned that off.
- **Washed-out image** (white fog, white windows, heavy bloom): lowered lighting and bloom, made the windows sky-blue, made the fog thinner and bluer.
- **Clutter:** too many clouds near the axis, and the container yards looked like confetti → fewer clouds kept away from the entry, and a muted container palette in tidier blocks.
- **Structural rings crossing the land** like stray pipes → limited them to the window strips.
- **Ship and camera pointing the wrong way:** a reused temporary vector overwrote the ship's forward direction → cloned it.
- **Cockpit frame cutting across the view, and the dashboard filling the screen** → redesigned as a bubble canopy with slim pillars, a low dash and side rails.
- **Approach shot too head-on** (you couldn't see the cylinder's length) → moved the start to a three-quarter view and made the ship turn toward the habitat.
- **Camera flying through towers** in the city → cleared a flight corridor through the buildings.
- **Camera inside forested hills,** ship invisible → made the flight altitude follow the terrain and made the camera keep clear of the ground.
- **Camera looking backward in the maglev section:** its target used the maglev's position before it was updated → fixed the update order.
- **Final shot staring at the far end wall** → the camera now swings round to look back down the whole cylinder.
- **Pull-back clipping through the ship's tail** → the camera rises above the canopy first, then drops back.
- **Bright band under the dashboard:** the ship's hull was inside-out → reversed the hull profile; also added a matte anti-glare panel on the nose.
- **Far end of the cylinder was an empty pale disc** → built a green terraced end cap with trees, villas and waterfalls.
- **"Barcode" stripes on the end-cap walls:** wrong texture mapping on the rings → wrote rings with polar (around × across) texture coordinates.
- **Camera flying down the white arch tube,** which looked like a tower filling the frame → rotated the arch across the flight path, making a double gate.

## Known limitations
- **Style:** the look is clean and stylized (low-poly trees, simple building shapes), not photoreal.
- **Clouds:** they're flat sprites and can look like stickers up close.
- **Far end wall:** it still reads as a large, slightly flat disc in some shots.
- **Spin:** the rotation speed is exaggerated so the motion is visible on screen.
- **Sound:** the mix was balanced with level measurements and a spectrogram; it was not listened to.

## Files
- `src/world.js` — dimensions, zones, masks, terrain, ground-texture painter, placement helpers
- `src/interior.js` — valleys, windows, both end caps, all zone content, water, clouds, traffic, steam
- `src/exterior.js` — stars, sun, Earth, hull, mirrors, agricultural ring, hub, tunnel, space traffic
- `src/ship.js` — shuttle, cockpit, dashboard display
- `src/sequence.js` — paths, cameras, spin-match, lighting/fog/exposure switching, HUD, title
- `src/main.js` — renderer, post-processing, culling, frame output
- `src/util.js` — math, noise, keyframes, springs
- `audio/score.py` — music and sound effects
- `tools/render.js` — parallel headless renderer
- `README.md` — how to rebuild
