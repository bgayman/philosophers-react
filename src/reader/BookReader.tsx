import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowLeft,
  faArrowUpRightFromSquare,
  faBook,
  faChevronLeft,
  faChevronRight,
  faCopy,
  faDownload,
  faFileLines,
  faHighlighter,
  faListUl,
  faMagnifyingGlass,
  faNoteSticky,
  faRotateRight,
  faTrash,
  faVolumeHigh,
} from '@fortawesome/free-solid-svg-icons';
import colors from '../color';
import { useAccount } from '../account/AccountContext';
import { HighlightItem } from '../account/passkeyApi';
import { useAudiobookPlayer } from '../audiobook/AudiobookPlayerContext';
import { ActiveAudiobookMeta } from '../audiobook/gutenbergText';
import { CharRange } from './narrationAligner';
import { NarrationController, NarrationStatus } from './narrationController';
import ReaderNarrationBar, { READER_NARRATION_BAR_HEIGHT } from './ReaderNarrationBar';
import { rasterizePage } from './pageRasterizer';
import { SpineEdge, usePageCurl } from './usePageCurl';
import {
  TypesetPage,
  TypesetPageLine,
  layoutDocumentForScroll,
  paginateDocumentAsync,
} from './pageLayoutEngine';
import {
  ReaderDocument,
  buildReaderDocumentFromHTML,
  findPassageCharOffset,
  buildReaderDocumentFromPlainText,
} from './readerDocument';
import {
  ReaderSettings,
  computeHorizontalPadding,
  getSystemPrefersDark,
  loadReaderSettings,
  resolveReaderTheme,
  saveReaderSettings,
} from './readerSettings';
import { ReaderContentsDrawer } from './ReaderContentsDrawer';
import { ReaderCoverPageView, ReaderPageView, TypesetLineRow } from './ReaderPageView';
import { ReaderSettingsPopover } from './ReaderSettingsPopover';
import usePageTitle from '../usePageTitle';
import '../Hardback.css';

const API_BASE = 'https://philosophersapi.com';
const PROGRESS_STORAGE_KEY = 'philosophers_reader_progress_v1';

interface ReaderBookMeta {
  id: number;
  title: string;
  authors?: { name: string }[];
  coverImage?: string | null;
  epubUrl?: string | null;
  externalUrl?: string | null;
}

function toHttpsUrl(url?: string | null): string | null {
  if (!url) return null;
  return url.replace(/^http:\/\//i, 'https://');
}

interface NarrationRouteConfig {
  audiobook: ActiveAudiobookMeta;
  sectionStart: number;
  sectionEnd: number;
}

interface ReaderRouteState {
  book?: ReaderBookMeta;
  philosopherName?: string;
  jumpToCharOffset?: number;
  /** A passage to open at and mark, as the book prints it; also accepted as `?find=` in the URL. */
  findPassage?: string;
  /** A chapter to open at, as a book's page lists them: its title, and its place among them. */
  jumpToChapter?: { title: string; index: number };
  narration?: NarrationRouteConfig;
}

/**
 * Where a chapter named on a book's page starts in the book as the reader built it. The page's list comes from
 * the API and the reader's from the text, so they are matched by title, the same occurrence of it when a title
 * repeats, and by place only when the two lists are the same length.
 */
export function chapterCharOffset(
  chapters: { title: string; charOffset: number }[], titles: string[] | undefined, wanted: { title: string; index: number },
): number | null {
  const plain = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const title = plain(wanted.title);
  const listed = (titles ?? []).filter(t => plain(t) === title).length;
  const nth = (titles ?? []).slice(0, wanted.index).filter(t => plain(t) === title).length;
  const same = chapters.filter(c => plain(c.title) === title);
  // A book that has the title more often than the page lists it has it on its title page as well, ahead of the
  // chapter: the Phaedo opens with "PHAEDO". So the occurrences are counted from the last.
  const found = same[Math.max(0, Math.min(same.length - 1, nth + Math.max(0, same.length - listed)))] ??
    chapters.find(c => plain(c.title).startsWith(title) || title.startsWith(plain(c.title))) ??
    (titles && titles.length === chapters.length ? chapters[wanted.index] : undefined);
  return found ? found.charOffset : null;
}

interface PendingSelection {
  location: number;
  length: number;
  text: string;
  x: number;
  y: number;
}

function findLineHost(node: Node | null): HTMLElement | null {
  let cur: Node | null = node;
  while (cur) {
    if (cur instanceof HTMLElement && cur.dataset.charStart !== undefined) {
      return cur;
    }
    cur = cur.parentNode;
  }
  return null;
}

function offsetInsideElement(host: HTMLElement, target: Node, offset: number): number {
  try {
    const r = document.createRange();
    r.selectNodeContents(host);
    r.setEnd(target, offset);
    return r.toString().length;
  } catch {
    return 0;
  }
}

function resolveSelectionFromDOM(): PendingSelection | null {
  if (typeof window === 'undefined') return null;
  const sel = window.getSelection();
  if (!sel || sel.isCollapsed || sel.rangeCount === 0) return null;
  const text = sel.toString().replace(/\s+/g, ' ').trim();
  if (!text) return null;

  const range = sel.getRangeAt(0);
  const startHost = findLineHost(range.startContainer);
  const endHost = findLineHost(range.endContainer);
  if (!startHost || !endHost) return null;

  const startBase = parseInt(startHost.dataset.charStart ?? '', 10);
  const endBase = parseInt(endHost.dataset.charStart ?? '', 10);
  if (Number.isNaN(startBase) || Number.isNaN(endBase)) return null;

  const startOffset = startBase + offsetInsideElement(startHost, range.startContainer, range.startOffset);
  const endOffset = endBase + offsetInsideElement(endHost, range.endContainer, range.endOffset);
  const location = Math.min(startOffset, endOffset);
  const length = Math.max(1, Math.abs(endOffset - startOffset));

  const rect = range.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) return null;
  return {
    location,
    length,
    text,
    x: rect.left + rect.width / 2,
    y: rect.top,
  };
}

interface RawBookPayload {
  content: string;
  isHTML: boolean;
}

function loadSavedCharOffset(bookId: string): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return 0;
    const map = JSON.parse(raw) as Record<string, number>;
    const val = map[bookId];
    return typeof val === 'number' && val >= 0 ? val : 0;
  } catch {
    return 0;
  }
}

function saveCharOffset(bookId: string, charOffset: number): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    const map: Record<string, number> = raw ? JSON.parse(raw) : {};
    map[bookId] = Math.max(0, Math.floor(charOffset));
    window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage failures
  }
}

function findPageIndexForChar(pages: TypesetPage[], charOffset: number): number {
  if (pages.length === 0) return 0;
  let lo = 0;
  let hi = pages.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (pages[mid].charStart <= charOffset) {
      lo = mid;
    } else {
      hi = mid - 1;
    }
  }
  return lo;
}

function findFirstLineAtOrAfterY(lines: TypesetPageLine[], targetY: number): number {
  let lo = 0;
  let hi = lines.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (lines[mid].y + lines[mid].height < targetY) {
      lo = mid + 1;
    } else {
      hi = mid;
    }
  }
  return lo;
}

const BookReader: React.FC = () => {
  const { bookId, username } = useParams<{ bookId: string; username?: string }>();
  const numericBookId = bookId ? parseInt(bookId, 10) : NaN;
  const navigate = useNavigate();
  const location = useLocation();
  const routeState = (location.state as ReaderRouteState | null) ?? null;

  const {
    library,
    activeHighlights,
    saveReadingProgress,
    addHighlight,
    updateHighlightNote,
    deleteHighlight,
    recordReaderSettingsChange,
  } = useAccount();
  const player = useAudiobookPlayer();

  const [narrationDismissed, setNarrationDismissed] = useState(false);
  useEffect(() => {
    setNarrationDismissed(false);
  }, [bookId, routeState?.narration?.audiobook.id]);

  // Resolve attached audiobook narration: either passed via "View Text" route state
  // or matched automatically from the currently loaded persistent audiobook player.
  const narrationConfig = useMemo<NarrationRouteConfig | null>(() => {
    if (narrationDismissed) return null;
    if (routeState?.narration) return routeState.narration;
    const active = player.audiobook;
    if (!active || Number.isNaN(numericBookId) || active.gutenbergTexts.length === 0) return null;
    const sorted = [...active.gutenbergTexts].sort((a, b) => a.firstSection - b.firstSection);
    const idx = sorted.findIndex((t) => t.gutenbergID === numericBookId);
    if (idx < 0) return null;
    const start = Math.max(0, sorted[idx].firstSection - 1);
    const end =
      idx + 1 < sorted.length
        ? Math.max(start, sorted[idx + 1].firstSection - 1)
        : active.sections.length;
    return { audiobook: active, sectionStart: start, sectionEnd: end };
  }, [narrationDismissed, routeState?.narration, player.audiobook, numericBookId]);
  /** True once the shared player is actually loaded with this reader's audiobook. */
  const narrationIsActive = !!narrationConfig && player.audiobook?.id === narrationConfig.audiobook.id;

  const narrationControllerRef = useRef<NarrationController | null>(null);
  const [narrationStatus, setNarrationStatus] = useState<NarrationStatus>('preparing');
  const [narrationModelProgress, setNarrationModelProgress] = useState<number | null>(null);
  const [narrationFailureReason, setNarrationFailureReason] = useState<string | null>(null);
  const [spokenRange, setSpokenRange] = useState<CharRange | null>(null);
  const spokenRangeRef = useRef<CharRange | null>(null);
  const [isFollowingNarration, setIsFollowingNarration] = useState<boolean>(true);
  const isFollowingNarrationRef = useRef<boolean>(true);
  useEffect(() => {
    isFollowingNarrationRef.current = isFollowingNarration;
  }, [isFollowingNarration]);
  const [isResyncing, setIsResyncing] = useState<boolean>(false);
  const [narrationToast, setNarrationToast] = useState<string | null>(null);
  const narrationToastTimerRef = useRef<number | null>(null);
  const programmaticScrollUntilRef = useRef<number>(0);

  const showNarrationToast = useCallback((message: string) => {
    setNarrationToast(message);
    if (narrationToastTimerRef.current !== null) {
      window.clearTimeout(narrationToastTimerRef.current);
    }
    narrationToastTimerRef.current = window.setTimeout(() => {
      setNarrationToast(null);
      narrationToastTimerRef.current = null;
    }, 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (narrationToastTimerRef.current !== null) {
        window.clearTimeout(narrationToastTimerRef.current);
      }
    };
  }, []);

  const [settings, setSettings] = useState<ReaderSettings>(() => loadReaderSettings());
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() => getSystemPrefersDark());

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mql = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    setSystemPrefersDark(mql.matches);
    if (typeof mql.addEventListener === 'function') {
      mql.addEventListener('change', onChange);
      return () => mql.removeEventListener('change', onChange);
    }
    mql.addListener(onChange);
    return () => mql.removeListener(onChange);
  }, []);

  const theme = resolveReaderTheme(settings.theme, systemPrefersDark);

  const [meta, setMeta] = useState<ReaderBookMeta | null>(routeState?.book ?? null);
  const [coverLoadFailed, setCoverLoadFailed] = useState<boolean>(false);
  const [rawPayload, setRawPayload] = useState<RawBookPayload | null>(null);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [loadingSource, setLoadingSource] = useState<boolean>(true);
  const [retryCounter, setRetryCounter] = useState<number>(0);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const settingsButtonRef = useRef<HTMLButtonElement>(null);
  const [drawerTab, setDrawerTab] = useState<'contents' | 'search' | null>(null);
  const [showCoverOverlay, setShowCoverOverlay] = useState(false);
  useEffect(() => {
    setShowCoverOverlay(false);
  }, [bookId]);
  const [highlightCharOffset, setHighlightCharOffset] = useState<number | null>(
    typeof routeState?.jumpToCharOffset === 'number' ? routeState.jumpToCharOffset : null
  );

  // Floating text-selection highlight pill & active-highlight note editor
  const [pendingSelection, setPendingSelection] = useState<PendingSelection | null>(null);
  const [selectionAddingNote, setSelectionAddingNote] = useState(false);
  const [selectionNoteDraft, setSelectionNoteDraft] = useState('');
  const [activeHighlightPopover, setActiveHighlightPopover] = useState<{
    highlight: HighlightItem;
    x: number;
    y: number;
  } | null>(null);
  const [activeHighlightNoteDraft, setActiveHighlightNoteDraft] = useState('');

  const bookHighlights = useMemo(
    () =>
      Number.isNaN(numericBookId)
        ? []
        : activeHighlights.filter((h) => h.bookId === numericBookId),
    [activeHighlights, numericBookId]
  );

  // Reading position tracked as character offset so resizes, settings changes, & Pages<->Scroll preserve place
  const [currentCharOffset, setCurrentCharOffset] = useState<number>(() => {
    if (typeof routeState?.jumpToCharOffset === 'number') return routeState.jumpToCharOffset;
    if (!Number.isNaN(numericBookId) && library.readingProgress[numericBookId]) {
      return library.readingProgress[numericBookId].charOffset;
    }
    return bookId ? loadSavedCharOffset(bookId) : 0;
  });
  const currentCharOffsetRef = useRef<number>(currentCharOffset);
  useEffect(() => {
    currentCharOffsetRef.current = currentCharOffset;
  }, [currentCharOffset]);

  // Reset char offset when navigating to a different book
  useEffect(() => {
    if (!bookId) return;
    const saved =
      typeof routeState?.jumpToCharOffset === 'number'
        ? routeState.jumpToCharOffset
        : !Number.isNaN(numericBookId) && library.readingProgress[numericBookId]
        ? library.readingProgress[numericBookId].charOffset
        : loadSavedCharOffset(bookId);
    setCurrentCharOffset(saved);
    currentCharOffsetRef.current = saved;
    setHighlightCharOffset(
      typeof routeState?.jumpToCharOffset === 'number' ? routeState.jumpToCharOffset : null
    );
    setPendingSelection(null);
    setActiveHighlightPopover(null);
    setCoverLoadFailed(false);
    if (routeState?.book && String(routeState.book.id) === bookId) {
      setMeta(routeState.book);
    } else {
      setMeta(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bookId, routeState?.book, routeState?.jumpToCharOffset]);

  // Update browser tab title while reading
  usePageTitle(meta?.title);

  const handleSettingsChange = useCallback(
    (next: ReaderSettings) => {
      setSettings(next);
      saveReaderSettings(next);
      recordReaderSettingsChange(next);
    },
    [recordReaderSettingsChange]
  );

  // Fetch raw book HTML/plain text (and fallback metadata if opened directly via URL)
  useEffect(() => {
    if (!bookId) return;
    let cancelled = false;
    const controller = new AbortController();

    setLoadingSource(true);
    setFetchError(null);
    setRawPayload(null);

    const fetchSource = async () => {
      try {
        const res = await fetch(`${API_BASE}/api/books/${encodeURIComponent(bookId)}/source`, {
          signal: controller.signal,
        });
        if (!res.ok) {
          throw new Error(
            res.status === 404
              ? 'This edition could not be found in the library.'
              : `Could not load book (HTTP ${res.status}).`
          );
        }
        const contentType = res.headers.get('content-type') || '';
        const text = await res.text();
        if (cancelled) return;
        const isHTML =
          contentType.includes('html') ||
          /<(html|body|p|div|h1|h2)\b/i.test(text.slice(0, 2000));
        setRawPayload({ content: text, isHTML });
        setLoadingSource(false);
      } catch (err: unknown) {
        if (cancelled || (err instanceof Error && err.name === 'AbortError')) return;
        setFetchError(
          err instanceof Error ? err.message : 'Unable to fetch book text right now.'
        );
        setLoadingSource(false);
      }
    };

    const fetchMetaIfNeeded = async () => {
      if (
        routeState?.book &&
        String(routeState.book.id) === bookId &&
        routeState.book.coverImage !== undefined &&
        routeState.book.epubUrl !== undefined
      ) {
        return;
      }
      try {
        const res = await fetch(`${API_BASE}/api/books/${encodeURIComponent(bookId)}`, {
          signal: controller.signal,
        });
        if (!res.ok) return;
        const json = (await res.json()) as {
          id: number;
          title: string;
          authors?: { name: string }[];
          mirrored?: boolean;
          coverURL?: string | null;
          thumbnailURL?: string | null;
          formats?: {
            image?: string | null;
            thumbnail?: string | null;
            html?: string | null;
            epubZip?: string | null;
            'application/epub+zip'?: string | null;
          };
        };
        if (!cancelled && json?.title) {
          const coverImage =
            json.coverURL ||
            json.formats?.image ||
            json.thumbnailURL ||
            json.formats?.thumbnail ||
            null;
          const epubUrl = toHttpsUrl(
            json.formats?.['application/epub+zip'] || json.formats?.epubZip || null
          );
          const externalUrl =
            json.mirrored === false && json.formats?.html ? toHttpsUrl(json.formats.html) : null;
          setMeta({
            id: json.id,
            title: json.title,
            authors: json.authors,
            coverImage,
            epubUrl,
            externalUrl,
          });
        }
      } catch {
        // Non-fatal: reader can still display without metadata
      }
    };

    fetchSource();
    fetchMetaIfNeeded();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [bookId, retryCounter, routeState?.book]);

  // Build semantic ReaderDocument whenever raw payload or printed-page-number visibility changes
  const doc = useMemo<ReaderDocument | null>(() => {
    if (!rawPayload) return null;
    return rawPayload.isHTML
      ? buildReaderDocumentFromHTML(rawPayload.content, settings.showsPageNumbers)
      : buildReaderDocumentFromPlainText(rawPayload.content, settings.showsPageNumbers);
  }, [rawPayload, settings.showsPageNumbers]);

  // Measure reading stage size with ResizeObserver
  const stageRef = useRef<HTMLDivElement>(null);
  const [stageSize, setStageSize] = useState<{ width: number; height: number }>(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1024,
    height: typeof window !== 'undefined' ? Math.max(window.innerHeight - 90, 400) : 700,
  }));

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setStageSize((prev) =>
          Math.abs(prev.width - rect.width) > 2 || Math.abs(prev.height - rect.height) > 2
            ? { width: Math.floor(rect.width), height: Math.floor(rect.height) }
            : prev
        );
      }
    };
    updateSize();
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(updateSize);
      observer.observe(el);
      return () => observer.disconnect();
    }
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  // Compute page card geometry (two-page open-book spread on wide viewports, single page otherwise)
  const pageMetrics = useMemo(() => {
    const isPhone = stageSize.width < 640;
    const isSpread = stageSize.width >= 1080 && stageSize.height >= 480;
    const headerHeight = isPhone ? 34 : 42;
    const footerHeight = isPhone ? 32 : 40;

    let pageCardWidth: number;
    let pageCardHeight: number;
    if (isSpread) {
      pageCardWidth = Math.min(Math.floor((stageSize.width - 140) / 2), 620);
      pageCardHeight = Math.min(stageSize.height - 28, 860);
    } else if (isPhone) {
      pageCardWidth = stageSize.width;
      pageCardHeight = stageSize.height;
    } else {
      pageCardWidth = Math.min(stageSize.width - 104, 720);
      pageCardHeight = Math.min(stageSize.height - 24, 880);
    }

    const horizontalPadding = computeHorizontalPadding(settings, pageCardWidth);
    const textWidth = Math.max(pageCardWidth - horizontalPadding * 2, 160);
    const textHeight = Math.max(pageCardHeight - headerHeight - footerHeight, 160);

    return {
      isPhone,
      isSpread,
      pageCardWidth,
      pageCardHeight,
      horizontalPadding,
      headerHeight,
      footerHeight,
      textWidth,
      textHeight,
    };
  }, [stageSize.width, stageSize.height, settings]);

  // ---------- PAGES MODE STATE & PROGRESSIVE PAGINATION ----------
  const coverUrl = !coverLoadFailed ? meta?.coverImage ?? null : null;
  const hasCover = Boolean(coverUrl);
  const pageOffset = hasCover ? 1 : 0;

  const [pages, setPages] = useState<TypesetPage[]>([]);
  const [paginationDone, setPaginationDone] = useState<boolean>(false);
  const [pageIndex, setPageIndex] = useState<number>(0);
  const pendingRestoreOffsetRef = useRef<number | null>(null);

  const totalSlots = pages.length + pageOffset;

  const textPageAtSlot = useCallback(
    (slotIdx: number): TypesetPage | null => {
      const ti = slotIdx - pageOffset;
      return ti >= 0 && ti < pages.length ? pages[ti] : null;
    },
    [pages, pageOffset]
  );

  const charOffsetForSlot = useCallback(
    (slotIdx: number): number => {
      if (hasCover && slotIdx === 0) return 0;
      const ti = slotIdx - pageOffset;
      if (ti >= 0 && ti < pages.length) return pages[ti].charStart;
      return 0;
    },
    [hasCover, pageOffset, pages]
  );

  useEffect(() => {
    if (!doc || settings.layout !== 'pages') return;
    let cancelled = false;
    setPaginationDone(false);
    setPages([]);
    pendingRestoreOffsetRef.current = currentCharOffsetRef.current;

    paginateDocumentAsync(
      doc,
      { width: pageMetrics.textWidth, height: pageMetrics.textHeight },
      settings,
      () => cancelled,
      (partialPages, isComplete) => {
        if (cancelled) return;
        setPages(partialPages);
        if (isComplete) setPaginationDone(true);

        const targetOffset = pendingRestoreOffsetRef.current;
        if (targetOffset !== null && partialPages.length > 0) {
          if (targetOffset === 0 && hasCover) {
            setPageIndex(0);
            pendingRestoreOffsetRef.current = null;
            return;
          }
          const lastCovered = partialPages[partialPages.length - 1].charEnd;
          if (lastCovered >= targetOffset || isComplete) {
            const foundSlot = findPageIndexForChar(partialPages, targetOffset) + pageOffset;
            const aligned = pageMetrics.isSpread ? foundSlot - (foundSlot % 2) : foundSlot;
            setPageIndex(Math.min(aligned, Math.max(partialPages.length + pageOffset - 1, 0)));
            pendingRestoreOffsetRef.current = null;
          }
        }
      }
    );

    return () => {
      cancelled = true;
    };
  }, [
    doc,
    settings,
    pageMetrics.textWidth,
    pageMetrics.textHeight,
    pageMetrics.isSpread,
    hasCover,
    pageOffset,
  ]);

  // Keep pageIndex aligned & bounded if spread/single or cover visibility changes
  useEffect(() => {
    if (totalSlots === 0) return;
    setPageIndex((prev) => {
      const clamped = Math.min(Math.max(prev, 0), totalSlots - 1);
      return pageMetrics.isSpread ? clamped - (clamped % 2) : clamped;
    });
  }, [pageMetrics.isSpread, totalSlots]);

  const stepSize = pageMetrics.isSpread ? 2 : 1;
  const spreadWidth = pageMetrics.isSpread
    ? pageMetrics.pageCardWidth * 2
    : pageMetrics.pageCardWidth;
  const interPageGap = 20;
  const slotStride = spreadWidth + interPageGap;

  // ---------- SLIDE TRANSITION STATE (matches iOS UIPageViewController .scroll) ----------
  const [slideOffsetX, setSlideOffsetX] = useState<number>(0);
  const [isSliding, setIsSliding] = useState<boolean>(false);
  const slideTargetRef = useRef<number | null>(null);
  const slideTimeoutRef = useRef<number | null>(null);

  const clearSlideTimer = useCallback(() => {
    if (slideTimeoutRef.current !== null) {
      window.clearTimeout(slideTimeoutRef.current);
      slideTimeoutRef.current = null;
    }
  }, []);

  const commitSlide = useCallback(() => {
    clearSlideTimer();
    const target = slideTargetRef.current;
    slideTargetRef.current = null;
    setIsSliding(false);
    setSlideOffsetX(0);
    if (target !== null && target >= 0 && target < totalSlots) {
      pendingRestoreOffsetRef.current = null;
      setPageIndex(target);
      setCurrentCharOffset(charOffsetForSlot(target));
    }
  }, [clearSlideTimer, totalSlots, charOffsetForSlot]);

  // Cancel any active slide if geometry, layout, or book changes
  useEffect(() => {
    clearSlideTimer();
    slideTargetRef.current = null;
    setIsSliding(false);
    setSlideOffsetX(0);
  }, [clearSlideTimer, spreadWidth, settings.layout, bookId]);

  useEffect(() => () => clearSlideTimer(), [clearSlideTimer]);

  const goToPage = useCallback(
    (nextIdx: number, fromUser = true) => {
      if (totalSlots === 0) return;
      clearSlideTimer();
      slideTargetRef.current = null;
      setIsSliding(false);
      setSlideOffsetX(0);
      let clamped = Math.min(Math.max(nextIdx, 0), totalSlots - 1);
      if (pageMetrics.isSpread) {
        clamped = clamped - (clamped % 2);
      }
      pendingRestoreOffsetRef.current = null;
      setPageIndex(clamped);
      setCurrentCharOffset(charOffsetForSlot(clamped));
      if (fromUser && isFollowingNarrationRef.current && spokenRangeRef.current) {
        const left = textPageAtSlot(clamped);
        const right = pageMetrics.isSpread ? textPageAtSlot(clamped + 1) : null;
        const loc = spokenRangeRef.current.location;
        const onLeft = left !== null && loc >= left.charStart && loc <= left.charEnd;
        const onRight = right !== null && loc >= right.charStart && loc <= right.charEnd;
        if (!onLeft && !onRight) {
          setIsFollowingNarration(false);
        }
      }
    },
    [clearSlideTimer, totalSlots, pageMetrics.isSpread, charOffsetForSlot, textPageAtSlot]
  );

  const authorText = useMemo(() => {
    if (meta?.authors && meta.authors.length > 0) {
      return meta.authors
        .map((a) => {
          const parts = a.name.split(',').map((part) => part.trim());
          return parts.length === 2 && parts[0] && parts[1] ? `${parts[1]} ${parts[0]}` : a.name;
        })
        .join(', ');
    }
    return routeState?.philosopherName ?? '';
  }, [meta?.authors, routeState?.philosopherName]);

  // ---------- PAGE CURL (WebGL) ----------
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  const curlCanvasRef = useRef<HTMLCanvasElement>(null);

  // The cover, loaded so that WebGL may read it. A cover served without cross-origin access can't be
  // used as a texture, so turns that involve it fall back to the slide.
  const [curlCoverImage, setCurlCoverImage] = useState<HTMLImageElement | null>(null);
  useEffect(() => {
    setCurlCoverImage(null);
    if (!coverUrl || settings.pageTurn !== 'curl') return;
    let cancelled = false;
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => {
      if (!cancelled) setCurlCoverImage(image);
    };
    image.src = coverUrl;
    return () => {
      cancelled = true;
    };
  }, [coverUrl, settings.pageTurn]);

  const renderCurlSlot = useCallback(
    (canvas: HTMLCanvasElement, slot: number, spineEdge: SpineEdge): boolean => {
      const base = {
        metrics: {
          pageWidth: pageMetrics.pageCardWidth,
          pageHeight: pageMetrics.pageCardHeight,
          horizontalPadding: pageMetrics.horizontalPadding,
          headerHeight: pageMetrics.headerHeight,
          footerHeight: pageMetrics.footerHeight,
        },
        theme,
        spineEdge,
        scale: Math.min(window.devicePixelRatio || 1, 2),
      };
      if (hasCover && slot === 0) {
        if (!curlCoverImage) return false;
        rasterizePage(canvas, { ...base, content: { type: 'cover', image: curlCoverImage } });
        return true;
      }
      const page = slot >= 0 ? textPageAtSlot(slot) : null;
      if (!page) {
        rasterizePage(canvas, { ...base, content: { type: 'blank' } });
        return true;
      }
      // Matches the DOM: the title runs over left-hand pages, the author over right-hand ones.
      const isRightOfSpread = pageMetrics.isSpread && slot % 2 === 1;
      rasterizePage(canvas, {
        ...base,
        content: {
          type: 'page',
          page,
          runningHeader: isRightOfSpread ? authorText || meta?.title || '' : meta?.title ?? '',
          totalPages: paginationDone ? pages.length : null,
        },
        highlightCharOffset,
        spokenRange,
        savedHighlights: bookHighlights,
      });
      return true;
    },
    [
      pageMetrics,
      theme,
      hasCover,
      curlCoverImage,
      textPageAtSlot,
      authorText,
      meta?.title,
      paginationDone,
      pages.length,
      highlightCharOffset,
      spokenRange,
      bookHighlights,
    ]
  );

  const pageCurl = usePageCurl({
    enabled: settings.layout === 'pages' && settings.pageTurn === 'curl' && !prefersReducedMotion,
    canvasRef: curlCanvasRef,
    isSpread: pageMetrics.isSpread,
    pageWidth: pageMetrics.pageCardWidth,
    pageHeight: pageMetrics.pageCardHeight,
    paperColor: theme.pageBackground,
    isDarkTheme: theme.id === 'dark',
    pageIndex,
    stepSize,
    totalSlots,
    renderSlot: renderCurlSlot,
    onCommit: goToPage,
  });

  const slideToNeighbor = useCallback(
    (direction: 1 | -1) => {
      if (totalSlots === 0) return;
      // If a slide is already mid-flight, jump cleanly so rapid taps never stall
      if (slideTargetRef.current !== null) {
        goToPage(slideTargetRef.current + direction * stepSize);
        return;
      }
      const target = pageIndex + direction * stepSize;
      if (target < 0 || target >= totalSlots) return;
      if (isFollowingNarrationRef.current) {
        setIsFollowingNarration(false);
      }

      if (prefersReducedMotion) {
        goToPage(target);
        return;
      }
      if (pageCurl.turn(direction)) return;

      clearSlideTimer();
      slideTargetRef.current = target;
      setIsSliding(true);
      setSlideOffsetX(direction === 1 ? -slotStride : slotStride);
      slideTimeoutRef.current = window.setTimeout(() => {
        commitSlide();
      }, 340);
    },
    [
      clearSlideTimer,
      commitSlide,
      goToPage,
      pageIndex,
      totalSlots,
      slotStride,
      stepSize,
      prefersReducedMotion,
      pageCurl,
    ]
  );

  const nextPage = useCallback(() => {
    slideToNeighbor(1);
  }, [slideToNeighbor]);

  const prevPage = useCallback(() => {
    slideToNeighbor(-1);
  }, [slideToNeighbor]);

  // Dismiss full-screen cover overlay with Escape
  useEffect(() => {
    if (!showCoverOverlay) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setShowCoverOverlay(false);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [showCoverOverlay]);

  // Keyboard navigation in Pages mode
  useEffect(() => {
    if (settings.layout !== 'pages') return;
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || drawerTab !== null || showCoverOverlay) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey)) {
        e.preventDefault();
        nextPage();
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp' || (e.key === ' ' && e.shiftKey)) {
        e.preventDefault();
        prevPage();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [settings.layout, nextPage, prevPage, drawerTab, showCoverOverlay]);

  // Interactive touch drag & swipe-to-slide in Pages mode
  const suppressClickUntilRef = useRef<number>(0);
  const touchDragRef = useRef<{
    startX: number;
    startY: number;
    startTime: number;
    locked: 'none' | 'horizontal' | 'vertical';
    lastDx: number;
    /** True when the page curl, rather than the slide, is following this finger. */
    curling: boolean;
  } | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) return;
    if (isSliding && slideTargetRef.current !== null) {
      commitSlide();
    }
    touchDragRef.current = {
      startX: e.touches[0].clientX,
      startY: e.touches[0].clientY,
      startTime: Date.now(),
      locked: 'none',
      lastDx: 0,
      curling: false,
    };
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    const drag = touchDragRef.current;
    if (!drag || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - drag.startX;
    const dy = e.touches[0].clientY - drag.startY;

    if (drag.locked === 'none') {
      if (Math.hypot(dx, dy) < 8) return;
      drag.locked = Math.abs(dx) > Math.abs(dy) * 1.15 ? 'horizontal' : 'vertical';
      if (drag.locked === 'horizontal') {
        const direction = dx < 0 ? 1 : -1;
        const canTurn = direction === 1 ? pageIndex + stepSize < totalSlots : pageIndex > 0;
        drag.curling =
          canTurn && pageCurl.dragStart(direction, e.touches[0].clientX, e.touches[0].clientY);
      }
    }
    if (drag.locked !== 'horizontal') return;
    if (drag.curling) {
      pageCurl.dragMove(e.touches[0].clientX);
      return;
    }

    const canPrevNow = pageIndex > 0;
    const canNextNow = pageIndex + stepSize < totalSlots;
    let adjusted = dx;
    if ((dx > 0 && !canPrevNow) || (dx < 0 && !canNextNow)) {
      adjusted = dx * 0.25;
    }
    drag.lastDx = adjusted;
    setIsSliding(false);
    setSlideOffsetX(adjusted);
  };

  const handleTouchEnd = () => {
    const drag = touchDragRef.current;
    touchDragRef.current = null;
    if (!drag || drag.locked !== 'horizontal') return;
    suppressClickUntilRef.current = Date.now() + 280;
    if (drag.curling) {
      if (isFollowingNarrationRef.current) setIsFollowingNarration(false);
      pageCurl.dragEnd();
      return;
    }

    const dt = Math.max(Date.now() - drag.startTime, 1);
    const velocity = drag.lastDx / dt;
    const canPrevNow = pageIndex > 0;
    const canNextNow = pageIndex + stepSize < totalSlots;

    clearSlideTimer();
    if ((drag.lastDx < -spreadWidth * 0.2 || velocity < -0.4) && canNextNow) {
      if (isFollowingNarrationRef.current) setIsFollowingNarration(false);
      slideTargetRef.current = pageIndex + stepSize;
      setIsSliding(true);
      setSlideOffsetX(-slotStride);
    } else if ((drag.lastDx > spreadWidth * 0.2 || velocity > 0.4) && canPrevNow) {
      if (isFollowingNarrationRef.current) setIsFollowingNarration(false);
      slideTargetRef.current = pageIndex - stepSize;
      setIsSliding(true);
      setSlideOffsetX(slotStride);
    } else {
      slideTargetRef.current = null;
      setIsSliding(true);
      setSlideOffsetX(0);
    }
    slideTimeoutRef.current = window.setTimeout(() => {
      commitSlide();
    }, 340);
  };

  // Dragging a page by its outer margin with the mouse curls it; the rest of the page stays selectable.
  const handleCurlEdgeMouseDown = (direction: 1 | -1) => (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    const startX = e.clientX;
    const startY = e.clientY;
    let curling = false;
    const onMove = (ev: MouseEvent) => {
      if (!curling) {
        if (Math.abs(ev.clientX - startX) < 4) return;
        curling = pageCurl.dragStart(direction, startX, startY);
        if (!curling) {
          cleanup();
          return;
        }
      }
      ev.preventDefault();
      pageCurl.dragMove(ev.clientX);
    };
    const onUp = () => {
      cleanup();
      if (curling) {
        if (isFollowingNarrationRef.current) setIsFollowingNarration(false);
        pageCurl.dragEnd();
      }
    };
    const cleanup = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    e.preventDefault();
  };

  // ---------- SCROLL MODE STATE & VIRTUALIZED RENDERING ----------
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [scrollLayout, setScrollLayout] = useState<{
    totalHeight: number;
    lines: TypesetPageLine[];
    columnCardWidth: number;
    horizontalPadding: number;
    coverWidth: number;
    coverBlockHeight: number;
  } | null>(null);

  useEffect(() => {
    if (!doc || settings.layout !== 'scroll') {
      setScrollLayout(null);
      return;
    }
    let cancelled = false;
    const columnCardWidth = Math.min(stageSize.width, 820);
    const horizontalPadding = computeHorizontalPadding(settings, columnCardWidth);
    const textWidth = Math.max(columnCardWidth - horizontalPadding * 2, 160);
    const coverWidth = hasCover ? Math.min(Math.round(textWidth * 0.56), 240) : 0;
    const coverBlockHeight = hasCover ? Math.round(coverWidth * 1.5) + 44 : 0;

    const frame = window.requestAnimationFrame(() => {
      if (cancelled) return;
      const result = layoutDocumentForScroll(doc, textWidth, settings);
      if (cancelled) return;
      setScrollLayout({
        ...result,
        columnCardWidth,
        horizontalPadding,
        coverWidth,
        coverBlockHeight,
      });

      // Restore scroll position to saved charOffset
      const targetChar = currentCharOffsetRef.current;
      const container = scrollContainerRef.current;
      if (container && result.lines.length > 0 && targetChar > 0) {
        const line = result.lines.find((l) => l.charEnd >= targetChar) ?? result.lines[0];
        window.requestAnimationFrame(() => {
          if (scrollContainerRef.current) {
            scrollContainerRef.current.scrollTop = Math.max(
              0,
              line.y + coverBlockHeight + 40 - 24
            );
          }
        });
      }
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frame);
    };
  }, [doc, settings, stageSize.width, hasCover]);

  const handleScroll = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el || !scrollLayout) return;
    const top = el.scrollTop;
    setScrollTop(top);
    const textScrollTop = Math.max(0, top - 40 - scrollLayout.coverBlockHeight);
    const idx = findFirstLineAtOrAfterY(scrollLayout.lines, textScrollTop);
    const line = scrollLayout.lines[Math.min(idx, scrollLayout.lines.length - 1)];
    if (line) {
      setCurrentCharOffset(line.charStart);
    }
    if (
      isFollowingNarrationRef.current &&
      Date.now() > programmaticScrollUntilRef.current &&
      spokenRangeRef.current
    ) {
      const spokenLine = scrollLayout.lines.find(
        (l) =>
          spokenRangeRef.current!.location < l.charEnd &&
          spokenRangeRef.current!.location + spokenRangeRef.current!.length > l.charStart
      );
      if (spokenLine) {
        const lineTop = spokenLine.y + scrollLayout.coverBlockHeight + 40;
        const visibleTop = top;
        const visibleBottom = top + el.clientHeight;
        if (lineTop < visibleTop - 20 || lineTop > visibleBottom + 20) {
          setIsFollowingNarration(false);
        }
      }
    }
  }, [scrollLayout]);

  const visibleScrollLines = useMemo(() => {
    if (!scrollLayout) return [];
    const overscan = 900;
    const textScrollTop = Math.max(0, scrollTop - 40 - scrollLayout.coverBlockHeight);
    const startY = Math.max(0, textScrollTop - overscan);
    const endY = textScrollTop + stageSize.height + overscan;
    const startIdx = findFirstLineAtOrAfterY(scrollLayout.lines, startY);
    const out: { line: TypesetPageLine; index: number }[] = [];
    for (let i = startIdx; i < scrollLayout.lines.length; i++) {
      const line = scrollLayout.lines[i];
      if (line.y > endY) break;
      out.push({ line, index: i });
    }
    return out;
  }, [scrollLayout, scrollTop, stageSize.height]);

  // ---------- JUMPING (TOC / SEARCH / INTERNAL ANCHORS) ----------
  const jumpToCharOffset = useCallback(
    (charOffset: number, shouldHighlight = false) => {
      setCurrentCharOffset(charOffset);
      currentCharOffsetRef.current = charOffset;
      if (shouldHighlight) {
        setHighlightCharOffset(charOffset);
      } else {
        setHighlightCharOffset(null);
      }

      if (settings.layout === 'pages') {
        if (pages.length > 0) {
          const foundSlot = findPageIndexForChar(pages, charOffset) + pageOffset;
          const aligned = pageMetrics.isSpread ? foundSlot - (foundSlot % 2) : foundSlot;
          setPageIndex(Math.min(aligned, Math.max(totalSlots - 1, 0)));
          if (!paginationDone && pages[pages.length - 1].charEnd < charOffset) {
            pendingRestoreOffsetRef.current = charOffset;
          }
        } else {
          pendingRestoreOffsetRef.current = charOffset;
        }
      } else if (scrollLayout && scrollContainerRef.current) {
        const line =
          scrollLayout.lines.find((l) => l.charEnd >= charOffset) ?? scrollLayout.lines[0];
        if (line) {
          scrollContainerRef.current.scrollTo({
            top: Math.max(0, line.y + scrollLayout.coverBlockHeight + 40 - 48),
            behavior: 'smooth',
          });
        }
      }
    },
    [
      settings.layout,
      pages,
      pageOffset,
      totalSlots,
      pageMetrics.isSpread,
      paginationDone,
      scrollLayout,
    ]
  );

  // Opening at a passage ("Read in context" on a quote): find it once the book's text is built.
  const findPassage = useMemo(
    () => routeState?.findPassage ?? new URLSearchParams(location.search).get('find'),
    [routeState?.findPassage, location.search]
  );
  // Opening at a chapter picked from the book's page.
  const openedChapterRef = useRef<string | null>(null);
  useEffect(() => {
    const wanted = routeState?.jumpToChapter;
    if (!doc || !wanted) return;
    const key = `${bookId}|${wanted.index}|${wanted.title}`;
    if (openedChapterRef.current === key) return;
    openedChapterRef.current = key;
    const offset = chapterCharOffset(doc.chapters, (location.state as { chapterTitles?: string[] } | null)?.chapterTitles, wanted);
    if (offset !== null) jumpToCharOffset(offset, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc, routeState?.jumpToChapter, bookId]);

  const foundPassageKeyRef = useRef<string | null>(null);
  useEffect(() => {
    if (!doc || !findPassage) return;
    const key = `${bookId}|${findPassage}`;
    if (foundPassageKeyRef.current === key) return;
    foundPassageKeyRef.current = key;
    const offset = findPassageCharOffset(doc, findPassage);
    if (offset !== null) jumpToCharOffset(offset, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc, findPassage, bookId]);

  // ---------- NARRATION FOLLOW-ALONG ----------
  const revealSpokenChar = useCallback(
    (charOffset: number, smooth = true) => {
      if (settings.layout === 'pages') {
        if (pages.length === 0) return;
        const left = textPageAtSlot(pageIndex);
        const right = pageMetrics.isSpread ? textPageAtSlot(pageIndex + 1) : null;
        const visible =
          (left !== null && charOffset >= left.charStart && charOffset <= left.charEnd) ||
          (right !== null && charOffset >= right.charStart && charOffset <= right.charEnd);
        if (visible) return;
        const lastCovered = pages[pages.length - 1].charEnd;
        if (!paginationDone && lastCovered < charOffset) return;
        const foundSlot = findPageIndexForChar(pages, charOffset) + pageOffset;
        goToPage(foundSlot, false);
      } else if (scrollLayout && scrollContainerRef.current) {
        const container = scrollContainerRef.current;
        const line =
          scrollLayout.lines.find((l) => l.charEnd >= charOffset) ?? scrollLayout.lines[0];
        if (!line) return;
        const lineTop = line.y + scrollLayout.coverBlockHeight + 40;
        const viewTop = container.scrollTop;
        const viewHeight = container.clientHeight;
        if (lineTop >= viewTop + 24 && lineTop + line.height <= viewTop + viewHeight - 24) {
          return;
        }
        programmaticScrollUntilRef.current = Date.now() + 700;
        container.scrollTo({
          top: Math.max(0, lineTop - viewHeight * 0.25),
          behavior: smooth ? 'smooth' : 'auto',
        });
      }
    },
    [
      settings.layout,
      pages,
      pageIndex,
      pageMetrics.isSpread,
      paginationDone,
      pageOffset,
      textPageAtSlot,
      goToPage,
      scrollLayout,
    ]
  );

  // Create/teardown NarrationController whenever the attached audiobook or section range changes
  useEffect(() => {
    if (!narrationConfig) {
      narrationControllerRef.current?.destroy();
      narrationControllerRef.current = null;
      spokenRangeRef.current = null;
      setSpokenRange(null);
      setNarrationStatus('preparing');
      setNarrationModelProgress(null);
      setNarrationFailureReason(null);
      return;
    }

    const controller = new NarrationController(
      narrationConfig.audiobook,
      narrationConfig.sectionStart,
      narrationConfig.sectionEnd
    );
    controller.onChange = () => {
      setNarrationStatus(controller.status);
      setNarrationModelProgress(controller.modelProgress);
      setNarrationFailureReason(controller.failureReason);
    };
    narrationControllerRef.current = controller;
    setNarrationStatus(controller.status);
    setNarrationModelProgress(controller.modelProgress);
    setNarrationFailureReason(controller.failureReason);
    setIsFollowingNarration(true);

    return () => {
      controller.destroy();
      if (narrationControllerRef.current === controller) {
        narrationControllerRef.current = null;
      }
    };
    // Keyed intentionally on audiobook ID + section bounds so stable values don't restart transcription.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    narrationConfig?.audiobook.id,
    narrationConfig?.sectionStart,
    narrationConfig?.sectionEnd,
  ]);

  // Index ReaderDocument into NarrationController when loaded or when page-number visibility changes
  useEffect(() => {
    const controller = narrationControllerRef.current;
    if (!controller || !doc) return;
    controller.setDocument(doc);
    if (player.audiobook?.id === controller.audiobook.id) {
      const time = player.audioRef.current?.currentTime ?? player.currentTime;
      controller.update(player.sectionIndex, time);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc, narrationConfig?.audiobook.id]);

  // Live 10 Hz tick following the playing audiobook (mirrors iOS CADisplayLink)
  const playerCurrentTimeRef = useRef<number>(player.currentTime);
  useEffect(() => {
    playerCurrentTimeRef.current = player.currentTime;
  }, [player.currentTime]);

  useEffect(() => {
    if (!narrationConfig || !doc) return;
    const tick = () => {
      const controller = narrationControllerRef.current;
      if (!controller) return;
      if (player.audiobook?.id !== controller.audiobook.id) return;
      const audioEl = player.audioRef.current;
      const time =
        audioEl && Number.isFinite(audioEl.currentTime)
          ? audioEl.currentTime
          : playerCurrentTimeRef.current;
      const sec = player.sectionIndex;
      controller.update(sec, time);

      const range = controller.characterRange(sec, time);
      const prev = spokenRangeRef.current;
      const changed =
        (range === null) !== (prev === null) ||
        (range !== null &&
          prev !== null &&
          (range.location !== prev.location || range.length !== prev.length));

      if (changed) {
        spokenRangeRef.current = range;
        setSpokenRange(range);
      }

      if (range) {
        // Re-engage auto-follow automatically if the narration reaches the visible page
        if (!isFollowingNarrationRef.current && settings.layout === 'pages') {
          const left = textPageAtSlot(pageIndex);
          const right = pageMetrics.isSpread ? textPageAtSlot(pageIndex + 1) : null;
          const onVisible =
            (left !== null && range.location >= left.charStart && range.location <= left.charEnd) ||
            (right !== null && range.location >= right.charStart && range.location <= right.charEnd);
          if (onVisible) {
            setIsFollowingNarration(true);
          }
        }
        if (isFollowingNarrationRef.current) {
          revealSpokenChar(range.location, true);
        }
      }
    };

    tick();
    const interval = window.setInterval(tick, 100);
    return () => window.clearInterval(interval);
  }, [
    narrationConfig,
    doc,
    player.audiobook?.id,
    player.sectionIndex,
    player.audioRef,
    settings.layout,
    pageIndex,
    pageMetrics.isSpread,
    textPageAtSlot,
    revealSpokenChar,
  ]);

  const resumeFollowingNarration = useCallback(() => {
    setIsFollowingNarration(true);
    if (spokenRangeRef.current) {
      revealSpokenChar(spokenRangeRef.current.location, true);
    }
  }, [revealSpokenChar]);

  const handleResyncNarration = useCallback(async () => {
    const controller = narrationControllerRef.current;
    if (!controller || isResyncing) return;
    setIsResyncing(true);
    const time = player.audioRef.current?.currentTime ?? player.currentTime;
    const ok = await controller.resync(time);
    setIsResyncing(false);
    setNarrationStatus(controller.status);
    setNarrationFailureReason(controller.failureReason);
    if (ok) {
      resumeFollowingNarration();
    } else {
      showNarrationToast(
        controller.failureReason ?? "The narration couldn't be found in the text."
      );
    }
  }, [isResyncing, player.audioRef, player.currentTime, resumeFollowingNarration, showNarrationToast]);

  const handlePlayFromSelection = useCallback(() => {
    if (!pendingSelection || !narrationConfig) return;
    const controller = narrationControllerRef.current;
    const pos = controller?.positionOfCharacter(pendingSelection.location) ?? null;
    window.getSelection()?.removeAllRanges();
    setPendingSelection(null);
    if (!pos) {
      showNarrationToast("This passage hasn't been matched to the recording yet.");
      return;
    }
    const startSec = Math.max(0, pos.time - 0.25);
    if (player.audiobook?.id === narrationConfig.audiobook.id) {
      player.selectSection(pos.section, startSec, true);
    } else {
      player.playAudiobookSection(narrationConfig.audiobook, pos.section, startSec, true);
    }
    setIsFollowingNarration(true);
  }, [pendingSelection, narrationConfig, player, showNarrationToast]);

  const handleAnchorClick = useCallback(
    (anchor: string) => {
      if (!doc) return;
      const targetChar = doc.anchorToChar[anchor];
      if (typeof targetChar === 'number') {
        jumpToCharOffset(targetChar, true);
      }
    },
    [doc, jumpToCharOffset]
  );

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else if (username) {
      navigate(`/profile/${username}/ebooks`);
    } else {
      navigate('/');
    }
  };


  // Persist reading progress locally & to synced account library (debounced)
  useEffect(() => {
    if (!bookId || !doc) return;
    const timer = window.setTimeout(() => {
      saveCharOffset(bookId, currentCharOffset);
      if (!Number.isNaN(numericBookId)) {
        saveReadingProgress({
          bookId: numericBookId,
          charOffset: currentCharOffset,
          totalChars: doc.totalChars,
          title: meta?.title || `Book #${bookId}`,
          philosopherName: authorText || null,
          philosopherUsername: username || null,
          coverUrl: coverUrl || null,
        });
      }
    }, 450);
    return () => window.clearTimeout(timer);
  }, [
    bookId,
    numericBookId,
    currentCharOffset,
    doc,
    meta?.title,
    authorText,
    username,
    coverUrl,
    saveReadingProgress,
  ]);

  const handleHighlightClick = useCallback((highlight: HighlightItem, rect: DOMRect) => {
    setPendingSelection(null);
    setActiveHighlightNoteDraft(highlight.note ?? '');
    setActiveHighlightPopover({
      highlight,
      x: rect.left + rect.width / 2,
      y: rect.top,
    });
  }, []);

  const handleStageMouseUp = useCallback(() => {
    window.setTimeout(() => {
      const resolved = resolveSelectionFromDOM();
      if (resolved) {
        setActiveHighlightPopover(null);
        setSelectionAddingNote(false);
        setSelectionNoteDraft('');
        setPendingSelection(resolved);
      } else {
        setPendingSelection(null);
      }
    }, 10);
  }, []);

  const commitSelectionHighlight = useCallback(
    (note: string | null) => {
      if (!pendingSelection || Number.isNaN(numericBookId)) return;
      addHighlight({
        bookId: numericBookId,
        location: pendingSelection.location,
        length: pendingSelection.length,
        text: pendingSelection.text,
        note,
        bookTitle: meta?.title || `Book #${numericBookId}`,
        philosopherName: authorText || null,
        philosopherUsername: username || null,
      });
      window.getSelection()?.removeAllRanges();
      setPendingSelection(null);
      setSelectionAddingNote(false);
      setSelectionNoteDraft('');
    },
    [pendingSelection, numericBookId, addHighlight, meta?.title, authorText, username]
  );

  const progressPercent = useMemo(() => {
    if (!doc || doc.totalChars <= 0) return 0;
    return Math.min(100, Math.max(0, Math.round((currentCharOffset / doc.totalChars) * 100)));
  }, [doc, currentCharOffset]);

  const leftIsCover = hasCover && pageIndex === 0;
  const leftPage = textPageAtSlot(pageIndex);
  const rightPage = pageMetrics.isSpread ? textPageAtSlot(pageIndex + 1) : null;
  const hasVisibleSlot = pages.length > 0 && (leftIsCover || leftPage !== null);
  const canGoPrev = pageIndex > 0;
  const canGoNext = pageIndex + stepSize < totalSlots;

  const renderSingleSlotPage = (slotIdx: number, headerFallback: string) => {
    if (hasCover && slotIdx === 0 && coverUrl) {
      return (
        <ReaderCoverPageView
          coverUrl={coverUrl}
          title={meta?.title ?? ''}
          pageWidth={pageMetrics.pageCardWidth}
          pageHeight={pageMetrics.pageCardHeight}
          horizontalPadding={pageMetrics.horizontalPadding}
          headerHeight={pageMetrics.headerHeight}
          footerHeight={pageMetrics.footerHeight}
          theme={theme}
          onImageError={() => setCoverLoadFailed(true)}
        />
      );
    }
    const page = textPageAtSlot(slotIdx);
    if (!page) {
      return (
        <div
          style={{
            width: `${pageMetrics.pageCardWidth}px`,
            height: `${pageMetrics.pageCardHeight}px`,
            backgroundColor: theme.pageBackground,
          }}
        />
      );
    }
    return (
      <ReaderPageView
        page={page}
        totalPages={paginationDone ? pages.length : null}
        pageWidth={pageMetrics.pageCardWidth}
        pageHeight={pageMetrics.pageCardHeight}
        horizontalPadding={pageMetrics.horizontalPadding}
        headerHeight={pageMetrics.headerHeight}
        footerHeight={pageMetrics.footerHeight}
        theme={theme}
        highlightCharOffset={highlightCharOffset}
        spokenRange={spokenRange}
        savedHighlights={bookHighlights}
        bookTitle={headerFallback}
        onAnchorClick={handleAnchorClick}
        onHighlightClick={handleHighlightClick}
      />
    );
  };

  const renderSpreadSlot = (slotStartIndex: number) => {
    const slotHasLeft =
      slotStartIndex >= 0 &&
      ((hasCover && slotStartIndex === 0) || textPageAtSlot(slotStartIndex) !== null);

    if (!slotHasLeft) {
      return (
        <div
          style={{
            width: `${spreadWidth}px`,
            height: `${pageMetrics.pageCardHeight}px`,
            flexShrink: 0,
            backgroundColor: theme.background,
          }}
        />
      );
    }

    return (
      <div
        style={{
          width: `${spreadWidth}px`,
          height: `${pageMetrics.pageCardHeight}px`,
          flexShrink: 0,
          display: 'flex',
          flexDirection: 'row',
          position: 'relative',
          backgroundColor: theme.pageBackground,
        }}
      >
        {renderSingleSlotPage(slotStartIndex, meta?.title ?? '')}

        {pageMetrics.isSpread && (
          <>
            {/* Subtle center spine shadow */}
            <div
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: `${pageMetrics.pageCardWidth - 14}px`,
                top: 0,
                bottom: 0,
                width: '28px',
                background: `linear-gradient(to right, transparent, ${theme.shadow}, transparent)`,
                pointerEvents: 'none',
                zIndex: 5,
              }}
            />
            {renderSingleSlotPage(slotStartIndex + 1, authorText || meta?.title || '')}
          </>
        )}
      </div>
    );
  };

  const iconBtnStyle: React.CSSProperties = {
    border: 'none',
    height: '38px',
    minWidth: '38px',
    padding: '0 10px',
    borderRadius: '19px',
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    fontSize: '15px',
    transition: 'background-color 0.15s ease, color 0.15s ease',
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: theme.background,
        color: theme.text,
        transition: 'background-color 0.2s ease, color 0.2s ease',
        overflow: 'hidden',
        ...({
          '--reader-ink': theme.text,
          '--reader-muted': theme.mutedText,
          '--reader-border': theme.border,
          '--reader-surface': theme.pageBackground,
          '--reader-shadow': theme.shadow,
          '--reader-fill': colors.blue,
          '--reader-on-fill': colors.white,
        } as React.CSSProperties),
      }}
    >
      {/* Top Reader Chrome */}
      <header
        style={{
          height: '56px',
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 14px',
          backgroundColor: theme.chromeBackground,
          borderBottom: `1px solid ${theme.border}`,
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          zIndex: 100,
          gap: '10px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flex: 1 }}>
          <button
            type="button"
            onClick={handleBack}
            aria-label="Back to books"
            className="reader-icon-btn"
            style={iconBtnStyle}
          >
            <FontAwesomeIcon icon={faArrowLeft} />
          </button>
          <div style={{ minWidth: 0, overflow: 'hidden' }}>
            <div
              style={{
                fontSize: pageMetrics.isPhone ? '15px' : '18px',
                fontWeight: 700,
                letterSpacing: '-0.01em',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                lineHeight: 1.2,
              }}
            >
              {meta?.title || (bookId ? `Book #${bookId}` : 'Reader')}
            </div>
            {authorText && (
              <div
                style={{
                  fontSize: '12.5px',
                  color: theme.mutedText,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  lineHeight: 1.3,
                }}
              >
                {authorText}
              </div>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
          {toHttpsUrl(meta?.epubUrl) && (
            <a
              href={toHttpsUrl(meta?.epubUrl)!}
              download
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Download EPUB"
              title="Download EPUB"
              className="reader-icon-btn"
              style={{
                ...iconBtnStyle,
                textDecoration: 'none',
                fontSize: '13px',
                fontWeight: 600,
                height: '34px',
                padding: pageMetrics.isPhone ? '0 10px' : '0 13px',
                marginRight: '4px',
                border: pageMetrics.isPhone ? 'none' : `1px solid ${theme.border}`,
              }}
            >
              <FontAwesomeIcon icon={faDownload} />
              {!pageMetrics.isPhone && <span>EPUB</span>}
            </a>
          )}
          {hasCover && coverUrl && (
            <button
              type="button"
              onClick={() => {
                setSettingsOpen(false);
                setDrawerTab(null);
                setPendingSelection(null);
                setActiveHighlightPopover(null);
                setShowCoverOverlay((open) => !open);
              }}
              aria-label={showCoverOverlay ? 'Return to reading' : 'Show book cover'}
              aria-pressed={showCoverOverlay}
              title={showCoverOverlay ? 'Return to reading' : 'Show book cover'}
              className="reader-icon-btn"
              style={iconBtnStyle}
            >
              <FontAwesomeIcon icon={showCoverOverlay ? faFileLines : faBook} />
            </button>
          )}
          {doc && (
            <>
              <button
                type="button"
                onClick={() => setDrawerTab('contents')}
                aria-label="Table of contents"
                title="Table of contents"
                className="reader-icon-btn"
                style={iconBtnStyle}
              >
                <FontAwesomeIcon icon={faListUl} />
              </button>
              <button
                type="button"
                onClick={() => setDrawerTab('search')}
                aria-label="Search in book"
                title="Search in book"
                className="reader-icon-btn"
                style={iconBtnStyle}
              >
                <FontAwesomeIcon icon={faMagnifyingGlass} />
              </button>
            </>
          )}
          <button
            ref={settingsButtonRef}
            type="button"
            onClick={() => setSettingsOpen((open) => !open)}
            aria-label="Typography settings"
            aria-expanded={settingsOpen}
            title="Typography & theme"
            className="reader-icon-btn"
            style={{
              ...iconBtnStyle,
              fontFamily: 'ui-serif, Georgia, serif',
              fontSize: '16px',
              fontWeight: 600,
              ...(settingsOpen ? { backgroundColor: theme.highlight } : null),
            }}
          >
            Aa
          </button>
        </div>
      </header>

      {/* Main Reading Stage */}
      <main
        ref={stageRef}
        onMouseUp={handleStageMouseUp}
        onMouseDown={() => {
          if (activeHighlightPopover) setActiveHighlightPopover(null);
        }}
        style={{
          flex: 1,
          minHeight: 0,
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
        }}
      >
        {/* Loading State */}
        {loadingSource && (
          <div
            style={{
              textAlign: 'center',
              padding: '32px',
              maxWidth: '380px',
              color: theme.mutedText,
            }}
          >
            <div
              style={{
                width: '28px',
                height: '28px',
                margin: '0 auto 14px',
                borderRadius: '50%',
                border: `2.5px solid ${theme.border}`,
                borderTopColor: theme.accent,
                animation: 'reader-spin 0.8s linear infinite',
              }}
            />
            <div style={{ fontSize: '15px', fontWeight: 500, color: theme.text }}>
              Loading edition…
            </div>
            {meta?.title && (
              <div style={{ fontSize: '13px', marginTop: '6px' }}>{meta.title}</div>
            )}
          </div>
        )}

        {/* Error State */}
        {!loadingSource && fetchError && (
          <div
            style={{
              textAlign: 'center',
              padding: '32px 24px',
              maxWidth: '420px',
            }}
          >
            <div style={{ fontSize: '16px', fontWeight: 600, marginBottom: '8px' }}>
              {meta?.externalUrl ? 'Available on its original publisher site' : 'Couldn’t open this book'}
            </div>
            <div style={{ fontSize: '14px', color: theme.mutedText, marginBottom: '18px' }}>
              {meta?.externalUrl
                ? 'This work is linked externally rather than hosted in the in-app reader.'
                : fetchError}
            </div>
            {meta?.externalUrl ? (
              <a
                href={meta.externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  border: 'none',
                  borderRadius: '9px',
                  padding: '9px 16px',
                  backgroundColor: theme.accent,
                  color: '#FFFFFF',
                  fontSize: '14px',
                  fontWeight: 600,
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <FontAwesomeIcon icon={faArrowUpRightFromSquare} size="sm" />
                Open external page
              </a>
            ) : (
              <button
                type="button"
                onClick={() => setRetryCounter((c) => c + 1)}
                style={{
                  border: 'none',
                  borderRadius: '9px',
                  padding: '9px 16px',
                  backgroundColor: theme.accent,
                  color: '#FFFFFF',
                  fontSize: '14px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <FontAwesomeIcon icon={faRotateRight} size="sm" />
                Try again
              </button>
            )}
          </div>
        )}

        {/* PAGES MODE */}
        {!loadingSource && !fetchError && doc && settings.layout === 'pages' && (
          <>
            {!hasVisibleSlot ? (
              <div style={{ textAlign: 'center', color: theme.mutedText, fontSize: '14px' }}>
                Typesetting pages…
              </div>
            ) : (
              <div
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
                onTouchCancel={handleTouchEnd}
                onClick={(e) => {
                  // On touch/narrow screens, tapping left/right edges turns the page if user isn't selecting text
                  if (!pageMetrics.isPhone || Date.now() < suppressClickUntilRef.current) return;
                  const sel = window.getSelection()?.toString();
                  if (sel && sel.length > 0) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  const relX = (e.clientX - rect.left) / rect.width;
                  if (relX < 0.22 && canGoPrev) prevPage();
                  else if (relX > 0.78 && canGoNext) nextPage();
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '100%',
                  height: '100%',
                  position: 'relative',
                  touchAction: 'pan-y',
                }}
              >
                {/* Left Turn Button (desktop & tablet) */}
                {!pageMetrics.isPhone && (
                  <button
                    type="button"
                    onClick={prevPage}
                    disabled={!canGoPrev}
                    aria-label="Previous page"
                    className="reader-turn-btn"
                    style={{
                      position: 'absolute',
                      left: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      zIndex: 20,
                    }}
                  >
                    <FontAwesomeIcon icon={faChevronLeft} />
                  </button>
                )}

                {/* Book Frame Viewport with 3-slot horizontal slide track */}
                <div
                  style={{
                    width: `${spreadWidth}px`,
                    height: `${pageMetrics.pageCardHeight}px`,
                    position: 'relative',
                    borderRadius: pageMetrics.isPhone ? 0 : '10px',
                    overflow: 'hidden',
                    backgroundColor: theme.background,
                    boxShadow: pageMetrics.isPhone
                      ? 'none'
                      : `0 10px 32px ${theme.shadow}, 0 1px 4px ${theme.shadow}`,
                    border: pageMetrics.isPhone ? 'none' : `1px solid ${theme.border}`,
                  }}
                >
                  <div
                    onTransitionEnd={(e) => {
                      if (e.target === e.currentTarget && e.propertyName === 'transform') {
                        commitSlide();
                      }
                    }}
                    style={{
                      display: 'flex',
                      flexDirection: 'row',
                      gap: `${interPageGap}px`,
                      width: `${spreadWidth * 3 + interPageGap * 2}px`,
                      height: `${pageMetrics.pageCardHeight}px`,
                      transform: `translate3d(${-slotStride + slideOffsetX}px, 0, 0)`,
                      transition: isSliding
                        ? 'transform 300ms cubic-bezier(0.22, 1, 0.36, 1)'
                        : 'none',
                      willChange: 'transform',
                    }}
                  >
                    {renderSpreadSlot(pageIndex - stepSize)}
                    {renderSpreadSlot(pageIndex)}
                    {renderSpreadSlot(pageIndex + stepSize)}
                  </div>

                  {/* Page curl: drawn over the pages only while a page is turning */}
                  {settings.pageTurn === 'curl' && (
                    <>
                      {!pageMetrics.isPhone && !pageCurl.visible && (
                        <>
                          {canGoPrev && (
                            <div
                              aria-hidden="true"
                              onMouseDown={handleCurlEdgeMouseDown(-1)}
                              style={{
                                position: 'absolute',
                                left: 0,
                                top: 0,
                                bottom: 0,
                                width: `${Math.min(Math.max(pageMetrics.horizontalPadding - 4, 16), 56)}px`,
                                cursor: 'grab',
                                zIndex: 6,
                              }}
                            />
                          )}
                          {canGoNext && (
                            <div
                              aria-hidden="true"
                              onMouseDown={handleCurlEdgeMouseDown(1)}
                              style={{
                                position: 'absolute',
                                right: 0,
                                top: 0,
                                bottom: 0,
                                width: `${Math.min(Math.max(pageMetrics.horizontalPadding - 4, 16), 56)}px`,
                                cursor: 'grab',
                                zIndex: 6,
                              }}
                            />
                          )}
                        </>
                      )}
                      <canvas
                        ref={curlCanvasRef}
                        aria-hidden="true"
                        style={{
                          position: 'absolute',
                          inset: 0,
                          width: '100%',
                          height: '100%',
                          zIndex: 8,
                          visibility: pageCurl.visible ? 'visible' : 'hidden',
                          pointerEvents: pageCurl.visible ? 'auto' : 'none',
                          cursor: pageCurl.visible ? 'grabbing' : undefined,
                        }}
                      />
                    </>
                  )}
                </div>

                {/* Right Turn Button (desktop & tablet) */}
                {!pageMetrics.isPhone && (
                  <button
                    type="button"
                    onClick={nextPage}
                    disabled={!canGoNext}
                    aria-label="Next page"
                    className="reader-turn-btn"
                    style={{
                      position: 'absolute',
                      right: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      zIndex: 20,
                    }}
                  >
                    <FontAwesomeIcon icon={faChevronRight} />
                  </button>
                )}
              </div>
            )}
          </>
        )}

        {/* SCROLL MODE (Virtualized Knuth–Plass Layout) */}
        {!loadingSource && !fetchError && doc && settings.layout === 'scroll' && (
          <div
            ref={scrollContainerRef}
            onScroll={handleScroll}
            style={{
              width: '100%',
              height: '100%',
              overflowY: 'auto',
              display: 'flex',
              justifyContent: 'center',
            }}
          >
            {!scrollLayout ? (
              <div
                style={{
                  alignSelf: 'center',
                  color: theme.mutedText,
                  fontSize: '14px',
                }}
              >
                Typesetting book…
              </div>
            ) : (
              <div
                style={{
                  width: `${scrollLayout.columnCardWidth}px`,
                  minHeight: `${scrollLayout.totalHeight + scrollLayout.coverBlockHeight + 120}px`,
                  backgroundColor: theme.pageBackground,
                  boxShadow:
                    stageSize.width > scrollLayout.columnCardWidth
                      ? `0 0 32px ${theme.shadow}`
                      : 'none',
                  borderLeft:
                    stageSize.width > scrollLayout.columnCardWidth
                      ? `1px solid ${theme.border}`
                      : 'none',
                  borderRight:
                    stageSize.width > scrollLayout.columnCardWidth
                      ? `1px solid ${theme.border}`
                      : 'none',
                  paddingTop: '40px',
                  paddingBottom: '80px',
                  boxSizing: 'border-box',
                }}
              >
                {coverUrl && scrollLayout.coverWidth > 0 && (
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'center',
                      marginBottom: '44px',
                    }}
                  >
                    <div
                      className="hardback"
                      style={{
                        width: `${scrollLayout.coverWidth}px`,
                        height: `${Math.round(scrollLayout.coverWidth * 1.5)}px`,
                        borderRadius: '6px',
                        overflow: 'hidden',
                        backgroundColor: theme.background,
                        boxShadow: `0 12px 32px ${theme.shadow}, 0 3px 10px ${theme.shadow}`,
                      }}
                    >
                      <img
                        src={coverUrl}
                        alt={meta?.title ?? ''}
                        onError={() => setCoverLoadFailed(true)}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          display: 'block',
                        }}
                      />
                    </div>
                  </div>
                )}
                <div
                  style={{
                    position: 'relative',
                    marginLeft: `${scrollLayout.horizontalPadding}px`,
                    width: `${scrollLayout.columnCardWidth - scrollLayout.horizontalPadding * 2}px`,
                    height: `${scrollLayout.totalHeight}px`,
                  }}
                >
                  {visibleScrollLines.map(({ line, index }) => {
                    const isHighlighted =
                      highlightCharOffset !== null &&
                      highlightCharOffset >= line.charStart &&
                      highlightCharOffset <= line.charEnd;
                    const lineSpoken =
                      spokenRange &&
                      spokenRange.location < line.charEnd &&
                      spokenRange.location + spokenRange.length > line.charStart
                        ? spokenRange
                        : null;
                    return (
                      <TypesetLineRow
                        key={index}
                        line={line}
                        theme={theme}
                        isHighlighted={isHighlighted}
                        spokenRange={lineSpoken}
                        savedHighlights={bookHighlights}
                        onAnchorClick={handleAnchorClick}
                        onHighlightClick={handleHighlightClick}
                      />
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Audiobook Narration Mini-Bar (Follow Along) */}
      {narrationConfig && (
        <ReaderNarrationBar
          theme={theme}
          isPhone={pageMetrics.isPhone}
          audiobook={narrationConfig.audiobook}
          sectionIndex={narrationIsActive ? player.sectionIndex : narrationConfig.sectionStart}
          isPlaying={narrationIsActive && player.isPlaying}
          currentTime={narrationIsActive ? player.currentTime : 0}
          duration={narrationIsActive ? player.duration : 0}
          playbackRate={player.playbackRate}
          syncState={
            narrationStatus === 'loading-model' ||
            narrationStatus === 'matching' ||
            narrationStatus === 'preparing' ||
            isResyncing
              ? 'syncing'
              : narrationStatus === 'following'
                ? isFollowingNarration
                  ? 'following'
                  : 'detached'
                : 'failed'
          }
          syncLabel={
            narrationStatus === 'loading-model' && narrationModelProgress !== null
              ? `Model ${narrationModelProgress}%`
              : 'Syncing…'
          }
          syncTitle={
            narrationStatus === 'loading-model'
              ? 'Downloading on-device Whisper speech model (cached for future sessions)'
              : narrationStatus === 'matching' || narrationStatus === 'preparing' || isResyncing
                ? 'Matching spoken words to book text'
                : narrationFailureReason ?? undefined
          }
          onPlayPause={() => {
            if (narrationIsActive) {
              player.togglePlayPause();
            } else {
              player.playAudiobookSection(narrationConfig.audiobook, narrationConfig.sectionStart, 0, true);
            }
          }}
          onSkip={player.skip}
          onSeek={player.seek}
          onCycleRate={player.cyclePlaybackRate}
          onPictureInPicture={
            narrationIsActive && player.pictureInPicture.supported ? player.pictureInPicture.toggle : undefined
          }
          isPictureInPicture={player.pictureInPicture.active}
          onSelectSection={(nextIdx) => {
            if (narrationIsActive) {
              player.selectSection(nextIdx, 0, player.isPlaying);
            } else {
              player.playAudiobookSection(narrationConfig.audiobook, nextIdx, 0, true);
            }
            setIsFollowingNarration(true);
          }}
          onFollow={resumeFollowingNarration}
          onResync={handleResyncNarration}
          onOpenAudiobook={() =>
            navigate(
              `/profile/${narrationConfig.audiobook.philosopherUsername}/audiobooks/${narrationConfig.audiobook.id}`
            )
          }
          onClose={() => {
            player.stop();
            setNarrationDismissed(true);
            spokenRangeRef.current = null;
            setSpokenRange(null);
          }}
        />
      )}

      {/* Subtle Narration Toast */}
      {narrationToast && (
        <div
          role="status"
          style={{
            position: 'fixed',
            bottom: narrationConfig ? `${58 + READER_NARRATION_BAR_HEIGHT}px` : '58px',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 650,
            padding: '8px 14px',
            borderRadius: '999px',
            backgroundColor: theme.pageBackground,
            color: theme.text,
            border: `1px solid ${theme.border}`,
            boxShadow: `0 8px 24px ${theme.shadow}`,
            fontSize: '12.5px',
            fontWeight: 500,
            maxWidth: '90vw',
            textAlign: 'center',
          }}
        >
          {narrationToast}
        </div>
      )}

      {/* Bottom Scrubber & Progress Footer */}
      {!loadingSource && !fetchError && doc && (
        <footer
          style={{
            height: '46px',
            flexShrink: 0,
            display: 'flex',
            alignItems: 'center',
            gap: '16px',
            padding: '0 20px',
            backgroundColor: theme.chromeBackground,
            borderTop: `1px solid ${theme.border}`,
            fontSize: '12px',
            color: theme.mutedText,
            fontVariantNumeric: 'tabular-nums',
            userSelect: 'none',
          }}
        >
          {settings.layout === 'pages' ? (
            <>
              <span style={{ whiteSpace: 'nowrap' }}>
                {leftIsCover
                  ? rightPage
                    ? `Cover · Page ${rightPage.pageNumber}${
                        paginationDone && pages.length > 0 ? ` of ${pages.length}` : ''
                      }`
                    : 'Cover'
                  : leftPage
                  ? `${
                      rightPage
                        ? `Pages ${leftPage.pageNumber}–${rightPage.pageNumber}`
                        : `Page ${leftPage.pageNumber}`
                    }${paginationDone && pages.length > 0 ? ` of ${pages.length}` : ''}`
                  : 'Page 1'}
              </span>
              <input
                type="range"
                aria-label="Reading progress"
                min={0}
                max={Math.max(totalSlots - 1, 0)}
                value={Math.min(pageIndex, Math.max(totalSlots - 1, 0))}
                onChange={(e) => goToPage(Number(e.target.value))}
                disabled={totalSlots <= 1}
                className="reader-range"
                style={{
                  flex: 1,
                  cursor: totalSlots > 1 ? 'pointer' : 'default',
                  ...({
                    '--reader-range-fill': `${
                      totalSlots > 1
                        ? (Math.min(pageIndex, totalSlots - 1) / (totalSlots - 1)) * 100
                        : 0
                    }%`,
                  } as React.CSSProperties),
                }}
              />
              <span style={{ whiteSpace: 'nowrap' }}>
                {paginationDone ? `${progressPercent}%` : 'Typesetting…'}
              </span>
            </>
          ) : (
            <>
              <span style={{ whiteSpace: 'nowrap' }}>Scroll</span>
              <div
                style={{
                  flex: 1,
                  height: '4px',
                  borderRadius: '2px',
                  backgroundColor: theme.border,
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: `${progressPercent}%`,
                    height: '100%',
                    backgroundColor: colors.blue,
                    transition: 'width 0.12s linear',
                  }}
                />
              </div>
              <span style={{ whiteSpace: 'nowrap' }}>{progressPercent}%</span>
            </>
          )}
        </footer>
      )}

      {/* Floating Selection Toolbar (Highlight / Note / Copy) */}
      {pendingSelection && (
        <div
          onMouseDown={(e) => e.stopPropagation()}
          onMouseUp={(e) => e.stopPropagation()}
          style={{
            position: 'fixed',
            left: `${Math.min(Math.max(pendingSelection.x, 140), window.innerWidth - 140)}px`,
            top: `${Math.max(pendingSelection.y - (selectionAddingNote ? 124 : 48), 58)}px`,
            transform: 'translateX(-50%)',
            zIndex: 600,
            backgroundColor: theme.pageBackground,
            color: theme.text,
            border: `1px solid ${theme.border}`,
            borderRadius: '12px',
            boxShadow: `0 10px 28px ${theme.shadow}, 0 2px 8px ${theme.shadow}`,
            padding: selectionAddingNote ? '10px' : '5px 8px',
            width: selectionAddingNote ? '270px' : 'auto',
          }}
        >
          {!selectionAddingNote ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              {narrationConfig && (
                <button
                  type="button"
                  onClick={handlePlayFromSelection}
                  style={{
                    border: 'none',
                    backgroundColor: `${theme.accent}22`,
                    color: theme.accent,
                    borderRadius: '8px',
                    padding: '6px 10px',
                    fontSize: '12.5px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    whiteSpace: 'nowrap',
                  }}
                >
                  <FontAwesomeIcon icon={faVolumeHigh} size="sm" />
                  <span>Play from Here</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => commitSelectionHighlight(null)}
                style={{
                  border: 'none',
                  backgroundColor: 'rgba(255, 204, 0, 0.25)',
                  color: theme.text,
                  borderRadius: '8px',
                  padding: '6px 10px',
                  fontSize: '12.5px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <FontAwesomeIcon icon={faHighlighter} size="sm" />
                <span>Highlight</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectionAddingNote(true)}
                style={{
                  border: 'none',
                  backgroundColor: 'transparent',
                  color: theme.text,
                  borderRadius: '8px',
                  padding: '6px 10px',
                  fontSize: '12.5px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <FontAwesomeIcon icon={faNoteSticky} size="sm" />
                <span>Note</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(pendingSelection.text).catch(() => {});
                  window.getSelection()?.removeAllRanges();
                  setPendingSelection(null);
                }}
                style={{
                  border: 'none',
                  backgroundColor: 'transparent',
                  color: theme.text,
                  borderRadius: '8px',
                  padding: '6px 10px',
                  fontSize: '12.5px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <FontAwesomeIcon icon={faCopy} size="sm" />
                <span>Copy</span>
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <textarea
                autoFocus
                rows={2}
                value={selectionNoteDraft}
                onChange={(e) => setSelectionNoteDraft(e.target.value)}
                placeholder="Add a private note on this passage…"
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  padding: '7px 9px',
                  borderRadius: '8px',
                  border: `1px solid ${theme.border}`,
                  backgroundColor: theme.background,
                  color: theme.text,
                  fontSize: '13px',
                  fontFamily: 'inherit',
                  outline: 'none',
                }}
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '6px' }}>
                <button
                  type="button"
                  onClick={() => {
                    setSelectionAddingNote(false);
                    setPendingSelection(null);
                  }}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: theme.mutedText,
                    fontSize: '12px',
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => commitSelectionHighlight(selectionNoteDraft)}
                  style={{
                    border: 'none',
                    backgroundColor: theme.accent,
                    color: '#FFFFFF',
                    borderRadius: '7px',
                    padding: '5px 11px',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Save Highlight
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Existing Highlight Edit / Remove Popover */}
      {activeHighlightPopover && (
        <div
          onMouseDown={(e) => e.stopPropagation()}
          onMouseUp={(e) => e.stopPropagation()}
          style={{
            position: 'fixed',
            left: `${Math.min(Math.max(activeHighlightPopover.x, 160), window.innerWidth - 160)}px`,
            top: `${Math.max(activeHighlightPopover.y - 165, 58)}px`,
            transform: 'translateX(-50%)',
            zIndex: 600,
            width: '290px',
            backgroundColor: theme.pageBackground,
            color: theme.text,
            border: `1px solid ${theme.border}`,
            borderRadius: '12px',
            boxShadow: `0 12px 32px ${theme.shadow}`,
            padding: '12px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          <div
            style={{
              fontSize: '12px',
              color: theme.mutedText,
              fontStyle: 'italic',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
            }}
          >
            “{activeHighlightPopover.highlight.text}”
          </div>
          <textarea
            rows={2}
            value={activeHighlightNoteDraft}
            onChange={(e) => setActiveHighlightNoteDraft(e.target.value)}
            placeholder="Private note…"
            style={{
              width: '100%',
              boxSizing: 'border-box',
              padding: '7px 9px',
              borderRadius: '8px',
              border: `1px solid ${theme.border}`,
              backgroundColor: theme.background,
              color: theme.text,
              fontSize: '13px',
              fontFamily: 'inherit',
              outline: 'none',
            }}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <button
              type="button"
              onClick={() => {
                deleteHighlight(activeHighlightPopover.highlight.id);
                setActiveHighlightPopover(null);
              }}
              style={{
                border: 'none',
                background: 'transparent',
                color: '#DC2626',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
              }}
            >
              <FontAwesomeIcon icon={faTrash} size="xs" />
              <span>Remove</span>
            </button>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                onClick={() => setActiveHighlightPopover(null)}
                style={{
                  border: 'none',
                  background: 'transparent',
                  color: theme.mutedText,
                  fontSize: '12px',
                  cursor: 'pointer',
                }}
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  updateHighlightNote(activeHighlightPopover.highlight.id, activeHighlightNoteDraft);
                  setActiveHighlightPopover(null);
                }}
                style={{
                  border: 'none',
                  backgroundColor: theme.accent,
                  color: '#FFFFFF',
                  borderRadius: '7px',
                  padding: '5px 11px',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Save Note
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Typography Settings Popover */}
      {settingsOpen && (
        <ReaderSettingsPopover
          settings={settings}
          theme={theme}
          hasPageNumbers={doc?.hasPageNumbers ?? false}
          triggerRef={settingsButtonRef}
          onChange={handleSettingsChange}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {/* Contents & Search Drawer */}
      {drawerTab !== null && doc && (
        <ReaderContentsDrawer
          doc={doc}
          theme={theme}
          currentCharOffset={currentCharOffset}
          initialTab={drawerTab}
          onSelectCharOffset={jumpToCharOffset}
          onClose={() => setDrawerTab(null)}
        />
      )}

      {/* Full-Screen Book Cover Overlay (Apple Books style) */}
      {showCoverOverlay && coverUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${meta?.title || 'Book'} cover`}
          onClick={() => setShowCoverOverlay(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 400,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: theme.background,
            overflow: 'hidden',
            cursor: 'pointer',
            animation: 'reader-cover-in 0.24s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          {/* Ambient blurred cover backdrop */}
          <img
            src={coverUrl}
            alt=""
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              filter: 'blur(36px) saturate(1.15)',
              transform: 'scale(1.12)',
              opacity: theme.id === 'dark' ? 0.42 : 0.38,
              pointerEvents: 'none',
            }}
          />
          {/* Crisp full-resolution cover */}
          <img
            src={coverUrl}
            alt={meta?.title ? `${meta.title} cover` : 'Book cover'}
            style={{
              position: 'relative',
              maxWidth: pageMetrics.isPhone ? '100vw' : 'min(90vw, 720px)',
              maxHeight: pageMetrics.isPhone ? '100dvh' : '90dvh',
              width: 'auto',
              height: 'auto',
              objectFit: 'contain',
              borderRadius: pageMetrics.isPhone ? '0px' : '8px',
              boxShadow: pageMetrics.isPhone ? 'none' : '0 24px 64px rgba(0, 0, 0, 0.42)',
              userSelect: 'none',
            }}
          />
          {/* Floating return-to-reading toggle button */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setShowCoverOverlay(false);
            }}
            aria-label="Return to reading"
            title="Return to reading"
            className="reader-cover-close-btn"
            style={{
              position: 'fixed',
              top: '14px',
              right: '14px',
              zIndex: 410,
              width: '44px',
              height: '44px',
              borderRadius: '50%',
              border: '1px solid rgba(255, 255, 255, 0.28)',
              backgroundColor: theme.id === 'dark' ? 'rgba(24, 24, 28, 0.68)' : 'rgba(255, 255, 255, 0.78)',
              color: theme.id === 'dark' ? '#F5F5F7' : '#18181B',
              backdropFilter: 'blur(16px)',
              WebkitBackdropFilter: 'blur(16px)',
              boxShadow: '0 4px 18px rgba(0, 0, 0, 0.22)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              fontSize: '17px',
              transition: 'transform 0.15s ease, background-color 0.15s ease',
            }}
          >
            <FontAwesomeIcon icon={faFileLines} />
          </button>
        </div>
      )}

      <style>
        {`
          @keyframes reader-spin {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
          }
          @keyframes reader-cover-in {
            from { opacity: 0; transform: scale(0.96); }
            to { opacity: 1; transform: scale(1); }
          }
          .reader-cover-close-btn:hover,
          .reader-cover-close-btn:focus-visible {
            transform: scale(1.06);
            outline: none;
          }
          /* Chrome buttons: quiet until hovered, then filled like the site's icon buttons. */
          .reader-icon-btn {
            background-color: transparent;
            color: var(--reader-ink);
          }
          .reader-icon-btn:hover,
          .reader-icon-btn:focus-visible {
            background-color: var(--reader-fill);
            color: var(--reader-on-fill);
            outline: none;
          }
          .reader-turn-btn {
            width: 42px;
            height: 42px;
            border-radius: 50%;
            border: 1px solid var(--reader-border);
            background-color: var(--reader-surface);
            color: var(--reader-ink);
            box-shadow: 0 2px 8px var(--reader-shadow);
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            transition: background-color 0.15s ease, color 0.15s ease, opacity 0.15s ease;
          }
          .reader-turn-btn:hover:not(:disabled),
          .reader-turn-btn:focus-visible:not(:disabled) {
            background-color: var(--reader-fill);
            border-color: var(--reader-fill);
            color: var(--reader-on-fill);
            outline: none;
          }
          .reader-turn-btn:disabled {
            opacity: 0.3;
            cursor: default;
            box-shadow: none;
          }
          /* Reading-progress slider: thin rounded track filled up to the thumb. */
          .reader-range {
            -webkit-appearance: none;
            appearance: none;
            height: 18px;
            margin: 0;
            background: transparent;
          }
          .reader-range::-webkit-slider-runnable-track {
            height: 4px;
            border-radius: 2px;
            background: linear-gradient(
              to right,
              var(--reader-fill) var(--reader-range-fill, 0%),
              var(--reader-border) var(--reader-range-fill, 0%)
            );
          }
          .reader-range::-moz-range-track {
            height: 4px;
            border-radius: 2px;
            background: var(--reader-border);
          }
          .reader-range::-moz-range-progress {
            height: 4px;
            border-radius: 2px;
            background: var(--reader-fill);
          }
          .reader-range::-webkit-slider-thumb {
            -webkit-appearance: none;
            appearance: none;
            width: 14px;
            height: 14px;
            margin-top: -5px;
            border-radius: 50%;
            border: 2px solid var(--reader-surface);
            background: var(--reader-fill);
            box-shadow: 0 1px 4px var(--reader-shadow);
          }
          .reader-range::-moz-range-thumb {
            width: 11px;
            height: 11px;
            border-radius: 50%;
            border: 2px solid var(--reader-surface);
            background: var(--reader-fill);
            box-shadow: 0 1px 4px var(--reader-shadow);
          }
          .reader-range:disabled::-webkit-slider-thumb { opacity: 0.4; }
        `}
      </style>
    </div>
  );
};

export default BookReader;
