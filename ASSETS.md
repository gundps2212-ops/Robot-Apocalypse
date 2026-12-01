# Art assets and release requirements

The optional downloader retrieves two **stylized**, not photorealistic, GLB starter models from a pinned revision of the [shooter asset library](https://github.com/Touhid-HZ/shooter-asset-library). The library describes its collection as CC0. Check the original pack license and preserve evidence before commercial release. No Free Fire/BGMI assets are used.

- soldier.glb: Quaternius Toon Shooter character, source path assets/characters/q-toonshooter-character-soldier.glb
- robot.glb: Quaternius robot, source path assets/characters/q-robot-robot.glb
- revision: 1009454e3be1490de7e25a14191a3f3248b06a6d

Run npm run assets once with Internet access. The local assets are then available offline after rebuilding. Missing or incompatible models retain the procedural fallback.

For the reference image's quality, replace the files in public/models with commercially licensed, optimized rigged soldier and robot GLBs; ensure embedded textures, positive Z-facing orientation after glTF import, and in-place idle/walk/run animation clips. Test orientation, clips and proportions. A realistic ruined-city environment, realistic weapons, boss models, and licensed sound assets are still required. A commercial game release is not yet complete.

## Photo-scanned textures (v0.4)

`npm run textures` downloads optional 1K diffuse and OpenGL normal images via the Poly Haven files API for [Asphalt 01](https://polyhaven.com/a/asphalt_01) and [Cracked Concrete Wall](https://polyhaven.com/a/cracked_concrete_wall), both listed CC0. The images are kept locally in public/textures and bundled on build. Downloader has not been executed in the development environment. The game retains its procedural fallback if downloads fail.
