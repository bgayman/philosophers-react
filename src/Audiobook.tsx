import React, { useMemo, useState } from 'react';
import { useQuery, gql } from '@apollo/client';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowLeft,
  faArrowUpFromBracket,
  faPlay,
  faPause,
  faDownload,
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
import FollowTextIcon from './components/FollowTextIcon';
import { AudiobookQuery, AudiobookQueryVariables } from './gql/graphql';
import { useAccount } from './account/AccountContext';
import { useAudiobookPlayer } from './audiobook/AudiobookPlayerContext';
import {
  ActiveAudiobookMeta,
  findGutenbergTextForSection,
  sortAudiobookSections,
} from './audiobook/gutenbergText';
import usePageTitle from './usePageTitle';

export const AUDIOBOOK_QUERY = gql`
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
        gutenbergTexts {
          gutenbergID
          firstSection
        }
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
  const { library } = useAccount();
  const player = useAudiobookPlayer();
  const [isCoverOpen, setIsCoverOpen] = useState(false);

  const { loading, error, data } = useQuery<AudiobookQuery, AudiobookQueryVariables>(
    AUDIOBOOK_QUERY,
    { variables: { idString: audiobookId ?? '' } }
  );

  const { philosopher, audiobook } = data?.philosopherByAudiobookID || {};
  usePageTitle(audiobook?.title);

  const sortedSections = useMemo(
    () => sortAudiobookSections(audiobook?.sections ?? []),
    [audiobook?.sections]
  );

  const activeMeta = useMemo<ActiveAudiobookMeta | null>(() => {
    if (!audiobook || !philosopher) return null;
    return {
      id: audiobook.id,
      title: audiobook.title,
      language: audiobook.language,
      totalTimeSecs: audiobook.totalTimeSecs,
      sections: sortedSections,
      gutenbergTexts: audiobook.gutenbergTexts ?? [],
      philosopherName: philosopher.name,
      philosopherUsername: philosopher.username,
    };
  }, [audiobook, philosopher, sortedSections]);

  const isThisBookActive = Boolean(audiobook && player.audiobook?.id === audiobook.id);
  const activeSectionId = isThisBookActive ? player.currentSection?.id ?? null : null;
  const savedProgress = audiobook?.id ? library.listeningProgress[audiobook.id] : undefined;

  const displayedSectionIndex = isThisBookActive
    ? player.sectionIndex
    : savedProgress?.sectionIndex ?? 0;

  const matchingText = useMemo(
    () =>
      findGutenbergTextForSection(
        audiobook?.gutenbergTexts,
        displayedSectionIndex,
        sortedSections.length
      ),
    [audiobook?.gutenbergTexts, displayedSectionIndex, sortedSections.length]
  );

  if (loading) return <LoadingBounce />;
  if (error || !philosopher || !audiobook || !activeMeta) return null;

  const handleBack = () => {
    player.persistCurrentPosition(true);
    navigate(-1);
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: audiobook.title ?? '',
          url: window.location.href,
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

  const handlePlayPauseSection = (sectionIndex: number) => {
    const target = sortedSections[sectionIndex];
    if (!target?.listenURL) return;
    if (isThisBookActive && player.sectionIndex === sectionIndex) {
      player.togglePlayPause();
    } else {
      player.playAudiobookSection(activeMeta, sectionIndex, 0, true);
    }
  };

  const handleResumeSaved = () => {
    if (!savedProgress) return;
    const idx =
      savedProgress.sectionIndex >= 0 && savedProgress.sectionIndex < sortedSections.length
        ? savedProgress.sectionIndex
        : 0;
    if (!sortedSections[idx]?.listenURL) return;
    player.playAudiobookSection(activeMeta, idx, savedProgress.secondsIn, true);
  };

  const handleViewText = () => {
    if (!matchingText) return;
    // Match iOS: ensure the recording is loaded into the persistent player (paused if not already playing).
    if (!isThisBookActive) {
      const startSec =
        savedProgress && savedProgress.sectionIndex === displayedSectionIndex
          ? savedProgress.secondsIn
          : 0;
      const targetIdx =
        displayedSectionIndex >= 0 && displayedSectionIndex < sortedSections.length
          ? displayedSectionIndex
          : 0;
      if (sortedSections[targetIdx]?.listenURL) {
        player.playAudiobookSection(activeMeta, targetIdx, startSec, false);
      }
    }
    navigate(`/profile/${philosopher.username}/ebooks/${matchingText.gutenbergID}`, {
      state: {
        philosopherName: philosopher.name,
        narration: {
          audiobook: activeMeta,
          sectionStart: matchingText.sectionStart,
          sectionEnd: matchingText.sectionEnd,
        },
      },
    });
  };

  const handlePlayerBarPlayPause = () => {
    if (isThisBookActive) {
      player.togglePlayPause();
    } else if (savedProgress && sortedSections[savedProgress.sectionIndex]?.listenURL) {
      handleResumeSaved();
    } else {
      const firstIdx = sortedSections.findIndex((s) => Boolean(s.listenURL));
      if (firstIdx >= 0) {
        player.playAudiobookSection(activeMeta, firstIdx, 0, true);
      }
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: theme.bg,
        paddingBottom: 'calc(180px + var(--tab-bar-height))', // Space for playback controls
      }}
    >
      {/* Navigation Bar */}
      <div
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 10,
          height: '62px',
          width: '100%',
          borderBottom: `4px solid ${theme.borderBar}`,
          backgroundColor: theme.bgFrosted,
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
        }}
      >
        <div
          style={{
            display: 'flex',
            height: '100%',
            alignItems: 'center',
            gap: '8px',
            padding: '0 16px',
          }}
        >
          <IconButton onClick={handleBack}>
            <FontAwesomeIcon icon={faArrowLeft} size="lg" />
          </IconButton>
          <div
            style={{
              flex: 1,
              minWidth: 0,
            }}
          >
            <div
              style={{
                fontSize: '1.4em',
                fontWeight: 700,
                color: theme.textPrimary,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {audiobook.title}
            </div>
            {data && (
              <div
                style={{
                  fontWeight: 500,
                  fontSize: '0.8em',
                  color: theme.textPrimary,
                  opacity: 0.9,
                }}
              >
                {audiobook.sections?.length === 1
                  ? `${audiobook.sections?.length ?? 0} section`
                  : `${audiobook.sections?.length ?? 0} sections`}
              </div>
            )}
          </div>
          {matchingText && (
            <button
              type="button"
              onClick={handleViewText}
              title="Open book text and follow narration"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '7px 12px',
                borderRadius: '999px',
                border: `1px solid ${theme.borderCard}`,
                backgroundColor: theme.bgCard,
                color: theme.accentStrong,
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              <FollowTextIcon />
              <span>View Text</span>
            </button>
          )}
          <IconButton onClick={handleShare}>
            <FontAwesomeIcon icon={faArrowUpFromBracket} size="lg" />
          </IconButton>
        </div>
      </div>

      {/* Header Section */}
      <div
        style={{
          padding: '16px',
          backgroundColor: theme.bgSubtle,
          borderBottom: `4px solid ${theme.borderBar}`,
          position: 'relative',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: '16px',
          }}
        >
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
              flexShrink: 0,
            }}
          >
            <img
              src={`https://philosophersapi.com/Images/LibriVox/${audiobook.id}.jpg`}
              alt={audiobook.title ?? ''}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
              }}
            />
            {/* Philosopher image overlay */}
            <div
              style={{
                position: 'absolute',
                bottom: '12px',
                right: '12px',
                width: '80px',
                height: '80px',
                boxShadow: `0px 0px 10px ${colors.black}bb`,
                borderRadius: '50%',
              }}
            >
              <QuoteImage
                philosopher={{
                  id: philosopher.id,
                  name: philosopher.name,
                  username: philosopher.username,
                  images: {
                    thumbnailIllustrations: {
                      thumbnailIll150x150: philosopher.images.illustrations.ill750x750,
                    },
                  },
                }}
                width="80px"
                height="80px"
              />
            </div>
          </div>
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              minHeight: '192px',
              gap: '4px',
            }}
          >
            <Spacer />
            <div
              style={{
                fontSize: '1.5em',
                fontWeight: 700,
                color: theme.textPrimary,
              }}
            >
              {philosopher.name}
            </div>
            <div>
              <a
                href={audiobook.urlLibrivox ?? 'https://librivox.org'}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  color: colors.blue,
                  textDecoration: 'none',
                }}
              >
                LibriVox
              </a>
            </div>

            {audiobook.authors && audiobook.authors.length > 0 && (
              <div
                style={{
                  fontSize: '0.9em',
                  color: theme.textPrimary,
                  opacity: 0.7,
                }}
              >
                {audiobook.authors
                  .map((author) => `${author.firstName ?? ''} ${author.lastName ?? ''}`)
                  .join(', ')}
              </div>
            )}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '6px' }}>
              {matchingText && (
                <button
                  type="button"
                  onClick={handleViewText}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '6px 12px',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: colors.blue,
                    color: colors.white,
                    fontSize: '13px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  <FollowTextIcon />
                  <span>View Text</span>
                </button>
              )}
              {audiobook.urlZipFile && (
                <IconButton onClick={handleDownload} color={theme.textMuted}>
                  <FontAwesomeIcon icon={faDownload} />
                </IconButton>
              )}
            </div>
            <Spacer />
          </div>
        </div>
      </div>

      {/* Saved Place Resume Bar */}
      {savedProgress && !isThisBookActive && (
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
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
          }}
        >
          {sortedSections.map((section, idx) => (
            <div
              key={section.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '16px',
                padding: '16px',
                backgroundColor: theme.bg,
                borderRadius: '8px',
              }}
            >
              <IconButton onClick={() => handlePlayPauseSection(idx)}>
                <FontAwesomeIcon
                  icon={activeSectionId === section.id && player.isPlaying ? faPause : faPlay}
                  size="lg"
                />
              </IconButton>
              <div style={{ flex: 1 }}>
                <h3
                  style={{
                    margin: 0,
                    fontSize: '1.1em',
                    fontWeight: 600,
                    color:
                      activeSectionId === section.id ? theme.accentStrong : theme.textPrimary,
                  }}
                >
                  {section.title}
                </h3>
                {section.readers && section.readers.length > 0 && (
                  <div
                    style={{
                      fontSize: '0.9em',
                      color: theme.textPrimary,
                      opacity: 0.7,
                    }}
                  >
                    {section.readers.map((reader) => reader.displayName).join(', ')}
                  </div>
                )}
                <div
                  style={{
                    fontSize: '0.9em',
                    color: theme.textPrimary,
                    opacity: 0.5,
                  }}
                >
                  {formatPlaybackTime(parseInt(section.playtime ?? '', 10))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Playback Controls */}
      <div
        style={{
          maxWidth: '600px',
          width: '100%',
        }}
      >
        <AudioPlaybackControls
          currentTime={isThisBookActive ? player.currentTime : 0}
          duration={isThisBookActive ? player.duration : 0}
          playbackRate={player.playbackRate}
          isPlaying={isThisBookActive && player.isPlaying}
          onPlayPause={handlePlayerBarPlayPause}
          onSeek={(sec) => {
            if (isThisBookActive) player.seek(sec);
          }}
          onSkip={(delta) => {
            if (isThisBookActive) player.skip(delta);
          }}
          onCyclePlaybackRate={player.cyclePlaybackRate}
          onViewText={matchingText ? handleViewText : undefined}
          nowPlaying={{
            cover: `https://philosophersapi.com/Images/LibriVox/${audiobook.id}.jpg`,
            title: (isThisBookActive && player.currentSection?.title?.trim()) || audiobook.title || '',
            detail: isThisBookActive
              ? `${audiobook.title} · Part ${player.sectionIndex + 1} of ${sortedSections.length}`
              : `${sortedSections.length} ${sortedSections.length === 1 ? 'part' : 'parts'}`,
          }}
          onPictureInPicture={
            isThisBookActive && player.pictureInPicture.supported ? player.pictureInPicture.toggle : undefined
          }
          isPictureInPicture={player.pictureInPicture.active}
        />
      </div>

      {isCoverOpen && (
        <Modal
          backgroundColor="#ffffff00"
          shadowOpacity={0}
          onClose={() => setIsCoverOpen(false)}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              width: '100%',
              height: '100%',
              maxHeight: '80vh',
            }}
          >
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
