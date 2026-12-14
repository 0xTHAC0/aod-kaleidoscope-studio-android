# AOD Kaleidoscope Studio for Android

This private Android wrapper packages the [web studio](https://github.com/0xTHAC0/aod-kaleidoscope-studio) in a full-screen WebView. The interactive Canvas renderer and bundled `A.png`–`G.png` texture collection live in `app/src/main/assets/www/`, so the core experience works without a network connection.

## Build an APK

GitHub Actions builds a debug APK on every push to `main`. Download the `aod-kaleidoscope-studio-debug-apk` artifact from the completed workflow run.

For a local build, install JDK 17 and the Android SDK with platform 35, then run Gradle 8.11.1:

```bash
gradle assembleDebug
```

The debug APK is written to `app/build/outputs/apk/debug/app-debug.apk`.

## HD artwork

The Android bundle includes the original A–G textures, seven luminous SVGs H–N and seven Case A vector editions O–U. Regenerate O–U and their 256 × 512 carousel previews with `node scripts/generate-case-a.cjs --android` using `@resvg/resvg-js` 2.6.2. The selected vector is rasterized once per cache load at 1440 × 2880 for HD or 504 × 1008 for Standard. The two-entry cache keeps the source stable as Auto adjusts output resolution. Select a preset on Home or in Customize → Style. Customize → Display → Rendering quality controls the canvas. Auto starts at HD when supported and adapts through 512, 768, 1080 and 1440 pixel tiers. Fixed modes respect the display cap. Preview uses brighter colours than the Android screen saver.

The SVG sources and small PNG previews are included as app assets. To regenerate them with Node, install @resvg/resvg-js 2.6.2 in a temporary directory and run `NODE_PATH=/path/to/temp/node_modules node scripts/generate-luminous.cjs`. The Android build needs no Node dependencies. Run `node scripts/test-render-loops.mjs` for renderer checks.

The web sync script replaces the Android HTML, CSS, scripts and texture directory. Reconcile these Android changes into the web source before running it. See [Samsung benchmark](docs/samsung-benchmark.md) for the separate signed measurement app.

### Charging monitor

Select Kaleidoscope in Android's screen saver settings and enable activation while charging. In Customize → Display, turn on **Wake on charger connection** and allow notifications. The monitor listens for power changes and requests a one-second wake only when the display is asleep and Kaleidoscope is selected. The phone stays locked. Leave the display idle until the system timeout. Pressing the power button manually can skip the screen saver.

The monitor starts again after the first unlock following reboot and after app updates. Use **Turn off monitor** in its notification or disable the Display switch to opt out. Force-stopping the app suspends automatic startup until you reopen it. Android controls wake permissions and may override the selected screen saver. The isolated benchmark build excludes the monitor.
