import React, { useEffect, useMemo, useRef, useState } from 'react';
import heroFocusData from './heroFocus.json';

interface HeroSubject {
  kind: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

interface Point {
  x: number;
  y: number;
}

const subjects = heroFocusData as Record<string, HeroSubject>;

/**
 * Looks up the precomputed Vision face/saliency focus point (normalized 0–1, top-left origin)
 * matching iOS `FaceFocusedImageView.Subject.focusPoint`.
 */
export function getHeroFocusPoint(philosopherName: string): Point | null {
  const directKey = philosopherName.trim().replace(/\s+/g, '-');
  const asciiKey = directKey
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ø/g, 'o')
    .replace(/Ø/g, 'O');

  const subject = subjects[directKey] ?? subjects[asciiKey];
  if (!subject) return null;

  return {
    x: subject.x + subject.width * 0.5,
    // Faces: slightly above center toward the eyes; saliency boxes: upper third where the head sits.
    y: subject.y + subject.height * (subject.kind === 'face' ? 0.35 : 0.3),
  };
}

/**
 * Computes CSS `object-position` percentages so `object-fit: cover` frames `focusPoint`
 * at `subjectTarget` within the container — mathematically identical to iOS `FaceFocusedImageView`.
 */
export function computeFaceFocusedObjectPosition(
  containerWidth: number,
  containerHeight: number,
  imageWidth: number,
  imageHeight: number,
  focusPoint: Point | null,
  subjectTarget: Point = { x: 0.5, y: 0.45 }
): string {
  if (
    !focusPoint ||
    containerWidth <= 0 ||
    containerHeight <= 0 ||
    imageWidth <= 0 ||
    imageHeight <= 0
  ) {
    return '50% 50%';
  }

  const scale = Math.max(containerWidth / imageWidth, containerHeight / imageHeight);
  const scaledWidth = imageWidth * scale;
  const scaledHeight = imageHeight * scale;
  const overflowX = scaledWidth - containerWidth;
  const overflowY = scaledHeight - containerHeight;

  const targetX = containerWidth * subjectTarget.x;
  const targetY = containerHeight * subjectTarget.y;

  const clamp = (val: number, min: number, max: number) => Math.min(Math.max(val, min), max);
  const offsetX = clamp(focusPoint.x * scaledWidth - targetX, 0, Math.max(0, overflowX));
  const offsetY = clamp(focusPoint.y * scaledHeight - targetY, 0, Math.max(0, overflowY));

  const posX = overflowX > 0.5 ? (offsetX / overflowX) * 100 : 50;
  const posY = overflowY > 0.5 ? (offsetY / overflowY) * 100 : 50;

  return `${posX.toFixed(2)}% ${posY.toFixed(2)}%`;
}

interface FaceFocusedImageProps extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'style'> {
  /** Philosopher display name (or HeroFocus.json key) used to look up face/saliency focus bounds. */
  focusKey: string;
  /** Where the subject should land as a fraction of the visible hero box (default: { x: 0.5, y: 0.45 }). */
  subjectTarget?: Point;
  /** Default image dimensions before `onLoad` fires so the first frame is already framed on the face. */
  defaultImageSize?: { width: number; height: number };
  /** Default container size before ResizeObserver measures. */
  defaultContainerSize?: { width: number; height: number };
  style?: React.CSSProperties;
}

const FaceFocusedImage: React.FC<FaceFocusedImageProps> = ({
  focusKey,
  subjectTarget = { x: 0.5, y: 0.45 },
  defaultImageSize = { width: 1200, height: 1600 },
  defaultContainerSize = { width: 600, height: 250 },
  style,
  onLoad,
  ...imgProps
}) => {
  const imgRef = useRef<HTMLImageElement>(null);
  const [containerSize, setContainerSize] = useState(defaultContainerSize);
  const [imageSize, setImageSize] = useState(defaultImageSize);

  // Reset assumed natural size when src changes until the new image loads.
  useEffect(() => {
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0 && el.naturalHeight > 0) {
      setImageSize({ width: el.naturalWidth, height: el.naturalHeight });
    } else {
      setImageSize(defaultImageSize);
    }
  }, [imgProps.src, defaultImageSize.width, defaultImageSize.height]);

  useEffect(() => {
    const el = imgRef.current;
    if (!el) return;

    const measure = () => {
      if (el.clientWidth > 0 && el.clientHeight > 0) {
        setContainerSize((prev) =>
          prev.width === el.clientWidth && prev.height === el.clientHeight
            ? prev
            : { width: el.clientWidth, height: el.clientHeight }
        );
      }
    };

    measure();

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(measure);
      observer.observe(el);
      return () => observer.disconnect();
    }

    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  const focusPoint = useMemo(() => getHeroFocusPoint(focusKey), [focusKey]);

  const objectPosition = useMemo(
    () =>
      computeFaceFocusedObjectPosition(
        containerSize.width,
        containerSize.height,
        imageSize.width,
        imageSize.height,
        focusPoint,
        subjectTarget
      ),
    [
      containerSize.width,
      containerSize.height,
      imageSize.width,
      imageSize.height,
      focusPoint,
      subjectTarget.x,
      subjectTarget.y,
    ]
  );

  const handleLoad: React.ReactEventHandler<HTMLImageElement> = (event) => {
    const el = event.currentTarget;
    if (el.naturalWidth > 0 && el.naturalHeight > 0) {
      setImageSize({ width: el.naturalWidth, height: el.naturalHeight });
    }
    onLoad?.(event);
  };

  return (
    <img
      ref={imgRef}
      {...imgProps}
      onLoad={handleLoad}
      style={{
        width: '100%',
        height: '100%',
        objectFit: 'cover',
        objectPosition,
        ...style,
      }}
    />
  );
};

export default FaceFocusedImage;
