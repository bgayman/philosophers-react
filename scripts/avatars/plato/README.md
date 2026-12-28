# Plato and the shadow of a page

The circular artwork fits the 440 × 440 slot on the 404 page. The first frame and the reduced-motion drawing both show Plato pointing to the page marked 404. The small terracotta amphora, brazier, olive tree and sun come from the Allegory of the Cave gallery scene. The figure follows the app’s Plato avatar.

## Rebuild and test

Run from the project root with Node 20 or later. The SVG generator only needs Node.

```sh
node scripts/avatars/plato/build.mjs
node --test scripts/avatars/plato/test.mjs
```

The build writes `plato.svg` and `plato-still.svg` to `public/not-found/`. An optional argument to the build script selects a different output folder. The React page uses the still when the visitor prefers reduced motion. The copy and home link live in `src/NotFound.tsx`.

## Change the illustration

- `scene.mjs` layers the artwork inside a circular clip. Call `svg(t)` for one frame at time `t` in seconds or `svg(0, true)` for the complete script-free animation.
- `motion.mjs` coordinates the 12-second gesture, gaze, silhouette and moving light. Shorter cycles divide the main loop evenly.
- `cavern.mjs` draws the cave, the landscape outside, the fire and the embers.
- `shadow.mjs` uses one set of corresponding points for the amphora and the page. The fire, the small pot and its shadow share a line of projection.
- `plato.mjs` draws the face, robe and gesture. The shoulder and wrist determine the elbow position.
- The parent folder contains the SVG drawing and animation helpers. The generator samples poses and removes redundant keyframes.
