export type ReaderFont = 'newYork' | 'charter' | 'iowan' | 'georgia' | 'system' | 'windsor';
export type ReaderLineSpacing = 'tight' | 'normal' | 'loose';
export type ReaderMargins = 'narrow' | 'normal' | 'wide';
export type ReaderLayout = 'scroll' | 'pages';
export type ReaderThemeId = 'paper' | 'light' | 'sepia' | 'dark';

export interface ReaderSettings {
  font: ReaderFont;
  sizeIndex: number;
  lineSpacing: ReaderLineSpacing;
  margins: ReaderMargins;
  justified: boolean;
  hyphenation: boolean;
  layout: ReaderLayout;
  showsPageNumbers: boolean;
  theme: ReaderThemeId;
}

export interface ReaderTheme {
  id: ReaderThemeId;
  name: string;
  background: string;
  pageBackground: string;
  text: string;
  mutedText: string;
  accent: string;
  border: string;
  chromeBackground: string;
  shadow: string;
  highlight: string;
}

export const READER_THEMES: Record<ReaderThemeId, ReaderTheme> = {
  paper: {
    id: 'paper',
    name: 'Paper',
    background: '#F3EFE6',
    pageBackground: '#FAF7F0',
    text: '#1F1D1A',
    mutedText: 'rgba(31, 29, 26, 0.58)',
    accent: '#235789',
    border: 'rgba(31, 29, 26, 0.12)',
    chromeBackground: 'rgba(250, 247, 240, 0.92)',
    shadow: 'rgba(31, 29, 26, 0.09)',
    highlight: 'rgba(35, 87, 137, 0.22)',
  },
  light: {
    id: 'light',
    name: 'Light',
    background: '#F4F4F5',
    pageBackground: '#FFFFFF',
    text: '#18181B',
    mutedText: 'rgba(24, 24, 27, 0.56)',
    accent: '#235789',
    border: 'rgba(24, 24, 27, 0.1)',
    chromeBackground: 'rgba(255, 255, 255, 0.92)',
    shadow: 'rgba(0, 0, 0, 0.08)',
    highlight: 'rgba(35, 87, 137, 0.2)',
  },
  sepia: {
    id: 'sepia',
    name: 'Sepia',
    background: '#EAE0C8',
    pageBackground: '#F4ECD8',
    text: '#3A2E21',
    mutedText: 'rgba(58, 46, 33, 0.6)',
    accent: '#8C4A1C',
    border: 'rgba(58, 46, 33, 0.14)',
    chromeBackground: 'rgba(244, 236, 216, 0.93)',
    shadow: 'rgba(58, 46, 33, 0.12)',
    highlight: 'rgba(140, 74, 28, 0.22)',
  },
  dark: {
    id: 'dark',
    name: 'Dark',
    background: '#111113',
    pageBackground: '#18181B',
    text: '#E6E3DC',
    mutedText: 'rgba(230, 227, 220, 0.55)',
    accent: '#78A9DF',
    border: 'rgba(230, 227, 220, 0.12)',
    chromeBackground: 'rgba(24, 24, 27, 0.92)',
    shadow: 'rgba(0, 0, 0, 0.45)',
    highlight: 'rgba(120, 169, 223, 0.26)',
  },
};

export const READER_FONT_OPTIONS: { id: ReaderFont; displayName: string; cssFamily: string }[] = [
  {
    id: 'newYork',
    displayName: 'New York',
    cssFamily: 'ui-serif, "New York", "Iowan Old Style", Georgia, serif',
  },
  {
    id: 'charter',
    displayName: 'Charter',
    cssFamily: 'Charter, "Bitstream Charter", Georgia, serif',
  },
  {
    id: 'iowan',
    displayName: 'Iowan',
    cssFamily: '"Iowan Old Style", Palatino, "Book Antiqua", Georgia, serif',
  },
  {
    id: 'georgia',
    displayName: 'Georgia',
    cssFamily: 'Georgia, Cambria, "Times New Roman", serif',
  },
  {
    id: 'system',
    displayName: 'San Francisco',
    cssFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", system-ui, sans-serif',
  },
  {
    id: 'windsor',
    displayName: 'Display Serif',
    cssFamily: '"Baskerville", "Hoefler Text", "Palatino Linotype", Georgia, serif',
  },
];

export const READER_SIZES = [14, 16, 18, 20, 22, 25, 28] as const;

export const LINE_SPACING_MULTIPLIERS: Record<ReaderLineSpacing, number> = {
  tight: 1.05,
  normal: 1.15,
  loose: 1.3,
};

export function getFontCssFamily(font: ReaderFont): string {
  return READER_FONT_OPTIONS.find((f) => f.id === font)?.cssFamily ?? READER_FONT_OPTIONS[0].cssFamily;
}

export function getDisplayFontCssFamily(): string {
  return 'ui-serif, "New York", "Baskerville", "Iowan Old Style", Georgia, serif';
}

export function getPointSize(settings: ReaderSettings): number {
  const idx = Math.min(Math.max(settings.sizeIndex, 0), READER_SIZES.length - 1);
  return READER_SIZES[idx];
}

export function doesHyphenate(settings: ReaderSettings): boolean {
  return settings.hyphenation || settings.justified;
}

/**
 * Exact port of `ReaderSettings.horizontalInsets(forWidth:safeArea:)`:
 * widens margins symmetrically so a line never runs much past ~66 characters (`pointSize * 33`).
 */
export function computeHorizontalPadding(settings: ReaderSettings, width: number): number {
  const margin = settings.margins === 'narrow' ? 16 : settings.margins === 'wide' ? 48 : 28;
  const measure = getPointSize(settings) * 33;
  const extra = Math.max(Math.round((width - margin * 2 - measure) / 2), 0);
  return margin + extra;
}

const STORAGE_KEY = 'philosophers_reader_settings_v1';

export function defaultReaderSettings(): ReaderSettings {
  const isWide = typeof window !== 'undefined' ? window.innerWidth >= 768 : true;
  return {
    font: 'newYork',
    sizeIndex: 2,
    lineSpacing: 'normal',
    margins: 'normal',
    justified: isWide,
    hyphenation: true,
    layout: 'pages',
    showsPageNumbers: false,
    theme: 'paper',
  };
}

export function loadReaderSettings(): ReaderSettings {
  const defaults = defaultReaderSettings();
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<ReaderSettings>;
    return {
      ...defaults,
      ...parsed,
      sizeIndex:
        typeof parsed.sizeIndex === 'number'
          ? Math.min(Math.max(parsed.sizeIndex, 0), READER_SIZES.length - 1)
          : defaults.sizeIndex,
    };
  } catch {
    return defaults;
  }
}

export function saveReaderSettings(settings: ReaderSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore quota/privacy-mode storage errors
  }
}
