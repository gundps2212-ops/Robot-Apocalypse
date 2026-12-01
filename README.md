# ROBOT APOCALYPSE — v0.5.0 release candidate prototype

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
