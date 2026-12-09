import { TimedWord } from './narrationAligner';

const API_BASE = 'https://philosophersapi.com';
const TRANSCRIPTS_BASE = 'https://philosophers-transcripts.t3.tigrisblob.io';
const SAMPLE_RATE = 16000;
const SLICE_SECONDS = 25;
const SLICE_OVERLAP_SECONDS = 2;

export class TranscriberUnavailableError extends Error {
  constructor(message = 'Speech recognition is unavailable in this browser.') {
    super(message);
    this.name = 'TranscriberUnavailableError';
  }
}

export interface TranscribeProgressCallbacks {
  onModelProgress?: (percent: number) => void;
  onModelReady?: () => void;
  onSlice?: (words: TimedWord[], sliceStart: number, sliceEnd: number) => void;
}

interface WorkerResponseMessage {
  type: 'model-progress' | 'model-ready' | 'slice-complete' | 'slice-error';
  jobId: string;
  sliceId?: number;
  progress?: number;
  words?: TimedWord[];
  error?: string;
}

let sharedWorker: Worker | null = null;
let workerQueue: Promise<void> = Promise.resolve();

function getWorker(): Worker {
  if (typeof Worker === 'undefined') {
    throw new TranscriberUnavailableError('Web Workers are not supported in this browser.');
  }
  if (!sharedWorker) {
    const publicUrl = (process.env.PUBLIC_URL || '').replace(/\/$/, '');
    sharedWorker = new Worker(`${publicUrl}/narration-worker.js`, { type: 'module' });
  }
  return sharedWorker;
}

async function decodeTo16kMonoPCM(arrayBuffer: ArrayBuffer): Promise<Float32Array> {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) {
    throw new TranscriberUnavailableError('Web Audio API is unavailable in this browser.');
  }

  let audioBuffer: AudioBuffer;
  const ctx = new AudioCtx({ sampleRate: SAMPLE_RATE });
  try {
    audioBuffer = await ctx.decodeAudioData(arrayBuffer.slice(0));
  } finally {
    ctx.close().catch(() => {});
  }

  if (audioBuffer.sampleRate === SAMPLE_RATE && audioBuffer.numberOfChannels === 1) {
    return new Float32Array(audioBuffer.getChannelData(0));
  }

  // Mix down to mono and resample to 16 kHz via OfflineAudioContext.
  const targetLength = Math.max(1, Math.ceil(audioBuffer.duration * SAMPLE_RATE));
  const OfflineCtx =
    window.OfflineAudioContext ||
    (window as unknown as { webkitOfflineAudioContext?: typeof OfflineAudioContext })
      .webkitOfflineAudioContext;

  if (OfflineCtx) {
    const offline = new OfflineCtx(1, targetLength, SAMPLE_RATE);
    const source = offline.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(offline.destination);
    source.start(0);
    const rendered = await offline.startRendering();
    return new Float32Array(rendered.getChannelData(0));
  }

  // Linear resampling fallback if OfflineAudioContext is unavailable.
  const ch0 = audioBuffer.getChannelData(0);
  const ratio = audioBuffer.sampleRate / SAMPLE_RATE;
  const out = new Float32Array(targetLength);
  for (let i = 0; i < targetLength; i++) {
    const srcIdx = i * ratio;
    const lo = Math.floor(srcIdx);
    const hi = Math.min(lo + 1, ch0.length - 1);
    const frac = srcIdx - lo;
    out[i] = ch0[lo] * (1 - frac) + ch0[hi] * frac;
  }
  return out;
}

function buildStretchSlices(
  startSeconds: number,
  endSeconds: number
): Array<{ start: number; end: number }> {
  const slices: Array<{ start: number; end: number }> = [];
  if (endSeconds <= startSeconds) return slices;
  let cursor = startSeconds;
  while (cursor < endSeconds) {
    const sliceEnd = Math.min(endSeconds, cursor + SLICE_SECONDS);
    slices.push({ start: cursor, end: sliceEnd });
    if (sliceEnd >= endSeconds) break;
    cursor = Math.max(cursor + 1, sliceEnd - SLICE_OVERLAP_SECONDS);
  }
  return slices;
}

function runWorkerSlice(
  worker: Worker,
  jobId: string,
  sliceId: number,
  pcm: Float32Array,
  offsetSeconds: number,
  language: string | null | undefined,
  signal: AbortSignal,
  callbacks: TranscribeProgressCallbacks
): Promise<TimedWord[]> {
  return new Promise<TimedWord[]>((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }

    const cleanup = () => {
      worker.removeEventListener('message', onMessage);
      worker.removeEventListener('error', onError);
      signal.removeEventListener('abort', onAbort);
    };

    const onAbort = () => {
      worker.postMessage({ type: 'cancel', jobId });
      cleanup();
      reject(new DOMException('Aborted', 'AbortError'));
    };

    const onError = (err: ErrorEvent) => {
      cleanup();
      reject(new Error(err.message || 'Speech recognition worker failed.'));
    };

    const onMessage = (event: MessageEvent<WorkerResponseMessage>) => {
      const msg = event.data;
      if (!msg || msg.jobId !== jobId) return;
      if (msg.type === 'model-progress' && typeof msg.progress === 'number') {
        callbacks.onModelProgress?.(msg.progress);
      } else if (msg.type === 'model-ready') {
        callbacks.onModelReady?.();
      } else if (msg.type === 'slice-complete' && msg.sliceId === sliceId) {
        cleanup();
        resolve(msg.words ?? []);
      } else if (msg.type === 'slice-error' && msg.sliceId === sliceId) {
        cleanup();
        reject(new Error(msg.error || 'Transcription error'));
      }
    };

    worker.addEventListener('message', onMessage);
    worker.addEventListener('error', onError);
    signal.addEventListener('abort', onAbort, { once: true });

    const transferCopy = new Float32Array(pcm);
    worker.postMessage(
      {
        type: 'transcribe-slice',
        jobId,
        sliceId,
        pcm: transferCopy,
        offsetSeconds,
        language: language ?? null,
      },
      [transferCopy.buffer]
    );
  });
}

function enqueueWorkerSlice(
  worker: Worker,
  jobId: string,
  sliceId: number,
  subPcm: Float32Array,
  offsetSeconds: number,
  language: string | null | undefined,
  signal: AbortSignal,
  callbacks: TranscribeProgressCallbacks
): Promise<TimedWord[]> {
  return new Promise<TimedWord[]>((resolve, reject) => {
    workerQueue = workerQueue
      .catch(() => {})
      .then(async () => {
        try {
          const words = await runWorkerSlice(
            worker,
            jobId,
            sliceId,
            subPcm,
            offsetSeconds,
            language,
            signal,
            callbacks
          );
          resolve(words);
        } catch (err) {
          reject(err);
        }
      });
  });
}

export function audiobookSectionAudioUrl(audiobookId: string, sectionIndex: number): string {
  return `${API_BASE}/api/audiobooks/${encodeURIComponent(audiobookId)}/sections/${sectionIndex}/audio`;
}

export function precomputedTranscriptUrl(audiobookId: string, sectionIndex: number): string {
  return `${TRANSCRIPTS_BASE}/${encodeURIComponent(audiobookId)}/${sectionIndex}.json`;
}

interface CompactTranscriptPayload {
  d?: number;
  w?: Array<[string, number, number]>;
  duration?: number;
  words?: TimedWord[];
}

/**
 * Checks for a pre-computed word-timestamp transcript hosted on Tigris (`philosophers-transcripts`).
 * Returns `null` cleanly on 404 or network failure so the caller can fall back to in-browser Whisper.
 */
export async function fetchPrecomputedTranscript(
  audiobookId: string,
  sectionIndex: number,
  signal: AbortSignal
): Promise<{ words: TimedWord[]; duration: number } | null> {
  try {
    const res = await fetch(precomputedTranscriptUrl(audiobookId, sectionIndex), { signal });
    if (!res.ok) return null;
    const data = (await res.json()) as CompactTranscriptPayload;
    let words: TimedWord[] = [];
    if (Array.isArray(data?.w)) {
      words = data.w
        .filter(
          (item): item is [string, number, number] =>
            Array.isArray(item) &&
            item.length >= 3 &&
            typeof item[0] === 'string' &&
            typeof item[1] === 'number' &&
            typeof item[2] === 'number'
        )
        .map(([text, start, end]) => ({ text, start, end }));
    } else if (Array.isArray(data?.words)) {
      words = data.words.filter(
        (w) =>
          w &&
          typeof w.text === 'string' &&
          typeof w.start === 'number' &&
          typeof w.end === 'number'
      );
    }
    if (words.length === 0) return null;
    const lastEnd = words[words.length - 1].end;
    const duration =
      typeof data.d === 'number' && Number.isFinite(data.d)
        ? data.d
        : typeof data.duration === 'number' && Number.isFinite(data.duration)
        ? data.duration
        : lastEnd;
    return { words, duration: Math.max(duration, lastEnd) };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    return null;
  }
}

/**
 * Fetches a section's MP3 via the CORS-safe Philosophers API proxy, decodes to 16 kHz mono PCM,
 * and runs Whisper in a Web Worker in 25-second slices starting from `fromTime` onward, then
 * circles back to `0 .. fromTime`.
 */
export async function transcribeAudiobookSection(params: {
  audiobookId: string;
  sectionIndex: number;
  language?: string | null;
  fromTime: number;
  coveredStart?: number;
  coveredEnd?: number;
  hasExistingWords?: boolean;
  signal: AbortSignal;
  callbacks: TranscribeProgressCallbacks;
}): Promise<{ words: TimedWord[]; duration: number }> {
  const {
    audiobookId,
    sectionIndex,
    language,
    fromTime,
    coveredStart,
    coveredEnd,
    hasExistingWords,
    signal,
    callbacks,
  } = params;

  const worker = getWorker();
  const url = audiobookSectionAudioUrl(audiobookId, sectionIndex);
  const res = await fetch(url, { signal });
  if (!res.ok) {
    throw new Error(`Could not load audio for sync (HTTP ${res.status}).`);
  }
  const arrayBuffer = await res.arrayBuffer();
  if (signal.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }

  const pcm = await decodeTo16kMonoPCM(arrayBuffer);
  if (signal.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }

  const duration = pcm.length / SAMPLE_RATE;
  const stretches: Array<{ start: number; end: number }> = [];
  if (!hasExistingWords) {
    const pivot = Math.max(0, Math.min(duration, fromTime - 5));
    stretches.push({ start: pivot, end: duration });
    if (pivot > 0.5) {
      stretches.push({ start: 0, end: pivot });
    }
  } else {
    const hi = Math.max(0, Math.min(duration, coveredEnd ?? 0));
    const lo = Math.max(0, Math.min(duration, coveredStart ?? 0));
    if (hi < duration - 0.5) stretches.push({ start: hi, end: duration });
    if (lo > 0.5) stretches.push({ start: 0, end: lo });
  }

  const jobId = `${audiobookId}-${sectionIndex}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const allWords: TimedWord[] = [];
  let sliceId = 0;

  for (const stretch of stretches) {
    const slices = buildStretchSlices(stretch.start, stretch.end);
    for (const slice of slices) {
      if (signal.aborted) {
        throw new DOMException('Aborted', 'AbortError');
      }
      const startSample = Math.max(0, Math.floor(slice.start * SAMPLE_RATE));
      const endSample = Math.min(pcm.length, Math.ceil(slice.end * SAMPLE_RATE));
      if (endSample - startSample < SAMPLE_RATE * 0.25) continue;

      const subPcm = pcm.subarray(startSample, endSample);
      const currentSliceId = sliceId++;

      // Serialize worker execution so concurrent pre-transcriptions never interleave inside one worker.
      const sliceWords = await enqueueWorkerSlice(
        worker,
        jobId,
        currentSliceId,
        subPcm,
        slice.start,
        language,
        signal,
        callbacks
      );

      if (signal.aborted) {
        throw new DOMException('Aborted', 'AbortError');
      }
      if (sliceWords.length > 0) {
        allWords.push(...sliceWords);
      }
      callbacks.onSlice?.(sliceWords, slice.start, slice.end);
    }
  }

  return { words: allWords, duration };
}
