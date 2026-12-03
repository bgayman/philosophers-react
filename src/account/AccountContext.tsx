import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { v4 as uuidv4 } from 'uuid';
import {
  AccountSummary,
  AuthSessionResponse,
  FavoritePhilosopherItem,
  FavoriteQuoteItem,
  HighlightItem,
  LibrarySnapshot,
  ListeningProgressItem,
  PasskeySummary,
  QuoteReplyItem,
  ReadingProgressItem,
  addPasskey as apiAddPasskey,
  deletePasskey as apiDeletePasskey,
  fetchMe,
  loginWithPasskey as apiLoginWithPasskey,
  logoutSession,
  registerWithPasskey as apiRegisterWithPasskey,
  syncServerLibrary,
  updateDisplayName as apiUpdateDisplayName,
} from './passkeyApi';
import { ReaderSettings, loadReaderSettings, saveReaderSettings } from '../reader/readerSettings';

const SESSION_STORAGE_KEY = 'philosophers_passkey_session_v1';
const LIBRARY_STORAGE_KEY = 'philosophers_local_library_v1';
const LEGACY_READER_PROGRESS_KEY = 'philosophers_reader_progress_v1';

interface StoredSession {
  token: string;
  user: AccountSummary;
  passkeys: PasskeySummary[];
}

export interface LocalLibraryState {
  readingProgress: Record<number, ReadingProgressItem>;
  listeningProgress: Record<string, ListeningProgressItem>;
  quoteReplies: QuoteReplyItem[];
  highlights: HighlightItem[];
  favoriteQuotes: Record<string, FavoriteQuoteItem>;
  favoritePhilosophers: Record<string, FavoritePhilosopherItem>;
  pendingRemovedQuoteIds: string[];
  pendingRemovedPhilosopherIds: string[];
  readerSettingsUpdatedAt: number;
}

function emptyLocalLibrary(): LocalLibraryState {
  return {
    readingProgress: {},
    listeningProgress: {},
    quoteReplies: [],
    highlights: [],
    favoriteQuotes: {},
    favoritePhilosophers: {},
    pendingRemovedQuoteIds: [],
    pendingRemovedPhilosopherIds: [],
    readerSettingsUpdatedAt: 0,
  };
}

function loadStoredSession(): StoredSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredSession;
    if (!parsed?.token || !parsed?.user?.id) return null;
    return parsed;
  } catch {
    return null;
  }
}

function saveStoredSession(session: StoredSession | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (!session) {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
    } else {
      window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore storage quota errors
  }
}

function loadLocalLibrary(): LocalLibraryState {
  const base = emptyLocalLibrary();
  if (typeof window === 'undefined') return base;
  try {
    const raw = window.localStorage.getItem(LIBRARY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LocalLibraryState>;
      return {
        ...base,
        ...parsed,
        readingProgress: parsed.readingProgress ?? {},
        listeningProgress: parsed.listeningProgress ?? {},
        quoteReplies: Array.isArray(parsed.quoteReplies) ? parsed.quoteReplies : [],
        highlights: Array.isArray(parsed.highlights) ? parsed.highlights : [],
        favoriteQuotes: parsed.favoriteQuotes ?? {},
        favoritePhilosophers: parsed.favoritePhilosophers ?? {},
        pendingRemovedQuoteIds: Array.isArray(parsed.pendingRemovedQuoteIds)
          ? parsed.pendingRemovedQuoteIds
          : [],
        pendingRemovedPhilosopherIds: Array.isArray(parsed.pendingRemovedPhilosopherIds)
          ? parsed.pendingRemovedPhilosopherIds
          : [],
      };
    }
    // Migrate legacy book progress if present
    const legacyRaw = window.localStorage.getItem(LEGACY_READER_PROGRESS_KEY);
    if (legacyRaw) {
      const legacy = JSON.parse(legacyRaw) as Record<string, number>;
      const now = Date.now();
      for (const [idStr, offset] of Object.entries(legacy)) {
        const bookId = parseInt(idStr, 10);
        if (!Number.isNaN(bookId) && typeof offset === 'number' && offset > 0) {
          base.readingProgress[bookId] = {
            bookId,
            charOffset: offset,
            totalChars: 0,
            title: `Book #${bookId}`,
            updatedAt: now,
          };
        }
      }
    }
  } catch {
    // Ignore malformed local storage
  }
  return base;
}

function saveLocalLibrary(state: LocalLibraryState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LIBRARY_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Pure merge helper (latest `updatedAt` wins) so local + server snapshots reconcile deterministically.
 */
export function mergeLibraryWithServerSnapshot(
  local: LocalLibraryState,
  server: LibrarySnapshot
): { merged: LocalLibraryState; remoteSettings?: ReaderSettings } {
  const readingProgress: Record<number, ReadingProgressItem> = { ...local.readingProgress };
  for (const item of server.readingProgress) {
    const existing = readingProgress[item.bookId];
    if (!existing || item.updatedAt >= existing.updatedAt) {
      readingProgress[item.bookId] = item;
    }
  }

  const listeningProgress: Record<string, ListeningProgressItem> = { ...local.listeningProgress };
  for (const item of server.listeningProgress) {
    const existing = listeningProgress[item.audiobookId];
    if (!existing || item.updatedAt >= existing.updatedAt) {
      listeningProgress[item.audiobookId] = item;
    }
  }

  const replyMap = new Map<string, QuoteReplyItem>();
  for (const r of local.quoteReplies) replyMap.set(r.id, r);
  for (const r of server.quoteReplies) {
    const existing = replyMap.get(r.id);
    if (!existing || r.updatedAt >= existing.updatedAt) {
      replyMap.set(r.id, r);
    }
  }

  const highlightMap = new Map<string, HighlightItem>();
  for (const h of local.highlights) highlightMap.set(h.id, h);
  for (const h of server.highlights) {
    const existing = highlightMap.get(h.id);
    if (!existing || h.updatedAt >= existing.updatedAt) {
      highlightMap.set(h.id, h);
    }
  }

  const favoriteQuotes: Record<string, FavoriteQuoteItem> = {};
  for (const q of server.favoriteQuotes) {
    favoriteQuotes[q.id] = q;
  }

  const favoritePhilosophers: Record<string, FavoritePhilosopherItem> = {};
  for (const p of server.favoritePhilosophers) {
    favoritePhilosophers[p.id] = p;
  }

  let readerSettingsUpdatedAt = local.readerSettingsUpdatedAt;
  let remoteSettings: ReaderSettings | undefined;
  if (server.readerSettings && server.readerSettings.updatedAt > local.readerSettingsUpdatedAt) {
    try {
      const parsed = JSON.parse(server.readerSettings.settingsJson) as ReaderSettings;
      remoteSettings = parsed;
      readerSettingsUpdatedAt = server.readerSettings.updatedAt;
    } catch {
      // Ignore malformed settings JSON
    }
  }

  return {
    merged: {
      readingProgress,
      listeningProgress,
      quoteReplies: Array.from(replyMap.values()).sort((a, b) => b.createdAt - a.createdAt),
      highlights: Array.from(highlightMap.values()).sort((a, b) => b.createdAt - a.createdAt),
      favoriteQuotes,
      favoritePhilosophers,
      pendingRemovedQuoteIds: [],
      pendingRemovedPhilosopherIds: [],
      readerSettingsUpdatedAt,
    },
    remoteSettings,
  };
}

interface AccountContextValue {
  session: StoredSession | null;
  isSignedIn: boolean;
  isSyncing: boolean;
  lastSyncedAt: number | null;
  library: LocalLibraryState;
  activeReplies: QuoteReplyItem[];
  activeHighlights: HighlightItem[];
  // Auth
  signInWithPasskey: () => Promise<AuthSessionResponse>;
  registerWithPasskey: (displayName?: string) => Promise<AuthSessionResponse>;
  signOut: () => Promise<void>;
  updateDisplayName: (displayName: string) => Promise<void>;
  addAnotherPasskey: () => Promise<void>;
  removePasskey: (passkeyId: string) => Promise<void>;
  syncNow: (overrideToken?: string) => Promise<void>;
  // Library mutations (local-first + auto-sync when signed in)
  saveReadingProgress: (item: Omit<ReadingProgressItem, 'updatedAt'>) => void;
  saveListeningProgress: (item: Omit<ListeningProgressItem, 'updatedAt'>) => void;
  addQuoteReply: (input: {
    quoteId: string;
    quoteText: string;
    philosopherName: string;
    philosopherUsername: string;
    body: string;
  }) => QuoteReplyItem;
  updateQuoteReply: (replyId: string, body: string) => void;
  deleteQuoteReply: (replyId: string) => void;
  addHighlight: (input: {
    bookId: number;
    location: number;
    length: number;
    text: string;
    note?: string | null;
    bookTitle?: string | null;
    philosopherName?: string | null;
    philosopherUsername?: string | null;
  }) => HighlightItem;
  updateHighlightNote: (highlightId: string, note: string | null) => void;
  deleteHighlight: (highlightId: string) => void;
  isFavoriteQuote: (quoteId: string) => boolean;
  toggleFavoriteQuote: (quote: FavoriteQuoteItem) => void;
  isFavoritePhilosopher: (philosopherId: string) => boolean;
  toggleFavoritePhilosopher: (philosopher: FavoritePhilosopherItem) => void;
  recordReaderSettingsChange: (settings: ReaderSettings) => void;
}

const AccountContext = createContext<AccountContextValue | null>(null);

export const AccountProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<StoredSession | null>(() => loadStoredSession());
  const [library, setLibrary] = useState<LocalLibraryState>(() => loadLocalLibrary());
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);

  const sessionRef = useRef(session);
  sessionRef.current = session;
  const libraryRef = useRef(library);
  libraryRef.current = library;

  const syncTimerRef = useRef<number | null>(null);
  const syncInFlightRef = useRef(false);
  const syncQueuedRef = useRef(false);

  const persistLibrary = useCallback((updater: (prev: LocalLibraryState) => LocalLibraryState) => {
    setLibrary((prev) => {
      const next = updater(prev);
      libraryRef.current = next;
      saveLocalLibrary(next);
      return next;
    });
  }, []);

  const runSync = useCallback(
    async (overrideToken?: string) => {
      const token = overrideToken ?? sessionRef.current?.token;
      if (!token) return;
      if (syncInFlightRef.current) {
        syncQueuedRef.current = true;
        return;
      }

      syncInFlightRef.current = true;
      setIsSyncing(true);
      try {
        const cur = libraryRef.current;
        const currentReaderSettings = loadReaderSettings();
        const snapshot = await syncServerLibrary(token, {
          readingProgress: Object.values(cur.readingProgress),
          listeningProgress: Object.values(cur.listeningProgress),
          quoteReplies: cur.quoteReplies,
          highlights: cur.highlights,
          readerSettings:
            cur.readerSettingsUpdatedAt > 0
              ? {
                  settingsJson: JSON.stringify(currentReaderSettings),
                  updatedAt: cur.readerSettingsUpdatedAt,
                }
              : null,
          addedFavoriteQuoteIds: Object.keys(cur.favoriteQuotes),
          removedFavoriteQuoteIds: cur.pendingRemovedQuoteIds,
          addedFavoritePhilosopherIds: Object.keys(cur.favoritePhilosophers),
          removedFavoritePhilosopherIds: cur.pendingRemovedPhilosopherIds,
        });

        const { merged, remoteSettings } = mergeLibraryWithServerSnapshot(
          libraryRef.current,
          snapshot
        );
        if (remoteSettings) {
          saveReaderSettings(remoteSettings);
        }
        libraryRef.current = merged;
        saveLocalLibrary(merged);
        setLibrary(merged);
        setLastSyncedAt(Date.now());
      } catch (err: unknown) {
        const status = (err as { status?: number })?.status;
        if (status === 401) {
          saveStoredSession(null);
          sessionRef.current = null;
          setSession(null);
        }
      } finally {
        syncInFlightRef.current = false;
        setIsSyncing(false);
        if (syncQueuedRef.current) {
          syncQueuedRef.current = false;
          void runSync();
        }
      }
    },
    []
  );

  const scheduleSync = useCallback(() => {
    if (!sessionRef.current?.token) return;
    if (syncTimerRef.current !== null) {
      window.clearTimeout(syncTimerRef.current);
    }
    syncTimerRef.current = window.setTimeout(() => {
      syncTimerRef.current = null;
      void runSync();
    }, 700);
  }, [runSync]);

  // Verify existing session & sync on mount
  useEffect(() => {
    const token = sessionRef.current?.token;
    if (!token) return;
    let cancelled = false;
    fetchMe(token)
      .then((me) => {
        if (cancelled) return;
        const updated: StoredSession = { token, user: me.user, passkeys: me.passkeys };
        sessionRef.current = updated;
        saveStoredSession(updated);
        setSession(updated);
        void runSync(token);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const status = (err as { status?: number })?.status;
        if (status === 401) {
          sessionRef.current = null;
          saveStoredSession(null);
          setSession(null);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [runSync]);

  const applyAuthSession = useCallback(
    async (auth: AuthSessionResponse) => {
      const next: StoredSession = {
        token: auth.token,
        user: auth.user,
        passkeys: auth.passkeys,
      };
      sessionRef.current = next;
      saveStoredSession(next);
      setSession(next);
      await runSync(auth.token);
      return auth;
    },
    [runSync]
  );

  const signInWithPasskey = useCallback(async () => {
    const auth = await apiLoginWithPasskey();
    return applyAuthSession(auth);
  }, [applyAuthSession]);

  const registerWithPasskey = useCallback(
    async (displayName?: string) => {
      const auth = await apiRegisterWithPasskey(displayName);
      return applyAuthSession(auth);
    },
    [applyAuthSession]
  );

  const signOut = useCallback(async () => {
    const token = sessionRef.current?.token;
    if (syncTimerRef.current !== null) {
      window.clearTimeout(syncTimerRef.current);
      syncTimerRef.current = null;
    }
    if (token) {
      try {
        await logoutSession(token);
      } catch {
        // Always clear local session even if offline
      }
    }
    sessionRef.current = null;
    saveStoredSession(null);
    setSession(null);
  }, []);

  const updateDisplayName = useCallback(async (displayName: string) => {
    const token = sessionRef.current?.token;
    if (!token) return;
    const me = await apiUpdateDisplayName(token, displayName);
    const updated: StoredSession = { token, user: me.user, passkeys: me.passkeys };
    sessionRef.current = updated;
    saveStoredSession(updated);
    setSession(updated);
  }, []);

  const addAnotherPasskey = useCallback(async () => {
    const token = sessionRef.current?.token;
    if (!token) return;
    const me = await apiAddPasskey(token);
    const updated: StoredSession = { token, user: me.user, passkeys: me.passkeys };
    sessionRef.current = updated;
    saveStoredSession(updated);
    setSession(updated);
  }, []);

  const removePasskey = useCallback(async (passkeyId: string) => {
    const token = sessionRef.current?.token;
    if (!token) return;
    const me = await apiDeletePasskey(token, passkeyId);
    const updated: StoredSession = { token, user: me.user, passkeys: me.passkeys };
    sessionRef.current = updated;
    saveStoredSession(updated);
    setSession(updated);
  }, []);

  // MARK: - Local-First Library Mutations

  const saveReadingProgress = useCallback(
    (item: Omit<ReadingProgressItem, 'updatedAt'>) => {
      const updated: ReadingProgressItem = { ...item, updatedAt: Date.now() };
      persistLibrary((prev) => ({
        ...prev,
        readingProgress: {
          ...prev.readingProgress,
          [item.bookId]: updated,
        },
      }));
      scheduleSync();
    },
    [persistLibrary, scheduleSync]
  );

  const saveListeningProgress = useCallback(
    (item: Omit<ListeningProgressItem, 'updatedAt'>) => {
      const updated: ListeningProgressItem = { ...item, updatedAt: Date.now() };
      persistLibrary((prev) => ({
        ...prev,
        listeningProgress: {
          ...prev.listeningProgress,
          [item.audiobookId]: updated,
        },
      }));
      scheduleSync();
    },
    [persistLibrary, scheduleSync]
  );

  const addQuoteReply = useCallback(
    (input: {
      quoteId: string;
      quoteText: string;
      philosopherName: string;
      philosopherUsername: string;
      body: string;
    }): QuoteReplyItem => {
      const now = Date.now();
      const reply: QuoteReplyItem = {
        id: uuidv4(),
        quoteId: input.quoteId,
        quoteText: input.quoteText,
        philosopherName: input.philosopherName,
        philosopherUsername: input.philosopherUsername,
        body: input.body.trim(),
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
      };
      persistLibrary((prev) => ({
        ...prev,
        quoteReplies: [reply, ...prev.quoteReplies],
      }));
      scheduleSync();
      return reply;
    },
    [persistLibrary, scheduleSync]
  );

  const updateQuoteReply = useCallback(
    (replyId: string, body: string) => {
      const now = Date.now();
      persistLibrary((prev) => ({
        ...prev,
        quoteReplies: prev.quoteReplies.map((r) =>
          r.id === replyId ? { ...r, body: body.trim(), updatedAt: now } : r
        ),
      }));
      scheduleSync();
    },
    [persistLibrary, scheduleSync]
  );

  const deleteQuoteReply = useCallback(
    (replyId: string) => {
      const now = Date.now();
      persistLibrary((prev) => ({
        ...prev,
        quoteReplies: prev.quoteReplies.map((r) =>
          r.id === replyId ? { ...r, updatedAt: now, deletedAt: now } : r
        ),
      }));
      scheduleSync();
    },
    [persistLibrary, scheduleSync]
  );

  const addHighlight = useCallback(
    (input: {
      bookId: number;
      location: number;
      length: number;
      text: string;
      note?: string | null;
      bookTitle?: string | null;
      philosopherName?: string | null;
      philosopherUsername?: string | null;
    }): HighlightItem => {
      const now = Date.now();
      const highlight: HighlightItem = {
        id: uuidv4(),
        bookId: input.bookId,
        location: Math.max(0, input.location),
        length: Math.max(1, input.length),
        text: input.text,
        note: input.note?.trim() || null,
        bookTitle: input.bookTitle ?? null,
        philosopherName: input.philosopherName ?? null,
        philosopherUsername: input.philosopherUsername ?? null,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
      };
      persistLibrary((prev) => ({
        ...prev,
        highlights: [highlight, ...prev.highlights],
      }));
      scheduleSync();
      return highlight;
    },
    [persistLibrary, scheduleSync]
  );

  const updateHighlightNote = useCallback(
    (highlightId: string, note: string | null) => {
      const now = Date.now();
      persistLibrary((prev) => ({
        ...prev,
        highlights: prev.highlights.map((h) =>
          h.id === highlightId ? { ...h, note: note?.trim() || null, updatedAt: now } : h
        ),
      }));
      scheduleSync();
    },
    [persistLibrary, scheduleSync]
  );

  const deleteHighlight = useCallback(
    (highlightId: string) => {
      const now = Date.now();
      persistLibrary((prev) => ({
        ...prev,
        highlights: prev.highlights.map((h) =>
          h.id === highlightId ? { ...h, updatedAt: now, deletedAt: now } : h
        ),
      }));
      scheduleSync();
    },
    [persistLibrary, scheduleSync]
  );

  const isFavoriteQuote = useCallback(
    (quoteId: string) => Boolean(library.favoriteQuotes[quoteId]),
    [library.favoriteQuotes]
  );

  const toggleFavoriteQuote = useCallback(
    (quote: FavoriteQuoteItem) => {
      persistLibrary((prev) => {
        const exists = Boolean(prev.favoriteQuotes[quote.id]);
        if (exists) {
          const nextFavs = { ...prev.favoriteQuotes };
          delete nextFavs[quote.id];
          const removed = prev.pendingRemovedQuoteIds.includes(quote.id)
            ? prev.pendingRemovedQuoteIds
            : [...prev.pendingRemovedQuoteIds, quote.id];
          return {
            ...prev,
            favoriteQuotes: nextFavs,
            pendingRemovedQuoteIds: removed,
          };
        }
        return {
          ...prev,
          favoriteQuotes: { ...prev.favoriteQuotes, [quote.id]: quote },
          pendingRemovedQuoteIds: prev.pendingRemovedQuoteIds.filter((id) => id !== quote.id),
        };
      });
      scheduleSync();
    },
    [persistLibrary, scheduleSync]
  );

  const isFavoritePhilosopher = useCallback(
    (philosopherId: string) => Boolean(library.favoritePhilosophers[philosopherId]),
    [library.favoritePhilosophers]
  );

  const toggleFavoritePhilosopher = useCallback(
    (philosopher: FavoritePhilosopherItem) => {
      persistLibrary((prev) => {
        const exists = Boolean(prev.favoritePhilosophers[philosopher.id]);
        if (exists) {
          const nextFavs = { ...prev.favoritePhilosophers };
          delete nextFavs[philosopher.id];
          const removed = prev.pendingRemovedPhilosopherIds.includes(philosopher.id)
            ? prev.pendingRemovedPhilosopherIds
            : [...prev.pendingRemovedPhilosopherIds, philosopher.id];
          return {
            ...prev,
            favoritePhilosophers: nextFavs,
            pendingRemovedPhilosopherIds: removed,
          };
        }
        return {
          ...prev,
          favoritePhilosophers: { ...prev.favoritePhilosophers, [philosopher.id]: philosopher },
          pendingRemovedPhilosopherIds: prev.pendingRemovedPhilosopherIds.filter(
            (id) => id !== philosopher.id
          ),
        };
      });
      scheduleSync();
    },
    [persistLibrary, scheduleSync]
  );

  const recordReaderSettingsChange = useCallback(
    (settings: ReaderSettings) => {
      saveReaderSettings(settings);
      persistLibrary((prev) => ({
        ...prev,
        readerSettingsUpdatedAt: Date.now(),
      }));
      scheduleSync();
    },
    [persistLibrary, scheduleSync]
  );

  const activeReplies = useMemo(
    () => library.quoteReplies.filter((r) => !r.deletedAt),
    [library.quoteReplies]
  );

  const activeHighlights = useMemo(
    () => library.highlights.filter((h) => !h.deletedAt),
    [library.highlights]
  );

  const value = useMemo<AccountContextValue>(
    () => ({
      session,
      isSignedIn: Boolean(session?.token),
      isSyncing,
      lastSyncedAt,
      library,
      activeReplies,
      activeHighlights,
      signInWithPasskey,
      registerWithPasskey,
      signOut,
      updateDisplayName,
      addAnotherPasskey,
      removePasskey,
      syncNow: runSync,
      saveReadingProgress,
      saveListeningProgress,
      addQuoteReply,
      updateQuoteReply,
      deleteQuoteReply,
      addHighlight,
      updateHighlightNote,
      deleteHighlight,
      isFavoriteQuote,
      toggleFavoriteQuote,
      isFavoritePhilosopher,
      toggleFavoritePhilosopher,
      recordReaderSettingsChange,
    }),
    [
      session,
      isSyncing,
      lastSyncedAt,
      library,
      activeReplies,
      activeHighlights,
      signInWithPasskey,
      registerWithPasskey,
      signOut,
      updateDisplayName,
      addAnotherPasskey,
      removePasskey,
      runSync,
      saveReadingProgress,
      saveListeningProgress,
      addQuoteReply,
      updateQuoteReply,
      deleteQuoteReply,
      addHighlight,
      updateHighlightNote,
      deleteHighlight,
      isFavoriteQuote,
      toggleFavoriteQuote,
      isFavoritePhilosopher,
      toggleFavoritePhilosopher,
      recordReaderSettingsChange,
    ]
  );

  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
};

export function useAccount(): AccountContextValue {
  const ctx = useContext(AccountContext);
  if (!ctx) {
    throw new Error('useAccount must be used within an AccountProvider');
  }
  return ctx;
}
