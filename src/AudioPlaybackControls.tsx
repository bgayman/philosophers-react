import { useState, useEffect, useRef } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPlay, faPause, faForward, faBackward, faGauge } from '@fortawesome/free-solid-svg-icons';
import colors from './color';
import theme from './theme';
import Spacer from './Spacer';

interface AudioPlaybackControlsProps {
  audioRef: React.RefObject<HTMLAudioElement>;
  isPlaying: boolean;
  onPlayPause: () => void;
}

const formatTime = (seconds: number): string => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = Math.floor(seconds % 60);
  
  const parts = [];
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0) parts.push(`${minutes}m`);
  if (remainingSeconds > 0 || parts.length === 0) parts.push(`${remainingSeconds}s`);
  
  return parts.join(' ');
};

const PLAYBACK_RATES = [1, 1.25, 1.5, 1.75, 2, 2.5, 3];

const AudioPlaybackControls: React.FC<AudioPlaybackControlsProps> = ({
  audioRef,
  isPlaying,
  onPlayPause
}) => {
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const playbackRateRef = useRef(1);
  const progressRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const updateTime = () => setCurrentTime(Number.isFinite(audio.currentTime) ? audio.currentTime : 0);
    const updateDuration = () => setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
    const handleEmptied = () => {
      setCurrentTime(0);
      setDuration(0);
    };
    const syncRate = () => {
      audio.defaultPlaybackRate = playbackRateRef.current;
      if (audio.playbackRate !== playbackRateRef.current) {
        audio.playbackRate = playbackRateRef.current;
      }
    };

    audio.addEventListener('timeupdate', updateTime);
    audio.addEventListener('loadedmetadata', updateDuration);
    audio.addEventListener('loadedmetadata', syncRate);
    audio.addEventListener('durationchange', updateDuration);
    audio.addEventListener('play', syncRate);
    audio.addEventListener('emptied', handleEmptied);

    return () => {
      audio.removeEventListener('timeupdate', updateTime);
      audio.removeEventListener('loadedmetadata', updateDuration);
      audio.removeEventListener('loadedmetadata', syncRate);
      audio.removeEventListener('durationchange', updateDuration);
      audio.removeEventListener('play', syncRate);
      audio.removeEventListener('emptied', handleEmptied);
    };
  }, [audioRef]);

  const handleSkipForward = () => {
    const audio = audioRef.current;
    if (!audio || !audio.src) return;
    const maxTime = Number.isFinite(audio.duration) ? audio.duration : audio.currentTime + 15;
    audio.currentTime = Math.min(maxTime, audio.currentTime + 15);
  };

  const handleSkipBackward = () => {
    const audio = audioRef.current;
    if (!audio || !audio.src) return;
    audio.currentTime = Math.max(0, audio.currentTime - 15);
  };

  const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!progressRef.current || !audioRef.current || !Number.isFinite(duration) || duration <= 0) return;
    
    const rect = progressRef.current.getBoundingClientRect();
    const percent = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    audioRef.current.currentTime = percent * duration;
  };

  const handlePlaybackRateChange = () => {
    const currentIndex = PLAYBACK_RATES.indexOf(playbackRate);
    const nextRate = PLAYBACK_RATES[(currentIndex + 1) % PLAYBACK_RATES.length];
    playbackRateRef.current = nextRate;
    setPlaybackRate(nextRate);
    if (audioRef.current) {
      audioRef.current.defaultPlaybackRate = nextRate;
      audioRef.current.playbackRate = nextRate;
    }
  };

  return (
    <div style={{
      position: 'fixed',
      bottom: 0,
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
        fontSize: '12px',
        color: theme.textMuted,
      }}>
        <span>{formatTime(currentTime)}</span>
        <span>{formatTime(duration)}</span>
      </div>

      {/* Controls */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '24px',
        marginTop: '8px',
        flexDirection: 'row',
      }}>
        <button 
          onClick={handlePlaybackRateChange}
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
            width: '68px',
            whiteSpace: 'nowrap',
          }}
        >
          <FontAwesomeIcon icon={faGauge} />
          <span style={{ fontSize: '14px' }}>{playbackRate}x</span>
        </button>
        <Spacer />
        <button 
          onClick={handleSkipBackward}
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
          onClick={onPlayPause}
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
            cursor: 'pointer'
          }}
        >
          <FontAwesomeIcon icon={isPlaying ? faPause : faPlay} size="lg" />
        </button>
        
        <button 
          onClick={handleSkipForward}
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
        <div style={{ width: '68px' }} />
      </div>
    </div>
  );
};

export default AudioPlaybackControls;