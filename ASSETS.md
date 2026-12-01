# Art assets and release requirements

The optional downloader retrieves two **stylized**, not photorealistic, GLB starter models from a pinned revision of the [shooter asset library](https://github.com/Touhid-HZ/shooter-asset-library). The library describes its collection as CC0. Check the original pack license and preserve evidence before commercial release. No Free Fire/BGMI assets are used.

- soldier.glb: Quaternius Toon Shooter character, source path assets/characters/q-toonshooter-character-soldier.glb
- robot.glb: Quaternius robot, source path assets/characters/q-robot-robot.glb
- revision: 1009454e3be1490de7e25a14191a3f3248b06a6d

Run npm run assets once with Internet access. The local assets are then available offline after rebuilding. Missing or incompatible models retain the procedural fallback.

For the reference image's quality, replace the files in public/models with commercially licensed, optimized rigged soldier and robot GLBs; ensure embedded textures, positive Z-facing orientation after glTF import, and in-place idle/walk/run animation clips. Test orientation, clips and proportions. A realistic ruined-city environment, realistic weapons, boss models, and licensed sound assets are still required. A commercial game release is not yet complete.
