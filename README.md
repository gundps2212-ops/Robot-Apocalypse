# ROBOT APOCALYPSE — v0.5.1 development build

Code-only Babylon.js / TypeScript game, standalone Windows and Android packaging setup. No Unity or Unreal editor.

## Setup

Node 22 LTS recommended. From the repo directory:

```powershell
npm install
npm run assets
npm run textures
npm run build
npm run desktop
```

Run npm run assets again even if v0.4 assets are already present; it replaces cartoon models with the new pack. Textures and models are local downloads. See CREDITS.md. See ASSETS.md for art sources. If missing, procedural fallbacks are used. No network is necessary for the intended packaged gameplay.

## Features

- Four separate procedural environments: Ruined City, Desert Outpost, Forest Resistance, AI Research Base.
- Scout, Assault, Heavy, Titan boss, ranged robot and flying drone classes. All six classes now have separate downloadable mech GLBs; procedural fallback remains. Soldier, weapons and city props have new asset sources. Each mission has ten waves and a victory screen.
- AR, SMG, shotgun, sniper, pistol with different damage, magazine, range, and fire rates. 1–5 or SWAP to change weapon. Each keeps separate ammo.
- Select 1x, 2x, 4x or 8x optic in loadout. Q/right click or scope button to toggle zoom; V switches camera.
- Skin armory with five colorways. Earn coins for kills and waves. Buy/equip cosmetics, saved locally. No real-money transactions; local save is not secure for commerce.
- Choose map in menu before starting, or pause and choose NEW MISSION to apply the new loadout. Resume retains current match.

See BUILD.md for Windows EXE and Android instructions. No native binaries are committed.

## Release status

Release candidate prototype, not a finished commercial release. Build/runtime and native packaging need testing. Photo-realistic models, full animation and detailed environmental meshes are still required; photo-scanned surface textures alone do not reproduce the reference art. Real payments require platform billing, validated purchase receipts and secure entitlements, not localStorage. Do not accept payments using this prototype. 

## v0.5.1 model and environment fix

Run `npm run textures` again. The pinned ambientCG CC0 textures now include asphalt, concrete, facade, forest floor and metal (color and normal maps), and the Poly Haven CC0 Bambanani Sunset HDRI by Dimitrios Savva and Jarod Guest. Source: https://github.com/cktang88/3d-fps/tree/130ac2a5c856401ec36e7d35afcfefe40c5801f4/public/assets . The loader selects Sentinel for mech idle and standing aim clips for the soldier, periodically corrects posed mesh floor height, and tracks the right hand for weapon positioning. Full animation, grip alignment, CPU performance and build still require device testing. The environments still use largely procedural geometry and do not meet a guaranteed BGMI or Free Fire visual target.


## v0.9 open-city graphics development branch
- Ruined City has 480 x 480 m ground with approximately 470 x 470 m traversable bounds (previously 118 x 118 m). The four other campaign maps are unchanged.
- Connected streets, residential district, industrial district, woodland and farmland, with obstacle footprints and merged static geometry. Flat playable terrain preserves the existing XZ collision model; buildings are not enterable.
- Press M or use MAP / M for tactical overview. Robots remain active while the map is open.
- Enlarged navigation grid and cached neighbor edges; wider view distance, vegetation and filmic tone mapping. Keep Auto quality on integrated graphics.
- Run `npm install`, `npm run assets`, `npm run textures`, `npm run graphics:assets`, then `npm run desktop`. If art downloads fail, procedural fallbacks are available. Existing art licenses still apply.
- This is an untested source update, not a compiled Windows release. Verify TypeScript build, map traversal, navigation, FPS, and asset availability locally. Commercial-quality photorealistic models, animation and terrain remain future work.

## v0.10 realistic world

This branch retains the Babylon.js game and its campaign; it is not a Unity conversion. The 480m city now has gently sculpted outskirts, level road corridors, elevation-aware characters, camera clearance, more varied building heights, stronger directional light, and terrain-following vegetation. Optional Poly Haven photo surfaces include diffuse, normal, roughness and ambient-occlusion maps; the original materials remain fallbacks. Buildings and characters still use the existing geometry and art pack.

Install from this branch:

```powershell
npm install
npm run assets
npm run textures
npm run graphics:assets
npm run realistic:assets
npm run desktop
````

Start with Auto quality. Press M for the map. For an optional Windows package after successful local testing, use npm run package:windows. The new source has not been built or played on Windows in this session; check asset downloads, terrain contact, lighting, enemy navigation and FPS. This is a graphics development update, not a verified BGMI-quality release. No BGMI assets are used.

## v0.11 driveable open world

- Choose Open World / Endless Patrol from Game Mode to explore the Ruined City without a fixed wave limit. Terrain remains 480 x 480 m with 470 x 470 m playable bounds. Five existing campaign missions remain available.
- Downtown towers replaced with low-rise varied houses, pitched roofs, windows, balconies and grass between roads. Buildings are not enterable.
- Six planned SUV spawn positions (invalid positions skipped). Walk close to a car and press E or the onscreen ENTER SUV button. W/S accelerate/reverse, A/D steer, Space brakes, E exits when stopped. Mobile joystick also drives; release to slow down. Blue squares on M map identify vehicles. Combat is disabled while driving, but enemies remain active.
- Arcade movement and collision checks; no seated-driver animation, suspension simulation or imported wheel animation. Optional CC0 SUV model from Innerscene: https://www.innerscene.com/tools/library/3d-parts/generic-compact-suv-9f157ee5 . Run npm run vehicle:assets to download; original procedural car remains a fallback. The asset download, build and gameplay are unverified in this session.
- From an existing V10 checkout: git fetch origin; git switch feat/v11-driveable-open-world; npm run vehicle:assets; npm run desktop. No npm reinstall required if existing dependencies work. On clean installs, install dependencies and prior art packs first.
- This is not a tested BGMI-quality build, Unity port or final commercial release.
