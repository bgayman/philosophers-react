# Stamps for the postcard photo style

Each postcard back carries a stamp of the philosopher whose mask was used. The original 13 engravings were made in Midjourney. Machiavelli and Rawls use ImageGen. The site adds the perforated edge, name and postmark over the art. Keep the source free of lettering and perforations.

## ImageGen engravings

Use the app’s portrait as the likeness reference and an existing stamp for the engraving style. Ask for a single portrait in a tall oval with fine copperplate crosshatching, printed in one ink on ivory paper. The paper should fill the frame. Export the result to `public/gallery/faces/stamps/<id>.webp` at 496 × 600.

- **Niccolò Machiavelli** (`machiavelli`) uses the Descartes stamp as a reference. A lean, clean-shaven Florentine in a dark high-collared robe, looking slightly right with a wry smile. Cranberry ink, Florentine lilies and Renaissance scrollwork.
- **John Rawls** (`rawls`) uses the Foucault stamp as a reference. A middle-aged academic with swept hair, square glasses, a tweed jacket and tie, looking slightly left. Prussian blue ink and a fine triple-rule border.

## Midjourney engravings

1. Run the Socrates prompt first and pick the result that looks most like a real engraved stamp.
2. Use that image as the style reference for the other twelve by adding `--sref <its URL>` to each prompt. This keeps the engraving and paper the same across the set while the ink colour changes.
3. Upscale the chosen image for each and save it as `<id>.png`, at least 600 by 720 pixels. The ids are the mask ids used below.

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
