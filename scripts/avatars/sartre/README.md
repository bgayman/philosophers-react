# No exit

Sartre glances at the handle. Door 404 opens into the same room and a second door opens in turn. The scene uses the portrait and lettering from the original Sartre 404 drawing and the three armchair colours from the gallery’s *No Exit* model.

## Rebuild and verify

Run from the project root with Node 20 or later. The generator only uses Node.

```sh
node scripts/avatars/sartre/build.mjs
node --test scripts/avatars/sartre/test.mjs
```

The output goes to `public/not-found/sartre.svg` and `public/not-found/sartre-still.svg`. Pass an output directory to the build command to preview changes elsewhere. The website chooses the still for visitors who prefer reduced motion. The heading, line and home link live in `src/NotFound.tsx`.

## Editing the loop

- `scene.mjs` composes the 440 × 440 drawing. Use `svg(time)` for a single frame in seconds, or `svg(0, true)` for the self-contained animation.
- `motion.mjs` sets the ten-second timing for the latches, hinges, glance and pipe.
- `perspective.mjs` projects points on the moving doors. `door.mjs` draws their panels, brass handles, numbers and sign.
- `room.mjs` scales the rooms around one vanishing point and clips each room to the doorway in front of it. The rooms share the static wall, floor and chairs.
- `cutouts.mjs` preserves the original portrait pieces. `portrait.mjs` positions them and calculates the moving rim of the pipe. `smoke.mjs` traces smoke back to where it left the bowl.
- The parent folder contains the SVG and animation helpers. The browser interpolates between keyframes, so the SVG runs directly in an image element without JavaScript or external fonts.
