import { findGutenbergTextForSection } from '../audiobook/gutenbergText';
import {
  NarrationAligner,
  TimedWord,
  boilerplateMask,
  bookWordAtTime,
  timeAtBookWord,
} from './narrationAligner';
import { buildReaderDocumentFromPlainText } from './readerDocument';

function makeTimed(text: string, startTime = 0, step = 0.4): TimedWord[] {
  return text
    .split(/\s+/)
    .filter(Boolean)
    .map((tok, idx) => {
      const t = startTime + idx * step;
      return { text: tok, start: t, end: t + step * 0.9 };
    });
}

function makeBook(): { text: string; chapterStarts: number[] } {
  const vocab = [
    'virtue', 'reason', 'nature', 'soul', 'justice', 'courage', 'wisdom', 'temperance',
    'harmony', 'cosmos', 'truth', 'knowledge', 'opinion', 'dialectic', 'form', 'essence',
    'matter', 'motion', 'cause', 'purpose', 'city', 'citizen', 'guardian', 'philosopher',
    'king', 'law', 'custom', 'pleasure', 'pain', 'desire', 'spirit', 'appetite',
    'memory', 'perception', 'thought', 'judgment', 'action', 'habit', 'character', 'friend',
    'beauty', 'goodness', 'being', 'becoming', 'shadow', 'light', 'cave', 'sun',
  ];
  const tokens: string[] = [];
  const starts: number[] = [];
  let seed = 0x1234567;
  const nextInt = (upper: number) => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed % upper;
  };

  for (let chapter = 0; chapter < 8; chapter++) {
    starts.push(tokens.length);
    for (let i = 0; i < 400; i++) {
      if (chapter === 4 && i === 100) {
        tokens.push('this', 'is', 'a', 'rare', 'matter');
      } else if (chapter === 5 && i === 120) {
        tokens.push('all', 'things', 'are', 'in', 'the', 'public', 'domain', 'now');
      } else if (chapter === 6 && i === 150) {
        tokens.push('for', 'more', 'information', 'or', 'to', 'volunteer', 'please', 'visit', 'our', 'academy');
      } else if (chapter === 5 && i === 280) {
        tokens.push('end', 'of', 'section', 'one', 'meditations', 'marcus', 'aurelius');
      } else {
        tokens.push(`${vocab[nextInt(vocab.length)]}${chapter}_${i % 89}`);
      }
    }
  }
  return { text: tokens.join(' '), chapterStarts: starts };
}

const LIBRIVOX_INTRO =
  'This is a LibriVox recording. All LibriVox recordings are in the public domain. For more information, or to volunteer, please visit librivox.org. Recording by Jane Doe.';
const LIBRIVOX_OUTRO =
  'End of section one. This is a LibriVox recording. All LibriVox recordings are in the public domain. For more information, or to volunteer, please visit librivox.org.';

describe('NarrationAligner', () => {
  const { text, chapterStarts } = makeBook();
  const aligner = NarrationAligner.fromText(text);
  const sliceText = (start: number, end: number) => aligner.words.slice(start, end).join(' ');

  test('ignores standalone LibriVox intro and split ASR variants', () => {
    expect(aligner.align(makeTimed(LIBRIVOX_INTRO), null)).toBeNull();
    const split =
      'This is a libri vox recording all libre box recordings are in the public domain for more information or to volunteer please visit libri box dot org';
    expect(aligner.align(makeTimed(split), null)).toBeNull();
    const mask = boilerplateMask(split.toLowerCase().split(/\s+/));
    expect(mask.filter(Boolean).length).toBeGreaterThan(15);
  });

  test('bounds chapter with LibriVox intro + outro without jumping ahead', () => {
    const ch0 = sliceText(chapterStarts[0], chapterStarts[1]);
    const transcript = makeTimed(`${LIBRIVOX_INTRO} ${ch0} ${LIBRIVOX_OUTRO}`);
    const alignment = aligner.align(transcript, null);
    expect(alignment).not.toBeNull();
    expect(alignment!.matchRate).toBeGreaterThan(0.75);
    expect(alignment!.firstBookWord).toBeLessThanOrEqual(chapterStarts[0] + 5);
    expect(alignment!.lastBookWord).toBeLessThanOrEqual(chapterStarts[1]);
    expect(alignment!.lastBookWord).toBeGreaterThanOrEqual(chapterStarts[1] - 5);

    const outroWord = bookWordAtTime(alignment!, transcript[transcript.length - 1].start);
    expect(outroWord).not.toBeNull();
    expect(outroWord!).toBeLessThanOrEqual(chapterStarts[1]);
  });

  test('prunes unmasked garbled outro stray 7-word jump', () => {
    const ch0 = sliceText(chapterStarts[0], chapterStarts[1]);
    const garbled = 'End of section one meditations marcus aurelius thank you for listening today.';
    const alignment = aligner.align(makeTimed(`${ch0} ${garbled}`), null);
    expect(alignment).not.toBeNull();
    expect(alignment!.lastBookWord).toBeLessThanOrEqual(chapterStarts[1]);
  });

  test('handles mid-section LibriVox disclaimer while streaming and after resume', () => {
    const part1 = sliceText(chapterStarts[1], chapterStarts[1] + 180);
    const part2 = sliceText(chapterStarts[1] + 180, chapterStarts[1] + 380);

    const stream = aligner.align(
      makeTimed(`${part1} ${LIBRIVOX_INTRO} end of section one meditations marcus aurelius`),
      chapterStarts[1]
    );
    expect(stream).not.toBeNull();
    expect(stream!.lastBookWord).toBeLessThanOrEqual(chapterStarts[1] + 185);

    const full = aligner.align(makeTimed(`${part1} ${LIBRIVOX_INTRO} ${part2}`), chapterStarts[1]);
    expect(full).not.toBeNull();
    expect(full!.matchRate).toBeGreaterThan(0.75);
    expect(full!.lastBookWord).toBeGreaterThanOrEqual(chapterStarts[1] + 370);
    const midWord = bookWordAtTime(full!, (180 + 14) * 0.4);
    expect(midWord).toBeGreaterThanOrEqual(chapterStarts[1] + 175);
    expect(midWord).toBeLessThanOrEqual(chapterStarts[1] + 185);
  });

  test('aligns chapters after long >250-word intros and overrides poisoned hints', () => {
    const longIntro = Array.from({ length: 260 }, (_, i) => `prefaceword${i}`).join(' ');
    const ch2 = sliceText(chapterStarts[2], chapterStarts[3]);
    const a = aligner.align(makeTimed(`${longIntro} ${LIBRIVOX_INTRO} ${ch2}`), chapterStarts[6]);
    expect(a).not.toBeNull();
    expect(a!.firstBookWord).toBeGreaterThanOrEqual(chapterStarts[2]);
    expect(a!.firstBookWord).toBeLessThanOrEqual(chapterStarts[2] + 5);
  });

  test('maps ReaderDocument char ranges and supports reverse Play from Here lookup', () => {
    const doc = buildReaderDocumentFromPlainText(
      'Book One\n\nI went down yesterday to the Piraeus with Glaucon the son of Ariston to offer up my prayers to the goddess.',
      false
    );
    const docAligner = NarrationAligner.fromReaderDocument(doc);
    const spoken = makeTimed(
      'I went down yesterday to the Piraeus with Glaucon the son of Ariston to offer up my prayers to the goddess',
      10,
      0.5
    );
    const alignment = docAligner.align(spoken, null);
    expect(alignment).not.toBeNull();
    const glauconIdx = docAligner.words.indexOf('glaucon');
    expect(glauconIdx).toBeGreaterThan(0);
    const range = docAligner.ranges[glauconIdx];
    const resolvedWord = docAligner.bookWordContainingCharacter(range.location + 2);
    expect(resolvedWord).toBe(glauconIdx);
    const t = timeAtBookWord(alignment!, resolvedWord!);
    expect(t).not.toBeNull();
    expect(t!).toBeGreaterThan(13);
    expect(t!).toBeLessThan(15);
  });
});

describe('findGutenbergTextForSection', () => {
  test('maps multi-text audiobooks matching iOS firstSection logic', () => {
    const texts = [
      { gutenbergID: 100, firstSection: 1 },
      { gutenbergID: 200, firstSection: 5 },
    ];
    expect(findGutenbergTextForSection(texts, 0, 10)).toEqual({
      gutenbergID: 100,
      firstSection: 1,
      sectionStart: 0,
      sectionEnd: 4,
    });
    expect(findGutenbergTextForSection(texts, 3, 10)).toEqual({
      gutenbergID: 100,
      firstSection: 1,
      sectionStart: 0,
      sectionEnd: 4,
    });
    expect(findGutenbergTextForSection(texts, 4, 10)).toEqual({
      gutenbergID: 200,
      firstSection: 5,
      sectionStart: 4,
      sectionEnd: 10,
    });
    expect(findGutenbergTextForSection([], 0, 10)).toBeNull();
  });
});
