#!/bin/sh
# Renders share.html to public/gallery/faces/share.jpg (1200 x 630) with Chrome and ffmpeg.
set -e
here="$(cd "$(dirname "$0")" && pwd)"
chrome="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
"$chrome" --headless --hide-scrollbars --force-device-scale-factor=1 --window-size=1200,630 \
  --screenshot="$here/share.png" "file://$here/share.html" >/dev/null 2>&1
ffmpeg -loglevel error -y -i "$here/share.png" -q:v 3 "$here/../../../public/gallery/faces/share.jpg"
rm "$here/share.png"
