import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowLeft,
  faBackward,
  faChevronLeft,
  faChevronRight,
  faCopy,
  faDownload,
  faForward,
  faGauge,
  faHeadphones,
  faHighlighter,
  faListUl,
  faMagnifyingGlass,
  faNoteSticky,
  faPause,
  faPlay,
  faRotateRight,
  faTrash,
  faVolumeHigh,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
import { useAccount } from '../account/AccountContext';
import { HighlightItem } from '../account/passkeyApi';
import { useAudiobookPlayer } from '../audiobook/AudiobookPlayerContext';
import { ActiveAudiobookMeta } from '../audiobook/gutenbergText';
import { CharRange } from './narrationAligner';
import { NarrationController, NarrationStatus } from './narrationController';
import {
  TypesetPage,
  TypesetPageLine,
  layoutDocumentForScroll,
  paginateDocumentAsync,
} from './pageLayoutEngine';
import {
  ReaderDocument,
  buildReaderDocumentFromHTML,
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

const API_BASE = 'https://philosophersapi.com';
const PROGRESS_STORAGE_KEY = 'philosophers_reader_progress_v1';

interface ReaderBookMeta {
  id: number;
  title: string;
  authors?: { name: string }[];
  coverImage?: string | null;
  epubUrl?: string | null;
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
  narration?: NarrationRouteConfig;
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
  useEffect(() => {
    const prevTitle = document.title;
    if (meta?.title) {
      document.title = `${meta.title} — Philosophers`;
    }
    return () => {
      document.title = prevTitle;
    };
  }, [meta?.title]);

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
          coverURL?: string | null;
          thumbnailURL?: string | null;
          formats?: {
            image?: string | null;
            thumbnail?: string | null;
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
          setMeta({
            id: json.id,
            title: json.title,
            authors: json.authors,
            coverImage,
            epubUrl,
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

      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (prefersReducedMotion) {
        goToPage(target);
        return;
      }

      clearSlideTimer();
      slideTargetRef.current = target;
      setIsSliding(true);
      setSlideOffsetX(direction === 1 ? -slotStride : slotStride);
      slideTimeoutRef.current = window.setTimeout(() => {
        commitSlide();
      }, 340);
    },
    [clearSlideTimer, commitSlide, goToPage, pageIndex, totalSlots, slotStride, stepSize]
  );

  const nextPage = useCallback(() => {
    slideToNeighbor(1);
  }, [slideToNeighbor]);

  const prevPage = useCallback(() => {
    slideToNeighbor(-1);
  }, [slideToNeighbor]);

  // Keyboard navigation in Pages mode
  useEffect(() => {
    if (settings.layout !== 'pages') return;
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || drawerTab !== null) return;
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
  }, [settings.layout, nextPage, prevPage, drawerTab]);

  // Interactive touch drag & swipe-to-slide in Pages mode
  const suppressClickUntilRef = useRef<number>(0);
  const touchDragRef = useRef<{
    startX: number;
    startY: number;
    startTime: number;
    locked: 'none' | 'horizontal' | 'vertical';
    lastDx: number;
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
    }
    if (drag.locked !== 'horizontal') return;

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

  const authorText = useMemo(() => {
    if (meta?.authors && meta.authors.length > 0) {
      return meta.authors.map((a) => a.name).join(', ');
    }
    return routeState?.philosopherName ?? '';
  }, [meta?.authors, routeState?.philosopherName]);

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
    background: 'transparent',
    color: theme.text,
    height: '34px',
    minWidth: '34px',
    padding: '0 9px',
    borderRadius: '8px',
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    fontSize: '14px',
    transition: 'background-color 0.14s ease',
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
      }}
    >
      {/* Top Reader Chrome */}
      <header
        style={{
          height: '48px',
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 12px',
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
            style={iconBtnStyle}
          >
            <FontAwesomeIcon icon={faArrowLeft} />
          </button>
          <div style={{ minWidth: 0, overflow: 'hidden' }}>
            <div
              style={{
                fontSize: '14px',
                fontWeight: 600,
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
                  fontSize: '11.5px',
                  color: theme.mutedText,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  lineHeight: 1.2,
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
              style={{
                ...iconBtnStyle,
                textDecoration: 'none',
                fontSize: '12.5px',
                fontWeight: 600,
              }}
            >
              <FontAwesomeIcon icon={faDownload} />
              {!pageMetrics.isPhone && <span>EPUB</span>}
            </a>
          )}
          {doc && (
            <>
              <button
                type="button"
                onClick={() => setDrawerTab('contents')}
                aria-label="Table of contents"
                title="Table of contents"
                style={iconBtnStyle}
              >
                <FontAwesomeIcon icon={faListUl} />
              </button>
              <button
                type="button"
                onClick={() => setDrawerTab('search')}
                aria-label="Search in book"
                title="Search in book"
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
            style={{
              ...iconBtnStyle,
              fontFamily: 'ui-serif, Georgia, serif',
              fontSize: '16px',
              fontWeight: 600,
              backgroundColor: settingsOpen ? theme.highlight : 'transparent',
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
              Couldn’t open this book
            </div>
            <div style={{ fontSize: '14px', color: theme.mutedText, marginBottom: '18px' }}>
              {fetchError}
            </div>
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
                    style={{
                      position: 'absolute',
                      left: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      width: '40px',
                      height: '64px',
                      borderRadius: '10px',
                      border: 'none',
                      backgroundColor: 'transparent',
                      color: theme.mutedText,
                      opacity: canGoPrev ? 0.75 : 0.18,
                      cursor: canGoPrev ? 'pointer' : 'default',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      zIndex: 20,
                    }}
                  >
                    <FontAwesomeIcon icon={faChevronLeft} size="lg" />
                  </button>
                )}

                {/* Book Frame Viewport with 3-slot horizontal slide track */}
                <div
                  style={{
                    width: `${spreadWidth}px`,
                    height: `${pageMetrics.pageCardHeight}px`,
                    position: 'relative',
                    borderRadius: pageMetrics.isPhone ? 0 : '6px',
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
                </div>

                {/* Right Turn Button (desktop & tablet) */}
                {!pageMetrics.isPhone && (
                  <button
                    type="button"
                    onClick={nextPage}
                    disabled={!canGoNext}
                    aria-label="Next page"
                    style={{
                      position: 'absolute',
                      right: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      width: '40px',
                      height: '64px',
                      borderRadius: '10px',
                      border: 'none',
                      backgroundColor: 'transparent',
                      color: theme.mutedText,
                      opacity: canGoNext ? 0.75 : 0.18,
                      cursor: canGoNext ? 'pointer' : 'default',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      zIndex: 20,
                    }}
                  >
                    <FontAwesomeIcon icon={faChevronRight} size="lg" />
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
        <div
          style={{
            flexShrink: 0,
            display: 'flex',
            alignItems: 'center',
            gap: pageMetrics.isPhone ? '6px' : '10px',
            padding: pageMetrics.isPhone ? '6px 10px' : '6px 16px',
            backgroundColor: theme.chromeBackground,
            borderTop: `1px solid ${theme.border}`,
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
            fontSize: '12.5px',
            color: theme.text,
            userSelect: 'none',
            flexWrap: 'nowrap',
            overflow: 'hidden',
          }}
        >
          {/* Play / Pause */}
          <button
            type="button"
            onClick={() => {
              if (player.audiobook?.id === narrationConfig.audiobook.id) {
                player.togglePlayPause();
              } else {
                const startSec = narrationConfig.sectionStart;
                player.playAudiobookSection(narrationConfig.audiobook, startSec, 0, true);
              }
            }}
            aria-label={
              player.audiobook?.id === narrationConfig.audiobook.id && player.isPlaying
                ? 'Pause narration'
                : 'Play narration'
            }
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '16px',
              border: 'none',
              backgroundColor: theme.accent,
              color: '#FFFFFF',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            <FontAwesomeIcon
              icon={
                player.audiobook?.id === narrationConfig.audiobook.id && player.isPlaying
                  ? faPause
                  : faPlay
              }
              size="sm"
            />
          </button>

          {/* Skip -15 / +15 */}
          <button
            type="button"
            onClick={() => player.skip(-15)}
            title="Back 15 seconds"
            aria-label="Back 15 seconds"
            style={{
              border: 'none',
              background: 'transparent',
              color: theme.text,
              opacity: 0.85,
              cursor: 'pointer',
              padding: '4px 6px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '3px',
              fontSize: '11.5px',
              flexShrink: 0,
            }}
          >
            <FontAwesomeIcon icon={faBackward} size="xs" />
            <span>15</span>
          </button>
          <button
            type="button"
            onClick={() => player.skip(15)}
            title="Forward 15 seconds"
            aria-label="Forward 15 seconds"
            style={{
              border: 'none',
              background: 'transparent',
              color: theme.text,
              opacity: 0.85,
              cursor: 'pointer',
              padding: '4px 6px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '3px',
              fontSize: '11.5px',
              flexShrink: 0,
            }}
          >
            <FontAwesomeIcon icon={faForward} size="xs" />
            <span>15</span>
          </button>

          {/* Speed */}
          {!pageMetrics.isPhone && (
            <button
              type="button"
              onClick={player.cyclePlaybackRate}
              title="Change playback speed"
              aria-label="Change playback speed"
              style={{
                border: `1px solid ${theme.border}`,
                background: 'transparent',
                color: theme.text,
                borderRadius: '6px',
                padding: '3px 7px',
                fontSize: '11.5px',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                flexShrink: 0,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              <FontAwesomeIcon icon={faGauge} size="xs" />
              <span>{player.playbackRate}x</span>
            </button>
          )}

          {/* Section Picker */}
          <select
            aria-label="Audiobook section"
            value={
              player.audiobook?.id === narrationConfig.audiobook.id
                ? player.sectionIndex
                : narrationConfig.sectionStart
            }
            onChange={(e) => {
              const nextIdx = Number(e.target.value);
              if (player.audiobook?.id === narrationConfig.audiobook.id) {
                player.selectSection(nextIdx, 0, player.isPlaying);
              } else {
                player.playAudiobookSection(narrationConfig.audiobook, nextIdx, 0, true);
              }
              setIsFollowingNarration(true);
            }}
            style={{
              flex: 1,
              minWidth: 0,
              maxWidth: '280px',
              padding: '4px 8px',
              borderRadius: '7px',
              border: `1px solid ${theme.border}`,
              backgroundColor: theme.pageBackground,
              color: theme.text,
              fontSize: '12px',
              textOverflow: 'ellipsis',
              overflow: 'hidden',
              whiteSpace: 'nowrap',
            }}
          >
            {narrationConfig.audiobook.sections.map((sec, idx) => (
              <option key={sec.id} value={idx}>
                {sec.title || `Section ${sec.sectionNumber}`}
              </option>
            ))}
          </select>

          <div style={{ flex: 1, minWidth: 0 }} />

          {/* Live Sync / Follow Status */}
          {narrationStatus === 'loading-model' ||
          narrationStatus === 'matching' ||
          narrationStatus === 'preparing' ||
          isResyncing ? (
            <div
              title={
                narrationStatus === 'loading-model'
                  ? 'Downloading on-device Whisper speech model (cached for future sessions)'
                  : 'Matching spoken words to book text'
              }
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '12px',
                color: theme.mutedText,
                whiteSpace: 'nowrap',
                flexShrink: 0,
              }}
            >
              <span
                style={{
                  width: '12px',
                  height: '12px',
                  borderRadius: '50%',
                  border: `2px solid ${theme.border}`,
                  borderTopColor: theme.accent,
                  display: 'inline-block',
                  animation: 'reader-spin 0.8s linear infinite',
                }}
              />
              <span>
                {narrationStatus === 'loading-model' && narrationModelProgress !== null
                  ? `Model ${narrationModelProgress}%`
                  : 'Syncing…'}
              </span>
            </div>
          ) : narrationStatus === 'following' ? (
            isFollowingNarration ? (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  fontSize: '12px',
                  fontWeight: 600,
                  color: theme.accent,
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                }}
              >
                <span
                  style={{
                    width: '7px',
                    height: '7px',
                    borderRadius: '50%',
                    backgroundColor: theme.accent,
                    display: 'inline-block',
                  }}
                />
                {!pageMetrics.isPhone && <span>Following</span>}
              </span>
            ) : (
              <button
                type="button"
                onClick={resumeFollowingNarration}
                style={{
                  border: 'none',
                  borderRadius: '999px',
                  padding: '4px 10px',
                  backgroundColor: theme.accent,
                  color: '#FFFFFF',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                }}
              >
                Follow
              </button>
            )
          ) : (
            <button
              type="button"
              onClick={handleResyncNarration}
              title={narrationFailureReason ?? 'Try matching narration again'}
              style={{
                border: `1px solid ${theme.border}`,
                borderRadius: '999px',
                padding: '4px 10px',
                backgroundColor: 'transparent',
                color: theme.mutedText,
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                whiteSpace: 'nowrap',
                flexShrink: 0,
              }}
            >
              <FontAwesomeIcon icon={faRotateRight} size="xs" />
              <span>Sync</span>
            </button>
          )}

          {/* Open Audiobook Player Page */}
          <button
            type="button"
            onClick={() =>
              navigate(
                `/profile/${narrationConfig.audiobook.philosopherUsername}/audiobooks/${narrationConfig.audiobook.id}`
              )
            }
            title="Open Audiobook page"
            aria-label="Open Audiobook page"
            style={{
              ...iconBtnStyle,
              height: '30px',
              minWidth: '30px',
              padding: '0 6px',
              color: theme.mutedText,
            }}
          >
            <FontAwesomeIcon icon={faHeadphones} size="sm" />
          </button>

          {/* Stop Audio */}
          <button
            type="button"
            onClick={() => {
              player.stop();
              setNarrationDismissed(true);
              spokenRangeRef.current = null;
              setSpokenRange(null);
            }}
            title="Stop audiobook"
            aria-label="Stop audiobook"
            style={{
              ...iconBtnStyle,
              height: '30px',
              minWidth: '30px',
              padding: '0 6px',
              color: theme.mutedText,
            }}
          >
            <FontAwesomeIcon icon={faXmark} size="sm" />
          </button>
        </div>
      )}

      {/* Subtle Narration Toast */}
      {narrationToast && (
        <div
          role="status"
          style={{
            position: 'fixed',
            bottom: narrationConfig ? '106px' : '58px',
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
            height: '42px',
            flexShrink: 0,
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
            padding: '0 18px',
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
                style={{
                  flex: 1,
                  accentColor: theme.accent,
                  cursor: totalSlots > 1 ? 'pointer' : 'default',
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
                    backgroundColor: theme.accent,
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

      <style>
        {`
          @keyframes reader-spin {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
          }
        `}
      </style>
    </div>
  );
};

export default BookReader;
