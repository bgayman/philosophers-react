import React, { useEffect, useRef, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPause, faPlay } from '@fortawesome/free-solid-svg-icons';
import { PLAYBACK_RATES, useAudiobookPlayer } from '../audiobook/AudiobookPlayerContext';

/** Listen, and how fast. The speed is the audiobook player's, so a listener sets it once for the whole site. */
const ListenControl: React.FC<{ src: string; seconds: number }> = ({ src, seconds }) => {
  const { isPlaying: bookPlaying, togglePlayPause: toggleBook, playbackRate, setPlaybackRate } = useAudiobookPlayer();
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!audio.current) return;
    // The default as well: loading the file puts the speed back to it.
    audio.current.defaultPlaybackRate = playbackRate;
    audio.current.playbackRate = playbackRate;
  }, [playbackRate]);

  // An audiobook started from the keyboard or the lock screen takes over.
  useEffect(() => {
    if (bookPlaying) audio.current?.pause();
  }, [bookPlaying]);

  const toggle = () => {
    const element = audio.current;
    if (!element) return;
    if (!element.paused) return element.pause();
    if (bookPlaying) toggleBook();
    element.play().catch(() => setPlaying(false));
  };

  return (
    <div className="cmp-listen">
      <button type="button" onClick={toggle}>
        <FontAwesomeIcon icon={playing ? faPause : faPlay} />{playing ? 'Pause' : 'Listen'}
      </button>
      <select aria-label="Playback speed" value={playbackRate} onChange={event => setPlaybackRate(Number(event.target.value))}>
        {PLAYBACK_RATES.map(rate => <option key={rate} value={rate}>{rate}x</option>)}
      </select>
      <small>{Math.max(1, Math.round(seconds / 60))} min</small>
      <audio
        ref={audio}
        src={src}
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
      />
    </div>
  );
};

export default ListenControl;
