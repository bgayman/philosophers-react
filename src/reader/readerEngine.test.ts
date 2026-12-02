import { computeBreakTiePenalties } from './breakTies';
import { findHyphenationPoints } from './hyphenator';
import { layoutDocumentForScroll, paginateDocumentAsync } from './pageLayoutEngine';
import { breakParagraphLines, TextMeasurer } from './paragraphBreaker';
import {
  buildReaderDocumentFromHTML,
  buildReaderDocumentFromPlainText,
  ReaderInline,
} from './readerDocument';
import { computeHorizontalPadding, defaultReaderSettings } from './readerSettings';

class MonospaceMeasurer implements TextMeasurer {
  constructor(private readonly charWidth = 8) {}
  width(start: number, end: number): number {
    return Math.max(0, end - start) * this.charWidth;
  }
  hyphenWidth(): number {
    return this.charWidth;
  }
}

describe('ReaderDocument', () => {
  test('parses Gutenberg HTML, strips boilerplate, and hides [Pg N] while preserving anchors', () => {
    const html = `
      <html><body>
        <div id="pg-header"><p>The Project Gutenberg eBook of Meditations</p></div>
        <div class="chapter">
          <span class="pagenum" id="Page_1">[Pg 1]</span>
          <h1>BOOK I</h1>
          <p>From my grandfather <em>Verus</em> I learned good morals and the government of my temper. [Pg 2] From the reputation of my father, modesty and a manly character.</p>
          <blockquote><p>Waste no more time arguing about what a good man should be.</p></blockquote>
        </div>
        <div id="pg-footer"><p>End of the Project Gutenberg eBook</p></div>
      </body></html>
    `;

    const hidden = buildReaderDocumentFromHTML(html, false);
    expect(hidden.hasPageNumbers).toBe(true);
    expect(hidden.blocks.length).toBe(3);
    expect(hidden.blocks[0].kind).toEqual({ type: 'heading', level: 1 });
    expect(hidden.blocks[0].startsChapter).toBe(true);
    expect(hidden.blocks[0].text).toBe('BOOK I');
    expect(hidden.anchorToChar['Page_1']).toBe(hidden.blocks[0].charStart);
    expect(hidden.blocks[1].text).not.toContain('[Pg 2]');
    expect(hidden.blocks[1].runs.some((r) => (r.inline & ReaderInline.ITALIC) !== 0 && r.text === 'Verus')).toBe(true);
    expect(hidden.blocks[2].kind).toEqual({ type: 'blockQuote' });
    expect(hidden.chapters).toHaveLength(1);
    expect(hidden.chapters[0].title).toBe('BOOK I');

    const shown = buildReaderDocumentFromHTML(html, true);
    expect(shown.blocks.some((b) => b.text.includes('[Pg 1]'))).toBe(true);
    expect(shown.blocks.some((b) => b.text.includes('[Pg 2]'))).toBe(true);
  });

  test('parses plain text headings, italics, and paragraphs', () => {
    const text = [
      'CHAPTER I',
      'The unexamined life is _not_ worth living.',
      'Second paragraph here.',
    ].join('\n\n');

    const doc = buildReaderDocumentFromPlainText(text, false);
    expect(doc.blocks).toHaveLength(3);
    expect(doc.blocks[0].kind).toEqual({ type: 'heading', level: 2 });
    expect(doc.blocks[0].startsChapter).toBe(true);
    expect(doc.blocks[1].runs.some((r) => (r.inline & ReaderInline.ITALIC) !== 0 && r.text === 'not')).toBe(true);
  });
});

describe('BreakTies & Hyphenator', () => {
  test('penalizes awkward breaks after honorifics, numbered words, initials, and units', () => {
    const sample = 'Dr. Smith read Book IV and Mr. J. Locke walked 10 stadia.';
    const penalties = computeBreakTiePenalties(sample);
    expect(penalties.get(sample.indexOf('Dr. ') + 3)).toBeGreaterThanOrEqual(1000);
    expect(penalties.get(sample.indexOf('Book ') + 4)).toBeGreaterThanOrEqual(1000);
    expect(penalties.get(sample.indexOf('J. ') + 2)).toBeGreaterThanOrEqual(1000);
    expect(penalties.get(sample.indexOf('10 ') + 2)).toBeGreaterThanOrEqual(1000);
  });

  test('finds valid interior hyphenation points on long English words', () => {
    const points = findHyphenationPoints('philosophical');
    expect(points.length).toBeGreaterThan(0);
    for (const p of points) {
      expect(p).toBeGreaterThanOrEqual(3);
      expect('philosophical'.length - p).toBeGreaterThanOrEqual(3);
    }
    expect(findHyphenationPoints('short')).toEqual([]);
  });
});

describe('Knuth–Plass ParagraphBreaker', () => {
  test('produces balanced justified lines and keeps final line left-aligned', () => {
    const para =
      'Philosophy begins in wonder and continues through careful contemplation of the principles that govern human thought and action.';
    const measurer = new MonospaceMeasurer(8);
    const lines = breakParagraphLines(para, measurer, {
      justified: true,
      hyphenates: true,
      firstLineWidth: 260,
      lineWidth: 260,
      spacePenalties: computeBreakTiePenalties(para),
    });

    expect(lines.length).toBeGreaterThanOrEqual(3);
    for (let i = 0; i < lines.length - 1; i++) {
      expect(lines[i].isJustified).toBe(true);
    }
    expect(lines[lines.length - 1].isJustified).toBe(false);
    // Reconstructing lines covers the full text cleanly
    const reconstructed = lines.map((l) => para.slice(l.start, l.end)).join(' ');
    expect(reconstructed.replace(/\s+/g, '')).toBe(para.replace(/\s+/g, ''));
  });
});

describe('PageLayoutEngine', () => {
  test('respects 66-character measure cap in computeHorizontalPadding', () => {
    const settings = { ...defaultReaderSettings(), sizeIndex: 2 }; // 18pt -> measure 594
    const widePad = computeHorizontalPadding(settings, 1000);
    expect(1000 - widePad * 2).toBeLessThanOrEqual(596);
  });

  test('starts chapters on fresh pages and produces complete contiguous char coverage', async () => {
    const html = `
      <div class="chapter">
        <h1>Chapter One</h1>
        <p>${'Knowledge is justified true belief according to classical epistemology. '.repeat(8)}</p>
      </div>
      <div class="chapter">
        <h1>Chapter Two</h1>
        <p>${'Virtue lies in the golden mean between excess and deficiency. '.repeat(8)}</p>
      </div>
    `;
    const doc = buildReaderDocumentFromHTML(html, false);
    const settings = defaultReaderSettings();
    const progressCalls: number[] = [];

    const pages = await paginateDocumentAsync(
      doc,
      { width: 420, height: 500 },
      settings,
      () => false,
      (partial, done) => {
        if (done) progressCalls.push(partial.length);
      }
    );

    expect(pages.length).toBeGreaterThanOrEqual(2);
    expect(progressCalls).toEqual([pages.length]);
    expect(pages[0].chapterTitle).toBe('Chapter One');
    expect(pages[pages.length - 1].chapterTitle).toBe('Chapter Two');
    expect(pages[0].charStart).toBe(0);
    expect(pages[pages.length - 1].charEnd).toBe(doc.totalChars);

    const scroll = layoutDocumentForScroll(doc, 420, settings);
    expect(scroll.lines.length).toBeGreaterThan(4);
    expect(scroll.totalHeight).toBeGreaterThan(0);
  });
});
