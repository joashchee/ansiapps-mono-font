#!/bin/sh
# Build the Font Browser (a maintainer tool, ad hoc signed, this Mac only; never shipped).
# swiftc only, no Xcode project, no packages. Output: build/Font Browser.app
set -eu
cd "$(dirname "$0")/.."
OUT="build/Font Browser.app"
step() { printf '[%s] %s\n' "$1" "$2"; }
step 1/4 "cleaning $OUT"
rm -rf "$OUT"
mkdir -p "$OUT/Contents/MacOS" build/swift-module-cache
SWIFTC="${SWIFTC:-swiftc}"
# -Onone compiles fast; a maintainer tool does not need -O (FONT_BROWSER_OPT=1 turns it on)
OPT="-Onone"; [ "${FONT_BROWSER_OPT:-0}" = 1 ] && OPT="-O"
step 2/4 "compiling with swiftc $OPT (the first run builds Apple's module cache and can take a minute or two)"
LOG="build/font-browser-build.log"
"$SWIFTC" $OPT -module-cache-path build/swift-module-cache \
  -o "$OUT/Contents/MacOS/Font Browser" \
  tools/font-browser/Model.swift tools/font-browser/Themes.swift tools/font-browser/Portrait.swift tools/font-browser/main.swift >"$LOG" 2>&1 &
PID=$!
START=$(date +%s)
i=0
while kill -0 "$PID" 2>/dev/null; do
  i=$(( (i + 1) % 4 ))
  case $i in 0) c='|';; 1) c='/';; 2) c='-';; *) c='\';; esac
  printf '\r    %s compiling... %ss elapsed ' "$c" "$(( $(date +%s) - START ))"
  sleep 1
done
if wait "$PID"; then printf '\r    done in %ss.                    \n' "$(( $(date +%s) - START ))"
else printf '\r    FAILED after %ss; compiler output (also in %s):\n' "$(( $(date +%s) - START ))" "$LOG"; cat "$LOG"; exit 1; fi
step 3/4 "writing Info.plist"
cat > "$OUT/Contents/Info.plist" <<'P'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>CFBundleName</key><string>Font Browser</string>
<key>CFBundleExecutable</key><string>Font Browser</string>
<key>CFBundleIdentifier</key><string>com.ansiapps.fontbrowser.dev</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleShortVersionString</key><string>0.1</string>
<key>LSMinimumSystemVersion</key><string>12.0</string>
<key>NSHighResolutionCapable</key><true/>
</dict></plist>
P
step 4/4 "ad hoc signing"
codesign --force --sign - "$OUT" 2>/dev/null || echo "note: ad hoc signing skipped"
echo "built $OUT (ad hoc signed, this Mac only). Run: open \"$OUT\"   or   \"$OUT/Contents/MacOS/Font Browser\" --report"
