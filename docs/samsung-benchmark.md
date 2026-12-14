# Samsung ambient benchmark

Install the signed Kaleidoscope Bench APK on Android 8 or newer. This offline benchmark has its own application ID and local signing key. It leaves the regular app and its saved presets alone.

1. Disconnect power, including wireless charging. Start with a cool phone in a stable indoor environment. Keep display resolution, refresh settings and background activity consistent between runs.
2. Open Kaleidoscope Bench and tap **Start benchmark**. Leave it in the foreground. Back or leaving the app interrupts the run. Android may show a first-use fullscreen notice. Dismiss it before the warm-up finishes or restart the run.
3. Allow about 31 minutes including warm-up and texture changes. The 30 minutes of measured Dream playback use 40% window brightness, 12 slices, 1× speed and the same aperture and motion for each matched pair. Android may override brightness. Each five-minute block cycles through all seven artworks for about 42.86 seconds each. Texture loading and settling are outside the timing windows. Auto resets at each block boundary.

   | Layout | First five minutes | Second five minutes |
   | --- | --- | --- |
   | Celestial Bloom | Original PNG | SVG |
   | Orbital Clock | SVG | Original PNG |
   | Infinite Canvas | Original PNG | SVG |

   The source artwork follows the prompts in G–A order for PNG and O–U for SVG. This mapping only affects the benchmark. Different scene brightness can affect OLED power, so the comparison includes artwork differences.

4. Tap **Save latest CSV** and choose Downloads. The most recent completed run persists across launches. Export before another run replaces it.

## Interpretation

At the start, at 30 seconds and at the end of each preset the app samples device battery percentage, charge counter in µAh, plugged state and battery temperature in °C. Filter row_type to block for six comparisons or preset for 42 individual readings. Avoid summing both. Block FPS and percentiles pool the measured gaps, and block consumption sums the individual charge differences. The gauge can update slowly across boundaries. Final rows include the charge counter decrease in mAh and peak sampled battery temperature. NA means unavailable. Whole-device readings include background work. Battery temperature is distinct from processor temperature. Short runs can show zero or negative changes because of gauge rounding or recalibration. Later layouts inherit heat from earlier ones.

Android FrameMetrics supplies intended vsync timestamps for rendered app-window frames. The summary lists mean cadence and the 95th, 99th and maximum gaps in milliseconds, plus the fraction over 42 ms. The target is 33.3 ms per frame at 30 FPS. Gaps spanning missing callbacks are excluded and the callback losses are reported separately. This does not directly measure screen presentation or count unique artwork frames. Treat high callback loss as inconclusive. A single run cannot prove an OpenGL ES power benefit.

## Build

Run `scripts/build-phone-benchmark.sh` with JDK 17 and the Android SDK. Override BUILD_TOOLS with the installed build-tools directory if needed. The benchmark build type inherits release settings. Its separate signing key is stored under ~/.android/kaleidoscope-benchmark and must stay private. The emulator-only smoke option runs one second per preset when explicitly launched with the smoke extra on an sdk_gphone model.

## Adaptive HD comparison

Choose Standard, HD or Auto before starting a run. Each selection runs the full three-layout schedule. Save the CSV after each run and let the phone return to a similar starting temperature before repeating. Allow roughly 90 minutes of measured playback plus cool-down for all three runs. Keep the original 512-pixel APK for historical comparison. Standard on this build uses the new colour treatment.

The rendering columns are quality (requested mode), canvas_px (actual square side at sample time), and transitions (cumulative resolution changes in this block). Every layout starts with a fresh adaptation window. The selected screen size can cap Ultra HD below 1440. Automatic adaptation uses render callback cadence, while the CSV's FPS uses Android window timing. Neither measures physical screen presentation.

For emulator validation only, launch BenchActivity with both --ez smoke true and --es quality auto (or standard, hd, ultra). This starts automatically and logs the short CSV to KaleidoscopeBench. One-second phases are too short to evaluate adaptation or temperature.
