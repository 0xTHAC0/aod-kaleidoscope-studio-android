# AOD Kaleidoscope Studio for Android

Create a moving kaleidoscope from 25 built-in presets or your own image. Play it full screen or set it as Android’s screen saver while charging.

**[Download the latest signed APK](https://github.com/0xTHAC0/aod-kaleidoscope-studio-android/releases/latest/download/AOD-Kaleidoscope-Studio.apk)** · Android 6.0+ · [Release notes and SHA-256 checksum](https://github.com/0xTHAC0/aod-kaleidoscope-studio-android/releases/latest)

<a href="https://github.com/0xTHAC0/aod-kaleidoscope-studio-android/releases/latest/download/AOD-Kaleidoscope-Studio.apk"><img src="docs/media/download-apk.png" width="244" alt="Scan to download the latest signed Android APK"></a>

Scan with your Android camera to download the latest signed APK.

[Install the APK](#install-the-apk) · [Set the default screen saver](#set-the-default-screen-saver) · [Enable the charging monitor](#enable-the-charging-monitor) · [Test while charging](#test-while-charging)

[![Three animated Android layouts showing a frosted bloom, a blue ring around the clock and a turquoise pattern below the clock](docs/media/layouts.gif)](docs/media/kaleidoscope.mp4?raw=true)

**Celestial Bloom** · **Orbital Clock** · **Infinite Canvas** (left to right)

[Watch or download the full recording (MP4, 8 seconds, 3.5 MB)](docs/media/kaleidoscope.mp4?raw=true)

## Install the APK

1. On your Android phone, tap **Download the latest signed APK** above or scan the QR code from another screen.
2. Open **Downloads** and tap `AOD-Kaleidoscope-Studio.apk`.
3. If Android asks for permission to install apps, tap **Settings** and enable **Allow from this source** for the browser or file manager you used. Go back to the installer.
4. Tap **Install**, then **Open**. If you enabled **Allow from this source**, you can switch it off again after installation.
5. Choose a preset on the home screen. Tap the sliders icon at the top right, then **Display**. Choose a layout and leave **Rendering quality** on **Auto** for adaptive HD. Tap **Play** to preview, then tap the animation to return.

**Updating an existing installation?** If you installed an earlier signed release, tap **Update** to keep your settings. If you installed a debug build, the signing keys differ. Before uninstalling it, note your settings and keep a separate copy of any imported image. Uninstalling clears the app’s local data.

## Set the default screen saver

1. Open your phone’s **Settings** and search for **Screen saver**. On Samsung, look under **Settings → Display → Screen saver**. Menu names vary by device.
2. Turn on **Use screen saver** if shown. Select **AOD Kaleidoscope Studio** as the current screen saver.
3. If you see **When to start**, choose **While charging**. On phones without this option, selecting the screen saver may be enough.
4. Tap **Preview** or **Start now** if available. Check that your chosen preset and layout appear. The screen saver dims the artwork and clock automatically.

Android controls when the screen saver runs. Your phone’s Always On Display is a separate setting. You can close the app after setup.

## Enable the charging monitor

This optional background service helps when connecting a charger leaves the screen asleep. Skip it if your phone already wakes reliably when plugged in.

1. Open **AOD Kaleidoscope Studio** and tap the sliders icon to open **Customize**.
2. Select **Display** and turn on **Wake on charger connection**.
3. Allow notifications when prompted. Open the notification shade and look for **Kaleidoscope charging monitor**. It shows whether power is connected.

When the display is asleep and Kaleidoscope is the selected screen saver, the monitor requests a one-second wake on a new power connection. The phone stays locked. Android then handles the idle timeout. The monitor restarts after the first unlock following a reboot and after app updates. If you force-stop the app, reopen it to resume monitoring.

To stop monitoring, tap **Turn off monitor** in the notification or switch off **Wake on charger connection**. Kaleidoscope stays selected as your screen saver.

## Test while charging

1. If the charger is already connected, unplug it and reconnect it to trigger a new connection.
2. Leave the screen awake and untouched for the full **Screen timeout** interval shown in Android’s Display settings. **Avoid pressing the power button to turn the screen off.** That can skip the screen saver.
3. Look for the dimmed animation. Tap the screen to dismiss it.

If the screen stays dark, wake it once and let it time out naturally. If that works, check the monitor notification and your phone’s wake restrictions. If the display stays on indefinitely, close any app keeping it awake and check whether **Developer options → Stay awake** is enabled. If only **Kaleidoscope Bench** is installed, install the signed APK above to get the screen saver and monitor.

## Choose your look

Swipe to the end of the preset row for four animated dot patterns — **Coral Tide**, **Violet Pulse**, **Lime Halo** and **Azure Spiral**. Open **Customize → Motion** to adjust the number of rings and the animation speed.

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
