# Nietzsche and the abyss

A 440 × 440 illustration for the philosophers.app 404 page. The chasm is the zero between two carved fours. The animation and still are self-contained SVGs with a transparent circular crop. Each can be used in an ordinary HTML image element.

## Build

Run these commands from this directory with Node.js 20 or newer. The scripts use Node's built-in modules.

```sh
node --test test.mjs
node build.mjs out
```

Open `out/Nietzsche 404.html` in a browser. Keep the two SVGs next to the HTML file. The preview follows the system light or dark colour scheme and selects the still when Reduce Motion is on.

- `node build.mjs out --svg-only` writes just the animated `nietzsche.svg` and the motionless `nietzsche-still.svg`.
- `node build.mjs out --no-png` also includes the preview. Both of these commands work without Chrome.
- `node build.mjs out` also renders `Nietzsche 404.png` at 880 × 880 with transparency. Set `CHROME_PATH` to the Chrome or Chromium executable if needed. The export uses a temporary browser profile and optionally runs pngcrush for lossless compression.

From the root of the React project, refresh only the two public assets with `node scripts/avatars/nietzsche/build.mjs public/not-found --svg-only`.

## Edit

- `alpine.mjs` and `rock.mjs` draw the dawn, distant ridges, ledge, stone numerals and chasm.
- `portrait.mjs` uses the coordinate system of the 750-pixel app portrait, Friedrich-Nietzsche-Ill@3x.png. The paths and colours are embedded. The head pivots just above the collar, and the ends of the moustache move independently of the nose.
- `timing.mjs` contains the 12-second score. `pebble.mjs` controls the bounce and fall. In `eyes.mjs`, the lids move over circular pupils, keeping the gaze steady while blinking.
- `scene.mjs` assembles the layers. `svg.mjs` serializes the vector geometry. `animate.mjs` samples the moving parts at 30 poses per second and simplifies each track into repeating SMIL keyframes.
- `preview.html` contains the page copy and layout. `export-png.mjs` renders the still four times larger than the output and averages coverage along the transparent rim.

To inspect the moustache twitch as a single SVG frame, run this in the source folder.

```sh
node --input-type=module -e "import {svg} from './scene.mjs'; process.stdout.write(svg(5.5))" > frame.svg
```

Check the pebble at 1 second, the opening at 4, the reaction at 5.5, the turn at 7.5, the blink at 9 and the dark chasm at 11.5. At 8 seconds both gazes face the viewer. That is the still used for reduced motion and for the PNG. The last pose at 12 seconds matches the first.
