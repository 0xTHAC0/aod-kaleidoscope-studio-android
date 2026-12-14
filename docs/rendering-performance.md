# Android rendering comparison, 14 December 2026

Keep WebView and Canvas for now. Measure sustained frame pacing and power on the target Samsung phone before deciding on OpenGL ES. The targets are 60 fps during Studio interaction and 30 fps in ambient mode.

## Repeatable work comparison

Run `node scripts/test-render-loops.mjs` for regression checks. To compare with the original Android bundle, pass the path to its app.js as the first argument. The harness simulates 600 animation callbacks at 60 Hz with default settings and a hidden inspector. It counts drawImage calls and textContent assignments after initialization, excluding timers and asynchronous image loads.

| Work in ten simulated seconds | Original | Optimised |
|---|---:|---:|
| Hidden thumbnail slices in home, preview or Dream, per mode | 3,256 | 0 |
| Hidden editor text writes per mode | 7,800 | 0 |
| Studio text writes | 7,800 | 633 |
| Visible Studio thumbnail slices | 3,256 | 3,256 |
| Visible ambient slices per mode | 3,600 | 3,600 |

These counts measure work requested by JavaScript. They cannot establish battery savings or pixel parity.

## Emulator observations

ARM64 emulator, 1080 × 2400, debug APK. Reset Android gfxinfo before each eight-second sample. Estimate cadence from the intervals between the last 120 IntendedVsync timestamps in framestats. The original installed APK showed roughly 17 fps in preview and 29 in configuration. The final build showed 30 and 26 respectively. The final preview had a 17 ms 95th percentile frame duration and 244 of 248 frames flagged as janky by Android. The configuration sample was idle with animated controls.

Treat these as observations only. The installed baseline lacked the workspace hardware-layer change. A rebuild with identical native code had inconsistent screen navigation and the selected texture changed between runs. Discard mismatched screens. Repeat with a fixed preset and symmetry, scripted gestures, physical Dream activation and power measurement before attributing an FPS change to this patch.

## Bundle maintenance

The sibling web source has separate FPS and home-preview work. Reconcile its loop with these changes before running scripts/sync-web-bundle.sh, which replaces app.js. An animated home preview would need its own visible drawing work.
