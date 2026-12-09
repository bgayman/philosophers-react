import { ActiveAudiobookMeta } from '../audiobook/gutenbergText';
import {
  TranscriberUnavailableError,
  fetchPrecomputedTranscript,
  transcribeAudiobookSection,
} from './audiobookTranscriber';
import {
  CharRange,
  NarrationAligner,
  SectionAlignment,
  TimedWord,
  bookWordAtTime,
  timeAtBookWord,
} from './narrationAligner';
import { ReaderDocument } from './readerDocument';
import {
  TranscriptEntry,
  loadTranscriptEntry,
  saveTranscriptEntry,
} from './transcriptStore';

export type NarrationStatus =
  | 'preparing'
  | 'loading-model'
  | 'matching'
  | 'following'
  | 'unmatched'
  | 'elsewhere'
  | 'unavailable';

interface SectionState {
  phase: 'idle' | 'transcribing' | 'completed' | 'failed';
  jobId: number;
  abortController: AbortController | null;
  entry: TranscriptEntry | null;
  alignment: SectionAlignment | null;
  failureReason: string | null;
}

const MINIMUM_MATCH_RATE = 0.25;

function mergeTimedWords(a: TimedWord[], b: TimedWord[]): TimedWord[] {
  const seen = new Set<string>();
  const combined = [...a, ...b].sort((x, y) => x.start - y.start);
  const out: TimedWord[] = [];
  for (const w of combined) {
    const key = `${Math.round(w.start * 100)}-${w.text}`;
    if (!seen.has(key)) {
      seen.add(key);
      out.push(w);
    }
  }
  return out;
}

/**
 * TypeScript port of iOS `Philosophers/NarrationController.swift`.
 * Coordinates Whisper Web Worker transcription, IndexedDB caching, and incremental
 * `NarrationAligner` matching for the active audiobook sections reading a book.
 */
export class NarrationController {
  readonly audiobook: ActiveAudiobookMeta;
  readonly sectionStart: number;
  readonly sectionEnd: number;

  private aligner: NarrationAligner | null = null;
  private sectionStates = new Map<number, SectionState>();
  private currentSection: number | null = null;
  private nextJobId = 1;
  private destroyed = false;

  private _status: NarrationStatus = 'preparing';
  private _modelProgress: number | null = null;
  onChange: (() => void) | null = null;

  constructor(audiobook: ActiveAudiobookMeta, sectionStart: number, sectionEnd: number) {
    this.audiobook = audiobook;
    this.sectionStart = sectionStart;
    this.sectionEnd = sectionEnd;
  }

  get status(): NarrationStatus {
    return this._status;
  }

  get modelProgress(): number | null {
    return this._modelProgress;
  }

  get failureReason(): string | null {
    if (this.currentSection === null) return null;
    if (!this.inSectionRange(this.currentSection)) {
      return 'This part of the recording reads a different text.';
    }
    const state = this.sectionStates.get(this.currentSection);
    if (state?.failureReason) return state.failureReason;
    if (this._status === 'unmatched') {
      return "The narration in this part couldn't be found in the text. It may be an introduction or a different edition.";
    }
    return null;
  }

  inSectionRange(section: number): boolean {
    return section >= this.sectionStart && section < this.sectionEnd;
  }

  setDocument(doc: ReaderDocument): void {
    if (this.destroyed) return;
    this.aligner = NarrationAligner.fromReaderDocument(doc);
    const keys = Array.from(this.sectionStates.keys()).sort((a, b) => a - b);
    for (const sec of keys) {
      this.realign(sec);
    }
    this.refreshStatus();
    if (this.currentSection !== null) {
      this.update(this.currentSection, 0);
    }
    this.onChange?.();
  }

  update(section: number, time: number): void {
    if (this.destroyed) return;
    this.currentSection = section;
    this.refreshStatus();
    if (!this.inSectionRange(section) || !this.aligner) return;

    this.cancelJobsOutsideWindow(section);
    const state = this.sectionStates.get(section);
    if (state?.failureReason) return;

    this.transcribe(section, time);
    // Only pre-warm the next section once the current section has already aligned or completed,
    // avoiding parallel multi-megabyte MP3 downloads and PCM decodes on the browser fallback path.
    if (
      this.inSectionRange(section + 1) &&
      (this.isFollowing(section) || state?.phase === 'completed')
    ) {
      this.transcribe(section + 1, 0);
    }
  }

  characterRange(section: number, time: number): CharRange | null {
    if (!this.aligner) return null;
    const alignment = this.sectionStates.get(section)?.alignment;
    if (!alignment || alignment.matchRate < MINIMUM_MATCH_RATE) return null;
    const wordIdx = bookWordAtTime(alignment, time);
    if (wordIdx === null || wordIdx < 0 || wordIdx >= this.aligner.ranges.length) return null;
    return this.aligner.ranges[wordIdx];
  }

  positionOfCharacter(charIndex: number): { section: number; time: number } | null {
    if (!this.aligner) return null;
    const wordIdx = this.aligner.bookWordContainingCharacter(charIndex);
    if (wordIdx === null) return null;
    const sorted = Array.from(this.sectionStates.entries()).sort((a, b) => a[0] - b[0]);
    for (const [sec, state] of sorted) {
      const alignment = state.alignment;
      if (!alignment || alignment.matchRate < MINIMUM_MATCH_RATE) continue;
      const time = timeAtBookWord(alignment, wordIdx);
      if (time !== null) return { section: sec, time };
    }
    return null;
  }

  async resync(currentTime: number): Promise<boolean> {
    if (this.destroyed || this.currentSection === null || !this.inSectionRange(this.currentSection)) {
      return false;
    }
    const section = this.currentSection;
    const existing = this.sectionStates.get(section);
    if (existing?.phase === 'failed') {
      this.sectionStates.set(section, {
        phase: 'idle',
        jobId: 0,
        abortController: null,
        entry: existing.entry,
        alignment: null,
        failureReason: null,
      });
    }
    this.realign(section, false);
    if (!this.isFollowing(section)) {
      this.transcribe(section, currentTime);
    }
    this.refreshStatus();
    return this.isFollowing(section);
  }

  destroy(): void {
    this.destroyed = true;
    this.sectionStates.forEach((state) => {
      state.abortController?.abort();
    });
    this.sectionStates.clear();
    this.onChange = null;
  }

  private isFollowing(section: number): boolean {
    const rate = this.sectionStates.get(section)?.alignment?.matchRate ?? 0;
    return rate >= MINIMUM_MATCH_RATE;
  }

  private deriveStatus(): NarrationStatus {
    if (this.currentSection === null) {
      return this.aligner ? 'matching' : 'preparing';
    }
    if (!this.inSectionRange(this.currentSection)) return 'elsewhere';
    if (!this.aligner) return 'preparing';

    const state = this.sectionStates.get(this.currentSection);
    if (!state || state.phase === 'idle') {
      return this._modelProgress !== null ? 'loading-model' : 'matching';
    }
    if (state.phase === 'failed') return 'unavailable';
    if (state.phase === 'transcribing') {
      if (state.alignment && state.alignment.matchRate >= MINIMUM_MATCH_RATE) {
        return 'following';
      }
      return this._modelProgress !== null ? 'loading-model' : 'matching';
    }
    // completed
    if (state.alignment && state.alignment.matchRate >= MINIMUM_MATCH_RATE) {
      return 'following';
    }
    return 'unmatched';
  }

  private refreshStatus(): void {
    const next = this.deriveStatus();
    if (next !== this._status) {
      this._status = next;
      this.onChange?.();
    }
  }

  private cancelJobsOutsideWindow(section: number): void {
    const keep = new Set([section, section + 1]);
    this.sectionStates.forEach((state, sec) => {
      if (keep.has(sec)) return;
      if (state.phase === 'transcribing') {
        state.abortController?.abort();
        if (state.entry?.isComplete) {
          this.sectionStates.set(sec, {
            phase: 'completed',
            jobId: 0,
            abortController: null,
            entry: state.entry,
            alignment: state.alignment,
            failureReason: null,
          });
        } else {
          this.sectionStates.set(sec, {
            phase: 'idle',
            jobId: 0,
            abortController: null,
            entry: state.entry,
            alignment: state.alignment,
            failureReason: null,
          });
        }
      }
    });
  }

  private isActiveJob(section: number, jobId: number): boolean {
    if (this.destroyed) return false;
    const state = this.sectionStates.get(section);
    return state?.phase === 'transcribing' && state.jobId === jobId;
  }

  private transcribe(section: number, fromTime: number): void {
    const existing = this.sectionStates.get(section);
    if (
      existing &&
      (existing.phase === 'transcribing' ||
        existing.phase === 'completed' ||
        existing.phase === 'failed')
    ) {
      return;
    }

    const jobId = this.nextJobId++;
    const abortController = new AbortController();
    this.sectionStates.set(section, {
      phase: 'transcribing',
      jobId,
      abortController,
      entry: existing?.entry ?? null,
      alignment: existing?.alignment ?? null,
      failureReason: null,
    });
    this.refreshStatus();

    const run = async () => {
      try {
        let entry = this.sectionStates.get(section)?.entry ?? null;
        if (!entry) {
          const saved = await loadTranscriptEntry(this.audiobook.id, section);
          if (!this.isActiveJob(section, jobId)) return;
          if (saved) {
            entry = saved;
            if (saved.isComplete) {
              this.sectionStates.set(section, {
                phase: 'completed',
                jobId: 0,
                abortController: null,
                entry: saved,
                alignment: null,
                failureReason: null,
              });
              this.realign(section);
              this.refreshStatus();
              return;
            }
            const cur = this.sectionStates.get(section);
            if (cur) cur.entry = saved;
            this.realign(section);
          }
        }

        if (!this.isActiveJob(section, jobId)) return;

        // 2. Check for a pre-computed word-timestamp transcript hosted on Tigris (<50 ms, zero model download).
        if (!entry || !entry.isComplete) {
          const precomputed = await fetchPrecomputedTranscript(
            this.audiobook.id,
            section,
            abortController.signal
          );
          if (!this.isActiveJob(section, jobId)) return;
          if (precomputed && precomputed.words.length > 0) {
            const precomputedEntry: TranscriptEntry = {
              words: precomputed.words,
              coveredStart: 0,
              coveredEnd: precomputed.duration,
              isComplete: true,
            };
            this.sectionStates.set(section, {
              phase: 'completed',
              jobId: 0,
              abortController: null,
              entry: precomputedEntry,
              alignment: null,
              failureReason: null,
            });
            this.realign(section);
            this.refreshStatus();
            await saveTranscriptEntry(this.audiobook.id, section, precomputedEntry);
            if (
              section === this.currentSection &&
              this.inSectionRange(section + 1)
            ) {
              this.transcribe(section + 1, 0);
            }
            return;
          }
        }

        const sectionLanguage =
          this.audiobook.sections[section]?.language || this.audiobook.language || 'English';

        let workingEntry: TranscriptEntry = entry ?? {
          words: [],
          coveredStart: fromTime,
          coveredEnd: fromTime,
          isComplete: false,
        };

        const { duration } = await transcribeAudiobookSection({
          audiobookId: this.audiobook.id,
          sectionIndex: section,
          language: sectionLanguage,
          fromTime,
          coveredStart: workingEntry.coveredStart,
          coveredEnd: workingEntry.coveredEnd,
          hasExistingWords: workingEntry.words.length > 0,
          signal: abortController.signal,
          callbacks: {
            onModelProgress: (percent) => {
              if (!this.isActiveJob(section, jobId)) return;
              this._modelProgress = percent;
              this.refreshStatus();
              this.onChange?.();
            },
            onModelReady: () => {
              if (!this.isActiveJob(section, jobId)) return;
              this._modelProgress = null;
              this.refreshStatus();
              this.onChange?.();
            },
            onSlice: (sliceWords, sliceStart, sliceEnd) => {
              if (!this.isActiveJob(section, jobId)) return;
              this._modelProgress = null;
              const merged = mergeTimedWords(workingEntry.words, sliceWords);
              workingEntry = {
                words: merged,
                coveredStart:
                  workingEntry.words.length === 0
                    ? sliceStart
                    : Math.min(workingEntry.coveredStart, sliceStart),
                coveredEnd:
                  workingEntry.words.length === 0
                    ? sliceEnd
                    : Math.max(workingEntry.coveredEnd, sliceEnd),
                isComplete: false,
              };
              const cur = this.sectionStates.get(section);
              if (cur && cur.jobId === jobId) {
                cur.entry = workingEntry;
              }
              this.realign(section);
            },
          },
        });

        if (!this.isActiveJob(section, jobId)) return;
        this._modelProgress = null;
        workingEntry = {
          words: workingEntry.words,
          coveredStart: 0,
          coveredEnd: Math.max(workingEntry.coveredEnd, duration),
          isComplete: true,
        };
        const currentAlignment = this.sectionStates.get(section)?.alignment ?? null;
        this.sectionStates.set(section, {
          phase: 'completed',
          jobId: 0,
          abortController: null,
          entry: workingEntry,
          alignment: currentAlignment,
          failureReason: null,
        });
        this.realign(section);
        this.refreshStatus();
        await saveTranscriptEntry(this.audiobook.id, section, workingEntry);
      } catch (err: unknown) {
        if (!this.isActiveJob(section, jobId)) return;
        if (err instanceof DOMException && err.name === 'AbortError') {
          const cur = this.sectionStates.get(section);
          this.sectionStates.set(section, {
            phase: 'idle',
            jobId: 0,
            abortController: null,
            entry: cur?.entry ?? null,
            alignment: cur?.alignment ?? null,
            failureReason: null,
          });
          this.refreshStatus();
          return;
        }
        this._modelProgress = null;
        const reason =
          err instanceof TranscriberUnavailableError
            ? err.message
            : err instanceof Error
            ? `The narration couldn't be synced: ${err.message}`
            : "The narration couldn't be synced.";
        this.sectionStates.set(section, {
          phase: 'failed',
          jobId: 0,
          abortController: null,
          entry: this.sectionStates.get(section)?.entry ?? null,
          alignment: null,
          failureReason: reason,
        });
        this.refreshStatus();
        this.onChange?.();
      }
    };

    void run();
  }

  private realign(section: number, usingHint = true): void {
    if (!this.aligner) {
      this.refreshStatus();
      return;
    }
    const state = this.sectionStates.get(section);
    const words = state?.entry?.words;
    if (!state || !words || words.length === 0) {
      this.refreshStatus();
      return;
    }

    const prevAlignment = this.sectionStates.get(section - 1)?.alignment;
    const hint =
      usingHint && prevAlignment && prevAlignment.matchRate >= MINIMUM_MATCH_RATE
        ? prevAlignment.lastBookWord
        : null;
    const prevLastBookWord = state.alignment?.lastBookWord ?? null;
    const alignment = this.aligner.align(words, hint);
    state.alignment = alignment;

    if (
      (alignment?.lastBookWord ?? null) !== prevLastBookWord &&
      (this.sectionStates.get(section + 1)?.entry?.words.length ?? 0) > 0
    ) {
      this.realign(section + 1, true);
    }

    this.refreshStatus();
    this.onChange?.();
  }
}
