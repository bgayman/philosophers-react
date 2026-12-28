# The Myth of Sisyphus

The standalone drawing has a transparent background and a 736 × 456 viewBox. The 440 × 440 version uses the same motion inside a circular 404 illustration with the gallery’s sky. Both versions play a 16-second loop in an image element. They use SVG animation, paths and transforms, with no scripts or external resources. The stills match the opening pose.

## On the site

Use the still for people who prefer reduced motion. The circular version has the same file names under `/not-found/`. Use a square image size and include the 404 marking in the alternative text for that version.

```html
<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="/avatars/sisyphus-still.svg">
  <img src="/avatars/sisyphus.svg" width="736" height="456"
       alt="Sisyphus pushes a boulder uphill. It rolls down and he follows it.">
</picture>
```

## Rebuild

From the repository root, use Node 20 or newer.

```sh
node scripts/avatars/sisyphus/build.mjs
node --test scripts/avatars/sisyphus/test.mjs
```

This writes the pairs to `public/avatars` and `public/not-found`. To preview changes elsewhere, pass a destination directory to the build command. In the standalone source bundle, run `node sisyphus/build.mjs` followed by `node --test sisyphus/test.mjs`. The default output folder in the bundle is `sisyphus/output`.

## Artwork and motion

- `outlines.json` records the gallery mesh silhouettes and bind positions in millimetres. The head, garment and stone use these contours. The limbs are drawn around the model’s joint positions with simplified engraved lines for small screens.
- `geometry.mjs` defines the curved ridge and finds where the boulder first touches it. The stone turns according to the vertical distance between that point and its centre. Two-segment limb chains connect the shoulders and hips to the moving stone and planted feet.
- `motion.mjs` sets the footprints, push, release, roll and return. Its keyframes use seconds. The far hand braces the rim while the near palm spreads across the face of the stone. The fingers curl as the hands come away. Sisyphus steps towards the viewer to let the rock pass, then bends his knees ahead of the steeper downhill steps.
- `turns` in `motion.mjs` gives the start, front view and end of each pivot in seconds. The head, shoulders, apron, knees and feet share one angle. The rig names `Near` and `Far` refer to the opening pose. When he faces downhill, the left limbs come to the foreground. The turn test compares the projected nose, neck and apron through both pivots.
- `figure.mjs` and `setting.mjs` draw the figure, stone and slope. If you alter the ridge heights, adjust the painted edges of the path in `setting.mjs` to fit the new profile. `scene.mjs` frames the full view and the circular version. The circular view embeds `src/gallery/kiln-sky.svg`.
- The parent folder’s `svg.mjs` and `animate.mjs` serialize the drawings and simplify the animation tracks. The tests sample palm, fingertip and sole contact at 60 Hz, check the rolling speed along the ridge, check the loop boundaries and compare the repository assets to fresh builds.

## Refresh the model data

Run this only if the gallery model changes. The projection script expects this rig’s joint and material names. It needs NumPy and Shapely 2. The checked-in outlines are sufficient for ordinary edits.

```sh
uv run --with numpy --with 'shapely>=2,<3' scripts/avatars/sisyphus/project.py
```

The default input is `public/gallery/models/sisyphus.glb`. An optional first argument selects a local copy of that model. Rebuild and test after projecting. Review the hand and foot contacts and the small-screen silhouette before replacing the assets.
