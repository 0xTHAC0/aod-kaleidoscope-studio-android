# AOD Kaleidoscope Studio for Android

This private Android wrapper packages the [web studio](https://github.com/0xTHAC0/aod-kaleidoscope-studio) in a full-screen WebView. The interactive Canvas renderer and bundled `A.png`–`G.png` texture collection live in `app/src/main/assets/www/`, so the core experience works without a network connection.

## Build an APK

GitHub Actions builds a debug APK on every push to `main`. Download the `aod-kaleidoscope-studio-debug-apk` artifact from the completed workflow run.

For a local build, install JDK 17 and the Android SDK with platform 35, then run Gradle 8.11.1:

```bash
gradle assembleDebug
```

The debug APK is written to `app/build/outputs/apk/debug/app-debug.apk`.
