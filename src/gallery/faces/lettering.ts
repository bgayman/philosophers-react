// The "Greetings from …" lettering on the front of a postcard. Every
// philosopher has a style of their own, drawn in the units of the design
// (a 576 × 376 picture) and scaled up to the card.
type Draw = (ctx: CanvasRenderingContext2D, headline: string, place: string, short: string, companion?: 'left' | 'right') => void;
type Options = {
  fill: string; align?: 'left' | 'center' | 'right'; gap?: number; stroke?: [string, number];
  shades?: [number, number, string][]; glows?: [string, number][]; soft?: boolean;
};

export const W = 576, H = 376;
const sans = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
// Shadows ignore the canvas scale, so they are scaled by hand.
let scale = 3;

function width(ctx: CanvasRenderingContext2D, text: string, gap = 0) {
  return gap ? Array.from(text).reduce((sum, char) => sum + ctx.measureText(char).width + gap, -gap) : ctx.measureText(text).width;
}

/** One line of lettering. Without a gap the text is drawn whole, which keeps a script joined up. */
function put(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, font: string, o: Options) {
  ctx.save();
  ctx.font = font;
  ctx.lineJoin = 'round';
  const wide = width(ctx, text, o.gap);
  const start = o.align === 'center' ? x - wide / 2 : o.align === 'right' ? x - wide : x;
  const each = (dx: number, dy: number, draw: (part: string, px: number, py: number) => void) => {
    if (!o.gap) return draw(text, start + dx, y + dy);
    let at = start + dx;
    for (const char of Array.from(text)) {
      draw(char, at, y + dy);
      at += ctx.measureText(char).width + o.gap;
    }
  };
  ctx.textAlign = 'left';
  for (const [dx, dy, color] of o.shades ?? []) {
    ctx.fillStyle = color;
    each(dx, dy, (part, px, py) => ctx.fillText(part, px, py));
  }
  ctx.fillStyle = o.fill;
  for (const [color, blur] of o.glows ?? (o.soft ? [['rgba(20,10,5,.75)', 10]] as [string, number][] : [])) {
    ctx.shadowColor = color;
    ctx.shadowBlur = blur * scale;
    ctx.shadowOffsetY = o.soft ? 2 * scale : 0;
    each(0, 0, (part, px, py) => ctx.fillText(part, px, py));
  }
  ctx.shadowColor = 'transparent';
  if (o.stroke) {
    ctx.strokeStyle = o.stroke[0];
    ctx.lineWidth = o.stroke[1] * 2;
    each(0, 0, (part, px, py) => ctx.strokeText(part, px, py));
  }
  each(0, 0, (part, px, py) => ctx.fillText(part, px, py));
  ctx.restore();
  return wide;
}

/** The largest size, up to `size`, at which every line fits the width. */
function fit(ctx: CanvasRenderingContext2D, lines: string[], font: (px: number) => string, size: number, room: number, gap = 0) {
  for (; size > 12; size -= 1) {
    ctx.font = font(size);
    if (lines.every(line => width(ctx, line, gap * size) <= room)) break;
  }
  return size;
}

const title = (text: string) => text.toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (_, before, letter) => before + letter.toUpperCase());
/** Two lines for a name of several words, split near the middle. */
function halves(text: string, min = 3) {
  const words = text.split(' ');
  if (words.length < min) return [text];
  const half = Math.ceil(words.length / 2);
  return [words.slice(0, half).join(' '), words.slice(half).join(' ')];
}
const measure = (ctx: CanvasRenderingContext2D, text: string, font: string, gap = 0) => {
  ctx.font = font;
  return width(ctx, text, gap);
};
function turned(ctx: CanvasRenderingContext2D, x: number, y: number, degrees: number, draw: () => void) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(degrees * Math.PI / 180);
  ctx.translate(-x, -y);
  draw();
  ctx.restore();
}
/** A paper label with a ruled border, its bottom corner `inset` from the picture's edge. */
function label(ctx: CanvasRenderingContext2D, side: 'left' | 'right', wide: number, tall: number, paper: string, ink: string, inset = 20) {
  const x = side === 'left' ? inset : W - inset - wide, y = H - inset - tall;
  ctx.save();
  ctx.shadowColor = 'rgba(20,12,4,.45)';
  ctx.shadowBlur = 12 * scale;
  ctx.shadowOffsetY = 4 * scale;
  ctx.fillStyle = paper;
  ctx.fillRect(x, y, wide, tall);
  ctx.restore();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + .5, y + .5, wide - 1, tall - 1);
  ctx.strokeRect(x + 3.5, y + 3.5, wide - 7, tall - 7);
  return { x, y, middle: x + wide / 2 };
}

const slab: Draw = (ctx, headline, place, short) => {
  const font = (px: number) => px + 'px "Alfa Slab One", serif';
  const lines = halves(headline, 4);
  const size = fit(ctx, lines, font, 57, 500, .02);
  lines.forEach((line, i) => put(ctx, line, 27, H - 26 - (lines.length - 1 - i) * size * 1.06, font(size), {
    fill: '#F6C445', gap: size * .02, stroke: ['#7A2E1D', 1.4], shades: [[5, 5, 'rgba(40,20,10,.35)'], [3, 3, '#7A2E1D']],
  }));
  turned(ctx, 31, H - 26 - lines.length * size * 1.06, -4, () =>
    put(ctx, 'Greetings from', 31, H - 22 - lines.length * size * 1.06, '36px Lobster, cursive', {
      fill: '#FFFDF5', shades: [[0, 1.5, '#7A2E1D']], glows: [['rgba(40,20,10,.55)', 10]],
    }));
  const tag = (place + ' · with ' + short).toUpperCase(), tagFont = '700 8px ' + sans;
  ctx.fillStyle = '#F6EFE0';
  ctx.fillRect(12, 12, measure(ctx, tag, tagFont, 1.6) + 16, 18);
  put(ctx, tag, 20, 24, tagFont, { fill: '#5A2A1C', gap: 1.6 });
};

const poster: Draw = (ctx, headline, _place, _short, companion) => {
  const font = (px: number) => px + 'px "Bebas Neue", sans-serif';
  if (companion) {
    // Move the greeting opposite the horse and clear the end of its muzzle.
    const x = companion === 'left' ? W - 18 : 18;
    const align = companion === 'left' ? 'right' : 'left';
    put(ctx, 'GREETINGS FROM', x, H - 57, font(14), { align, fill: '#F3C969', gap: 2.6, soft: true });
    const width = put(ctx, headline, x, H - 20, font(46), {
      align, fill: '#FBF4E2', gap: 2, shades: [[2, 2, '#17335C']], soft: true,
    });
    ctx.fillStyle = '#F3C969';
    ctx.fillRect(align === 'right' ? x - width : x, H - 14, width, 2);
    return;
  }
  const size = fit(ctx, [headline], font, 84, 380, .05);
  const wide = put(ctx, headline, 26, H - 30, font(size), {
    fill: '#FBF4E2', gap: size * .05, shades: [[3, 3, '#17335C']], glows: [['rgba(10,20,40,.55)', 14]],
  });
  put(ctx, 'GREETINGS FROM', 26, H - 34 - size * .76, font(18), { fill: '#F3C969', gap: 4.7, glows: [['rgba(10,20,40,.8)', 8]] });
  ctx.fillStyle = '#F3C969';
  ctx.fillRect(26, H - 22, wide, 4);
  put(ctx, '6,000 FEET UP', W - 26, H - 20, font(17), { fill: '#FBF4E2', gap: 3.4, align: 'right', glows: [['rgba(10,20,40,.85)', 8]] });
};

const deco: Draw = (ctx, headline) => {
  const font = (px: number) => px + 'px "Poiret One", sans-serif';
  const size = fit(ctx, [headline], font, 50, 470, .2);
  const wide = measure(ctx, headline, font(size), size * .2) + 44, top = H - 22 - size * 1.24;
  ctx.fillStyle = 'rgba(38,22,30,.55)';
  ctx.fillRect(W / 2 - wide / 2, top, wide, size * 1.24);
  ctx.fillStyle = '#E2B95B';
  ctx.fillRect(W / 2 - wide / 2, top, wide, 2);
  ctx.fillRect(W / 2 - wide / 2, H - 24, wide, 2);
  put(ctx, headline, W / 2, H - 22 - size * .3, font(size), { fill: '#FFF8E7', gap: size * .2, align: 'center' });
  put(ctx, 'Greetings from', W / 2, top - 10, '34px Parisienne, cursive', { fill: '#FFF8E7', align: 'center', soft: true });
};

const tropic: Draw = (ctx, headline) => {
  const font = (px: number) => px + 'px Bungee, sans-serif';
  const lines = halves(headline, 4);
  const size = fit(ctx, lines, font, 48, 530);
  lines.forEach((line, i) => put(ctx, line, W / 2, H - 28 - (lines.length - 1 - i) * size * 1.1, font(size), {
    fill: '#FF6B4A', align: 'center', stroke: ['#FFF6E0', 1.5], shades: [[6, 6, 'rgba(10,30,30,.4)'], [3, 3, '#0E6B5C']],
  }));
  put(ctx, 'GREETINGS FROM', W / 2, H - 32 - lines.length * size * 1.1, font(14), { fill: '#FFFDF5', gap: 4.2, align: 'center', soft: true });
};

const handbill: Draw = (ctx, headline) => turned(ctx, 22, H - 22, -2, () => {
  const font = (px: number) => px + 'px Anton, sans-serif';
  const lines = halves(headline);
  const size = fit(ctx, lines, font, 43, 380, .03);
  const wide = Math.max(...lines.map(line => measure(ctx, line, font(size), size * .03))) + 28;
  const tall = lines.length * size * 1.08 + 12, top = H - 22 - tall;
  ctx.fillStyle = '#1C1A17';
  ctx.fillRect(26, top + 4, wide, tall);
  ctx.fillStyle = '#C22A22';
  ctx.fillRect(22, top, wide, tall);
  lines.forEach((line, i) => put(ctx, line, 36, top + 6 + (i + .86) * size * 1.08, font(size), { fill: '#F4EBD6', gap: size * .03 }));
  const note = '15px "Special Elite", monospace';
  ctx.fillStyle = '#F4EBD6';
  ctx.fillRect(22, top - 28, measure(ctx, 'GREETINGS FROM', note, 1.2) + 16, 24);
  put(ctx, 'GREETINGS FROM', 30, top - 10.5, note, { fill: '#1C1A17', gap: 1.2 });
});

const neon: Draw = (ctx, headline) => {
  const font = (px: number) => px + 'px Pacifico, cursive';
  const text = title(headline), size = fit(ctx, [text], font, 58, 500);
  put(ctx, 'GREETINGS FROM', W / 2, H - 46 - size * 1.05, '700 11px ' + sans, { fill: '#FFE9C7', gap: 4.6, align: 'center', glows: [['#1A0A10', 6], ['#FF9E3D', 8]] });
  turned(ctx, W / 2, H - 44, -3, () => put(ctx, text, W / 2, H - 44, font(size), {
    fill: '#FFF4F0', align: 'center', glows: [['#FF2E6E', 34], ['#FF2E6E', 16], ['#FF5C8A', 6]],
  }));
};

const marble: Draw = (ctx, headline) => {
  const font = (weight: number) => (px: number) => weight + ' ' + px + 'px Cinzel, serif';
  const size = fit(ctx, [headline], font(700), 52, 530, .1);
  put(ctx, headline, W / 2, H - 50, font(700)(size), { fill: '#FBF7EC', gap: size * .1, align: 'center', shades: [[0, 1, '#6B5A3A']], glows: [['rgba(20,14,5,.8)', 14]] });
  put(ctx, 'GREETINGS FROM', W / 2, H - 56 - size * .82, font(500)(14), { fill: '#FBF7EC', gap: 5.9, align: 'center', glows: [['rgba(20,14,5,.9)', 5], ['rgba(20,14,5,.9)', 10]] });
  ctx.fillStyle = '#E2B95B';
  ctx.fillRect(W / 2 - 150, H - 40, 300, 2);
  put(ctx, '· · ·', W / 2, H - 24, '12px ' + sans, { fill: '#E2B95B', gap: 7, align: 'center', soft: true });
};

const playbill: Draw = (ctx, headline) => {
  const font = (px: number) => px + 'px "Abril Fatface", serif';
  const size = fit(ctx, [headline], font, 46, 300, .08);
  const wide = Math.max(measure(ctx, headline, font(size), size * .08), 150) + 42, tall = size + 62;
  const { y, middle } = label(ctx, 'right', wide, tall, '#F4EBD6', '#1F4A3A');
  put(ctx, 'GREETINGS FROM', middle, y + 21, font(11.5), { fill: '#1F4A3A', gap: 4.1, align: 'center' });
  put(ctx, headline, middle, y + 24 + size * .82, font(size), { fill: '#1F4A3A', gap: size * .08, align: 'center' });
  ['THE GREATEST HAPPINESS', 'OF THE GREATEST NUMBER'].forEach((line, i) =>
    put(ctx, line, middle, y + tall - 21 + i * 11, '700 8px ' + sans, { fill: '#1F4A3A', gap: 1.6, align: 'center' }));
};

const modern: Draw = (ctx, headline) => {
  const font = (px: number) => px + 'px "Archivo Black", sans-serif';
  const words = headline.toLowerCase().split(' ');
  const lines = words.length > 2 ? [words.slice(0, 2).join(' '), words.slice(2).join(' ') + '.'] : [words.join(' ') + '.'];
  const size = fit(ctx, lines, font, 27, 300);
  const wide = Math.max(...lines.map(line => measure(ctx, line, font(size)))) + 32 - size * .03, tall = lines.length * size + 28, top = H - 24 - tall;
  ctx.fillStyle = '#111111';
  ctx.fillRect(0, top, wide + 7, tall);
  ctx.fillStyle = '#FF5A1F';
  ctx.fillRect(0, top, 7, tall);
  put(ctx, 'greetings from', 25, top + 17, '600 9.5px ' + sans, { fill: '#FF5A1F' });
  lines.forEach((line, i) => put(ctx, line, 25, top + 20 + (i + .82) * size, font(size), { fill: '#FFFFFF', gap: -size * .03 }));
};

const copperplate: Draw = (ctx, headline) => {
  const font = (px: number) => px + 'px "Pinyon Script", cursive';
  const text = title(headline), size = fit(ctx, [text], font, 72, 520);
  put(ctx, text, W / 2, H - 42, font(size), {
    fill: '#FFD77A', align: 'center', shades: [[0, 1, '#7A3B10']], glows: [['rgba(20,8,0,.7)', 14], ['rgba(255,130,30,.75)', 18]],
  });
  put(ctx, 'Greetings from', W / 2, H - 46 - size * .86, '16px "IM Fell English SC", serif', {
    fill: '#FFE7B0', gap: 4.8, align: 'center', glows: [['rgba(20,8,0,.8)', 6], ['rgba(255,140,40,.8)', 10]],
  });
};

const railway: Draw = (ctx, headline) => {
  const font = (weight: number) => (px: number) => weight + ' ' + px + 'px Oswald, sans-serif';
  const size = fit(ctx, [headline], font(700), 58, 520, .1);
  put(ctx, headline, W / 2, H - 52, font(700)(size), { fill: '#FBF2DC', gap: size * .1, align: 'center', shades: [[6, 6, 'rgba(10,10,30,.4)'], [3, 3, '#1B2B55']] });
  put(ctx, 'GREETINGS FROM', W / 2, H - 58 - size * .86, font(500)(14), { fill: '#FBF2DC', gap: 6.2, align: 'center', soft: true });
  const tag = 'ON LIBERTY · BY THE THAMES', wide = measure(ctx, tag, font(500)(11), 3.3) + 24;
  ctx.fillStyle = '#8E2F3C';
  ctx.fillRect(W / 2 - wide / 2, H - 42, wide, 20);
  put(ctx, tag, W / 2, H - 28, font(500)(11), { fill: '#FBF2DC', gap: 3.3, align: 'center' });
};

const waymark: Draw = (ctx, headline) => turned(ctx, 24, H - 24, -2, () => {
  const font = (weight: number) => (px: number) => weight + ' ' + px + 'px Oswald, sans-serif';
  const size = fit(ctx, [headline], font(700), 36, 400, .06);
  const wide = measure(ctx, headline, font(700)(size), size * .06) + 33, tall = size * 1.1 + 19, top = H - 46 - tall;
  ctx.save();
  ctx.shadowColor = 'rgba(20,14,6,.55)';
  ctx.shadowOffsetX = 3 * scale;
  ctx.shadowOffsetY = 4 * scale;
  ctx.fillStyle = '#F4E9C9';
  ctx.beginPath();
  ctx.moveTo(24, top);
  ctx.lineTo(24 + wide, top);
  ctx.lineTo(24 + wide + 30, top + tall / 2);
  ctx.lineTo(24 + wide, top + tall);
  ctx.lineTo(24, top + tall);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#2F5D3A';
  ctx.fillRect(27, top + 3, wide - 3, tall - 6);
  put(ctx, headline, 40, top + tall / 2 + size * .37, font(700)(size), { fill: '#F4E9C9', gap: size * .06 });
  put(ctx, 'GREETINGS FROM', 28, top - 8, font(500)(13), { fill: '#FFF8E4', gap: 4.4, soft: true });
  put(ctx, 'HUT 1.2 KM · CLEARING AHEAD', 28, H - 26, font(500)(11), { fill: '#FFF8E4', gap: 2.9, soft: true });
});

const titlePage: Draw = (ctx, headline) => {
  const font = (px: number) => px + 'px "IM Fell English SC", serif', italic = (px: number) => 'italic ' + px + 'px "IM Fell English", serif';
  const words = title(headline).split(' ');
  const lines = words.length > 1 ? [words[0], words.slice(1).join(' ')] : words;
  const size = fit(ctx, lines, font, 32, 320, .04);
  const wide = Math.max(...lines.map(line => measure(ctx, line, font(size), size * .04))) + 40, tall = lines.length * size * 1.1 + 58;
  const { y, middle } = label(ctx, 'left', wide, tall, '#EFE2C2', '#3A2C1A');
  put(ctx, 'Greetings from', middle, y + 25, italic(16), { fill: '#2A1F12', align: 'center' });
  lines.forEach((line, i) => put(ctx, line, middle, y + 28 + (i + .84) * size * 1.1, font(size), { fill: '#2A1F12', gap: size * .04, align: 'center' }));
  put(ctx, 'anno 1651', middle, y + tall - 13, italic(12), { fill: '#2A1F12', align: 'center' });
};

// A Florentine printer's red and gold capitals with a calligraphic greeting.
const florentine: Draw = (ctx, headline) => turned(ctx, 24, H - 26, -4, () => {
  const font = (px: number) => '700 ' + px + 'px Cinzel, serif';
  const size = fit(ctx, [headline], font, 38, 193, .045);
  put(ctx, 'Greetings from', 26, H - 31 - size * .92, '27px "Pinyon Script", cursive',
    { fill: '#FFF2C2', shades: [[1, 1, '#631D1D']], soft: true });
  put(ctx, headline, 22, H - 24, font(size), {
    gap: size * .045, fill: '#8C1E27', stroke: ['#FFE7A6', 1.1],
    shades: [[2, 3, '#582012']], soft: true,
  });
});

// Collegiate lettering on a crimson felt pennant.
const varsity: Draw = (ctx, headline) => turned(ctx, 28, H - 35, -3, () => {
  const font = (px: number) => px + 'px "Alfa Slab One", serif';
  const lines = halves(headline, 2);
  const size = fit(ctx, lines, font, 27, 154, .04);
  const end = 206;
  ctx.save();
  ctx.fillStyle = '#8A1C32';
  ctx.strokeStyle = '#FFF2D3';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(17, H - 107);
  ctx.lineTo(end + 18, H - 107);
  ctx.lineTo(end, H - 64);
  ctx.lineTo(end + 18, H - 21);
  ctx.lineTo(17, H - 21);
  ctx.closePath();
  ctx.shadowColor = 'rgba(29,10,4,.55)';
  ctx.shadowBlur = 8 * scale;
  ctx.shadowOffsetY = 4 * scale;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.stroke();
  ctx.restore();
  put(ctx, 'GREETINGS FROM', 110, H - 88, '500 11px Oswald, sans-serif', { align: 'center', fill: '#FFF2D3', gap: 3.3 });
  lines.forEach((line, i) => put(ctx, line, 110, H - 61 + i * 28, font(size), {
    align: 'center', fill: '#FFF2D3', gap: size * .04, shades: [[2, 2, '#471428']],
  }));
  for (const x of [38, 165]) ctx.fillRect(x, H - 44, 18, 2);
});

// A sheet from Rousseau's herbarium: a pressed willow sprig held down with paper tape, over the place's name.
const herbarium: Draw = (ctx, headline) => turned(ctx, 22, H - 22, -2, () => {
  const ink = '#204A36', wide = 214, tall = 126;
  // Drawn a little smaller, from its bottom corner, so it stays below the eyes in a close-up.
  ctx.translate(20, H - 20);
  ctx.scale(.83, .83);
  ctx.translate(-20, 20 - H);
  const italic = (px: number) => 'italic ' + px + 'px "IM Fell English", serif';
  const [first, ...rest] = title(headline).split(' ');
  const lines = rest.length ? [first, rest.join(' ')] : [first];
  const size = fit(ctx, lines, italic, 42, wide - 30);
  const { x, y } = label(ctx, 'left', wide, tall, '#FFF4D7', ink);
  put(ctx, 'Greetings from', x + 16, y + 25, italic(17), { fill: ink });
  lines.forEach((line, i) => put(ctx, line, x + 15, y + tall - 26 - (lines.length - 1 - i) * size * .92, italic(size), { fill: ink }));
  put(ctx, 'Back to nature, back by supper', x + 16, y + tall - 10, italic(11), { fill: '#6B5A3A' });
  // The sprig: a curved stem with leaves in pairs, shorter towards the tip.
  const stem = (t: number) => [x + 98 + 98 * t, y + 58 - 40 * t + 26 * t * t];
  ctx.save();
  ctx.strokeStyle = '#6E7A3A';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let t = 0; t <= 1.001; t += .05) ctx.lineTo(...stem(t) as [number, number]);
  ctx.stroke();
  for (let k = 0; k < 8; k++) {
    const t = .12 + k * .12, [px, py] = stem(t);
    const along = Math.atan2(-40 + 52 * t, 98), length = 25 - k * 1.6;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(along + side * .72);
      ctx.fillStyle = (k + (side > 0 ? 1 : 0)) % 2 ? '#4F7A45' : '#6C8F4A';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(length * .45, -4.6, length, 0);
      ctx.quadraticCurveTo(length * .45, 4.6, 0, 0);
      ctx.fill();
      ctx.restore();
    }
  }
  // The tape across the stem.
  const [tx, ty] = stem(.06);
  ctx.translate(tx, ty);
  ctx.rotate(.95);
  ctx.fillStyle = 'rgba(226,205,158,.95)';
  ctx.fillRect(-12, -4, 24, 8);
  ctx.strokeStyle = 'rgba(107,90,58,.45)';
  ctx.lineWidth = .6;
  ctx.strokeRect(-12, -4, 24, 8);
  ctx.restore();
});

// Gilt lettering on a Prussian blue enamel street sign, under the first stars.
// Small and close to the corner, to clear his jaw and the Brandenburg Gate.
const dusk: Draw = (ctx, headline) => {
  const gold = '#EBC489';
  const { middle, y } = label(ctx, 'right', 146, 57, '#1B324E', gold, 11);
  put(ctx, 'Greetings from', middle, y + 18.5, 'italic 13.5px "IM Fell English", serif', {
    fill: gold, align: 'center',
  });
  for (const dx of [-53, 53]) {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4, r = i % 2 ? 1.2 : 4.2;
      ctx.lineTo(middle + dx + r * Math.cos(a), y + 14.5 + r * Math.sin(a));
    }
    ctx.fillStyle = gold;
    ctx.fill();
  }
  put(ctx, headline, middle, y + 46, '700 26px Cinzel, serif', {
    gap: 3, fill: '#FFE8BD', align: 'center', shades: [[0, 1.2, '#96673B']],
  });
};

/** Each philosopher's lettering and the fonts it needs. */
export const lettering: Record<string, { fonts: string[]; draw: Draw }> = {
  socrates: { fonts: ['Alfa Slab One', 'Lobster'], draw: slab },
  nietzsche: { fonts: ['Bebas Neue'], draw: poster },
  debeauvoir: { fonts: ['Poiret One', 'Parisienne'], draw: deco },
  fanon: { fonts: ['Bungee'], draw: tropic },
  goldman: { fonts: ['Anton', 'Special Elite'], draw: handbill },
  sartre: { fonts: ['Pacifico'], draw: neon },
  plato: { fonts: ['Cinzel'], draw: marble },
  bentham: { fonts: ['Abril Fatface'], draw: playbill },
  foucault: { fonts: ['Archivo Black'], draw: modern },
  descartes: { fonts: ['Pinyon Script', 'IM Fell English SC'], draw: copperplate },
  mill: { fonts: ['Oswald'], draw: railway },
  heidegger: { fonts: ['Oswald'], draw: waymark },
  hobbes: { fonts: ['IM Fell English SC', 'IM Fell English'], draw: titlePage },
  machiavelli: { fonts: ['Pinyon Script', 'Cinzel'], draw: florentine },
  rawls: { fonts: ['Alfa Slab One', 'Oswald'], draw: varsity },
  rousseau: { fonts: ['IM Fell English'], draw: herbarium },
  hegel: { fonts: ['IM Fell English', 'Cinzel'], draw: dusk },
};

/** Draw a philosopher's lettering over a picture `wide` pixels across, starting at (x, y). */
export function letter(ctx: CanvasRenderingContext2D, id: string, x: number, y: number, wide: number,
                       headline: string, place: string, short: string, companion?: 'left' | 'right') {
  scale = wide / W;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  (lettering[id] ?? lettering.socrates).draw(ctx, headline, place, short, companion);
  ctx.restore();
}
