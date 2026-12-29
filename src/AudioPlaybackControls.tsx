import { useRef } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPlay, faPause, faForward, faBackward, faGauge } from '@fortawesome/free-solid-svg-icons';
import colors from './color';
import theme from './theme';
import Spacer from './Spacer';
import FollowTextIcon from './components/FollowTextIcon';

interface AudioPlaybackControlsProps {
  currentTime: number;
  duration: number;
  playbackRate: number;
  isPlaying: boolean;
  onPlayPause: () => void;
  onSeek: (seconds: number) => void;
  onSkip: (deltaSeconds: number) => void;
  onCyclePlaybackRate: () => void;
  onViewText?: () => void;
  /** The cover and titles shown along the top of the bar. */
  nowPlaying?: { cover: string; title: string; detail: string };
  /** Given when the browser can float the cover and titles in their own window. */
  onPictureInPicture?: () => void;
  isPictureInPicture?: boolean;
}

const formatTime = (seconds: number): string => {
  const safe = Number.isFinite(seconds) && seconds > 0 ? seconds : 0;
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const remainingSeconds = Math.floor(safe % 60);
  
  const parts = [];
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0) parts.push(`${minutes}m`);
  if (remainingSeconds > 0 || parts.length === 0) parts.push(`${remainingSeconds}s`);
  
  return parts.join(' ');
};

const oneLine = { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' } as const;

const AudioPlaybackControls: React.FC<AudioPlaybackControlsProps> = ({
  currentTime,
  duration,
  playbackRate,
  isPlaying,
  onPlayPause,
  onSeek,
  onSkip,
  onCyclePlaybackRate,
  onViewText,
  nowPlaying,
  onPictureInPicture,
  isPictureInPicture = false,
}) => {
  const progressRef = useRef<HTMLDivElement>(null);

  const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!progressRef.current || !Number.isFinite(duration) || duration <= 0) return;
    
    const rect = progressRef.current.getBoundingClientRect();
    const percent = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    onSeek(percent * duration);
  };

  return (
    <div style={{
      position: 'fixed',
      bottom: 'var(--tab-bar-height)', // Above the phone's tab bar.
      left: '50%',
      transform: 'translateX(-50%)',
      width: '100%',
      maxWidth: '600px',
      backgroundColor: theme.bgFrostedPlayer,
      backdropFilter: 'blur(20px)',
      WebkitBackdropFilter: 'blur(20px)',
      borderTop: `4px solid ${theme.borderBar}`,
      padding: '16px',
      display: 'flex',
      flexDirection: 'column',
      gap: '8px',
      zIndex: 100,
      boxSizing: 'border-box',
    }}>
      {/* What's playing, and the button that floats it in its own window */}
      {nowPlaying && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '6px' }}>
          <img
            src={nowPlaying.cover}
            alt=""
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '6px',
              objectFit: 'cover',
              flexShrink: 0,
              boxShadow: '0 1px 3px rgba(0,0,0,.25)',
            }}
          />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ ...oneLine, fontSize: '14px', fontWeight: 700, color: theme.textPrimary }}>
              {nowPlaying.title}
            </div>
            <div style={{ ...oneLine, fontSize: '12px', color: theme.textMuted }}>{nowPlaying.detail}</div>
          </div>
          {onPictureInPicture && (
            <button
              type="button"
              onClick={onPictureInPicture}
              aria-label="Picture in picture"
              aria-pressed={isPictureInPicture}
              title={isPictureInPicture ? 'Close the floating window' : 'Show the cover and titles in a floating window'}
              style={{
                width: '36px',
                height: '36px',
                flexShrink: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                color: isPictureInPicture ? colors.white : theme.accentStrong,
                backgroundColor: isPictureInPicture ? theme.accentStrong : theme.divider,
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M4 4h16a2 2 0 0 1 2 2v5h-2V6H4v12h6v2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" />
                <rect x="12" y="13" width="10" height="8" rx="1.5" />
              </svg>
            </button>
          )}
        </div>
      )}

      {/* Progress bar */}
      <div 
        ref={progressRef}
        onClick={handleProgressClick}
        style={{
          width: '100%',
          height: '4px',
          backgroundColor: theme.divider,
          borderRadius: '2px',
          cursor: 'pointer',
          position: 'relative'
        }}
      >
        <div 
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            height: '100%',
            width: `${duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0}%`,
            backgroundColor: colors.blue,
            borderRadius: '2px'
          }}
        />
      </div>
      
      {/* Time display */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        fontSize: '12px',
        color: theme.textMuted,
      }}>
        <span style={{ flex: 1 }}>{formatTime(currentTime)}</span>
        <span style={{ flex: 1, textAlign: 'right' }}>{formatTime(duration)}</span>
      </div>

      {/* Controls */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '16px',
        marginTop: '8px',
        flexDirection: 'row',
      }}>
        <button 
          type="button"
          onClick={onCyclePlaybackRate}
          aria-label="Change playback speed"
          style={{
            background: 'none',
            border: 'none',
            color: theme.textPrimary,
            opacity: 0.8,
            cursor: 'pointer',
            padding: '8px',
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            minWidth: '72px',
            whiteSpace: 'nowrap',
          }}
        >
          <FontAwesomeIcon icon={faGauge} />
          <span style={{ fontSize: '14px' }}>{playbackRate}x</span>
        </button>
        <Spacer />
        <button 
          type="button"
          onClick={() => onSkip(-15)}
          aria-label="Back 15 seconds"
          style={{
            background: 'none',
            border: 'none',
            color: theme.textPrimary,
            opacity: 0.8,
            cursor: 'pointer',
            padding: '8px',
            display: 'flex',
            alignItems: 'center',
            gap: '4px'
          }}
        >
          <FontAwesomeIcon icon={faBackward} />
          <span style={{ fontSize: '12px' }}>15</span>
        </button>
        
        <button 
          type="button"
          onClick={onPlayPause}
          aria-label={isPlaying ? 'Pause' : 'Play'}
          style={{
            width: '48px',
            height: '48px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: '24px',
            backgroundColor: colors.blue,
            color: colors.white,
            border: 'none',
            cursor: 'pointer',
            flexShrink: 0,
          }}
        >
          <FontAwesomeIcon icon={isPlaying ? faPause : faPlay} size="lg" />
        </button>
        
        <button 
          type="button"
          onClick={() => onSkip(15)}
          aria-label="Forward 15 seconds"
          style={{
            background: 'none',
            border: 'none',
            color: theme.textPrimary,
            opacity: 0.8,
            cursor: 'pointer',
            padding: '8px',
            display: 'flex',
            alignItems: 'center',
            gap: '4px'
          }}
        >
          <FontAwesomeIcon icon={faForward} />
          <span style={{ fontSize: '12px' }}>15</span>
        </button>
        <Spacer />
        {onViewText ? (
          <button
            type="button"
            onClick={onViewText}
            title="View Text & Follow Along"
            aria-label="View Text"
            style={{
              background: 'none',
              border: `1px solid ${theme.borderCard}`,
              color: theme.accentStrong,
              borderRadius: '8px',
              cursor: 'pointer',
              padding: '6px 10px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '13px',
              fontWeight: 600,
              minWidth: '72px',
              justifyContent: 'center',
              whiteSpace: 'nowrap',
            }}
          >
            <FollowTextIcon />
            <span>Text</span>
          </button>
        ) : (
          <div style={{ minWidth: '72px' }} />
        )}
      </div>
    </div>
  );
};

export default AudioPlaybackControls;