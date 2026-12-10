export type ReaderFont = 'newYork' | 'charter' | 'iowan' | 'georgia' | 'system' | 'windsor';
export type ReaderLineSpacing = 'tight' | 'normal' | 'loose';
export type ReaderMargins = 'narrow' | 'normal' | 'wide';
export type ReaderLayout = 'scroll' | 'pages';
/** How a page turns in the pages layout: the paper curl, or a flat slide. */
export type ReaderPageTurn = 'curl' | 'slide';
export type ConcreteReaderThemeId = 'paper' | 'light' | 'sepia' | 'dark';
export type ReaderThemeId = 'auto' | ConcreteReaderThemeId;

export interface ReaderSettings {
  font: ReaderFont;
  sizeIndex: number;
  lineSpacing: ReaderLineSpacing;
  margins: ReaderMargins;
  justified: boolean;
  hyphenation: boolean;
  layout: ReaderLayout;
  pageTurn: ReaderPageTurn;
  showsPageNumbers: boolean;
  theme: ReaderThemeId;
  /** True once the user explicitly selected a theme swatch (distinguishes legacy default 'light' from an explicit choice). */
  themeChosen?: boolean;
}

export interface ReaderTheme {
  id: ConcreteReaderThemeId;
  name: string;
  background: string;
  pageBackground: string;
  text: string;
  mutedText: string;
  accent: string;
  highlightSolid: string;
  border: string;
  chromeBackground: string;
  shadow: string;
  highlight: string;
}

/**
 * Matches the iOS Philosophers reader color palette (`UIColor+Application.swift` & `Colors.xcassets`):
 * - Light (iOS default): `#FFFFFF` page, `#F0F1F3` canvas (`rootBackgroundColor`), `#5A6A80` ink (`unselectedColor`),
 *   `#4658AA` links (`linkColor`), `#A4B2EE` highlights (`highlightColor`).
 * - Paper & Sepia: iOS warm tan family (`#F7EAD4` / `#F5E9DA` / `#F8F1E2`) paired with slate ink & periwinkle links.
 * - Dark (iOS dark mode): deep slate-black canvas, `#F0F1F3` ink (`unselectedColor`), `#A4B2EE` links & highlights.
 */
export const READER_THEMES: Record<ConcreteReaderThemeId, ReaderTheme> = {
  light: {
    id: 'light',
    name: 'Light',
    background: '#F0F1F3',
    pageBackground: '#FFFFFF',
    text: '#5A6A80',
    mutedText: 'rgba(90, 106, 128, 0.58)',
    accent: '#4658AA',
    highlightSolid: '#A4B2EE',
    border: 'rgba(90, 106, 128, 0.14)',
    chromeBackground: 'rgba(248, 249, 251, 0.92)',
    shadow: 'rgba(74, 81, 103, 0.10)',
    highlight: 'rgba(164, 178, 238, 0.25)',
  },
  paper: {
    id: 'paper',
    name: 'Tan',
    background: '#F5E9DA',
    pageBackground: '#FBF6EE',
    text: '#4B4F5A',
    mutedText: 'rgba(75, 79, 90, 0.58)',
    accent: '#4658AA',
    highlightSolid: '#A4B2EE',
    border: 'rgba(75, 79, 90, 0.13)',
    chromeBackground: 'rgba(247, 234, 212, 0.92)',
    shadow: 'rgba(75, 79, 90, 0.10)',
    highlight: 'rgba(164, 178, 238, 0.28)',
  },
  sepia: {
    id: 'sepia',
    name: 'Sepia',
    background: '#EADCC6',
    pageBackground: '#F7EAD4',
    text: '#4B4F5A',
    mutedText: 'rgba(75, 79, 90, 0.62)',
    accent: '#475D80',
    highlightSolid: '#A4B2EE',
    border: 'rgba(75, 79, 90, 0.15)',
    chromeBackground: 'rgba(245, 233, 218, 0.94)',
    shadow: 'rgba(75, 79, 90, 0.12)',
    highlight: 'rgba(164, 178, 238, 0.30)',
  },
  dark: {
    id: 'dark',
    name: 'Dark',
    background: '#161A24',
    pageBackground: '#0E1117',
    text: '#F0F1F3',
    mutedText: 'rgba(240, 241, 243, 0.55)',
    accent: '#A4B2EE',
    highlightSolid: '#A4B2EE',
    border: 'rgba(240, 241, 243, 0.12)',
    chromeBackground: 'rgba(22, 26, 36, 0.92)',
    shadow: 'rgba(0, 0, 0, 0.45)',
    highlight: 'rgba(164, 178, 238, 0.25)',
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

const STORAGE_KEY = 'philosophers_reader_settings_v2';

export function getSystemPrefersDark(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  );
}

export function resolveReaderTheme(themeId: ReaderThemeId, prefersDark?: boolean): ReaderTheme {
  if (themeId === 'auto') {
    const isDark = prefersDark ?? getSystemPrefersDark();
    return isDark ? READER_THEMES.dark : READER_THEMES.light;
  }
  return READER_THEMES[themeId] ?? READER_THEMES.light;
}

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
    pageTurn: 'curl',
    showsPageNumbers: false,
    theme: 'auto',
  };
}

function normalizeReaderSettings(parsed: Partial<ReaderSettings>, defaults: ReaderSettings): ReaderSettings {
  // Legacy settings persisted `theme: 'light'` before Dark Mode / 'auto' existed;
  // unless the user explicitly clicked the Light swatch, follow system appearance.
  let theme: ReaderThemeId = parsed.theme ?? defaults.theme;
  if (theme === 'light' && !parsed.themeChosen) {
    theme = 'auto';
  }
  return {
    ...defaults,
    ...parsed,
    theme,
    sizeIndex:
      typeof parsed.sizeIndex === 'number'
        ? Math.min(Math.max(parsed.sizeIndex, 0), READER_SIZES.length - 1)
        : defaults.sizeIndex,
  };
}

export function loadReaderSettings(): ReaderSettings {
  const defaults = defaultReaderSettings();
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<ReaderSettings>;
    return normalizeReaderSettings(parsed, defaults);
  } catch {
    return defaults;
  }
}

export function saveReaderSettings(settings: ReaderSettings): void {
  if (typeof window === 'undefined') return;
  try {
    const normalized = normalizeReaderSettings(settings, defaultReaderSettings());
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    // Ignore quota/privacy-mode storage errors
  }
}
