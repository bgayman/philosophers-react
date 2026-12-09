import { TimedWord } from './narrationAligner';

export interface TranscriptEntry {
  words: TimedWord[];
  coveredStart: number;
  coveredEnd: number;
  isComplete: boolean;
}

const DB_NAME = 'philosophers_transcripts_v1';
const STORE_NAME = 'transcripts';
const memoryFallback = new Map<string, TranscriptEntry>();

function makeKey(audiobookId: string, sectionIndex: number): string {
  return `${audiobookId}-${sectionIndex}`;
}

function openDB(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function loadTranscriptEntry(
  audiobookId: string,
  sectionIndex: number
): Promise<TranscriptEntry | null> {
  const key = makeKey(audiobookId, sectionIndex);
  const mem = memoryFallback.get(key);
  if (mem) return mem;

  const db = await openDB();
  if (!db) return null;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => {
        const val = req.result as TranscriptEntry | undefined;
        if (val && Array.isArray(val.words)) {
          memoryFallback.set(key, val);
          resolve(val);
        } else {
          resolve(null);
        }
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveTranscriptEntry(
  audiobookId: string,
  sectionIndex: number,
  entry: TranscriptEntry
): Promise<void> {
  const key = makeKey(audiobookId, sectionIndex);
  memoryFallback.set(key, entry);

  const db = await openDB();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(entry, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}
