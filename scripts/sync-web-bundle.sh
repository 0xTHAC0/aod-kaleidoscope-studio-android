#!/bin/zsh
set -euo pipefail
source_root="${1:-../aod-kaleidoscope-studio}"
target_root="app/src/main/assets/www"
for file in index.html app.js styles.css ambient.css android.css responsive.css; do
  [[ -f "$source_root/$file" ]] || { print -u2 "Missing $source_root/$file"; exit 1; }
  cp "$source_root/$file" "$target_root/$file"
done
rm -rf "$target_root/assets"
cp -R "$source_root/assets" "$target_root/assets"
print "Synced web bundle from $source_root"
