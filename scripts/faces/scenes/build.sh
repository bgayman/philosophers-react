#!/usr/bin/env bash
# Recreate the editable Blender files and bake the matching website assets.
# The site build uses only the checked-in GLBs and WebP thumbnails.
set -euo pipefail

here=$(cd "$(dirname "$0")" && pwd)
out="$here/../../../public/gallery/faces/backgrounds"
work=${1:?Pass an output directory for the editable sets}
shift
mkdir -p "$work" "$out"
work=$(cd "$work" && pwd)
blender=${BLENDER:-blender}
if [[ "$blender" == blender && -x /Applications/Blender.app/Contents/MacOS/Blender ]]; then
    blender=/Applications/Blender.app/Contents/MacOS/Blender
fi

for source in "$here"/*.sculta; do
    part=$(basename "$source" .sculta)
    sculta eval --strict --out "$work/$part.glb" "$source"
done

if [[ $# -eq 0 ]]; then
    set -- academy alps athens berlin cafe fireside florence forest garden harvard lecture leviathan martinique saintpierre salon tenements westminster
fi

for name in "$@"; do
    "$blender" -b --factory-startup --python-exit-code 1 -P "$here/build.py" -- "$work" "$name" bake
    gltfpack -i "$work/$name.glb" -o "$out/$name.glb" -cc -ce ext -vp 16 -ke
    cwebp -quiet -resize 112 126 -q 86 "$work/$name-baked.png" -o "$out/$name.webp"
done
