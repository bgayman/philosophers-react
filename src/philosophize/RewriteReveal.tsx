import React, { useLayoutEffect, useRef, useState } from 'react';
import { useMediaQuery } from 'react-responsive';
import { usePrefersDarkMode } from '../theme';
import { createReveal, PADDING, PLACEHOLDER_LINES, revealFrame } from './reveal';

// Read the browser's line breaks so the last shader frame matches the selectable blockquote,
// including explicit newlines, emoji, and words wider than a mobile screen.
function rasterize(quote: HTMLElement) {
  const bounds = quote.getBoundingClientRect();
  const style = getComputedStyle(quote);
  const lineHeight = parseFloat(style.lineHeight);
  const lines = Math.round(bounds.height / lineHeight);
  const width = bounds.width + 2 * PADDING;
  const height = Math.max(PLACEHOLDER_LINES, lines) * lineHeight + 2 * PADDING;
  const scale = Math.min(window.devicePixelRatio || 1, 2, 4096 / height);
  if (!bounds.width || !lineHeight || scale < 0.5) throw new Error('Invalid text geometry');
  const image = document.createElement('canvas');
  image.width = Math.ceil(width * scale);
  image.height = Math.ceil(height * scale);
  const node = quote.firstChild;
  if (node instanceof Text) {
    // Safari takes a canvas's font smoothing from the canvas element's own style, and a canvas outside the page
    // has none: its text comes out heavier than the page's, so the answer would seem to go from bold to regular
    // when the real text takes over. Draw with the canvas in the page, beside the text it copies.
    image.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;width:0;height:0';
    quote.parentElement?.appendChild(image);
    try {
      write(image, node, { quote, bounds, style, lineHeight, lines, width, height });
    } finally {
      image.remove();
    }
  }
  return { image, width, height, lines, lineHeight };
}

type Layout = { quote: HTMLElement; bounds: DOMRect; style: CSSStyleDeclaration; lineHeight: number; lines: number;
  width: number; height: number };

function write(image: HTMLCanvasElement, node: Text, { bounds, style, lineHeight, lines, width, height }: Layout) {
  {
    const ctx = image.getContext('2d');
    if (!ctx || !lines) throw new Error('Cannot rasterize answer');
    ctx.scale(image.width / width, image.height / height);
    ctx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    ctx.fillStyle = style.color;
    const metrics = ctx.measureText('Ag');
    const ascent = metrics.fontBoundingBoxAscent ?? metrics.actualBoundingBoxAscent;
    const descent = metrics.fontBoundingBoxDescent ?? metrics.actualBoundingBoxDescent;
    const baseline = PADDING + (lineHeight + ascent - descent) / 2;
    const range = document.createRange();
    const rows = Array<string>(lines).fill('');
    let offset = 0;
    for (const ch of Array.from(node.data)) {
      range.setStart(node, offset);
      offset += ch.length;
      range.setEnd(node, offset);
      if (ch === '\n') continue;
      const rect = range.getBoundingClientRect();
      const row = Math.floor((rect.top + rect.height / 2 - bounds.top) / lineHeight);
      if (row >= 0 && row < lines) rows[row] += ch;
    }
    rows.forEach((row, i) => ctx.fillText(row, PADDING, baseline + lineHeight * i));
  }
}

type Props = { text?: string; onFinish: () => void };

export default function RewriteReveal({ text, onFinish }: Props) {
  const dark = usePrefersDarkMode();
  const reduced = useMediaQuery({ query: '(prefers-reduced-motion: reduce)' });
  const [failed, setFailed] = useState(false);
  const fallback = failed || reduced || !window.WebGLRenderingContext;
  const stage = useRef<HTMLDivElement>(null);
  const quote = useRef<HTMLQuoteElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const start = useRef(performance.now());
  const arrival = useRef<number>();
  const renderer = useRef<ReturnType<typeof createReveal>>();

  useLayoutEffect(() => {
    const target = canvas.current;
    if (!target) return;
    const fail = () => setFailed(true);
    target.addEventListener('webglcontextlost', fail);
    try {
      renderer.current = createReveal(target);
    } catch {
      fail();
    }
    return () => {
      target.removeEventListener('webglcontextlost', fail);
      renderer.current?.dispose();
      renderer.current = undefined;
    };
  }, [fallback]);

  useLayoutEffect(() => {
    if (fallback) {
      if (text) onFinish();
      return;
    }
    const view = stage.current, label = quote.current, gl = renderer.current;
    if (!view || !label || !gl) return;
    if (text && arrival.current === undefined) arrival.current = performance.now();
    let frame = 0;
    let lastWidth = -1;
    function update() {
      if (!view || !label || !gl || label.clientWidth === lastWidth) return;
      lastWidth = label.clientWidth;
      cancelAnimationFrame(frame);
      try {
        const { image, width, height, lineHeight, lines } = rasterize(label);
        gl.setSource(image, width, height, lineHeight, dark);
        const draw = (now: number) => {
          const elapsed = arrival.current === undefined ? -1 : (now - arrival.current) / 1000;
          const state = revealFrame((now - start.current) / 1000, elapsed, lines);
          if (state.done) {
            onFinish();
            return;
          }
          view.style.height = state.height * lineHeight + 'px';
          gl.draw(state);
          frame = requestAnimationFrame(draw);
        };
        draw(performance.now());
      } catch {
        setFailed(true);
      }
    }
    update();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null;
    observer?.observe(label);
    return () => {
      observer?.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [text, dark, fallback, onFinish]);

  if (fallback) return <div className="ph-dots" role="status" aria-label="Thinking"><i /><i /><i /></div>;
  return <div ref={stage} className="ph-reveal" role="status" aria-label={text ? 'Revealing answer' : 'Thinking'}>
    <blockquote ref={quote} aria-hidden="true">{text && `“${text}”`}</blockquote>
    <canvas ref={canvas} aria-hidden="true" style={{ top: -PADDING, left: -PADDING }} />
    {text && <button className="ph-skip" aria-label="Show answer now" onClick={onFinish}
      onKeyDown={e => { if (e.key === 'Escape') onFinish(); }} />}
  </div>;
}
