import React, { useCallback, useRef, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faBackward,
  faChevronDown,
  faForward,
  faHeadphones,
  faPause,
  faPlay,
  faRotateRight,
  faUpRightFromSquare,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
import colors from '../color';
import { ActiveAudiobookMeta } from '../audiobook/gutenbergText';
import { ReaderTheme } from './readerSettings';

/** Where the text highlight stands relative to the audio. */
export type NarrationSyncState = 'syncing' | 'following' | 'detached' | 'failed';

/** Height of the bar in pixels, so other reader chrome (the toast) can sit above it. */
export const READER_NARRATION_BAR_HEIGHT = 58;

interface Props {
  theme: ReaderTheme;
  isPhone: boolean;
  audiobook: ActiveAudiobookMeta;
  /** Index of the section shown as current. */
  sectionIndex: number;
  isPlaying: boolean;
  /** Position and length of the current section, in seconds. Zero until this audiobook is loaded. */
  currentTime: number;
  duration: number;
  playbackRate: number;
  syncState: NarrationSyncState;
  /** Short text shown while syncing, e.g. "Syncing…" or "Model 40%". */
  syncLabel?: string;
  /** Longer explanation for the sync control's tooltip. */
  syncTitle?: string;
  onPlayPause: () => void;
  onSkip: (deltaSeconds: number) => void;
  onSeek: (seconds: number) => void;
  onCycleRate: () => void;
  onSelectSection: (index: number) => void;
  onFollow: () => void;
  onResync: () => void;
  onOpenAudiobook: () => void;
  onClose: () => void;
  /** Given when the browser can float the cover and titles in their own window. */
  onPictureInPicture?: () => void;
  isPictureInPicture?: boolean;
}

const formatTime = (seconds: number): string => {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return h > 0
    ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
    : `${m}:${String(s).padStart(2, '0')}`;
};

/**
 * The audiobook player shown along the bottom of the reader while the text follows a narration.
 * A scrubber runs along its top edge; below it are the cover and current section (which opens the
 * section list), the transport controls, and the follow state.
 */
const ReaderNarrationBar: React.FC<Props> = ({
  theme,
  isPhone,
  audiobook,
  sectionIndex,
  isPlaying,
  currentTime,
  duration,
  playbackRate,
  syncState,
  syncLabel,
  syncTitle,
  onPlayPause,
  onSkip,
  onSeek,
  onCycleRate,
  onPictureInPicture,
  isPictureInPicture = false,
  onSelectSection,
  onFollow,
  onResync,
  onOpenAudiobook,
  onClose,
}) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const [scrubFraction, setScrubFraction] = useState<number | null>(null);
  const [trackHover, setTrackHover] = useState(false);
  const [coverFailed, setCoverFailed] = useState(false);

  const hasDuration = Number.isFinite(duration) && duration > 0;
  const playedFraction = hasDuration ? Math.min(1, Math.max(0, currentTime / duration)) : 0;
  const shownFraction = scrubFraction ?? playedFraction;
  const shownTime = scrubFraction !== null && hasDuration ? scrubFraction * duration : currentTime;

  const fractionAt = useCallback((clientX: number): number => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return 0;
    return Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!hasDuration) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setScrubFraction(fractionAt(e.clientX));
  };
  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (scrubFraction === null) return;
    setScrubFraction(fractionAt(e.clientX));
  };
  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (scrubFraction === null) return;
    onSeek(fractionAt(e.clientX) * duration);
    setScrubFraction(null);
  };
  const handleTrackKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      onSkip(-15);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      onSkip(15);
    }
  };

  const section = audiobook.sections[sectionIndex];
  const sectionTitle = section?.title || `Section ${section?.sectionNumber ?? sectionIndex + 1}`;
  const trackActive = trackHover || scrubFraction !== null;

  const quietButton: React.CSSProperties = {
    border: 'none',
    background: 'transparent',
    color: theme.text,
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    borderRadius: '8px',
  };

  const skipButton = (delta: number) => (
    <button
      type="button"
      onClick={() => onSkip(delta)}
      title={delta < 0 ? 'Back 15 seconds' : 'Forward 15 seconds'}
      aria-label={delta < 0 ? 'Back 15 seconds' : 'Forward 15 seconds'}
      style={{
        ...quietButton,
        height: '34px',
        padding: '0 7px',
        gap: '4px',
        fontSize: '11.5px',
        fontWeight: 600,
        fontVariantNumeric: 'tabular-nums',
      }}
    >
      {delta < 0 && <FontAwesomeIcon icon={faBackward} size="sm" />}
      <span>15</span>
      {delta > 0 && <FontAwesomeIcon icon={faForward} size="sm" />}
    </button>
  );

  let syncControl: React.ReactNode;
  if (syncState === 'syncing') {
    syncControl = (
      <span
        title={syncTitle}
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
        {!isPhone && <span>{syncLabel ?? 'Syncing…'}</span>}
      </span>
    );
  } else if (syncState === 'following') {
    syncControl = (
      <span
        title="The text is following the narration"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
          padding: isPhone ? '0 4px' : '5px 10px',
          borderRadius: '999px',
          backgroundColor: isPhone ? 'transparent' : `${theme.accent}1A`,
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
        {!isPhone && <span>Following</span>}
      </span>
    );
  } else if (syncState === 'detached') {
    syncControl = (
      <button
        type="button"
        onClick={onFollow}
        title="Jump back to the line being read"
        style={{
          border: 'none',
          borderRadius: '999px',
          padding: '5px 12px',
          backgroundColor: colors.blue,
          color: colors.white,
          fontSize: '12px',
          fontWeight: 600,
          cursor: 'pointer',
          whiteSpace: 'nowrap',
          flexShrink: 0,
        }}
      >
        Follow
      </button>
    );
  } else {
    syncControl = (
      <button
        type="button"
        onClick={onResync}
        title={syncTitle ?? 'Try matching narration again'}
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
    );
  }

  return (
    <div
      style={{
        flexShrink: 0,
        position: 'relative',
        height: `${READER_NARRATION_BAR_HEIGHT}px`,
        boxSizing: 'border-box',
        backgroundColor: theme.chromeBackground,
        borderTop: `1px solid ${theme.border}`,
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        color: theme.text,
        userSelect: 'none',
      }}
    >
      {/* Scrubber: a thin line on the bar's top edge with a taller invisible hit area. */}
      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-label="Position in section"
        aria-valuemin={0}
        aria-valuemax={hasDuration ? Math.round(duration) : 0}
        aria-valuenow={Math.round(shownTime)}
        aria-valuetext={`${formatTime(shownTime)} of ${formatTime(duration)}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => setScrubFraction(null)}
        onPointerEnter={() => setTrackHover(true)}
        onPointerLeave={() => setTrackHover(false)}
        onKeyDown={handleTrackKeyDown}
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: '-7px',
          height: '14px',
          cursor: hasDuration ? 'pointer' : 'default',
          touchAction: 'none',
          zIndex: 1,
          outline: 'none',
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: '50%',
            height: trackActive ? '5px' : '3px',
            transform: 'translateY(-50%)',
            backgroundColor: theme.border,
            transition: 'height 0.12s ease',
          }}
        >
          <div
            style={{
              width: `${shownFraction * 100}%`,
              height: '100%',
              backgroundColor: colors.blue,
              borderRadius: '0 3px 3px 0',
            }}
          />
        </div>
        {hasDuration && (
          <div
            style={{
              position: 'absolute',
              top: '50%',
              left: `${shownFraction * 100}%`,
              width: '11px',
              height: '11px',
              borderRadius: '50%',
              backgroundColor: colors.blue,
              transform: `translate(-50%, -50%) scale(${trackActive ? 1 : 0})`,
              transition: 'transform 0.12s ease',
              boxShadow: `0 1px 3px ${theme.shadow}`,
            }}
          />
        )}
      </div>

      <div
        style={{
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          gap: isPhone ? '6px' : '12px',
          padding: isPhone ? '0 8px 0 10px' : '0 12px 0 16px',
        }}
      >
        {/* Cover and current section. The whole block opens the section list. */}
        <label
          title="Choose a section"
          style={{
            position: 'relative',
            flex: 1,
            minWidth: 0,
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            cursor: 'pointer',
          }}
        >
          {!coverFailed && (
            <img
              src={`https://philosophersapi.com/Images/LibriVox/${audiobook.id}.jpg`}
              alt=""
              onError={() => setCoverFailed(true)}
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '6px',
                objectFit: 'cover',
                flexShrink: 0,
                boxShadow: `0 1px 4px ${theme.shadow}`,
              }}
            />
          )}
          <span style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: '2px' }}>
            <span
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '13px',
                fontWeight: 600,
                lineHeight: 1.2,
              }}
            >
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {sectionTitle}
              </span>
              <FontAwesomeIcon
                icon={faChevronDown}
                style={{ fontSize: '9px', opacity: 0.55, flexShrink: 0 }}
              />
            </span>
            <span
              style={{
                fontSize: '11.5px',
                lineHeight: 1.2,
                color: theme.mutedText,
                fontVariantNumeric: 'tabular-nums',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {hasDuration
                ? `${formatTime(shownTime)} / ${formatTime(duration)}`
                : `${sectionIndex + 1} of ${audiobook.sections.length}`}
              {!isPhone && ` · ${audiobook.title}`}
            </span>
          </span>
          {/* The native menu, laid invisibly over the block so it opens on click and works with a keyboard. */}
          <select
            aria-label="Audiobook section"
            value={sectionIndex}
            onChange={(e) => onSelectSection(Number(e.target.value))}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              opacity: 0,
              cursor: 'pointer',
              fontSize: '16px',
            }}
          >
            {audiobook.sections.map((sec, idx) => (
              <option key={sec.id} value={idx}>
                {sec.title || `Section ${sec.sectionNumber}`}
              </option>
            ))}
          </select>
        </label>

        {/* Transport */}
        <div style={{ display: 'flex', alignItems: 'center', gap: isPhone ? '0' : '4px', flexShrink: 0 }}>
          {skipButton(-15)}
          <button
            type="button"
            onClick={onPlayPause}
            aria-label={isPlaying ? 'Pause narration' : 'Play narration'}
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '19px',
              border: 'none',
              backgroundColor: colors.blue,
              color: colors.white,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            <FontAwesomeIcon
              icon={isPlaying ? faPause : faPlay}
              style={{ fontSize: '14px', marginLeft: isPlaying ? 0 : '2px' }}
            />
          </button>
          {skipButton(15)}
        </div>

        {/* Follow state and secondary actions */}
        <div
          style={{
            flex: isPhone ? '0 0 auto' : 1,
            minWidth: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            gap: isPhone ? '2px' : '6px',
          }}
        >
          {syncControl}
          {!isPhone && (
            <button
              type="button"
              onClick={onCycleRate}
              title="Change playback speed"
              aria-label={`Playback speed ${playbackRate}x`}
              style={{
                ...quietButton,
                height: '30px',
                minWidth: '44px',
                padding: '0 8px',
                fontSize: '12px',
                fontWeight: 600,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {playbackRate}×
            </button>
          )}
          {!isPhone && onPictureInPicture && (
            <button
              type="button"
              onClick={onPictureInPicture}
              aria-pressed={isPictureInPicture}
              title={isPictureInPicture ? 'Close the floating window' : 'Picture in picture'}
              aria-label="Picture in picture"
              style={{
                ...quietButton,
                height: '30px',
                width: '30px',
                color: isPictureInPicture ? theme.accent : theme.mutedText,
              }}
            >
              <FontAwesomeIcon icon={faUpRightFromSquare} size="sm" />
            </button>
          )}
          {!isPhone && (
            <button
              type="button"
              onClick={onOpenAudiobook}
              title="Open audiobook page"
              aria-label="Open audiobook page"
              style={{ ...quietButton, height: '30px', width: '30px', color: theme.mutedText }}
            >
              <FontAwesomeIcon icon={faHeadphones} size="sm" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            title="Stop audiobook"
            aria-label="Stop audiobook"
            style={{ ...quietButton, height: '30px', width: '30px', color: theme.mutedText }}
          >
            <FontAwesomeIcon icon={faXmark} size="sm" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default ReaderNarrationBar;
