# Third-party asset credits

The game uses original gameplay code and incorporates the following third-party art, downloaded locally by npm run assets. All references are pinned in scripts/fetch-assets.mjs. Assets may be normalized, repositioned, animated, or tinted in-game. Attribution is required for CC BY assets: https://creativecommons.org/licenses/by/4.0/ (CC BY 4.0); the shotgun license version should be checked against the original source before commercial sale. No endorsement is implied.

## Soldier (CC BY 4.0)
- BAMEN — FREE [Military Soldier] RIGGED: https://sketchfab.com/3d-models/free-military-soldier-rigged-e9c56308a67d4a3db62e914fafa4d198
- Animation clips in the adapted soldier: Quaternius Universal Animation Library 1 & 2 (CC0); 100STYLE motion capture by Ian Mason, Sebastian Starke and Taku Komura (CC BY 4.0), https://zenodo.org/records/8127870. Adapted/retargeted by the 3d-fps project.

## Mechs (CC0 1.0)
- Ramon Linares — ATLAS / 09, RONIN / 04, VANGUARD / 07, TITAN / 06, SCORPIO / 05, SERAPH / 03.
- https://github.com/RamonLinares/atlas-09/blob/1b8fb9d54160215c071c5a29a49b1c36dc01f0df/ASSET-LICENSE.md
- https://creativecommons.org/publicdomain/zero/1.0/

## Weapon art (game-only 3D models)
From the 3d-fps project, attribution preserved from its README:
- Firewarden — M4A1, https://sketchfab.com/3d-models/m4a1-40d8ef818c7549a896371cbb1f64fec6
- Rotuma — MP5 Submachine Gun, https://sketchfab.com/3d-models/mp5-submachine-gun-a73b61932a0e4eecb5db5c63c158aa24
- Harry_L — Shotgun, https://sketchfab.com/models/53b158b0d5a54b4491b09d1fb3058e29 (CC BY per upstream; confirm exact version)
- Naudaff3D — M24 Bounty Hunter Sniper Rifle, https://sketchfab.com/3d-models/m24-bounty-hunter-sniper-rifle-d40e74e2259549f5b025807163f1028c
- egorbelous — M1911 pistol, https://sketchfab.com/3d-models/m1911-pistol-80a0b8a6c4314da4a7b3a7cfe6cec1d4
The upstream README also identifies fallback weapon mesh sources including Quaternius, nisu and taradavies (CC0) and Operation Steel Tide (MIT project work). Preserve upstream notices and verify the exact per-file source before selling.

## City props
- alexdelker — Destroyed Ford Crown Vic, CC BY 4.0: https://sketchfab.com/3d-models/destroyed-ford-crown-vic-1506140c97654d759cc4c60c20d1d2a8
- Poly Haven — concrete_road_barrier and old_military_crate, CC0; optional photo textures via the Poly Haven API.
- Adapted assets from https://github.com/cktang88/3d-fps/blob/130ac2a5c856401ec36e7d35afcfefe40c5801f4/README.md (full upstream credits, modifications and sources).

## Release note
The pinned downloads and model rendering have not been tested on a physical target device in this session. Commercial licensing and attribution require a final per-file review. No BGMI or Free Fire artwork is included. Prototype coin balances are not real money and must not be used to accept payments.

## v0.8 optional environment props

- Poly Haven `barrel_03` — Serhii Khromov, CC0: https://polyhaven.com/a/barrel_03
- Poly Haven `tree_stump_01` — Rob Tuytel, CC0: https://polyhaven.com/a/tree_stump_01
- Poly Haven `utility_box_01` — CC0: https://polyhaven.com/a/utility_box_01
- GLB copies from pinned CC0-Public-Domain-Models archive: https://github.com/Papyszoo/CC0-Public-Domain-Models/tree/77343cac874f06b73d16ad0063339df7c9ca254c . Downloads are validated for self-contained GLB format; runtime visual review remains pending.

## v0.10 photo surfaces (optional)
Assets from Poly Haven, CC0: https://polyhaven.com/license
- https://polyhaven.com/a/worn_asphalt
- https://polyhaven.com/a/cracked_concrete_wall
- https://polyhaven.com/a/aerial_grass_rock
- https://polyhaven.com/a/brick_wall_006

The development-only installer retrieves files via the Poly Haven API with an application-specific User-Agent, checks JPEG headers, sizes and supplied MD5 hashes, and writes local textures. The packaged game does not need the API. See https://polyhaven.com/our-api. Downloads and runtime rendering have not been verified in this session.
