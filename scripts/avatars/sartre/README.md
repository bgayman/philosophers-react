# No exit

The brass handle rattles. Sartre glances over, waits and raises an eyebrow. Door 404 stays shut throughout the loop.

This 404 page alludes to Sartre’s *No Exit* (*Huis clos*). The scene uses the author’s avatar and a joke about broken links. In [the play](https://shsdavisapes.pbworks.com/w/file/fetch/76523714/No%20Exit.pdf#page=35), the door does open. Nobody leaves, and Garcin eventually shuts it. The colours of the seats on either side of the drawing follow the play’s claret and green sofas.

## Rebuild and verify

Run from the project root with Node 20 or later. The generator only uses Node.

```sh
node scripts/avatars/sartre/build.mjs
node --test scripts/avatars/sartre/test.mjs
```

The output goes to `public/not-found/sartre.svg` and `public/not-found/sartre-still.svg`. Pass an output directory to the build command to preview changes elsewhere. The website chooses the still for visitors who prefer reduced motion. The heading, line and home link live in `src/NotFound.tsx`.

## Editing the loop

- `scene.mjs` composes the 440 × 440 drawing. Use `svg(time)` for a single frame in seconds, or `svg(0, true)` for the self-contained animation.
- `motion.mjs` sets the ten-second timing for the handle, glance and pipe.
- `room.mjs` draws the wallpaper, lamp, chairs and floor. `door.mjs` draws the door, the brass hardware and the lettering.
- `cutouts.mjs` preserves the original portrait pieces. `portrait.mjs` positions them and calculates the moving rim of the pipe. `smoke.mjs` traces smoke back to where it left the bowl.
- The parent folder contains the SVG and animation helpers. The browser interpolates between keyframes, so the SVG runs directly in an image element without JavaScript or external fonts.
