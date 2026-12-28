# Diogenes

Diogenes keeps his feet planted and shades his eyes through a slow, 12-second search. His gaze moves first, followed by a small turn of the head and a lift of the lantern. Both SVGs are transparent, use the same square viewBox and work as standalone images. The still matches the first frame. The original portrait in `public/avatars/diogenes-lantern.svg` supplies his facial features, hand and lantern handle.

## Using the figure on a 404 page

Serve the still when the visitor prefers reduced motion. Put the page’s message and navigation in the page itself. If the illustration is decorative, leave its alt text empty.

```html
<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="/avatars/diogenes-full.svg">
  <img src="/avatars/diogenes-search.svg" alt="" width="240" height="240">
</picture>
```

## Editing

From the repository root, run `node scripts/avatars/diogenes.mjs` to regenerate the two full-body SVGs. Only Node is needed. In the standalone source folder, run `node diogenes.mjs` alongside the original portrait.

* `figure.mjs` draws the figure and reuses named layers from the portrait.
* `motion.mjs` controls the timing of his gaze, posture and lantern. Each pair of numbers in a keyframe list is a time in seconds followed by a value.
* `diogenes.mjs` exports the first frame as the still and the full loop as a separate SVG.
* `animate.mjs` and `svg.mjs` turn the poses into SVG elements and animation tracks. There is no JavaScript in the output.

Check both images in light and dark mode at phone size. The loop should keep the lantern, hair and feet inside the frame throughout.
