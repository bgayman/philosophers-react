import type { Mask } from './masks';
import type { Box } from './camera';
import { cards } from './postcards';
import { letter, lettering } from './lettering';

export type Style = 'original' | 'polaroid' | 'booth' | 'postcard';
export const styles: { id: Style; label: string; hint: string }[] = [
  { id: 'original', label: 'Original', hint: 'As taken' },
  { id: 'polaroid', label: 'Polaroid', hint: 'Faded instant film' },
  { id: 'booth', label: 'Photo booth', hint: 'Four photos, warm grey' },
  { id: 'postcard', label: 'Postcard', hint: 'With a note and a stamp' },
];
export const messageLimit = 150;
// A philosophized note runs longer than the one it started from.
export const rewriteLimit = 440;

/** Keep whole sentences up to the limit, or whole words when the first sentence is too long. */
export function trim(text: string, limit: number) {
  text = text.replace(/\s+/g, ' ').trim();
  if (text.length <= limit) return text;
  const cut = text.slice(0, limit + 1);
  const end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '));
  return end > limit / 3 ? cut.slice(0, end + 1) : cut.slice(0, cut.lastIndexOf(' ', limit - 1)) + '…';
}
export const boothShots = 4;
// The gap between the numbers of the photo booth's countdown. Tests shorten it.
export const pace = { beat: 800 };

type Step = ['grayscale' | 'sepia' | 'saturate' | 'contrast' | 'brightness', number];
const polaroidTone: Step[] = [['contrast', .86], ['saturate', .74], ['sepia', .2], ['brightness', 1.1]];
// Chemical booth paper gives a neutral to warm image with hard contrast.
const boothTone: Step[] = [['grayscale', 1], ['sepia', .2], ['contrast', 1.22], ['brightness', 1.07]];
const postcardTone: Step[] = [['saturate', 1.12], ['contrast', 1.04]];

/** The CSS filter functions, done on the pixels because canvas filters are
    missing from some browsers. `grain` adds film noise of that strength. */
export function tone(pixels: Uint8ClampedArray, steps: Step[], grain = 0, random = Math.random) {
  for (let i = 0; i < pixels.length; i += 4) {
    let r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
    for (const [step, amount] of steps) {
      if (step === 'contrast') {
        r = (r - 127.5) * amount + 127.5; g = (g - 127.5) * amount + 127.5; b = (b - 127.5) * amount + 127.5;
      } else if (step === 'brightness') {
        r *= amount; g *= amount; b *= amount;
      } else if (step === 'sepia') {
        const sr = .393 * r + .769 * g + .189 * b, sg = .349 * r + .686 * g + .168 * b, sb = .272 * r + .534 * g + .131 * b;
        r += (sr - r) * amount; g += (sg - g) * amount; b += (sb - b) * amount;
      } else {
        const light = .2126 * r + .7152 * g + .0722 * b;
        const keep = step === 'grayscale' ? 1 - amount : amount;
        r = light + (r - light) * keep; g = light + (g - light) * keep; b = light + (b - light) * keep;
      }
    }
    const noise = grain ? (random() - .5) * grain : 0;
    pixels[i] = r + noise; pixels[i + 1] = g + noise; pixels[i + 2] = b + noise;
  }
}

/** Break text into lines no wider than `width`. A last line of one word takes
    a word from the line above, so no word is left on its own. */
export function wrap(measure: (text: string) => number, text: string, width: number) {
  const lines: string[] = [];
  for (const paragraph of text.split('\n')) {
    const rows: string[][] = [[]];
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      const row = rows[rows.length - 1];
      if (row.length && measure([...row, word].join(' ')) > width) rows.push([word]);
      else row.push(word);
    }
    const last = rows[rows.length - 1], above = rows[rows.length - 2];
    if (above && last.length === 1 && above.length > 2) last.unshift(above.pop()!);
    lines.push(...rows.map(row => row.join(' ')));
  }
  return lines;
}

const sans = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
// Family, file in /gallery/faces/fonts, weights and style. Each is fetched once, when first needed.
const files: Record<string, [string, string, string?]> = {
  'Caveat': ['caveat', '500 700'], 'Lobster': ['lobster', '400'], 'Alfa Slab One': ['alfa-slab-one', '400'],
  'Abril Fatface': ['abril-fatface', '400'], 'Anton': ['anton', '400'], 'Archivo Black': ['archivo-black', '400'],
  'Bebas Neue': ['bebas-neue', '400'], 'Bungee': ['bungee', '400'], 'Cinzel': ['cinzel', '500 700'],
  'IM Fell English': ['im-fell-english-italic', '400', 'italic'], 'IM Fell English SC': ['im-fell-english-sc', '400'],
  'Oswald': ['oswald', '500 700'], 'Pacifico': ['pacifico', '400'], 'Parisienne': ['parisienne', '400'],
  'Pinyon Script': ['pinyon-script', '400'], 'Poiret One': ['poiret-one', '400'], 'Special Elite': ['special-elite', '400'],
};
const loading = new Map<string, Promise<unknown>>();
function fonts(families: string[]) {
  return Promise.all(families.map(family => {
    if (!loading.has(family)) {
      const [file, weight, style = 'normal'] = files[family];
      const face = new FontFace(family, 'url(/gallery/faces/fonts/' + file + '.woff2)', { weight, style });
      document.fonts.add(face);
      loading.set(family, face.load().catch(() => undefined)); // Fall back to the system's fonts.
    }
    return loading.get(family);
  }));
}

function sheet(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return [canvas, canvas.getContext('2d')!] as const;
}

type Picture = ImageBitmap | HTMLImageElement | HTMLCanvasElement;
/** Fill the box, cropping what does not fit. `high` is how far down the crop sits. */
function cover(ctx: CanvasRenderingContext2D, image: Picture, x: number, y: number, w: number, h: number, high = .5) {
  const scale = Math.max(w / image.width, h / image.height);
  const sw = w / scale, sh = h / scale;
  ctx.drawImage(image, (image.width - sw) / 2, (image.height - sh) * high, sw, sh, x, y, w, h);
}

/** How much of a postcard's height is clear of its lettering, from the top. */
const clear = .6;

/** Where to draw a photo so it fills a postcard with the mask, from the top of its head down, as clear of the
    lettering as the photo allows. */
export function seat(iw: number, ih: number, w: number, h: number, focus: Box) {
  const scale = Math.max(w / iw, h / ih);
  const dw = iw * scale, dh = ih * scale;
  const top = focus.top * dh, tall = (focus.bottom - focus.top) * dh * .78;
  // Centre head-to-mouth in the clear part when it fits there; otherwise start from the top of the head.
  let wanted = tall < clear * h ? (clear * h - tall) / 2 - top : .03 * h - top;
  // A companion rests lower, on the wearer's shoulder. Trim a little hair if that shows its muzzle.
  if (focus.companion) wanted = Math.max(-.2 * h - top, Math.min(wanted, .97 * h - focus.bottom * dh));
  const y = Math.min(0, Math.max(h - dh, wanted));
  const x = Math.min(0, Math.max(w - dw, w / 2 - (focus.left + focus.right) / 2 * dw));
  return { x, y, dw, dh };
}

function seated(ctx: CanvasRenderingContext2D, image: Picture, w: number, h: number, focus: Box) {
  const { x, y, dw, dh } = seat(image.width, image.height, w, h, focus);
  ctx.drawImage(image, x, y, dw, dh);
}

function toned(image: Picture, w: number, h: number, steps: Step[], grain = 0, high = .5, focus?: Box) {
  const [canvas, ctx] = sheet(w, h);
  if (focus) seated(ctx, image, w, h, focus);
  else cover(ctx, image, 0, 0, w, h, high);
  const data = ctx.getImageData(0, 0, w, h);
  tone(data.data, steps, grain);
  ctx.putImageData(data, 0, 0);
  return [canvas, ctx] as const;
}

function vignette(ctx: CanvasRenderingContext2D, w: number, h: number, glow: string, edge: string) {
  const shade = ctx.createRadialGradient(w / 2, h * .44, 0, w / 2, h * .44, Math.hypot(w, h) * .62);
  shade.addColorStop(0, glow);
  shade.addColorStop(.5, 'rgba(0,0,0,0)');
  shade.addColorStop(1, edge);
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, w, h);
}

/** Text with letter spacing, which canvas cannot do by itself everywhere. */
function spaced(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, gap: number, align: 'left' | 'center' | 'right' = 'left') {
  const width = Array.from(text).reduce((sum, char) => sum + ctx.measureText(char).width + gap, -gap);
  let at = align === 'left' ? x : align === 'center' ? x - width / 2 : x - width;
  ctx.textAlign = 'left';
  for (const char of Array.from(text)) {
    ctx.fillText(char, at, y);
    at += ctx.measureText(char).width + gap;
  }
  return width;
}

/** Shrink the type until the text fits the width. */
function fit(ctx: CanvasRenderingContext2D, text: string, font: (size: number) => string, size: number, width: number, least: number) {
  for (; size > least; size -= 2) {
    ctx.font = font(size);
    if (ctx.measureText(text).width <= width) break;
  }
  ctx.font = font(size);
  return size;
}

const today = (month: 'long' | 'short') => new Date().toLocaleDateString(undefined, { day: 'numeric', month, year: 'numeric' });

function polaroid(image: Picture, mask: Mask) {
  const edge = 62, size = 1076, [canvas, ctx] = sheet(size + 2 * edge, edge + size + 300);
  ctx.fillStyle = '#FDFCF8';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const [photo, film] = toned(image, size, size, polaroidTone, 0, .4);
  // Instant film: lifted, bluish shadows, a warm cast and darker corners.
  film.globalCompositeOperation = 'screen';
  film.globalAlpha = .3;
  film.fillStyle = '#26356A';
  film.fillRect(0, 0, size, size);
  film.globalCompositeOperation = 'multiply';
  film.fillStyle = '#FFD8A0';
  film.fillRect(0, 0, size, size);
  film.globalCompositeOperation = 'source-over';
  film.globalAlpha = 1;
  vignette(film, size, size, 'rgba(255,244,214,.16)', 'rgba(38,24,10,.42)');
  ctx.drawImage(photo, edge, edge);
  ctx.strokeStyle = 'rgba(0,0,0,.1)';
  ctx.lineWidth = 2;
  ctx.strokeRect(edge, edge, size, size);
  ctx.strokeRect(1, 1, canvas.width - 2, canvas.height - 2);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#2B3550';
  fit(ctx, mask.place + ' with ' + cards[mask.id].short, px => '700 ' + px + 'px Caveat, cursive', 110, size - 40, 60);
  ctx.fillText(mask.place + ' with ' + cards[mask.id].short, canvas.width / 2, edge + size + 150);
  ctx.fillStyle = '#5A6072';
  ctx.font = '500 64px Caveat, cursive';
  ctx.fillText(today('long'), canvas.width / 2, edge + size + 226);
  ctx.fillStyle = '#415779';
  ctx.font = '700 26px ' + sans;
  ctx.fillText(site, canvas.width / 2, edge + size + 278);
  return canvas;
}

export const site = 'https://philosophers.app';

function booth(images: Picture[], mask: Mask) {
  const edge = 54, size = 692, gap = 42;
  const [canvas, ctx] = sheet(size + 2 * edge, edge + images.length * (size + gap) + 250);
  ctx.fillStyle = '#F7F3EA';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  images.forEach((image, i) => {
    const [photo, film] = toned(image, size, size, boothTone, 30, .4);
    vignette(film, size, size, 'rgba(255,255,255,.1)', 'rgba(0,0,0,.46)');
    ctx.drawImage(photo, edge, edge + i * (size + gap));
  });
  const foot = edge + images.length * (size + gap);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#1F2637';
  ctx.font = '700 50px ' + sans;
  ctx.fillText(mask.name, canvas.width / 2, foot + 50);
  ctx.fillStyle = '#555B6B';
  ctx.font = '38px ' + sans;
  ctx.fillText(mask.place + ' · ' + today('short'), canvas.width / 2, foot + 106);
  ctx.fillStyle = '#415779';
  ctx.font = '700 38px ' + sans;
  ctx.fillText(site, canvas.width / 2, foot + 176);
  return canvas;
}

const cream = '#F6EFE0', inkBlue = '#2B3550', rule = '#B9AE98', print = '#5A4A3C';

function front(image: Picture, mask: Mask, focus?: Box) {
  const w = 1800, h = 1200, edge = 36, card = cards[mask.id];
  const [canvas, ctx] = sheet(w, h);
  ctx.fillStyle = cream;
  ctx.fillRect(0, 0, w, h);
  const [photo] = toned(image, w - 2 * edge, h - 2 * edge, postcardTone, 0, .3, focus);
  ctx.drawImage(photo, edge, edge);
  letter(ctx, mask.id, edge, edge, w - 2 * edge, card.headline, mask.place, card.short, focus?.companion);
  return canvas;
}

function back(mask: Mask, message: string, stamp?: Picture) {
  const w = 1800, h = 1200, card = cards[mask.id];
  const [canvas, ctx] = sheet(w, h);
  ctx.fillStyle = cream;
  ctx.fillRect(0, 0, w, h);
  const left = 88, top = 80, middle = w / 2, bottom = h - 112;
  ctx.strokeStyle = rule;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(middle, top);
  ctx.lineTo(middle, bottom);
  ctx.stroke();
  // The note, in handwriting, then the signature.
  ctx.fillStyle = inkBlue;
  ctx.textAlign = 'left';
  // The handwriting gets smaller until the note fits above the signature.
  const column = middle - 80 - left;
  let size = 68, lines: string[];
  do {
    ctx.font = '500 ' + size + 'px Caveat, cursive';
    lines = wrap(text => ctx.measureText(text).width, message, column);
  } while (lines.length * size * 1.28 > 800 && (size -= 4) >= 40);
  const height = size * 1.28;
  lines.slice(0, Math.floor(800 / height)).forEach((line, i) => ctx.fillText(line, left, top + size * .9 + i * height));
  ctx.save();
  ctx.translate(middle - 80, bottom - 24);
  ctx.rotate(-3 * Math.PI / 180);
  ctx.font = '700 76px Caveat, cursive';
  ctx.textAlign = 'right';
  ctx.fillText(card.sign, 0, 0);
  ctx.restore();
  // The stamp: paper with a perforated edge, the engraving and the name.
  const sw = 260, sh = 320, sx = w - left - sw - 12, sy = top + 12, pad = 18, bar = 46;
  ctx.fillStyle = '#FDFBF4';
  ctx.fillRect(sx, sy, sw, sh);
  if (stamp) cover(ctx, stamp, sx + pad, sy + pad, sw - 2 * pad, sh - 2 * pad - bar);
  ctx.fillStyle = '#3B3428';
  ctx.font = '800 20px ' + sans;
  spaced(ctx, card.short.toUpperCase(), sx + sw / 2, sy + sh - pad - 13, 3.2, 'center');
  ctx.fillStyle = cream;
  for (let x = 10; x < sw; x += 20) for (const y of [sy, sy + sh]) { ctx.beginPath(); ctx.arc(sx + x, y, 6.2, 0, 7); ctx.fill(); }
  for (let y = 10; y < sh; y += 20) for (const x of [sx, sx + sw]) { ctx.beginPath(); ctx.arc(x, sy + y, 6.2, 0, 7); ctx.fill(); }
  // The postmark runs over the stamp.
  const cx = sx - 150, cy = sy + 150;
  ctx.strokeStyle = 'rgba(78,66,56,.82)';
  ctx.fillStyle = 'rgba(78,66,56,.9)';
  ctx.lineWidth = 5;
  for (const radius of [88, 60]) { ctx.beginPath(); ctx.arc(cx, cy, radius, 0, 7); ctx.stroke(); }
  [-52, -17, 17, 52].forEach((row, k) => {
    ctx.beginPath();
    const start = cx + (k % 3 ? 98 : 90);
    ctx.moveTo(start, cy + row);
    for (let x = start; x < sx + sw - 30; x += 80) ctx.bezierCurveTo(x + 27, cy + row - 16, x + 53, cy + row + 16, x + 80, cy + row);
    ctx.stroke();
  });
  card.postmark.forEach((line, i) => {
    fit(ctx, line, px => '700 ' + px + 'px ' + sans, 22, 84, 12);
    spaced(ctx, line, cx, cy - 6 + i * 28, 2, 'center');
  });
  // Lines for the address.
  ctx.strokeStyle = rule;
  ctx.lineWidth = 4;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(middle + 80, bottom - i * 92);
    ctx.lineTo(w - left, bottom - i * 92);
    ctx.stroke();
  }
  // The address, handwritten on the lines.
  ctx.fillStyle = inkBlue;
  ctx.textAlign = 'left';
  card.address.slice(0, 4).forEach((line, i) => {
    fit(ctx, line, px => '500 ' + px + 'px Caveat, cursive', 60, w - left - middle - 100, 36);
    ctx.fillText(line, middle + 92, bottom - (3 - i) * 92 - 14);
  });
  ctx.fillStyle = print;
  ctx.font = '700 24px ' + sans;
  spaced(ctx, (mask.place + ' · ' + card.short + ' face filter').toUpperCase(), left, h - 54, 3.8);
  ctx.font = '700 26px ' + sans;
  ctx.textAlign = 'right';
  ctx.fillText(site, w - left, h - 54);
  return canvas;
}

async function stampFor(mask: Mask) {
  const image = new Image();
  image.src = '/gallery/faces/stamps/' + mask.id + '.webp';
  try {
    await image.decode();
    return image;
  } catch {
    return undefined; // The card still works with a blank stamp.
  }
}

/** One finished picture in the chosen style. The postcard shows its front
    above its back. */
/** `focus` is where the mask sits in the first shot, when known; a postcard frames its photo around it. */
export async function compose(style: Exclude<Style, 'original'>, shots: Blob[], mask: Mask, message: string, focus?: Box) {
  const [images, stamp] = await Promise.all([
    Promise.all(shots.slice(0, style === 'booth' ? boothShots : 1).map(shot => createImageBitmap(shot))),
    style === 'postcard' ? stampFor(mask) : undefined,
    fonts(['Caveat', ...(style === 'postcard' ? (lettering[mask.id] ?? lettering.socrates).fonts : [])]),
  ]);
  let canvas: HTMLCanvasElement;
  if (style === 'polaroid') canvas = polaroid(images[0], mask);
  else if (style === 'booth') canvas = booth(images, mask);
  else {
    const sides = [front(images[0], mask, focus), back(mask, message, stamp)];
    const [both, ctx] = sheet(1800, 2460);
    ctx.fillStyle = '#E4E1DC';
    ctx.fillRect(0, 0, both.width, both.height);
    sides.forEach((side, i) => ctx.drawImage(side, 0, i * 1260));
    canvas = both;
  }
  images.forEach(image => image.close());
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('No image')), 'image/jpeg', .92);
  });
}
