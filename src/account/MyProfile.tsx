import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faBookOpen,
  faCheck,
  faCloud,
  faCommentDots,
  faHeadphones,
  faHeart,
  faHighlighter,
  faKey,
  faPen,
  faPlus,
  faRightFromBracket,
  faRotate,
  faTrash,
} from '@fortawesome/free-solid-svg-icons';
import { useAccount } from './AccountContext';
import colors from '../color';

type ProfileTab = 'continue' | 'replies' | 'highlights' | 'favorites';

function formatTimeAgo(epochMs: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - epochMs) / 1000));
  if (diffSec < 60) return 'Just now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(epochMs).toLocaleDateString();
}

const MyProfile: React.FC = () => {
  const navigate = useNavigate();
  const {
    session,
    isSignedIn,
    isSyncing,
    library,
    activeReplies,
    activeHighlights,
    signOut,
    updateDisplayName,
    addAnotherPasskey,
    removePasskey,
    syncNow,
    updateQuoteReply,
    deleteQuoteReply,
    updateHighlightNote,
    deleteHighlight,
    toggleFavoriteQuote,
    toggleFavoritePhilosopher,
  } = useAccount();

  const [activeTab, setActiveTab] = useState<ProfileTab>('continue');
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const [showPasskeys, setShowPasskeys] = useState(false);
  const [accountMsg, setAccountMsg] = useState<string | null>(null);
  const [accountErr, setAccountErr] = useState<string | null>(null);

  const [editingReplyId, setEditingReplyId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState('');
  const [editingHighlightId, setEditingHighlightId] = useState<string | null>(null);
  const [highlightNoteDraft, setHighlightNoteDraft] = useState('');

  const readingItems = useMemo(
    () => Object.values(library.readingProgress).sort((a, b) => b.updatedAt - a.updatedAt),
    [library.readingProgress]
  );

  const listeningItems = useMemo(
    () => Object.values(library.listeningProgress).sort((a, b) => b.updatedAt - a.updatedAt),
    [library.listeningProgress]
  );

  const favoriteQuotes = useMemo(
    () => Object.values(library.favoriteQuotes),
    [library.favoriteQuotes]
  );

  const favoritePhilosophers = useMemo(
    () => Object.values(library.favoritePhilosophers),
    [library.favoritePhilosophers]
  );

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameDraft.trim()) return;
    setAccountErr(null);
    try {
      await updateDisplayName(nameDraft.trim());
      setEditingName(false);
      setAccountMsg('Display name updated.');
    } catch (err: unknown) {
      setAccountErr(err instanceof Error ? err.message : 'Failed to update name.');
    }
  };

  const handleAddPasskey = async () => {
    setAccountErr(null);
    setAccountMsg(null);
    try {
      await addAnotherPasskey();
      setAccountMsg('Added passkey to your account.');
    } catch (err: unknown) {
      setAccountErr(err instanceof Error ? err.message : 'Could not add passkey.');
    }
  };

  const handleRemovePasskey = async (id: string) => {
    setAccountErr(null);
    setAccountMsg(null);
    try {
      await removePasskey(id);
      setAccountMsg('Passkey removed.');
    } catch (err: unknown) {
      setAccountErr(err instanceof Error ? err.message : 'Could not remove passkey.');
    }
  };

  const tabButton = (tab: ProfileTab, label: string, count: number, icon: typeof faBookOpen) => {
    const active = activeTab === tab;
    return (
      <button
        key={tab}
        type="button"
        onClick={() => setActiveTab(tab)}
        style={{
          flex: 1,
          border: 'none',
          borderBottom: active ? `3px solid ${colors.darkBlue}` : '3px solid transparent',
          backgroundColor: 'transparent',
          padding: '12px 6px',
          fontSize: '13.5px',
          fontWeight: active ? 700 : 500,
          color: active ? colors.darkBlue : '#6b7280',
          cursor: 'pointer',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '6px',
          whiteSpace: 'nowrap',
        }}
      >
        <FontAwesomeIcon icon={icon} size="sm" />
        <span>{label}</span>
        {count > 0 && (
          <span
            style={{
              fontSize: '11px',
              padding: '1px 6px',
              borderRadius: '10px',
              backgroundColor: active ? 'rgba(164, 178, 238, 0.3)' : 'rgba(90, 106, 128, 0.1)',
              color: active ? colors.darkBlue : '#5A6A80',
            }}
          >
            {count}
          </span>
        )}
      </button>
    );
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: colors.white, paddingBottom: '72px' }}>
      {/* Top Sticky Bar */}
      <div
        style={{
          position: 'sticky',
          top: 0,
          backgroundColor: `${colors.white}cc`,
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          zIndex: 100,
          height: '62px',
          borderBottom: `4px solid ${colors.tan}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 16px',
        }}
      >
        <div>
          <div style={{ fontWeight: 700, fontSize: '1.25em', color: colors.black }}>
            {isSignedIn && session ? session.user.displayName : 'Your Library'}
          </div>
          <div style={{ fontSize: '12px', color: '#6b7280' }}>
            {isSignedIn
              ? isSyncing
                ? 'Syncing across devices…'
                : 'Private · Synced with Passkey'
              : 'Private · Saved on this device'}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {isSignedIn ? (
            <>
              <button
                type="button"
                onClick={() => void syncNow()}
                title="Sync now"
                style={{
                  border: '1px solid rgba(90, 106, 128, 0.2)',
                  backgroundColor: '#FFFFFF',
                  color: '#5A6A80',
                  borderRadius: '8px',
                  padding: '6px 10px',
                  fontSize: '12.5px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <FontAwesomeIcon icon={faRotate} spin={isSyncing} />
                <span>Sync</span>
              </button>
              <button
                type="button"
                onClick={() => void signOut()}
                title="Sign out"
                style={{
                  border: 'none',
                  backgroundColor: 'rgba(90, 106, 128, 0.1)',
                  color: '#4B4F5A',
                  borderRadius: '8px',
                  padding: '6px 10px',
                  fontSize: '12.5px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <FontAwesomeIcon icon={faRightFromBracket} />
                <span>Sign Out</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => navigate('/auth')}
              style={{
                border: 'none',
                backgroundColor: colors.darkBlue,
                color: '#FFFFFF',
                borderRadius: '20px',
                padding: '7px 14px',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <FontAwesomeIcon icon={faKey} size="sm" />
              <span>Sign In</span>
            </button>
          )}
        </div>
      </div>

      {/* Sync / Account Banner */}
      <div style={{ padding: '14px 16px', borderBottom: `1px solid ${colors.tan}` }}>
        {!isSignedIn ? (
          <div
            style={{
              backgroundColor: '#FFFFFF',
              border: '1px solid rgba(90, 106, 128, 0.16)',
              borderRadius: '12px',
              padding: '14px 16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              flexWrap: 'wrap',
            }}
          >
            <div style={{ flex: 1, minWidth: '200px' }}>
              <div style={{ fontSize: '14px', fontWeight: 600, color: '#111827', display: 'flex', alignItems: 'center', gap: '7px' }}>
                <FontAwesomeIcon icon={faCloud} style={{ color: colors.darkBlue }} />
                <span>Sync across your devices</span>
              </div>
              <div style={{ fontSize: '12.5px', color: '#6b7280', marginTop: '3px' }}>
                Sign in with a Passkey to keep your reading place, replies, highlights, and favorites in sync privately.
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate('/auth')}
              style={{
                border: 'none',
                backgroundColor: colors.darkBlue,
                color: '#FFFFFF',
                borderRadius: '9px',
                padding: '8px 14px',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Sign in with Passkey
            </button>
          </div>
        ) : (
          <div
            style={{
              backgroundColor: '#FFFFFF',
              border: '1px solid rgba(90, 106, 128, 0.14)',
              borderRadius: '12px',
              padding: '12px 14px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
              {editingName ? (
                <form onSubmit={handleSaveName} style={{ display: 'flex', gap: '8px', alignItems: 'center', flex: 1 }}>
                  <input
                    type="text"
                    value={nameDraft}
                    onChange={(e) => setNameDraft(e.target.value)}
                    maxLength={60}
                    style={{
                      flex: 1,
                      padding: '6px 10px',
                      borderRadius: '8px',
                      border: '1px solid rgba(90, 106, 128, 0.3)',
                      fontSize: '14px',
                    }}
                  />
                  <button
                    type="submit"
                    style={{
                      border: 'none',
                      backgroundColor: colors.darkBlue,
                      color: '#FFFFFF',
                      borderRadius: '8px',
                      padding: '6px 12px',
                      fontSize: '13px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    <FontAwesomeIcon icon={faCheck} /> Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingName(false)}
                    style={{
                      border: 'none',
                      background: 'transparent',
                      color: '#6b7280',
                      fontSize: '13px',
                      cursor: 'pointer',
                    }}
                  >
                    Cancel
                  </button>
                </form>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '14.5px', fontWeight: 600, color: '#111827' }}>
                    {session?.user.displayName}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setNameDraft(session?.user.displayName ?? '');
                      setEditingName(true);
                    }}
                    title="Edit display name"
                    style={{
                      border: 'none',
                      background: 'transparent',
                      color: '#6b7280',
                      cursor: 'pointer',
                      padding: '4px',
                    }}
                  >
                    <FontAwesomeIcon icon={faPen} size="xs" />
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowPasskeys((v) => !v)}
                style={{
                  border: '1px solid rgba(90, 106, 128, 0.2)',
                  backgroundColor: 'transparent',
                  color: '#5A6A80',
                  borderRadius: '8px',
                  padding: '5px 10px',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <FontAwesomeIcon icon={faKey} size="xs" />
                <span>Passkeys ({session?.passkeys.length ?? 0})</span>
              </button>
            </div>

            {showPasskeys && session && (
              <div style={{ marginTop: '12px', paddingTop: '10px', borderTop: '1px solid rgba(90, 106, 128, 0.12)' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {session.passkeys.map((pk) => (
                    <div
                      key={pk.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        fontSize: '13px',
                        color: '#4B4F5A',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 600 }}>{pk.deviceName || 'Passkey'}</div>
                        {pk.createdAt && (
                          <div style={{ fontSize: '11.5px', color: '#6b7280' }}>
                            Added {new Date(pk.createdAt).toLocaleDateString()}
                          </div>
                        )}
                      </div>
                      {session.passkeys.length > 1 && (
                        <button
                          type="button"
                          onClick={() => void handleRemovePasskey(pk.id)}
                          style={{
                            border: 'none',
                            background: 'transparent',
                            color: '#DC2626',
                            cursor: 'pointer',
                            padding: '4px 8px',
                            fontSize: '12px',
                          }}
                        >
                          <FontAwesomeIcon icon={faTrash} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => void handleAddPasskey()}
                  style={{
                    marginTop: '10px',
                    border: '1px solid rgba(90, 106, 128, 0.22)',
                    backgroundColor: 'rgba(164, 178, 238, 0.16)',
                    color: colors.darkBlue,
                    borderRadius: '8px',
                    padding: '6px 12px',
                    fontSize: '12.5px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <FontAwesomeIcon icon={faPlus} size="xs" />
                  <span>Add another Passkey</span>
                </button>
              </div>
            )}

            {accountMsg && (
              <div style={{ marginTop: '8px', fontSize: '12.5px', color: '#047857' }}>{accountMsg}</div>
            )}
            {accountErr && (
              <div style={{ marginTop: '8px', fontSize: '12.5px', color: '#DC2626' }}>{accountErr}</div>
            )}
          </div>
        )}
      </div>

      {/* Tabs */}
      <div
        style={{
          display: 'flex',
          borderBottom: `1px solid ${colors.tan}`,
          backgroundColor: colors.white,
        }}
      >
        {tabButton('continue', 'Continue', readingItems.length + listeningItems.length, faBookOpen)}
        {tabButton('replies', 'Replies', activeReplies.length, faCommentDots)}
        {tabButton('highlights', 'Highlights', activeHighlights.length, faHighlighter)}
        {tabButton('favorites', 'Favorites', favoriteQuotes.length + favoritePhilosophers.length, faHeart)}
      </div>

      {/* Tab Content */}
      <div style={{ padding: '16px' }}>
        {/* CONTINUE TAB */}
        {activeTab === 'continue' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {readingItems.length === 0 && listeningItems.length === 0 && (
              <div style={{ textAlign: 'center', padding: '40px 16px', color: '#6b7280', fontSize: '14px' }}>
                Start reading an ebook or listening to an audiobook and your place will show up here.
              </div>
            )}

            {readingItems.length > 0 && (
              <div>
                <h3 style={{ fontSize: '15px', fontWeight: 700, color: colors.black, margin: '0 0 10px 4px' }}>
                  Continue Reading
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {readingItems.map((item) => {
                    const pct =
                      item.totalChars > 0
                        ? Math.min(100, Math.round((item.charOffset / item.totalChars) * 100))
                        : 0;
                    const targetPath = item.philosopherUsername
                      ? `/profile/${item.philosopherUsername}/ebooks/${item.bookId}`
                      : `/read/${item.bookId}`;
                    return (
                      <button
                        key={item.bookId}
                        type="button"
                        onClick={() =>
                          navigate(targetPath, {
                            state: {
                              book: {
                                id: item.bookId,
                                title: item.title,
                                coverImage: item.coverUrl ?? null,
                              },
                              philosopherName: item.philosopherName ?? undefined,
                            },
                          })
                        }
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '12px',
                          padding: '10px 12px',
                          borderRadius: '10px',
                          border: '1px solid rgba(90, 106, 128, 0.14)',
                          backgroundColor: '#FFFFFF',
                          textAlign: 'left',
                          width: '100%',
                          cursor: 'pointer',
                        }}
                      >
                        <div
                          style={{
                            width: '48px',
                            height: '68px',
                            borderRadius: '5px',
                            backgroundColor: colors.tan,
                            overflow: 'hidden',
                            flexShrink: 0,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: colors.darkBlue,
                          }}
                        >
                          {item.coverUrl ? (
                            <img
                              src={item.coverUrl}
                              alt={item.title}
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                          ) : (
                            <FontAwesomeIcon icon={faBookOpen} />
                          )}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 600, fontSize: '15px', color: '#111827' }}>
                            {item.title}
                          </div>
                          <div style={{ fontSize: '12.5px', color: '#6b7280', marginTop: '2px' }}>
                            {[item.philosopherName, formatTimeAgo(item.updatedAt)]
                              .filter(Boolean)
                              .join(' · ')}
                          </div>
                          <div
                            style={{
                              marginTop: '8px',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '8px',
                            }}
                          >
                            <div
                              style={{
                                flex: 1,
                                height: '5px',
                                borderRadius: '3px',
                                backgroundColor: 'rgba(90, 106, 128, 0.14)',
                                overflow: 'hidden',
                              }}
                            >
                              <div
                                style={{
                                  width: `${pct}%`,
                                  height: '100%',
                                  backgroundColor: colors.darkBlue,
                                }}
                              />
                            </div>
                            <span style={{ fontSize: '11.5px', color: '#5A6A80', fontWeight: 600 }}>
                              {pct}%
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {listeningItems.length > 0 && (
              <div>
                <h3 style={{ fontSize: '15px', fontWeight: 700, color: colors.black, margin: '0 0 10px 4px' }}>
                  Continue Listening
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {listeningItems.map((item) => {
                    const pct =
                      item.totalDuration > 0
                        ? Math.min(100, Math.round((item.totalSecondsElapsed / item.totalDuration) * 100))
                        : 0;
                    const targetPath = item.philosopherUsername
                      ? `/profile/${item.philosopherUsername}/audiobooks/${item.audiobookId}`
                      : `/profile/plato/audiobooks/${item.audiobookId}`;
                    return (
                      <button
                        key={item.audiobookId}
                        type="button"
                        onClick={() => navigate(targetPath)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '12px',
                          padding: '10px 12px',
                          borderRadius: '10px',
                          border: '1px solid rgba(90, 106, 128, 0.14)',
                          backgroundColor: '#FFFFFF',
                          textAlign: 'left',
                          width: '100%',
                          cursor: 'pointer',
                        }}
                      >
                        <div
                          style={{
                            width: '56px',
                            height: '56px',
                            borderRadius: '6px',
                            backgroundColor: colors.tan,
                            overflow: 'hidden',
                            flexShrink: 0,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: colors.darkBlue,
                          }}
                        >
                          <img
                            src={`https://philosophersapi.com/Images/LibriVox/${item.audiobookId}.jpg`}
                            alt={item.title}
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            onError={(e) => {
                              (e.target as HTMLImageElement).style.display = 'none';
                            }}
                          />
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 600, fontSize: '15px', color: '#111827' }}>
                            {item.title}
                          </div>
                          <div style={{ fontSize: '12.5px', color: '#6b7280', marginTop: '2px' }}>
                            {[
                              item.philosopherName,
                              item.sectionTitle || `Part ${item.sectionIndex + 1}`,
                              formatTimeAgo(item.updatedAt),
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </div>
                          <div
                            style={{
                              marginTop: '8px',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '8px',
                            }}
                          >
                            <div
                              style={{
                                flex: 1,
                                height: '5px',
                                borderRadius: '3px',
                                backgroundColor: 'rgba(90, 106, 128, 0.14)',
                                overflow: 'hidden',
                              }}
                            >
                              <div
                                style={{
                                  width: `${pct}%`,
                                  height: '100%',
                                  backgroundColor: colors.darkBlue,
                                }}
                              />
                            </div>
                            <span style={{ fontSize: '11.5px', color: '#5A6A80', fontWeight: 600 }}>
                              {pct}%
                            </span>
                          </div>
                        </div>
                        <FontAwesomeIcon icon={faHeadphones} style={{ color: '#9ca3af' }} />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* REPLIES TAB */}
        {activeTab === 'replies' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {activeReplies.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px 16px', color: '#6b7280', fontSize: '14px' }}>
                Click any quote to add a private reply or study note. Only you can see your replies.
              </div>
            ) : (
              activeReplies.map((reply) => {
                const isEditing = editingReplyId === reply.id;
                return (
                  <div
                    key={reply.id}
                    style={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid rgba(90, 106, 128, 0.14)',
                      borderRadius: '12px',
                      padding: '14px',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => navigate(`/quote/${reply.quoteId}`)}
                      style={{
                        border: 'none',
                        background: 'transparent',
                        padding: 0,
                        textAlign: 'left',
                        cursor: 'pointer',
                        width: '100%',
                      }}
                    >
                      <div style={{ fontSize: '12px', fontWeight: 700, color: colors.darkBlue }}>
                        Replying to {reply.philosopherName} · {formatTimeAgo(reply.createdAt)}
                      </div>
                      <div
                        style={{
                          fontSize: '13px',
                          color: '#6b7280',
                          fontStyle: 'italic',
                          marginTop: '4px',
                          borderLeft: `2px solid ${colors.tan}`,
                          paddingLeft: '10px',
                        }}
                      >
                        “{reply.quoteText}”
                      </div>
                    </button>

                    {isEditing ? (
                      <div style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        <textarea
                          value={replyDraft}
                          onChange={(e) => setReplyDraft(e.target.value)}
                          rows={3}
                          style={{
                            width: '100%',
                            boxSizing: 'border-box',
                            padding: '8px 10px',
                            borderRadius: '8px',
                            border: '1px solid rgba(90, 106, 128, 0.3)',
                            fontSize: '14px',
                            fontFamily: 'inherit',
                          }}
                        />
                        <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                          <button
                            type="button"
                            onClick={() => setEditingReplyId(null)}
                            style={{
                              border: 'none',
                              background: 'transparent',
                              color: '#6b7280',
                              fontSize: '13px',
                              cursor: 'pointer',
                            }}
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (replyDraft.trim()) updateQuoteReply(reply.id, replyDraft);
                              setEditingReplyId(null);
                            }}
                            style={{
                              border: 'none',
                              backgroundColor: colors.darkBlue,
                              color: '#FFFFFF',
                              borderRadius: '8px',
                              padding: '6px 12px',
                              fontSize: '13px',
                              fontWeight: 600,
                              cursor: 'pointer',
                            }}
                          >
                            Save
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <p style={{ margin: '10px 0 0 0', fontSize: '14.5px', color: '#111827', lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>
                          {reply.body}
                        </p>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '10px' }}>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingReplyId(reply.id);
                              setReplyDraft(reply.body);
                            }}
                            style={{ border: 'none', background: 'transparent', color: '#6b7280', fontSize: '12px', cursor: 'pointer' }}
                          >
                            <FontAwesomeIcon icon={faPen} /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteQuoteReply(reply.id)}
                            style={{ border: 'none', background: 'transparent', color: '#DC2626', fontSize: '12px', cursor: 'pointer' }}
                          >
                            <FontAwesomeIcon icon={faTrash} /> Delete
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* HIGHLIGHTS TAB */}
        {activeTab === 'highlights' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {activeHighlights.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px 16px', color: '#6b7280', fontSize: '14px' }}>
                Select any passage while reading an ebook to highlight it or attach a private note.
              </div>
            ) : (
              activeHighlights.map((hl) => {
                const isEditing = editingHighlightId === hl.id;
                const targetPath = hl.philosopherUsername
                  ? `/profile/${hl.philosopherUsername}/ebooks/${hl.bookId}`
                  : `/read/${hl.bookId}`;
                return (
                  <div
                    key={hl.id}
                    style={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid rgba(90, 106, 128, 0.14)',
                      borderRadius: '12px',
                      padding: '14px',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        navigate(targetPath, {
                          state: {
                            book: { id: hl.bookId, title: hl.bookTitle ?? `Book #${hl.bookId}` },
                            philosopherName: hl.philosopherName ?? undefined,
                            jumpToCharOffset: hl.location,
                          },
                        })
                      }
                      style={{
                        border: 'none',
                        background: 'transparent',
                        padding: 0,
                        textAlign: 'left',
                        cursor: 'pointer',
                        width: '100%',
                      }}
                    >
                      <div style={{ fontSize: '12px', fontWeight: 700, color: colors.darkBlue }}>
                        {[hl.bookTitle || `Book #${hl.bookId}`, hl.philosopherName, formatTimeAgo(hl.createdAt)]
                          .filter(Boolean)
                          .join(' · ')}
                      </div>
                      <blockquote
                        style={{
                          margin: '8px 0 0 0',
                          padding: '8px 12px',
                          borderRadius: '6px',
                          backgroundColor: 'rgba(255, 204, 0, 0.18)',
                          borderLeft: '3px solid rgba(217, 160, 0, 0.7)',
                          color: '#1f2937',
                          fontSize: '14px',
                          lineHeight: 1.5,
                          fontFamily: 'ui-serif, Georgia, serif',
                        }}
                      >
                        “{hl.text}”
                      </blockquote>
                    </button>

                    {isEditing ? (
                      <div style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        <textarea
                          value={highlightNoteDraft}
                          onChange={(e) => setHighlightNoteDraft(e.target.value)}
                          placeholder="Add a private note on this passage…"
                          rows={2}
                          style={{
                            width: '100%',
                            boxSizing: 'border-box',
                            padding: '8px 10px',
                            borderRadius: '8px',
                            border: '1px solid rgba(90, 106, 128, 0.3)',
                            fontSize: '13.5px',
                            fontFamily: 'inherit',
                          }}
                        />
                        <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                          <button
                            type="button"
                            onClick={() => setEditingHighlightId(null)}
                            style={{ border: 'none', background: 'transparent', color: '#6b7280', fontSize: '12.5px', cursor: 'pointer' }}
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              updateHighlightNote(hl.id, highlightNoteDraft);
                              setEditingHighlightId(null);
                            }}
                            style={{
                              border: 'none',
                              backgroundColor: colors.darkBlue,
                              color: '#FFFFFF',
                              borderRadius: '8px',
                              padding: '6px 12px',
                              fontSize: '12.5px',
                              fontWeight: 600,
                              cursor: 'pointer',
                            }}
                          >
                            Save Note
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        {hl.note && (
                          <p style={{ margin: '8px 0 0 0', fontSize: '13.5px', color: '#4B4F5A', lineHeight: 1.45 }}>
                            {hl.note}
                          </p>
                        )}
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '10px' }}>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingHighlightId(hl.id);
                              setHighlightNoteDraft(hl.note ?? '');
                            }}
                            style={{ border: 'none', background: 'transparent', color: '#6b7280', fontSize: '12px', cursor: 'pointer' }}
                          >
                            <FontAwesomeIcon icon={faPen} /> {hl.note ? 'Edit Note' : 'Add Note'}
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteHighlight(hl.id)}
                            style={{ border: 'none', background: 'transparent', color: '#DC2626', fontSize: '12px', cursor: 'pointer' }}
                          >
                            <FontAwesomeIcon icon={faTrash} /> Remove
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* FAVORITES TAB */}
        {activeTab === 'favorites' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {favoriteQuotes.length === 0 && favoritePhilosophers.length === 0 && (
              <div style={{ textAlign: 'center', padding: '40px 16px', color: '#6b7280', fontSize: '14px' }}>
                Tap the heart icon on any quote or philosopher profile to save your favorites here.
              </div>
            )}

            {favoritePhilosophers.length > 0 && (
              <div>
                <h3 style={{ fontSize: '15px', fontWeight: 700, color: colors.black, margin: '0 0 10px 4px' }}>
                  Favorite Philosophers
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {favoritePhilosophers.map((phil) => (
                    <div
                      key={phil.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        padding: '10px 12px',
                        borderRadius: '10px',
                        border: '1px solid rgba(90, 106, 128, 0.14)',
                        backgroundColor: '#FFFFFF',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => navigate(`/profile/${phil.username}`)}
                        style={{
                          flex: 1,
                          display: 'flex',
                          alignItems: 'center',
                          gap: '12px',
                          border: 'none',
                          background: 'transparent',
                          textAlign: 'left',
                          cursor: 'pointer',
                          padding: 0,
                        }}
                      >
                        <img
                          src={`https://philosophersapi.com${phil.thumbnail}`}
                          alt={phil.name}
                          style={{ width: '44px', height: '44px', borderRadius: '50%', objectFit: 'cover', backgroundColor: colors.tan }}
                        />
                        <div>
                          <div style={{ fontWeight: 600, fontSize: '15px', color: '#111827' }}>{phil.name}</div>
                          <div style={{ fontSize: '12.5px', color: '#6b7280' }}>{phil.life}</div>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleFavoritePhilosopher(phil)}
                        aria-label={`Remove ${phil.name} from favorites`}
                        style={{ border: 'none', background: 'transparent', color: colors.darkRed, cursor: 'pointer', padding: '6px' }}
                      >
                        <FontAwesomeIcon icon={faHeart} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {favoriteQuotes.length > 0 && (
              <div>
                <h3 style={{ fontSize: '15px', fontWeight: 700, color: colors.black, margin: '0 0 10px 4px' }}>
                  Favorite Quotes
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {favoriteQuotes.map((q) => (
                    <div
                      key={q.id}
                      style={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid rgba(90, 106, 128, 0.14)',
                        borderRadius: '12px',
                        padding: '12px 14px',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => navigate(`/quote/${q.id}`)}
                        style={{
                          border: 'none',
                          background: 'transparent',
                          textAlign: 'left',
                          width: '100%',
                          padding: 0,
                          cursor: 'pointer',
                        }}
                      >
                        <div style={{ fontSize: '14.5px', color: '#111827', lineHeight: 1.5 }}>
                          “{q.quote}”
                        </div>
                        <div style={{ fontSize: '12.5px', color: '#6b7280', marginTop: '6px' }}>
                          — {q.philosopherName}
                          {q.work ? `, ${q.work}` : ''}
                          {q.year ? ` (${q.year})` : ''}
                        </div>
                      </button>
                      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '6px' }}>
                        <button
                          type="button"
                          onClick={() => toggleFavoriteQuote(q)}
                          aria-label="Remove quote from favorites"
                          style={{ border: 'none', background: 'transparent', color: colors.darkRed, cursor: 'pointer', padding: '4px 6px', fontSize: '12.5px' }}
                        >
                          <FontAwesomeIcon icon={faHeart} /> Saved
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default MyProfile;
