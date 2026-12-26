import { useCallback, useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import { ActiveAudiobookMeta } from './gutenbergText';

// Picture in picture for an audiobook. A browser only floats a video, so the "video" is a canvas drawn with
// the cover, the titles and the progress, streamed into a silent <video>. The sound stays in the player's own
// <audio> element; the floating window's buttons are passed on to it.

export const size = { width: 720, height: 720 };

export interface Card {
  /** The section being read. */
  section: string;
  book: string;
  author: string;
  /** "Part 3 of 12". */
  part: string;
  /** 0 to 1 through the section. */
  progress: number;
}

type Measure = (text: string) => number;

/** Breaks text into at most `limit` lines of `width`, ending the last with an ellipsis when it runs over. */
export function wrap(measure: Measure, text: string, width: number, limit: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (let i = 0; i < words.length; i++) {
    const next = line ? line + ' ' + words[i] : words[i];
    if (!line || measure(next) <= width) {
      line = next;
      continue;
    }
    if (lines.length === limit - 1) {
      line = line + ' ' + words.slice(i).join(' ');
      break;
    }
    lines.push(line);
    line = words[i];
  }
  if (line) lines.push(line);
  const last = lines.length - 1;
  if (last >= 0 && measure(lines[last]) > width) {
    let cut = lines[last];
    while (cut.length > 1 && measure(cut + '…') > width) cut = cut.slice(0, -1).trimEnd();
    lines[last] = cut + '…';
  }
  return lines;
}

export function card(book: ActiveAudiobookMeta, index: number, time: number, duration: number): Card {
  const section = book.sections[index];
  const part = `Part ${index + 1} of ${book.sections.length}`;
  return {
    section: section?.title?.trim() || part,
    book: book.title,
    author: book.philosopherName,
    part,
    progress: duration > 0 ? Math.min(1, Math.max(0, time / duration)) : 0,
  };
}

const font = (weight: number, px: number) =>
  `${weight} ${px}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`;

/** Draws the cover as a square with the titles over its foot. */
export function paint(ctx: CanvasRenderingContext2D, cover: CanvasImageSource | null, what: Card) {
  const { width, height } = size;
  ctx.fillStyle = '#2a241e';
  ctx.fillRect(0, 0, width, height);

  // The cover fills the square, cropped from its centre.
  if (cover) {
    const source = cover as { naturalWidth?: number; naturalHeight?: number; width?: number; height?: number };
    const w = Number(source.naturalWidth || source.width) || height;
    const h = Number(source.naturalHeight || source.height) || height;
    const side = Math.min(w, h);
    ctx.drawImage(cover, (w - side) / 2, (h - side) / 2, side, side, 0, 0, width, height);
  }

  const edge = 36;
  const room = width - 2 * edge;
  const measure = (text: string) => ctx.measureText(text).width;
  ctx.textBaseline = 'alphabetic';

  const heading = what.section === what.part ? what.book : what.section;
  ctx.font = font(700, 44);
  const lines = wrap(measure, heading, room, 2);
  const under = heading === what.book ? what.author : `${what.book} · ${what.author}`;

  // A shade for the words to sit on, deep enough for however many lines there are.
  const top = height - (214 + lines.length * 52);
  const shade = ctx.createLinearGradient(0, top, 0, height);
  shade.addColorStop(0, 'rgba(12,10,8,0)');
  shade.addColorStop(0.4, 'rgba(12,10,8,.78)');
  shade.addColorStop(1, 'rgba(12,10,8,.94)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, top, width, height - top);

  let y = height - (104 + lines.length * 52);
  ctx.fillStyle = '#e6b455';
  ctx.font = font(700, 22);
  ctx.fillText(what.part.toUpperCase(), edge, y);

  ctx.fillStyle = '#ffffff';
  ctx.font = font(700, 44);
  for (const line of lines) {
    y += 52;
    ctx.fillText(line, edge, y);
  }

  ctx.fillStyle = 'rgba(255,255,255,.8)';
  ctx.font = font(500, 26);
  ctx.fillText(wrap(measure, under, room, 1)[0] ?? '', edge, y + 42);

  // How far through the section.
  ctx.fillStyle = 'rgba(255,255,255,.25)';
  ctx.fillRect(edge, height - 38, room, 8);
  ctx.fillStyle = '#e6b455';
  ctx.fillRect(edge, height - 38, room * what.progress, 8);
}

type Floating = HTMLVideoElement & {
  webkitSupportsPresentationMode?: (mode: string) => boolean;
  webkitSetPresentationMode?: (mode: string) => void;
  webkitPresentationMode?: string;
};

/** Whether this browser can float a canvas as a video. */
export function available(): boolean {
  if (typeof document === 'undefined') return false;
  const canvas = document.createElement('canvas') as HTMLCanvasElement & { captureStream?: unknown };
  if (typeof canvas.captureStream !== 'function') return false;
  if (document.pictureInPictureEnabled) return true;
  const video = document.createElement('video') as Floating;
  return Boolean(video.webkitSupportsPresentationMode?.('picture-in-picture'));
}

const floating = (video: Floating) =>
  document.pictureInPictureElement === video || video.webkitPresentationMode === 'picture-in-picture';

interface Playing {
  audiobook: ActiveAudiobookMeta | null;
  sectionIndex: number;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  audioRef: RefObject<HTMLAudioElement>;
  togglePlayPause: () => void;
}

export interface PictureInPicture {
  supported: boolean;
  active: boolean;
  toggle: () => void;
  videoRef: RefObject<HTMLVideoElement>;
}

export function usePictureInPicture(playing: Playing): PictureInPicture {
  const { audiobook, sectionIndex, isPlaying, currentTime, duration, audioRef, togglePlayPause } = playing;
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const coverRef = useRef<HTMLImageElement | null>(null);
  const [supported] = useState(available);
  const [active, setActive] = useState(false);
  const [coverReady, setCoverReady] = useState(0);
  const id = audiobook?.id ?? null;

  // The picture's source: made once a book is loaded, so the window can open on the tap itself. The video
  // stays paused until then, which keeps it from holding the screen awake.
  useEffect(() => {
    const video = videoRef.current;
    if (!supported || !id || !video) return;
    if (!canvasRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = size.width;
      canvas.height = size.height;
      canvasRef.current = canvas;
    }
    if (!video.srcObject) {
      try {
        video.srcObject = canvasRef.current.captureStream();
      } catch {
        return;
      }
    }
    coverRef.current = null;
    // Fetched as data and drawn from a local copy. Loading it as a cross-origin image instead can pick up the
    // browser's cached copy from the page's plain <img>, which lacks the header a streamed canvas needs.
    let current = true;
    let local = '';
    fetch(`https://philosophersapi.com/Images/LibriVox/${id}.jpg`, { mode: 'cors', credentials: 'omit', cache: 'reload' })
      .then((response) => (response.ok ? response.blob() : Promise.reject(new Error('No cover'))))
      .then((blob) => {
        if (!current) return;
        local = URL.createObjectURL(blob);
        const image = new Image();
        image.onload = () => {
          if (!current) return;
          coverRef.current = image;
          setCoverReady((n) => n + 1);
        };
        image.src = local;
      })
      .catch(() => undefined);
    return () => {
      current = false;
      if (local) URL.revokeObjectURL(local);
    };
  }, [supported, id]);

  // Redraw when what it shows changes: the book, the section, the cover arriving, or (once a second, and only
  // while the window is open) the progress.
  const second = active ? Math.floor(currentTime) : 0;
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!active) return;
    // A paused video holds whatever frame it last got, and some browsers only pass on a frame when the canvas
    // is drawn; so while the window is open, draw once a second whether or not anything changed.
    const timer = setInterval(() => setTick((n) => n + 1), 1000);
    return () => clearInterval(timer);
  }, [active]);
  useEffect(() => {
    const context = canvasRef.current?.getContext('2d');
    if (!context || !audiobook) return;
    paint(context, coverRef.current, card(audiobook, sectionIndex, second, duration));
  }, [audiobook, sectionIndex, second, duration, coverReady, active, tick]);

  useEffect(() => {
    const video = videoRef.current as Floating | null;
    if (!video) return;
    const changed = () => {
      const now = floating(video);
      setActive(now);
      if (!now) video.pause();
    };
    video.addEventListener('enterpictureinpicture', changed);
    video.addEventListener('leavepictureinpicture', changed);
    video.addEventListener('webkitpresentationmodechanged', changed);
    return () => {
      video.removeEventListener('enterpictureinpicture', changed);
      video.removeEventListener('leavepictureinpicture', changed);
      video.removeEventListener('webkitpresentationmodechanged', changed);
    };
  }, []);

  // The window's own play and pause act on the video; pass them on to the sound. Closing the window also
  // pauses the video in some browsers, and that must not stop the book, so wait to see the window is still up.
  useEffect(() => {
    const video = videoRef.current as Floating | null;
    if (!video) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const follow = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const audio = audioRef.current;
        if (!audio || !audio.src || !floating(video)) return;
        if (video.paused !== audio.paused) togglePlayPause();
      }, 120);
    };
    video.addEventListener('pause', follow);
    video.addEventListener('play', follow);
    return () => {
      clearTimeout(timer);
      video.removeEventListener('pause', follow);
      video.removeEventListener('play', follow);
    };
  }, [audioRef, togglePlayPause]);

  // And the other way: the window shows playing or paused as the book does.
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !active) return;
    if (isPlaying && video.paused) video.play().catch(() => undefined);
    else if (!isPlaying && !video.paused) video.pause();
  }, [isPlaying, active]);

  // Nothing to show once the book is put away.
  useEffect(() => {
    const video = videoRef.current as Floating | null;
    if (id || !video || !floating(video)) return;
    if (document.pictureInPictureElement === video) document.exitPictureInPicture().catch(() => undefined);
    else video.webkitSetPresentationMode?.('inline');
  }, [id]);

  const toggle = useCallback(() => {
    const video = videoRef.current as Floating | null;
    if (!video || !video.srcObject) return;
    if (floating(video)) {
      if (document.pictureInPictureElement === video) document.exitPictureInPicture().catch(() => undefined);
      else video.webkitSetPresentationMode?.('inline');
      return;
    }
    const open = () => {
      if (typeof video.requestPictureInPicture === 'function') {
        video.requestPictureInPicture().then(() => setActive(true), () => video.pause());
      } else {
        video.webkitSetPresentationMode?.('picture-in-picture');
        setActive(floating(video));
      }
    };
    // The video has to be running to have a picture to float.
    video.play().catch(() => undefined);
    if (video.readyState >= 1) open();
    else video.addEventListener('loadedmetadata', open, { once: true });
  }, []);

  return { supported, active, toggle, videoRef };
}
