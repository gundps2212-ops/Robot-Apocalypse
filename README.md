# ROBOT APOCALYPSE

A code-only 3D third-person robot survival shooter built with Babylon.js, TypeScript and Vite. No Unity or Unreal Engine.

## Playable prototype

- Third-person soldier in a ruined city with shadows and emissive robotic eyes
- Robot types: Scout, Assault, Heavy
- Enemy pursuit, attacks, enemy waves, shooting, reload, health and score
- Desktop keyboard and mouse; mobile joystick and action buttons
- Pause, restart, sprint and health/ammo rewards between waves

## Local setup

Install Node.js 20.19+ or Node 22.12+, then:

```bash
npm install
npm run dev
```

Open the address shown by Vite (typically http://localhost:5173).

To build web assets:

```bash
npm run build
```

## Controls

PC: WASD to move; mouse to aim; click or Space to shoot; R reload; Shift sprint; Escape pause.

Mobile: Left joystick to move; drag on right half to aim; FIRE, Reload and RUN buttons.

## Status and licensing

This is an initial browser prototype, **not** a complete commercial release, Android APK or Windows EXE. Models are simple procedural geometry, not yet high-fidelity human/robot assets. Future work includes optimized animated GLB characters, maps, sounds, AI pathfinding, testing and mobile/desktop packaging.

Copyright reserved by the repository owner. Verify commercial rights before integrating external 3D models, audio or textures.
