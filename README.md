# ROBOT APOCALYPSE — v0.3.0 development alpha

Code-only 3D survival shooter (Babylon.js, TypeScript, Vite). No Unity/Unreal editor.

## Run

Node.js 22 LTS recommended.

```powershell
npm install
npm run assets
npm run build
npm run dev
```

Assets command downloads optional stylized GLBs. Missing files fall back to procedural meshes. See ASSETS.md for sources and license review. This does NOT reproduce the photorealistic concept image.

PC: WASD, mouse, hold left click to fire, R reload, Shift sprint, V FPS/TPS, Esc pause.
Mobile: joystick, right-side drag to aim, fire/reload/run buttons, camera toggle.
Robot types and periodic scaled boss wave, enemy radar, score, ammo and health.

## Installable applications

Windows local app: npm run desktop
Windows installer/portable: npm run package:windows
Android: npm run android:init (once), npm run android:sync, npm run android:open.

See BUILD.md for SDK and signing prerequisites. Native packages and current code build have not been verified. No APK/EXE is committed.

## Release status

Development alpha, not a finished commercial release. Realistic art, multiple maps, campaign, sound, complete animation, performance testing, native build testing and release signing remain. Verify assets and dependencies before distribution. Copyright reserved by repository owner.
