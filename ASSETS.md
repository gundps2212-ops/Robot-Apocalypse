# v0.5 art pack

Run `npm run assets` again to replace the old cartoon pack. The pinned sources and credits are in CREDITS.md and scripts/fetch-assets.mjs. All 15 GLBs are downloaded locally and checked for basic integrity and external image/buffer dependencies. The old procedural meshes remain fallbacks. Full commercial license review and target-device performance testing are pending.

`npm run textures` downloads optional Poly Haven Asphalt 01 and Cracked Concrete Wall textures (CC0). Detailed buildings, vegetation, terrain and animation quality still need review.

## v0.5.1 model and environment fix

Run `npm run textures` again. The pinned ambientCG CC0 textures now include asphalt, concrete, facade, forest floor and metal (color and normal maps), and the Poly Haven CC0 Bambanani Sunset HDRI by Dimitrios Savva and Jarod Guest. Source: https://github.com/cktang88/3d-fps/tree/130ac2a5c856401ec36e7d35afcfefe40c5801f4/public/assets . The loader selects Sentinel for mech idle and standing aim clips for the soldier, periodically corrects posed mesh floor height, and tracks the right hand for weapon positioning. Full animation, grip alignment, CPU performance and build still require device testing. The environments still use largely procedural geometry and do not meet a guaranteed BGMI or Free Fire visual target.
