import { RefObject, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { CurlScene, PageCurlRenderer, curlPose } from './pageCurlRenderer';

/** Which edge of a page sits at the spine of a two-page spread. */
export type SpineEdge = 'left' | 'right' | null;

interface Options {
  /** False turns the curl off entirely (other page-turn style, scroll layout, reduced motion). */
  enabled: boolean;
  canvasRef: RefObject<HTMLCanvasElement>;
  isSpread: boolean;
  pageWidth: number;
  pageHeight: number;
  /** Paper colour, as a CSS hex colour. */
  paperColor: string;
  isDarkTheme: boolean;
  /** Index of the page (or left page of the spread) on screen. */
  pageIndex: number;
  /** Pages advanced per turn: 2 in a spread, otherwise 1. */
  stepSize: number;
  totalSlots: number;
  /**
   * Draws the page at `slot` into `canvas`. A slot outside the book must draw a blank page.
   * Returns false when the page can't be drawn (its cover image isn't usable), which cancels the curl.
   */
  renderSlot: (canvas: HTMLCanvasElement, slot: number, spineEdge: SpineEdge) => boolean;
  /** Called when a turn completes; the reader should show `targetIndex`. */
  onCommit: (targetIndex: number) => void;
}

interface Turn {
  direction: 1 | -1;
  target: number;
  progress: number;
  tilt: number;
  /** Set while a finger or the mouse is driving the turn. */
  drag: { startX: number; lastX: number; lastTime: number; velocity: number } | null;
  frame: number | null;
}

const TAP_DURATION_MS = 620;
const TAP_TILT = 0.24;

function hexToRgb(hex: string): [number, number, number] {
  const match = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i.exec(hex);
  if (!match) return [1, 1, 1];
  return [parseInt(match[1], 16) / 255, parseInt(match[2], 16) / 255, parseInt(match[3], 16) / 255];
}

/**
 * A canvas to draw a page on. Canvas text takes its font smoothing from the canvas element's own
 * style, and only when the element is in the document; without this the text comes out heavier than
 * the reader's, which uses the thinner antialiased smoothing. So it lives in the page, out of sight.
 */
function createPageCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText =
    'position:fixed;left:0;top:0;width:1px;height:1px;visibility:hidden;pointer-events:none;' +
    '-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;' +
    'text-rendering:optimizeLegibility;font-kerning:normal;';
  document.body.appendChild(canvas);
  return canvas;
}

const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

/**
 * Drives the reader's page curl: builds the textures for a turn, animates it (or lets a drag steer it),
 * then hands the new page index back and gets out of the way.
 *
 * A turn backwards is the turn forwards from the previous page played in reverse, so both use the same
 * geometry: `progress` runs 0 → 1 going forwards and 1 → 0 going back.
 */
export function usePageCurl(options: Options) {
  const optionsRef = useRef(options);
  optionsRef.current = options;

  const [visible, setVisible] = useState(false);
  const rendererRef = useRef<PageCurlRenderer | null>(null);
  const failedRef = useRef(false);
  const turnRef = useRef<Turn | null>(null);
  /** Page index we're waiting for the reader to show before the canvas can be hidden. */
  const holdTargetRef = useRef<number | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const pageCanvasesRef = useRef<HTMLCanvasElement[]>([]);

  const releaseHold = useCallback(() => {
    holdTargetRef.current = null;
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setVisible(false);
  }, []);

  // Once the reader has put the new page in the DOM, the canvas showing its last frame can go.
  useLayoutEffect(() => {
    if (holdTargetRef.current !== null && holdTargetRef.current === options.pageIndex) {
      releaseHold();
    }
  }, [options.pageIndex, releaseHold]);

  const stopFrame = (turn: Turn) => {
    if (turn.frame !== null) {
      cancelAnimationFrame(turn.frame);
      turn.frame = null;
    }
  };

  const drawTurn = useCallback((turn: Turn) => {
    const { pageWidth, pageHeight } = optionsRef.current;
    rendererRef.current?.draw(curlPose(turn.progress, turn.tilt, pageWidth, pageHeight));
  }, []);

  const finish = useCallback(
    (turn: Turn, completed: boolean) => {
      stopFrame(turn);
      if (turnRef.current === turn) turnRef.current = null;
      if (!completed) {
        setVisible(false);
        return;
      }
      // Keep the last frame up until the DOM shows the new page, so there's no flash between them.
      holdTargetRef.current = turn.target;
      holdTimerRef.current = window.setTimeout(releaseHold, 400);
      optionsRef.current.onCommit(turn.target);
    },
    [releaseHold]
  );

  const animateTo = useCallback(
    (turn: Turn, endProgress: number, durationMs: number, ease: (t: number) => number) => {
      stopFrame(turn);
      const startProgress = turn.progress;
      const startTime = performance.now();
      const completed = endProgress === (turn.direction === 1 ? 1 : 0);
      const step = (now: number) => {
        const t = Math.min(1, (now - startTime) / Math.max(durationMs, 1));
        turn.progress = startProgress + (endProgress - startProgress) * ease(t);
        drawTurn(turn);
        if (t < 1) {
          turn.frame = requestAnimationFrame(step);
        } else {
          turn.frame = null;
          finish(turn, completed);
        }
      };
      turn.frame = requestAnimationFrame(step);
    },
    [drawTurn, finish]
  );

  /** Sets up the textures for a turn in `direction`. Returns null when the curl can't be used. */
  const begin = useCallback((direction: 1 | -1, tilt: number): Turn | null => {
    const o = optionsRef.current;
    const canvas = o.canvasRef.current;
    if (!o.enabled || failedRef.current || !canvas) return null;
    const target = o.pageIndex + direction * o.stepSize;
    if (target < 0 || target >= o.totalSlots) return null;

    try {
      if (!rendererRef.current || !rendererRef.current.isUsable) {
        rendererRef.current?.dispose();
        rendererRef.current = new PageCurlRenderer(canvas);
      }

      // The lower of the two page indexes involved: a backwards turn is the forwards turn from there.
      const base = direction === 1 ? o.pageIndex : target;
      const pool = pageCanvasesRef.current;
      while (pool.length < 4) pool.push(createPageCanvas());
      const draw = (index: number, slot: number, spine: SpineEdge) =>
        o.renderSlot(pool[index], slot, spine) ? pool[index] : null;

      let scene: CurlScene;
      const paper = hexToRgb(o.paperColor);
      const shadowStrength = o.isDarkTheme ? 0.75 : 1;
      const backLift = o.isDarkTheme ? 0.05 : 0;
      if (o.isSpread) {
        const underLeft = draw(0, base, 'right');
        const front = draw(1, base + 1, 'left');
        const back = draw(2, base + 2, 'right');
        const underRight = draw(3, base + 3, 'left');
        if (!underLeft || !front || !back || !underRight) return null;
        scene = {
          isSpread: true,
          pageWidth: o.pageWidth,
          pageHeight: o.pageHeight,
          underLeft,
          underRight,
          front,
          back,
          paper,
          shadowStrength,
          backLift,
        };
      } else {
        const front = draw(0, base, null);
        const underRight = draw(1, base + 1, null);
        if (!front || !underRight) return null;
        scene = {
          isSpread: false,
          pageWidth: o.pageWidth,
          pageHeight: o.pageHeight,
          underLeft: null,
          underRight,
          front,
          back: null,
          paper,
          shadowStrength,
          backLift,
        };
      }
      rendererRef.current.setScene(scene, Math.min(window.devicePixelRatio || 1, 2));
    } catch (error) {
      // No WebGL, or a page that can't be read back as a texture: use the plain slide from now on.
      failedRef.current = true;
      rendererRef.current?.dispose();
      rendererRef.current = null;
      return null;
    }

    const turn: Turn = {
      direction,
      target,
      progress: direction === 1 ? 0 : 1,
      tilt,
      drag: null,
      frame: null,
    };
    turnRef.current = turn;
    drawTurn(turn);
    setVisible(true);
    return turn;
  }, [drawTurn]);

  /**
   * Turns one page with the curl. Returns false if the curl isn't available, in which case the caller
   * should turn the page its usual way.
   */
  const turn = useCallback(
    (direction: 1 | -1): boolean => {
      const active = turnRef.current;
      if (active) {
        // A second press mid-turn: land the current turn at once and jump on from there.
        const o = optionsRef.current;
        const next = Math.min(
          Math.max(active.target + direction * o.stepSize, 0),
          Math.max(o.totalSlots - 1, 0)
        );
        stopFrame(active);
        turnRef.current = null;
        holdTargetRef.current = next;
        holdTimerRef.current = window.setTimeout(releaseHold, 400);
        o.onCommit(next);
        if (next === o.pageIndex) releaseHold();
        return true;
      }
      if (holdTargetRef.current !== null) return true;
      const started = begin(direction, TAP_TILT);
      if (!started) return false;
      animateTo(started, direction === 1 ? 1 : 0, TAP_DURATION_MS, easeInOut);
      return true;
    },
    [animateTo, begin, releaseHold]
  );

  /** Starts a turn that follows the pointer. Returns false if the curl isn't available. */
  const dragStart = useCallback(
    (direction: 1 | -1, clientX: number, clientY: number): boolean => {
      if (turnRef.current || holdTargetRef.current !== null) return false;
      const canvas = optionsRef.current.canvasRef.current;
      // Grabbing nearer a corner leans the fold, so that corner comes up first.
      let tilt = 0;
      const rect = canvas?.parentElement?.getBoundingClientRect();
      if (rect && rect.height > 0) {
        const v = Math.min(1, Math.max(-1, ((clientY - rect.top) / rect.height) * 2 - 1));
        tilt = v * 0.34;
      }
      const started = begin(direction, tilt);
      if (!started) return false;
      started.drag = { startX: clientX, lastX: clientX, lastTime: performance.now(), velocity: 0 };
      return true;
    },
    [begin]
  );

  const dragMove = useCallback(
    (clientX: number) => {
      const active = turnRef.current;
      if (!active || !active.drag) return;
      const o = optionsRef.current;
      const now = performance.now();
      const dt = Math.max(now - active.drag.lastTime, 1);
      active.drag.velocity = (clientX - active.drag.lastX) / dt;
      active.drag.lastX = clientX;
      active.drag.lastTime = now;
      // In a spread the page's edge travels two page-widths; alone it only has to clear the screen.
      const span = o.isSpread ? o.pageWidth * 1.7 : o.pageWidth * 0.95;
      const origin = active.direction === 1 ? 0 : 1;
      active.progress = Math.min(1, Math.max(0, origin - (clientX - active.drag.startX) / span));
      drawTurn(active);
    },
    [drawTurn]
  );

  const dragEnd = useCallback(() => {
    const active = turnRef.current;
    if (!active || !active.drag) return;
    const velocity = active.drag.velocity;
    active.drag = null;
    // Forwards completes at progress 1, backwards at 0; a flick in the turn's direction also completes it.
    const forwards = active.direction === 1;
    const complete = forwards
      ? active.progress > 0.35 || velocity < -0.45
      : active.progress < 0.65 || velocity > 0.45;
    const end = complete ? (forwards ? 1 : 0) : forwards ? 0 : 1;
    const distance = Math.abs(end - active.progress);
    animateTo(active, end, 160 + 340 * distance, easeOut);
  }, [animateTo]);

  // Geometry or book changes mid-turn: drop the turn rather than draw it at the wrong size.
  useEffect(() => {
    const active = turnRef.current;
    if (active) {
      stopFrame(active);
      turnRef.current = null;
    }
    holdTargetRef.current = null;
    setVisible(false);
  }, [options.enabled, options.isSpread, options.pageWidth, options.pageHeight]);

  useEffect(
    () => () => {
      const active = turnRef.current;
      if (active) stopFrame(active);
      if (holdTimerRef.current !== null) window.clearTimeout(holdTimerRef.current);
      rendererRef.current?.dispose();
      rendererRef.current = null;
      pageCanvasesRef.current.forEach((canvas) => canvas.remove());
      pageCanvasesRef.current = [];
    },
    []
  );

  return { visible, turn, dragStart, dragMove, dragEnd };
}
