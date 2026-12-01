# Installable builds (Windows / Android)

First install Node.js 22 LTS and run npm install. Run npm run assets to download optional starter art, then npm run build. Browser preview is only a development test.

## Windows

Run npm run desktop for a local Electron desktop window. Run npm run package:windows on Windows to produce an NSIS installer and portable EXE in release/. No independent browser is needed. Unsigned development builds may trigger SmartScreen; obtain signing and test before commercial distribution.

## Android

Install Android Studio and the Android SDK and JDK required by Capacitor 7. Run npm run android:init **once** to create the native Android project. Then run npm run android:sync whenever game assets or code change, and npm run android:open to open the native project. In Android Studio build and test a debug APK on a physical device; use Generate Signed Bundle / APK for release AAB/APK. Keep signing credentials private. The first build requires network access to install dependencies.

Both packages use an embedded web renderer, not a separate browser. Native package builds have not been verified in this environment. Before sale, complete art/audio licensing, device testing, accessibility, performance, crash handling, store requirements and release signing.
