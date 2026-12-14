#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
sdk=${ANDROID_HOME:-${ANDROID_SDK_ROOT:-$HOME/Library/Android/sdk}}
bt=${BUILD_TOOLS:-$sdk/build-tools/36.0.0}
keys="$HOME/.android/kaleidoscope-benchmark"
umask 077
mkdir -p "$keys"
if [[ ! -e "$keys/key.p12" && ! -e "$keys/password" ]]; then
  openssl rand -hex 24 > "$keys/password"
  keytool -genkeypair -alias benchmark -keyalg RSA -keysize 3072 -validity 3650 \
    -dname "CN=Kaleidoscope local benchmark" -keystore "$keys/key.p12" \
    -storetype PKCS12 -storepass:file "$keys/password"
fi
./gradlew :app:assembleBenchmark
dir=app/build/outputs/apk/benchmark
apk="$dir/Kaleidoscope-Bench.apk"
"$bt/apksigner" sign --ks "$keys/key.p12" --ks-pass "file:$keys/password" \
  --out "$apk" "$dir/app-benchmark-unsigned.apk"
"$bt/apksigner" verify --verbose "$apk"
"$bt/zipalign" -c 4 "$apk"
shasum -a 256 "$apk"
