#!/bin/zsh
# Build in an output folder. Pass a checkout as the last argument to install locally.
set -euo pipefail
if (( $# < 2 || $# > 3 )) || [[ "$1" != (blackSwan|trolleyProblem|rousseauBust|owlOfMinerva|berkeleysTree) ]]; then
  print -u2 "Usage: build.zsh {blackSwan|trolleyProblem|rousseauBust|owlOfMinerva|berkeleysTree} output-directory [website-checkout]"
  exit 2
fi
src=${0:A:h}
scene=$1
out=${2:A}
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
export RAYS=${RAYS:-120}
blender=${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}
for tool in "$blender" usdzip usdchecker cwebp python3; do
  command -v "$tool" >/dev/null || { print -u2 "Could not locate $tool"; exit 1; }
done
mkdir -p "$out/QA"
build_args=(--save)
if [[ -n ${PROJECT:-} ]]; then
  build_args=(--from-blend "${PROJECT:A}")
fi
log="$out/QA/$scene-build.log"
build_project() {
  "$blender" -b --factory-startup --disable-autoexec --python-exit-code 1 \
    -P "$src/make.py" -- "$scene" --out "$out" "${build_args[@]}" --export \
    --size "${SIZE:-2160}" --samples "${SAMPLES:-96}" "$@" > "$log" 2>&1
}
if [[ ${CPU:-0} = 1 ]]; then
  build_project --cpu || { tail -30 "$log"; exit 1; }
else
  build_project || {
    result=$?
    # On some Macs, Cycles can abort in the Metal kernel compiler.
    # Retry the render once on CPU, leaving ordinary script failures visible.
    if (( result != 134 && result != 139 )) || ! grep -q 'GALLERY .* Rendering' "$log"; then
      tail -30 "$log"
      exit "$result"
    fi
    print -u2 "Blender stopped during rendering. Retrying on CPU."
    mv "$log" "$out/QA/$scene-first-attempt.log"
    build_project --cpu || { tail -30 "$log"; exit 1; }
  }
fi
grep '^GALLERY' "$log"
usdchecker --arkit "$out/Delivery/$scene.usdz" | tee "$out/QA/$scene-arkit.txt"
cwebp -quiet -q 92 -m 6 -resize 740 740 "$out/Previews/$scene.png" -o "$out/Delivery/$scene.webp"
if (( $# == 3 )); then
  python3 "$src/install.py" "$scene" "$out" "$3"
fi
