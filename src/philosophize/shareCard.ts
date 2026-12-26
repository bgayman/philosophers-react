import { characters } from './text';
import { Turn } from './voices';

/** Where the card says it came from. */
export const site = 'https://philosophers.app';

export function shareText(turns: Turn[], input: string) {
  return turns.map(({ speaker, text }) => `“${text}”\n— ${speaker.name}`).join('\n\n') + `\n\n(on “${input}”)`;
}

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number) {
  const rows: string[] = [];
  const fits = (s: string) => ctx.measureText(s).width <= width;
  for (const paragraph of text.split(/\r?\n/)) {
    let row = '';
    for (const word of paragraph.trim().split(/\s+/)) {
      const next = row ? row + ' ' + word : word;
      if (fits(next)) {
        row = next;
        continue;
      }
      if (row) rows.push(row);
      row = '';
      // Unbroken words, URLs and languages without spaces.
      for (const ch of characters(word)) {
        if (row && !fits(row + ch)) {
          rows.push(row);
          row = '';
        }
        row += ch;
      }
    }
    rows.push(row);
  }
  return rows;
}

async function loadPortrait(url: string) {
  const image = new Image();
  image.crossOrigin = 'anonymous';
  image.src = url;
  try {
    await image.decode();
    return image;
  } catch {
    // An unavailable portrait should not prevent sharing the text.
    return null;
  }
}

// Same point sizes, warm paper, ink and spacing as PhilosophizeShareCardView.
export async function renderCard(turns: Turn[], input: string): Promise<File> {
  const width = 390, inset = 28;
  const portraitSize = turns.length > 1 ? 80 : 140;
  const fontSize = turns.length > 1 ? 19 : 24;
  const speakers = Array.from(new Set(turns.map(t => t.speaker)));
  const images = await Promise.all(speakers.map(async v =>
    await loadPortrait(v.sharePortrait) ?? await loadPortrait(v.portrait)));
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No canvas');
  const draw: Array<() => void> = [];
  let y = 32;
  function label(text: string, font: string, height: number, alpha: number) {
    if (!ctx) return;
    ctx.font = font;
    const rows = wrap(ctx, text, width - inset * 2);
    const top = y;
    draw.push(() => {
      ctx.font = font;
      ctx.fillStyle = `rgba(31,31,31,${alpha})`;
      rows.forEach((row, i) => ctx.fillText(row, width / 2, top + (i + 0.5) * height));
    });
    y += height * rows.length;
  }
  for (const { speaker, text } of turns) {
    const portrait = images[speakers.indexOf(speaker)];
    if (portrait) {
      const top = y;
      draw.push(() => ctx.drawImage(portrait, (width - portraitSize) / 2, top, portraitSize, portraitSize));
      y += portraitSize + 10;
    }
    label(`“${text}”`, `${fontSize}px ui-serif, Georgia, serif`, fontSize * 1.26, 1);
    y += 10;
    label(`— ${speaker.name}`, 'bold 15px ui-serif, Georgia, serif', 19, 0.7);
    y += 24;
  }
  label(`on “${input}”`, '500 12px system-ui, sans-serif', 16, 0.5);
  y += 8;
  label(site, '600 12px system-ui, sans-serif', 16, 0.6);
  // Limit the backing store on phones when a long dialogue spans several screens.
  const height = Math.ceil(y + 24);
  const scale = Math.min(3, 8192 / height);
  canvas.width = Math.ceil(width * scale);
  canvas.height = Math.ceil(height * scale);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#f7f5ed';
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  draw.forEach(paint => paint());
  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Could not render share card');
  return new File([blob], 'Philosophers.png', { type: blob.type });
}
