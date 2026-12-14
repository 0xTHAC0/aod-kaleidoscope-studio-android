# AOD Kaleidoscope Studio for Android

Create a moving kaleidoscope from 21 built-in presets or your own image. Play it full screen or set it as Android’s screen saver while charging.

**[Download the latest signed APK](https://github.com/0xTHAC0/aod-kaleidoscope-studio-android/releases/latest/download/AOD-Kaleidoscope-Studio.apk)** · Android 6.0+ · [Release notes and SHA-256 checksum](https://github.com/0xTHAC0/aod-kaleidoscope-studio-android/releases/latest)

<a href="https://github.com/0xTHAC0/aod-kaleidoscope-studio-android/releases/latest/download/AOD-Kaleidoscope-Studio.apk"><img src="docs/media/download-apk.png" width="244" alt="Scan to download the latest signed Android APK"></a>

Scan with your Android camera to download the latest signed APK.

If you have the debug build installed, save your settings before uninstalling it. The release uses a different signing key and requires a fresh install.

[![Three animated Android layouts showing a frosted bloom, a blue ring around the clock and a turquoise pattern below the clock](docs/media/layouts.gif)](docs/media/kaleidoscope.mp4?raw=true)

**Celestial Bloom** · **Orbital Clock** · **Infinite Canvas** (left to right)

[Watch or download the full recording (MP4, 8 seconds, 3.5 MB)](docs/media/kaleidoscope.mp4?raw=true)

## Choose your look

| Home | Customize → Style | Customize → Display |
| :---: | :---: | :---: |
| ![Deep Cobalt Nebula on the home screen with preset carousel](docs/media/home.jpg) | ![Crimson Frost Flora with seed selector and texture upload](docs/media/style.jpg) | ![Infinite Canvas with layout, quality and charging controls](docs/media/display.jpg) |
| Pick a preset and tap Play. | Try five starting positions or load your own texture. | Choose a layout, rendering quality and charging behavior. |

The screenshots and recording were captured on an Android emulator. The app bundles the [web studio](https://github.com/0xTHAC0/aod-kaleidoscope-studio) and its Canvas renderer in `app/src/main/assets/www/` for offline playback.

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
