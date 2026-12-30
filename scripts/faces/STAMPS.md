# Stamps for the postcard photo style

Each postcard back carries a stamp of the philosopher whose mask was used. The site adds the perforated edge, the name under the portrait and the postmark over it, so the bundled art must have no lettering and no perforations of its own.

## How to roll them

1. In Midjourney, run the Socrates prompt first and pick the result that looks most like a real engraved stamp. Rousseau and Hegel use ImageGen with the references below.
2. Use that image as the style reference for the others by adding `--sref <its URL>` to each prompt. This keeps the engraving and paper the same across the set while the ink colour changes.
3. Upscale the chosen image for each and save it as `<id>.png` in `scripts/faces/stamps/`, at least 600 by 720 pixels. The ids are the mask ids used below.
4. Make the bundled copy, 496 by 600: `cwebp -q 86 -resize 496 600 scripts/faces/stamps/<id>.png -o public/gallery/faces/stamps/<id>.webp`. If Midjourney drew perforations along an edge anyway, crop them off first (Rawls lost 24 pixels from the bottom).

Each stamp has an ink colour of its own; pick one the others don't use.

The portraits will not be exact likenesses. Judge them on whether they read as a period stamp of that person; the name under the portrait does the rest.

## Prompts

### Socrates (`socrates`)

```
vintage postage stamp artwork, finely engraved intaglio portrait of Socrates, the ancient Greek philosopher, bald with a broad snub nose and a full curly beard, draped himation, likeness of the classical marble busts, head and shoulders in three-quarter view inside an oval vignette, fine line engraving with crosshatching, printed in a single olive green ink on cream stamp paper, a Greek key border with small olive sprigs in the corners, visible paper fibres and slight ink bleed, flat frontal scan filling the frame --ar 5:6 --style raw --no text, letters, numerals, perforations, postmark
```

### Friedrich Nietzsche (`nietzsche`)

```
vintage postage stamp artwork, finely engraved intaglio portrait of Friedrich Nietzsche, 1880s, enormous walrus moustache, swept-back dark hair, heavy brow, stern distant gaze, dark buttoned coat, head and shoulders in three-quarter view inside an oval vignette, fine line engraving with crosshatching, printed in a single carmine red ink on cream stamp paper, a border of alpine peaks and edelweiss, visible paper fibres and slight ink bleed, flat frontal scan filling the frame --ar 5:6 --style raw --no text, letters, numerals, perforations, postmark
```

### Simone de Beauvoir (`debeauvoir`)

```
vintage postage stamp artwork, finely engraved intaglio portrait of Simone de Beauvoir, 1940s Paris, hair pinned up under a wrapped turban, composed and direct gaze, tailored jacket, head and shoulders in three-quarter view inside an oval vignette, fine line engraving with crosshatching, printed in a single violet ink on cream stamp paper, a slim art deco border with fan motifs, visible paper fibres and slight ink bleed, flat frontal scan filling the frame --ar 5:6 --style raw --no text, letters, numerals, perforations, postmark
```

### Frantz Fanon (`fanon`)

```
vintage postage stamp artwork, finely engraved intaglio portrait of Frantz Fanon, 1950s, short hair, intense thoughtful gaze, suit and narrow tie, head and shoulders in three-quarter view inside an oval vignette, fine line engraving with crosshatching, printed in a single teal ink on cream stamp paper, a border of palm fronds and sea waves, visible paper fibres and slight ink bleed, flat frontal scan filling the frame --ar 5:6 --style raw --no text, letters, numerals, perforations, postmark
```

### Emma Goldman (`goldman`)

```
vintage postage stamp artwork, finely engraved intaglio portrait of Emma Goldman, 1900s, pince-nez glasses, hair pinned up, high-collared blouse, determined expression, head and shoulders in three-quarter view inside an oval vignette, fine line engraving with crosshatching, printed in a single vermilion ink on cream stamp paper, a border of wheat ears and roses, visible paper fibres and slight ink bleed, flat frontal scan filling the frame --ar 5:6 --style raw --no text, letters, numerals, perforations, postmark
```

### Jean-Paul Sartre (`sartre`)

```
vintage postage stamp artwork, finely engraved intaglio portrait of Jean-Paul Sartre, 1940s, round thick glasses, side-parted hair, pipe in mouth, suit and tie, head and shoulders in three-quarter view inside an oval vignette, fine line engraving with crosshatching, printed in a single sepia brown ink on cream stamp paper, an art nouveau border with café lamp motifs, visible paper fibres and slight ink bleed, flat frontal scan filling the frame --ar 5:6 --style raw --no text, letters, numerals, perforations, postmark
```

### Plato (`plato`)

```
vintage postage stamp artwork, finely engraved intaglio portrait of Plato, the ancient Greek philosopher, broad forehead, long full beard, a fillet tied round his hair, likeness of the classical marble busts, head and shoulders in three-quarter view inside an oval vignette, fine line engraving with crosshatching, printed in a single ultramarine blue ink on cream stamp paper, a border of olive branches with a small rosette in each corner, visible paper fibres and slight ink bleed, flat frontal scan filling the frame --ar 5:6 --style raw --no text, letters, numerals, perforations, postmark
```

### Jeremy Bentham (`bentham`)

```
vintage postage stamp artwork, finely engraved intaglio portrait of Jeremy Bentham in old age, 1820s, long white hair to the shoulders, wide-brimmed straw hat, kindly amused expression, dark coat, head and shoulders in three-quarter view inside an oval vignette, fine line engraving with crosshatching, printed in a single burnt sienna ink on cream stamp paper, a border of oak leaves and English roses, visible paper fibres and slight ink bleed, flat frontal scan filling the frame --ar 5:6 --style raw --no text, letters, numerals, perforations, postmark
```

### Michel Foucault (`foucault`)

```
vintage postage stamp artwork, finely engraved intaglio portrait of Michel Foucault, 1970s, shaved bald head, rectangular glasses, white turtleneck sweater, sharp half-smile, head and shoulders in three-quarter view inside an oval vignette, fine line engraving with crosshatching, printed in a single deep plum ink on cream stamp paper, a strict geometric modernist border of concentric lines, visible paper fibres and slight ink bleed, flat frontal scan filling the frame --ar 5:6 --style raw --no text, letters, numerals, perforations, postmark
```

### René Descartes (`descartes`)

```
vintage postage stamp artwork, finely engraved intaglio portrait of René Descartes, 17th century, long dark shoulder-length hair, moustache and small chin beard, heavy-lidded eyes, wide white collar over a black cloak, head and shoulders in three-quarter view inside an oval vignette, fine line engraving with crosshatching, printed in a single burgundy ink on cream stamp paper, a baroque border of scrolls and compasses, visible paper fibres and slight ink bleed, flat frontal scan filling the frame --ar 5:6 --style raw --no text, letters, numerals, perforations, postmark
```

### John Stuart Mill (`mill`)

```
vintage postage stamp artwork, finely engraved intaglio portrait of John Stuart Mill in later life, Victorian, bald crown with hair at the sides, clean-shaven, thoughtful expression, high collar and dark cravat, head and shoulders in three-quarter view inside an oval vignette, fine line engraving with crosshatching, printed in a single bottle green ink on cream stamp paper, a Gothic revival border of pointed tracery, visible paper fibres and slight ink bleed, flat frontal scan filling the frame --ar 5:6 --style raw --no text, letters, numerals, perforations, postmark
```

### Martin Heidegger (`heidegger`)

```
vintage postage stamp artwork, finely engraved intaglio portrait of Martin Heidegger, 1930s, receding hair, small moustache, Black Forest country jacket with a buttoned collar, head and shoulders in three-quarter view inside an oval vignette, fine line engraving with crosshatching, printed in a single slate blue ink on cream stamp paper, a border of fir branches and pine cones, visible paper fibres and slight ink bleed, flat frontal scan filling the frame --ar 5:6 --style raw --no text, letters, numerals, perforations, postmark
```

### Thomas Hobbes (`hobbes`)

```
vintage postage stamp artwork, finely engraved intaglio portrait of Thomas Hobbes in old age, 17th century, long white hair, thin moustache and small tuft of beard, wary eyes, white square collar over a black gown, head and shoulders in three-quarter view inside an oval vignette, fine line engraving with crosshatching, printed in a single charcoal black ink on cream stamp paper, a border of fish scales and waves with a small crown at the top, visible paper fibres and slight ink bleed, flat frontal scan filling the frame --ar 5:6 --style raw --no text, letters, numerals, perforations, postmark
```

### Niccolò Machiavelli (`machiavelli`)

```
vintage postage stamp artwork, finely engraved intaglio portrait of Niccolò Machiavelli, Renaissance Florence, lean clean-shaven face, short cropped dark hair receding at the temples, thin knowing half-smile, sharp watchful eyes, dark high-collared Florentine robe, likeness of the Santi di Tito portrait, head and shoulders in three-quarter view inside an oval vignette, fine line engraving with crosshatching, printed in a single golden ochre ink on cream stamp paper, a Renaissance border of scrollwork with a Florentine lily in each corner, visible paper fibres and slight ink bleed, flat frontal scan filling the frame --ar 5:6 --style raw --no text, letters, numerals, perforations, postmark
```

### John Rawls (`rawls`)

```
vintage postage stamp artwork, finely engraved intaglio portrait of John Rawls, American philosophy professor, 1970s, tall thin face, high forehead, side-swept greying hair, large square glasses, gentle reserved expression, tweed jacket with shirt and tie, head and shoulders in three-quarter view inside an oval vignette, fine line engraving with crosshatching, printed in a single dark petrol blue ink on cream stamp paper, a plain collegiate border of triple rules with a small balance scale in each corner, visible paper fibres and slight ink bleed, flat frontal scan filling the frame --ar 5:6 --style raw --no text, letters, numerals, perforations, postmark
```

### Jean-Jacques Rousseau (`rousseau`)

Use the Hobbes stamp for the engraving style and the app’s Rousseau portrait for the likeness.

```
One single fine historic postage stamp portrait illustration printed edge-to-edge on ivory laid paper, straight-on upright 5:6 composition. Reference 1 is our example of the engraved intaglio style and scale ONLY. Reference 2 is our likeness reference, Jean-Jacques Rousseau. Create a highly recognizable engraved Rousseau as in image 2, an elegant clean-shaven man in his 50s in three quarter view turned a little toward the viewer's left. High forehead, powdered side rolls forming elegant soft curls over the ears, straight aquiline nose, thoughtful eyes, restrained hint of smile, plain dark 18th century coat and folded white cravat. Entire hair and bust within a tall engraved oval filling almost all the frame. Fine botanical ornament of willow leaves, small wildflowers and a few curling tendrils at the four corners replacing the animals and crown. Monochrome deep forest green ink on warm ivory. Very fine copperplate linework, intricate crosshatching and sharp engraved stipple, very crisp and bright legibility. No letters, no numerals, no inscription, no signature, no crown, no perforations, no postal marks, no mockup, absolutely no texture or background outside the paper. Thin ruled rectangular frame close to edges.
```

### Georg Wilhelm Friedrich Hegel (`hegel`)

Use the Hobbes stamp for technique and Hegel’s portrait from the app for
his likeness. The two ImageGen passes keep the engraving in Prussian blue
and give the border its own owls and olive branches.

```
Use case: stylized-concept. One beautiful engraved postage stamp portrait of Georg Wilhelm Friedrich Hegel. Use input 1 for the exact techniques, framing, and scale of the stamp (ignore the sitter). Use input 2 as the identity reference for the portrait: Hegel in his mature years, clean shaven with pronounced brow, a high forehead, sparse swept bangs, silver hair over his ears, a deep contemplative gaze looking towards the left, small sideburns, white cravat and dark formal coat. Close head and shoulders within an oval vignette. A tiny Ionic palmette at the top center and a fine neoclassical fret in the outer border. Antique copperplate engraving printed in one ink only, very deep Prussian blue, on warm ivory textured paper with very subtle ink bleed. Precise fine cross-hatching and delicate expressive intaglio portraiture. Frame it upright, about 5:6 portrait aspect. The stamp art fills the entire image edge to edge. Rectangular straight outer edges, absolutely no text, letters or numerals anywhere, no simulated perforations, no postage cancellation, no watermark, no tilted paper, no surrounding background or drop shadow.
```

Edit the resulting engraving with this prompt.

```
Edit the supplied engraved Hegel stamp design with surgical precision. Preserve the existing likeness of Georg Wilhelm Friedrich Hegel, three-quarter view, position and scale, coat, cravat, hair, dark oval, cream paper, very precise dark Prussian blue banknote engraving and Greek-key border. Keep the top palmette and the entire frame uncropped at its current aspect ratio. Replace ALL FOUR little images of fish in the corner spandrels, and the wavy lines behind them. The NEW corner motifs should be antique line-engraved tiny classical Athenian owls with two round eyes and tiny folded wings in the two upper corners, and small crossed olive leaf sprigs in the two lower corners. Show each owl front-on, an understated heraldic emblem, small and simple. Surround these tiny engravings with delicate diamond guilloche on ivory. They must be much smaller than the head. It should remain an elegant 19th century postage stamp portrait with dark finely hatched ink outlines. No fish, no letters or words, no numbers, no watermark, no fake perforations, no postmark, no shadows, no external background. Preserve the entire rectangular print.
```
