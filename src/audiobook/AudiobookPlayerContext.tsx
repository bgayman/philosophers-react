import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useAccount } from '../account/AccountContext';
import { ActiveAudiobookMeta, AudiobookSectionItem, sortAudiobookSections } from './gutenbergText';
import { usePictureInPicture } from './pictureInPicture';

export const PLAYBACK_RATES = [1, 1.25, 1.5, 1.75, 2, 2.5, 3];

export interface AudiobookPlayerContextValue {
  audiobook: ActiveAudiobookMeta | null;
  sectionIndex: number;
  currentSection: AudiobookSectionItem | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  playbackRate: number;
  audioRef: React.RefObject<HTMLAudioElement>;
  playAudiobookSection: (
    meta: ActiveAudiobookMeta,
    sectionIndex: number,
    startSeconds?: number,
    autoplay?: boolean
  ) => void;
  selectSection: (sectionIndex: number, startSeconds?: number, autoplay?: boolean) => void;
  togglePlayPause: () => void;
  seek: (seconds: number) => void;
  skip: (deltaSeconds: number) => void;
  setPlaybackRate: (rate: number) => void;
  cyclePlaybackRate: () => void;
  persistCurrentPosition: (force?: boolean) => void;
  stop: () => void;
  /** The cover and titles in a floating window, where the browser can do it. */
  pictureInPicture: { supported: boolean; active: boolean; toggle: () => void };
}

const AudiobookPlayerContext = createContext<AudiobookPlayerContextValue | null>(null);

export const AudiobookPlayerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { saveListeningProgress } = useAccount();
  const audioRef = useRef<HTMLAudioElement>(null);

  const [audiobook, setAudiobook] = useState<ActiveAudiobookMeta | null>(null);
  const [sectionIndex, setSectionIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [playbackRate, setPlaybackRateState] = useState<number>(1);

  const audiobookRef = useRef<ActiveAudiobookMeta | null>(null);
  const sectionIndexRef = useRef<number>(0);
  const playbackRateRef = useRef<number>(1);
  const lastSavedSecondRef = useRef<number>(-10);
  const pendingSeekRef = useRef<number | null>(null);
  const shouldAutoPlayRef = useRef<boolean>(false);

  useEffect(() => {
    audiobookRef.current = audiobook;
  }, [audiobook]);

  useEffect(() => {
    sectionIndexRef.current = sectionIndex;
  }, [sectionIndex]);

  const persistCurrentPosition = useCallback(
    (force = false) => {
      const book = audiobookRef.current;
      const audio = audioRef.current;
      if (!book || !audio || !audio.src) return;
      const secIdx = sectionIndexRef.current;
      const section = book.sections[secIdx];
      if (!section) return;

      const currentSec = Number.isFinite(audio.currentTime) ? audio.currentTime : 0;
      if (!force && Math.abs(currentSec - lastSavedSecondRef.current) < 5) return;
      lastSavedSecondRef.current = currentSec;

      let priorSeconds = 0;
      for (let i = 0; i < secIdx; i++) {
        priorSeconds += parseInt(book.sections[i]?.playtime ?? '0', 10) || 0;
      }
      const totalDuration =
        book.totalTimeSecs ||
        book.sections.reduce((acc, s) => acc + (parseInt(s.playtime ?? '0', 10) || 0), 0);

      saveListeningProgress({
        audiobookId: book.id,
        sectionIndex: secIdx,
        sectionTitle: section.title ?? null,
        secondsIn: currentSec,
        totalSecondsElapsed: priorSeconds + currentSec,
        totalDuration,
        title: book.title,
        philosopherName: book.philosopherName,
        philosopherUsername: book.philosopherUsername,
      });
    },
    [saveListeningProgress]
  );

  const loadSectionIntoAudio = useCallback(
    (meta: ActiveAudiobookMeta, idx: number, startSeconds = 0, autoplay = true) => {
      const audio = audioRef.current;
      const sorted = sortAudiobookSections(meta.sections);
      const normalizedMeta: ActiveAudiobookMeta = { ...meta, sections: sorted };
      const target = sorted[idx];
      if (!audio || !target?.listenURL) return;

      const sameBook = audiobookRef.current?.id === normalizedMeta.id;
      const sameSection = sameBook && sectionIndexRef.current === idx && audio.src === target.listenURL;

      audiobookRef.current = normalizedMeta;
      sectionIndexRef.current = idx;
      setAudiobook(normalizedMeta);
      setSectionIndex(idx);

      if (sameSection) {
        if (startSeconds >= 0 && Math.abs((audio.currentTime || 0) - startSeconds) > 0.35) {
          audio.currentTime = startSeconds;
          setCurrentTime(startSeconds);
        }
        if (autoplay) {
          shouldAutoPlayRef.current = true;
          audio.defaultPlaybackRate = playbackRateRef.current;
          audio.playbackRate = playbackRateRef.current;
          audio.play().catch(() => {});
          setIsPlaying(true);
        }
        return;
      }

      const rate = playbackRateRef.current;
      pendingSeekRef.current = startSeconds > 0 ? startSeconds : null;
      shouldAutoPlayRef.current = autoplay;
      lastSavedSecondRef.current = startSeconds;
      setCurrentTime(startSeconds);
      setDuration(0);

      audio.src = target.listenURL;
      audio.defaultPlaybackRate = rate;
      audio.playbackRate = rate;
      audio.load();

      if (autoplay) {
        audio.play().catch(() => {
          // Safari may finish loading asynchronously; onCanPlay starts playback.
        });
        setIsPlaying(true);
      } else {
        setIsPlaying(false);
      }
    },
    []
  );

  const playAudiobookSection = useCallback(
    (meta: ActiveAudiobookMeta, idx: number, startSeconds = 0, autoplay = true) => {
      persistCurrentPosition(true);
      loadSectionIntoAudio(meta, idx, startSeconds, autoplay);
    },
    [persistCurrentPosition, loadSectionIntoAudio]
  );

  const selectSection = useCallback(
    (idx: number, startSeconds = 0, autoplay = true) => {
      const book = audiobookRef.current;
      if (!book || idx < 0 || idx >= book.sections.length) return;
      persistCurrentPosition(true);
      loadSectionIntoAudio(book, idx, startSeconds, autoplay);
    },
    [persistCurrentPosition, loadSectionIntoAudio]
  );

  const togglePlayPause = useCallback(() => {
    const audio = audioRef.current;
    const book = audiobookRef.current;
    if (!audio || !book) return;

    if (!audio.src) {
      const idx = sectionIndexRef.current;
      const target = book.sections[idx] ?? book.sections.find((s) => Boolean(s.listenURL));
      const resolvedIdx = target ? book.sections.indexOf(target) : -1;
      if (resolvedIdx >= 0) {
        loadSectionIntoAudio(book, resolvedIdx, 0, true);
      }
      return;
    }

    if (!audio.paused) {
      shouldAutoPlayRef.current = false;
      audio.pause();
      persistCurrentPosition(true);
      setIsPlaying(false);
    } else {
      shouldAutoPlayRef.current = true;
      audio.defaultPlaybackRate = playbackRateRef.current;
      audio.playbackRate = playbackRateRef.current;
      audio.play().catch(() => {});
      setIsPlaying(true);
    }
  }, [loadSectionIntoAudio, persistCurrentPosition]);

  const seek = useCallback((seconds: number) => {
    const audio = audioRef.current;
    if (!audio || !audio.src) return;
    const clamped = Math.max(
      0,
      Number.isFinite(audio.duration) && audio.duration > 0 ? Math.min(seconds, audio.duration) : seconds
    );
    audio.currentTime = clamped;
    setCurrentTime(clamped);
    if ('mediaSession' in navigator && 'setPositionState' in navigator.mediaSession
        && Number.isFinite(audio.duration) && audio.duration > 0) {
      try {
        navigator.mediaSession.setPositionState({
          duration: audio.duration,
          playbackRate: audio.playbackRate || 1,
          position: Math.min(clamped, audio.duration),
        });
      } catch {
        // The system's scrubber is a nicety.
      }
    }
  }, []);

  const skip = useCallback(
    (deltaSeconds: number) => {
      const audio = audioRef.current;
      if (!audio || !audio.src) return;
      seek((audio.currentTime || 0) + deltaSeconds);
    },
    [seek]
  );

  const setPlaybackRate = useCallback((rate: number) => {
    playbackRateRef.current = rate;
    setPlaybackRateState(rate);
    const audio = audioRef.current;
    if (audio) {
      audio.defaultPlaybackRate = rate;
      audio.playbackRate = rate;
    }
  }, []);

  const cyclePlaybackRate = useCallback(() => {
    const idx = PLAYBACK_RATES.indexOf(playbackRateRef.current);
    const next = PLAYBACK_RATES[(idx + 1) % PLAYBACK_RATES.length];
    setPlaybackRate(next);
  }, [setPlaybackRate]);

  const stop = useCallback(() => {
    persistCurrentPosition(true);
    shouldAutoPlayRef.current = false;
    pendingSeekRef.current = null;
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    }
    audiobookRef.current = null;
    setAudiobook(null);
    setSectionIndex(0);
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
  }, [persistCurrentPosition]);

  const currentSection = audiobook?.sections[sectionIndex] ?? null;

  // Space plays and pauses, as in any player. Not while typing, not on a focused control (space presses it),
  // and not in the reader, where space turns the page.
  const loaded = Boolean(audiobook);
  useEffect(() => {
    if (!loaded) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== ' ' || event.repeat || event.defaultPrevented) return;
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      if (/^\/(read|profile\/[^/]+\/ebooks)\//.test(window.location.pathname)) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest?.('input, textarea, select, button, a, summary, [contenteditable], [role="button"], [role="radio"], [role="slider"], model-viewer')) return;
      event.preventDefault();
      togglePlayPause();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [loaded, togglePlayPause]);

  const picture = usePictureInPicture({
    audiobook,
    sectionIndex,
    isPlaying,
    currentTime,
    duration,
    audioRef,
    togglePlayPause,
  });
  const pictureInPicture = useMemo(
    () => ({ supported: picture.supported, active: picture.active, toggle: picture.toggle }),
    [picture.supported, picture.active, picture.toggle]
  );

  // The system's Now Playing display (lock screen, Control Centre, the menu bar, media keys): show the cover,
  // title and section there, and let its buttons drive the player.
  const sectionTitle = currentSection?.title ?? null;
  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    if (!audiobook) {
      navigator.mediaSession.metadata = null;
      navigator.mediaSession.playbackState = 'none';
      return;
    }
    const cover = `https://philosophersapi.com/Images/LibriVox/${audiobook.id}.jpg`;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: sectionTitle || audiobook.title,
      artist: audiobook.philosopherName,
      album: audiobook.title,
      artwork: [{ src: cover, sizes: '1024x1024', type: 'image/jpeg' }],
    });
  }, [audiobook, sectionTitle]);

  useEffect(() => {
    if (!('mediaSession' in navigator) || !audiobook) return;
    navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';
    const audio = audioRef.current;
    // The scrubber: a browser refuses a position past the duration, or a duration it can't use.
    if (audio && duration > 0 && Number.isFinite(duration) && 'setPositionState' in navigator.mediaSession) {
      try {
        navigator.mediaSession.setPositionState({
          duration,
          playbackRate,
          position: Math.min(Math.max(audio.currentTime || 0, 0), duration),
        });
      } catch {
        // Not worth interrupting playback over.
      }
    }
  }, [audiobook, isPlaying, duration, playbackRate, sectionIndex]);

  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    const session = navigator.mediaSession;
    const adjacentSection = (step: 1 | -1) => {
      const book = audiobookRef.current;
      if (!book) return -1;
      for (let i = sectionIndexRef.current + step; i >= 0 && i < book.sections.length; i += step) {
        if (book.sections[i]?.listenURL) return i;
      }
      return -1;
    };
    const handlers: [MediaSessionAction, MediaSessionActionHandler][] = [
      ['play', () => { if (audioRef.current?.paused) togglePlayPause(); }],
      ['pause', () => { if (audioRef.current && !audioRef.current.paused) togglePlayPause(); }],
      ['seekbackward', (details) => skip(-(details.seekOffset || 15))],
      ['seekforward', (details) => skip(details.seekOffset || 30)],
      ['seekto', (details) => { if (typeof details.seekTime === 'number') seek(details.seekTime); }],
      ['previoustrack', () => {
        // Like a music player: back to the start of this section unless already near it.
        const previous = adjacentSection(-1);
        if ((audioRef.current?.currentTime ?? 0) > 5 || previous < 0) seek(0);
        else selectSection(previous, 0, true);
      }],
      ['nexttrack', () => {
        const next = adjacentSection(1);
        if (next >= 0) selectSection(next, 0, true);
      }],
    ];
    for (const [action, handler] of handlers) {
      try {
        session.setActionHandler(action, handler);
      } catch {
        // A browser that doesn't know an action throws; the others still apply.
      }
    }
    return () => {
      for (const [action] of handlers) {
        try {
          session.setActionHandler(action, null);
        } catch {
          // As above.
        }
      }
    };
  }, [togglePlayPause, skip, seek, selectSection]);

  return (
    <AudiobookPlayerContext.Provider
      value={{
        audiobook,
        sectionIndex,
        currentSection,
        isPlaying,
        currentTime,
        duration,
        playbackRate,
        audioRef,
        playAudiobookSection,
        selectSection,
        togglePlayPause,
        seek,
        skip,
        setPlaybackRate,
        cyclePlaybackRate,
        persistCurrentPosition,
        stop,
        pictureInPicture,
      }}
    >
      {children}
      {picture.supported && (
        <video
          ref={picture.videoRef}
          muted
          playsInline
          width={720}
          height={720}
          aria-hidden="true"
          tabIndex={-1}
          style={{ position: 'fixed', left: 0, bottom: 0, width: 1, height: 1, opacity: 0, pointerEvents: 'none' }}
        />
      )}
      <audio
        ref={audioRef}
        onLoadedMetadata={() => {
          const audio = audioRef.current;
          if (!audio) return;
          setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
          audio.defaultPlaybackRate = playbackRateRef.current;
          if (audio.playbackRate !== playbackRateRef.current) {
            audio.playbackRate = playbackRateRef.current;
          }
          if (pendingSeekRef.current !== null) {
            audio.currentTime = pendingSeekRef.current;
            setCurrentTime(pendingSeekRef.current);
            pendingSeekRef.current = null;
          }
        }}
        onDurationChange={() => {
          const audio = audioRef.current;
          if (audio && Number.isFinite(audio.duration)) {
            setDuration(audio.duration);
          }
        }}
        onCanPlay={() => {
          const audio = audioRef.current;
          if (!audio || !shouldAutoPlayRef.current) return;
          shouldAutoPlayRef.current = false;
          audio.defaultPlaybackRate = playbackRateRef.current;
          if (audio.playbackRate !== playbackRateRef.current) {
            audio.playbackRate = playbackRateRef.current;
          }
          if (audio.paused) {
            audio.play().catch(() => {});
          }
        }}
        onPlay={() => {
          shouldAutoPlayRef.current = false;
          const audio = audioRef.current;
          if (audio) {
            audio.defaultPlaybackRate = playbackRateRef.current;
            if (audio.playbackRate !== playbackRateRef.current) {
              audio.playbackRate = playbackRateRef.current;
            }
          }
          setIsPlaying(true);
        }}
        onTimeUpdate={() => {
          const audio = audioRef.current;
          if (audio && Number.isFinite(audio.currentTime)) {
            setCurrentTime(audio.currentTime);
          }
          persistCurrentPosition(false);
        }}
        onPause={() => {
          persistCurrentPosition(true);
          if (!audioRef.current?.ended && !shouldAutoPlayRef.current) {
            setIsPlaying(false);
          }
        }}
        onEnded={() => {
          persistCurrentPosition(true);
          const book = audiobookRef.current;
          const curIdx = sectionIndexRef.current;
          if (!book) {
            setIsPlaying(false);
            return;
          }
          let nextIdx = -1;
          for (let i = curIdx + 1; i < book.sections.length; i++) {
            if (book.sections[i]?.listenURL) {
              nextIdx = i;
              break;
            }
          }
          if (nextIdx >= 0) {
            loadSectionIntoAudio(book, nextIdx, 0, true);
          } else {
            shouldAutoPlayRef.current = false;
            setIsPlaying(false);
          }
        }}
      />
    </AudiobookPlayerContext.Provider>
  );
};

export function useAudiobookPlayer(): AudiobookPlayerContextValue {
  const ctx = useContext(AudiobookPlayerContext);
  if (!ctx) {
    throw new Error('useAudiobookPlayer must be used within AudiobookPlayerProvider');
  }
  return ctx;
}
