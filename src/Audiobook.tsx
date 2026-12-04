import React, { useCallback, useMemo, useRef, useState } from 'react';
import { useQuery } from '@apollo/client';
import { gql } from '@apollo/client';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
    faArrowLeft,
    faArrowUpFromBracket,
    faPlay,
    faPause,
    faDownload
} from '@fortawesome/free-solid-svg-icons';
import { useParams, useNavigate } from 'react-router-dom';
import colors from './color';
import theme from './theme';
import IconButton from './IconButton';
import QuoteImage from './QuoteImage';
import Spacer from './Spacer';
import LoadingBounce from './LoadingBounce';
import AudioPlaybackControls from './AudioPlaybackControls';
import Modal from './Modal';
import { AudiobookQuery, AudiobookQueryVariables } from './gql/graphql';
import { useAccount } from './account/AccountContext';

const AUDIOBOOK_QUERY = gql`
  query Audiobook($idString: String!) {
    philosopherByAudiobookID(idString: $idString) {
      philosopher {
        id
        name
        username
        images {
          illustrations {
            ill750x750
          }
        }
      }
      audiobook {
        id
        title
        copyrightYear
        numberOfSections
        description
        totalTimeSecs
        language
        translators {
          id
          firstName
          lastName
          dateOfBirth
          dateOfDeath
        }
        sections {
          id
          title
          fileName
          language
          listenURL
          playtime
          readers {
            displayName
            readerID
          }
          sectionNumber
        }
        authors {
          id
          firstName
          lastName
          dateOfBirth
          dateOfDeath
        }
        genres {
          id
          name
        }
        urlInternetArchive
        urlLibrivox
        urlOther
        urlProject
        urlRSS
        urlTextSource
        urlZipFile
      }
    }
  }
`;

const formatPlaybackTime = (totalSeconds: number): string => {
    if (!totalSeconds) return '0s';

    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = Math.floor(totalSeconds % 60);

    const parts = [];
    if (hours > 0) parts.push(`${hours}h`);
    if (minutes > 0) parts.push(`${minutes}m`);
    if (seconds > 0 || parts.length === 0) parts.push(`${seconds}s`);

    return parts.join(' ');
};

const Audiobook = () => {
    const { audiobookId } = useParams();
    const navigate = useNavigate();
    const { library, saveListeningProgress } = useAccount();
    const [currentlyPlayingId, setCurrentlyPlayingId] = useState<string | null>(null);
    const audioRef = useRef<HTMLAudioElement>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [isCoverOpen, setIsCoverOpen] = useState(false);
    const lastSavedSecondRef = useRef<number>(-10);
    const pendingSeekRef = useRef<number | null>(null);
    const shouldAutoPlayRef = useRef<boolean>(false);

    const { loading, error, data } = useQuery<AudiobookQuery, AudiobookQueryVariables>(
        AUDIOBOOK_QUERY,
        { variables: { idString: audiobookId ?? '' } }
    );

    const { philosopher, audiobook } = data?.philosopherByAudiobookID || {};

    const sortedSections = useMemo(
        () =>
            [...(audiobook?.sections ?? [])].sort(
                (a, b) => parseInt(a.sectionNumber) - parseInt(b.sectionNumber)
            ),
        [audiobook?.sections]
    );

    const savedProgress = audiobook?.id ? library.listeningProgress[audiobook.id] : undefined;

    const persistCurrentPosition = useCallback(
        (force = false) => {
            if (!audiobook || !philosopher || !currentlyPlayingId || !audioRef.current) return;
            const currentSec = audioRef.current.currentTime || 0;
            if (!force && Math.abs(currentSec - lastSavedSecondRef.current) < 5) return;
            lastSavedSecondRef.current = currentSec;

            const sectionIdx = sortedSections.findIndex((s) => s.id === currentlyPlayingId);
            if (sectionIdx < 0) return;

            let priorSeconds = 0;
            for (let i = 0; i < sectionIdx; i++) {
                priorSeconds += parseInt(sortedSections[i].playtime ?? '0', 10) || 0;
            }
            const totalDuration =
                audiobook.totalTimeSecs ||
                sortedSections.reduce((acc, s) => acc + (parseInt(s.playtime ?? '0', 10) || 0), 0);

            saveListeningProgress({
                audiobookId: audiobook.id,
                sectionIndex: sectionIdx,
                sectionTitle: sortedSections[sectionIdx].title ?? null,
                secondsIn: currentSec,
                totalSecondsElapsed: priorSeconds + currentSec,
                totalDuration,
                title: audiobook.title,
                philosopherName: philosopher.name,
                philosopherUsername: philosopher.username,
            });
        },
        [audiobook, philosopher, currentlyPlayingId, sortedSections, saveListeningProgress]
    );

    if (loading) return <LoadingBounce />;
    if (error || !philosopher || !audiobook) return null;

    const handleBack = () => {
        persistCurrentPosition(true);
        navigate(-1);
    };

    const handleShare = async () => {
        if (navigator.share) {
            try {
                await navigator.share({
                    title: audiobook.title ?? '',
                    url: window.location.href
                });
            } catch (err) {
                console.error('Share failed:', err);
            }
        }
    };

    const handleDownload = () => {
        if (audiobook.urlZipFile) {
            window.location.href = audiobook.urlZipFile;
        }
    };

    const playSectionAt = (sectionId: string, url: string, startSeconds = 0) => {
        const audio = audioRef.current;
        if (!audio) return;
        const rate = audio.defaultPlaybackRate || audio.playbackRate || 1;
        pendingSeekRef.current = startSeconds > 0 ? startSeconds : null;
        shouldAutoPlayRef.current = true;
        lastSavedSecondRef.current = startSeconds;
        audio.src = url;
        audio.defaultPlaybackRate = rate;
        audio.playbackRate = rate;
        audio.load();
        audio.play().catch(() => {
            // Safari may finish loading asynchronously; onCanPlay will start playback.
        });
        setCurrentlyPlayingId(sectionId);
        setIsPlaying(true);
    };

    const handlePlayPause = (sectionId: string, url: string) => {
        if (currentlyPlayingId === sectionId) {
            if (isPlaying) {
                shouldAutoPlayRef.current = false;
                audioRef.current?.pause();
                persistCurrentPosition(true);
            } else {
                audioRef.current?.play().catch(() => {});
            }
            setIsPlaying(!isPlaying);
        } else {
            persistCurrentPosition(true);
            playSectionAt(sectionId, url, 0);
        }
    };

    const handleResumeSaved = () => {
        if (!savedProgress) return;
        const targetSection = sortedSections[savedProgress.sectionIndex] ?? sortedSections[0];
        if (!targetSection?.listenURL) return;
        playSectionAt(targetSection.id, targetSection.listenURL, savedProgress.secondsIn);
    };

    return (
        <div style={{
            minHeight: '100vh',
            backgroundColor: theme.bg,
            paddingBottom: '160px' // Space for playback controls
        }}>
            {/* Hidden audio element with place-saving listeners */}
            <audio
                ref={audioRef}
                onLoadedMetadata={() => {
                    const audio = audioRef.current;
                    if (!audio) return;
                    if (audio.defaultPlaybackRate && audio.playbackRate !== audio.defaultPlaybackRate) {
                        audio.playbackRate = audio.defaultPlaybackRate;
                    }
                    if (pendingSeekRef.current !== null) {
                        audio.currentTime = pendingSeekRef.current;
                        pendingSeekRef.current = null;
                    }
                }}
                onCanPlay={() => {
                    const audio = audioRef.current;
                    if (!audio || !shouldAutoPlayRef.current) return;
                    shouldAutoPlayRef.current = false;
                    if (audio.defaultPlaybackRate && audio.playbackRate !== audio.defaultPlaybackRate) {
                        audio.playbackRate = audio.defaultPlaybackRate;
                    }
                    if (audio.paused) {
                        audio.play().catch(() => {});
                    }
                }}
                onPlay={() => {
                    shouldAutoPlayRef.current = false;
                    const audio = audioRef.current;
                    if (audio && audio.defaultPlaybackRate && audio.playbackRate !== audio.defaultPlaybackRate) {
                        audio.playbackRate = audio.defaultPlaybackRate;
                    }
                    setIsPlaying(true);
                }}
                onTimeUpdate={() => persistCurrentPosition(false)}
                onPause={() => {
                    persistCurrentPosition(true);
                    if (!audioRef.current?.ended && !shouldAutoPlayRef.current) {
                        setIsPlaying(false);
                    }
                }}
                onEnded={() => {
                    persistCurrentPosition(true);
                    const idx = sortedSections.findIndex((s) => s.id === currentlyPlayingId);
                    const next = idx >= 0
                        ? sortedSections.slice(idx + 1).find((s) => Boolean(s.listenURL))
                        : undefined;
                    if (next?.listenURL) {
                        playSectionAt(next.id, next.listenURL, 0);
                    } else {
                        shouldAutoPlayRef.current = false;
                        setIsPlaying(false);
                    }
                }}
            />

            {/* Navigation Bar */}
            <div style={{
                position: 'sticky',
                top: 0,
                zIndex: 10,
                height: '62px',
                width: '100%',
                borderBottom: `4px solid ${theme.borderBar}`,
                backgroundColor: theme.bgFrosted,
                backdropFilter: 'blur(20px)',
                WebkitBackdropFilter: 'blur(20px)'
            }}>
                <div style={{
                    display: 'flex',
                    height: '100%',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '0 16px'
                }}>
                    <IconButton onClick={handleBack}>
                        <FontAwesomeIcon icon={faArrowLeft} size="lg" />
                    </IconButton>
                    <div style={{
                        flex: 1,
                        minWidth: 0 // Enable text truncation
                    }}>
                        <div style={{
                            fontSize: '1.4em',
                            fontWeight: 700,
                            color: theme.textPrimary,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis'
                        }}>
                            {audiobook.title}
                        </div>
                        {data && <div style={{
                            fontWeight: 500,
                            fontSize: '0.8em',
                            color: theme.textPrimary,
                            opacity: 0.9,
                        }}>
                            {audiobook.sections?.length === 1 ? `${audiobook.sections?.length ?? 0} section` : `${audiobook.sections?.length ?? 0} sections`}
                        </div>}
                    </div>
                    <IconButton onClick={handleShare}>
                        <FontAwesomeIcon icon={faArrowUpFromBracket} size="lg" />
                    </IconButton>
                </div>
            </div>

            {/* Header Section */}
            <div style={{
                padding: '16px',
                backgroundColor: theme.bgSubtle,
                borderBottom: `4px solid ${theme.borderBar}`,
                position: 'relative'
            }}>
                <div style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '16px'
                }}>
                    <div
                        onClick={() => setIsCoverOpen(true)}
                        style={{
                            width: '192px',
                            height: '192px',
                            position: 'relative',
                            borderRadius: '12px',
                            overflow: 'hidden',
                            backgroundColor: theme.borderBar,
                            cursor: 'pointer',
                        }}
                    >
                        <img
                            src={`https://philosophersapi.com/Images/LibriVox/${audiobook.id}.jpg`}
                            alt={audiobook.title ?? ''}
                            style={{
                                width: '100%',
                                height: '100%',
                                objectFit: 'cover'
                            }}
                        />
                        {/* Philosopher image overlay */}
                        <div style={{
                            position: 'absolute',
                            bottom: '12px',
                            right: '12px',
                            width: '80px',
                            height: '80px',
                            boxShadow: `0px 0px 10px ${colors.black}bb`,
                            borderRadius: '50%',
                        }}>
                            <QuoteImage
                                philosopher={{
                                    id: philosopher.id,
                                    name: philosopher.name,
                                    username: philosopher.username,
                                    images: {
                                        thumbnailIllustrations: {
                                            thumbnailIll150x150: philosopher.images.illustrations.ill750x750
                                        }
                                    }
                                }}
                                width='80px'
                                height='80px'
                            />
                        </div>
                    </div>
                    <div style={{
                        display: 'flex',
                        flexDirection: 'column',
                        height: '192px',
                        gap: '2px',
                    }}>
                        <Spacer />
                        <div style={{
                            fontSize: '1.5em',
                            fontWeight: 700,
                            color: theme.textPrimary
                        }}>
                            {philosopher.name}
                        </div>
                        <div>
                            <a
                                href={audiobook.urlLibrivox ?? "https://librivox.org"}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{
                                    color: colors.blue,
                                    textDecoration: 'none'
                                }}
                            >
                                LibriVox
                            </a>
                        </div>

                        {audiobook.authors && audiobook.authors.length > 0 && (
                            <div style={{
                                fontSize: '0.9em',
                                color: theme.textPrimary,
                                opacity: 0.7
                            }}>
                                {audiobook.authors.map(author =>
                                    `${author.firstName ?? ''} ${author.lastName ?? ''}`
                                ).join(', ')}
                            </div>
                        )}
                        {audiobook.urlZipFile && (
                            <IconButton onClick={handleDownload} color={theme.textMuted}>
                                <FontAwesomeIcon icon={faDownload} />
                            </IconButton>
                        )}
                        <Spacer />
                    </div>

                </div>
            </div>

            {/* Saved Place Resume Bar */}
            {savedProgress && !currentlyPlayingId && (
                <div style={{ padding: '12px 16px 0 16px' }}>
                    <button
                        type="button"
                        onClick={handleResumeSaved}
                        style={{
                            width: '100%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '12px',
                            padding: '12px 14px',
                            borderRadius: '10px',
                            border: `1px solid ${theme.borderCard}`,
                            backgroundColor: theme.bgCard,
                            cursor: 'pointer',
                            textAlign: 'left',
                        }}
                    >
                        <div>
                            <div style={{ fontSize: '13.5px', fontWeight: 700, color: theme.accentStrong }}>
                                Resume Listening
                            </div>
                            <div style={{ fontSize: '12.5px', color: theme.textMuted, marginTop: '2px' }}>
                                {savedProgress.sectionTitle || `Part ${savedProgress.sectionIndex + 1}`} ·{' '}
                                {formatPlaybackTime(Math.floor(savedProgress.secondsIn))}
                            </div>
                        </div>
                        <FontAwesomeIcon icon={faPlay} style={{ color: theme.accentStrong }} />
                    </button>
                </div>
            )}

            {/* Sections List */}
            <div style={{ padding: '16px' }}>
                <div style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '16px'
                }}>
                    {sortedSections.map((section) => (
                        <div
                            key={section.id}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '16px',
                                padding: '16px',
                                backgroundColor: theme.bg,
                                borderRadius: '8px'
                            }}
                        >
                            <IconButton
                                onClick={() => section.listenURL && handlePlayPause(section.id, section.listenURL)}
                            >
                                <FontAwesomeIcon
                                    icon={currentlyPlayingId === section.id && isPlaying ? faPause : faPlay}
                                    size="lg"
                                />
                            </IconButton>
                            <div style={{ flex: 1 }}>
                                <h3 style={{
                                    margin: 0,
                                    fontSize: '1.1em',
                                    fontWeight: 600,
                                    color: theme.textPrimary
                                }}>
                                    {section.title}
                                </h3>
                                {section.readers && section.readers.length > 0 && (
                                    <div style={{
                                        fontSize: '0.9em',
                                        color: theme.textPrimary,
                                        opacity: 0.7
                                    }}>
                                        {section.readers.map(reader => reader.displayName).join(', ')}
                                    </div>
                                )}
                                <div style={{
                                    fontSize: '0.9em',
                                    color: theme.textPrimary,
                                    opacity: 0.5
                                }}>
                                    {formatPlaybackTime(parseInt(section.playtime ?? ''))}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Playback Controls */}
            <div style={{
                maxWidth: '600px',
                width: '100%',
            }}>
                <AudioPlaybackControls
                    audioRef={audioRef}
                    isPlaying={isPlaying}
                    onPlayPause={() => {
                        if (currentlyPlayingId) {
                            handlePlayPause(
                                currentlyPlayingId,
                                sortedSections.find(s => s.id === currentlyPlayingId)?.listenURL ?? ''
                            );
                        } else {
                            const firstPlayable = sortedSections.find(s => Boolean(s.listenURL));
                            if (firstPlayable?.listenURL) {
                                playSectionAt(firstPlayable.id, firstPlayable.listenURL, 0);
                            }
                        }
                    }}
                />
            </div>

            {isCoverOpen && (
                <Modal
                    backgroundColor="#ffffff00"
                    shadowOpacity={0}
                    onClose={() => setIsCoverOpen(false)}
                >
                    <div style={{
                        display: 'flex',
                        justifyContent: 'center',
                        alignItems: 'center',
                        width: '100%',
                        height: '100%',
                        maxHeight: '80vh',
                    }}>
                        <img
                            src={`https://philosophersapi.com/Images/LibriVox/${audiobook.id}.jpg`}
                            style={{
                                maxWidth: '90%',
                                maxHeight: '90%',
                                objectFit: 'contain',
                                borderRadius: '20px',
                            }}
                            alt={audiobook.title ?? ''}
                        />
                    </div>
                </Modal>
            )}

        </div>
    );
};

export default Audiobook;