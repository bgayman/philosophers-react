import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faKey, faShieldHalved, faUserPlus } from '@fortawesome/free-solid-svg-icons';
import { useAccount } from './account/AccountContext';
import { isPasskeySupported } from './account/passkeyApi';
import colors from './color';

const Auth: React.FC = () => {
  const navigate = useNavigate();
  const { isSignedIn, session, signInWithPasskey, registerWithPasskey } = useAccount();
  const [showCreate, setShowCreate] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [busy, setBusy] = useState<'login' | 'register' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const supported = isPasskeySupported();

  const handleSignIn = async () => {
    setError(null);
    setBusy('login');
    try {
      await signInWithPasskey();
      navigate('/profile', { replace: true });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Passkey sign-in failed.');
    } finally {
      setBusy(null);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy('register');
    try {
      await registerWithPasskey(displayName);
      navigate('/profile', { replace: true });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Passkey registration failed.');
    } finally {
      setBusy(null);
    }
  };

  if (isSignedIn && session) {
    return (
      <div style={{ padding: '48px 24px', maxWidth: '460px', margin: '0 auto', textAlign: 'center' }}>
        <h2 style={{ color: '#111827', marginBottom: '8px' }}>Signed in as {session.user.displayName}</h2>
        <p style={{ color: '#6b7280', fontSize: '14px', marginBottom: '24px' }}>
          Your reading progress, highlights, private replies, and favorites sync automatically.
        </p>
        <button
          type="button"
          onClick={() => navigate('/profile')}
          style={{
            padding: '11px 24px',
            backgroundColor: colors.darkBlue,
            color: '#FFFFFF',
            border: 'none',
            borderRadius: '24px',
            fontSize: '15px',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          Go to Your Library
        </button>
      </div>
    );
  }

  return (
    <div style={{ padding: '44px 20px', maxWidth: '440px', margin: '0 auto' }}>
      <div style={{ textAlign: 'center', marginBottom: '28px' }}>
        <div
          style={{
            width: '52px',
            height: '52px',
            borderRadius: '14px',
            backgroundColor: 'rgba(164, 178, 238, 0.25)',
            color: colors.darkBlue,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '22px',
            marginBottom: '14px',
          }}
        >
          <FontAwesomeIcon icon={faKey} />
        </div>
        <h2 style={{ margin: '0 0 8px 0', color: '#111827', fontSize: '24px', fontWeight: 700 }}>
          Private Passkey Sync
        </h2>
        <p style={{ margin: 0, color: '#6b7280', fontSize: '14.5px', lineHeight: 1.5 }}>
          Sign in with Face ID, Touch ID, or a passkey to sync your reading &amp; listening place,
          highlights, private quote replies, and favorites across devices.
        </p>
      </div>

      {!supported && (
        <div
          style={{
            padding: '12px 14px',
            borderRadius: '10px',
            backgroundColor: '#FEF2F2',
            color: '#991B1B',
            fontSize: '13.5px',
            marginBottom: '16px',
          }}
        >
          Passkeys aren’t supported in this browser. Your library still saves locally on this device.
        </div>
      )}

      {error && (
        <div
          style={{
            padding: '12px 14px',
            borderRadius: '10px',
            backgroundColor: '#FEF2F2',
            color: '#991B1B',
            fontSize: '13.5px',
            marginBottom: '16px',
          }}
        >
          {error}
        </div>
      )}

      <div
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid rgba(90, 106, 128, 0.16)',
          borderRadius: '14px',
          padding: '20px',
          boxShadow: '0 4px 16px rgba(74, 81, 103, 0.06)',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
        }}
      >
        <button
          type="button"
          disabled={!supported || busy !== null}
          onClick={handleSignIn}
          style={{
            width: '100%',
            padding: '12px 16px',
            backgroundColor: colors.darkBlue,
            color: '#FFFFFF',
            border: 'none',
            borderRadius: '10px',
            fontSize: '15px',
            fontWeight: 600,
            cursor: !supported || busy !== null ? 'not-allowed' : 'pointer',
            opacity: !supported || busy !== null ? 0.65 : 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
          }}
        >
          <FontAwesomeIcon icon={faKey} />
          <span>{busy === 'login' ? 'Waiting for Passkey…' : 'Sign In with Passkey'}</span>
        </button>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            color: '#9ca3af',
            fontSize: '12px',
          }}
        >
          <span style={{ flex: 1, height: '1px', backgroundColor: 'rgba(90, 106, 128, 0.14)' }} />
          <span>or</span>
          <span style={{ flex: 1, height: '1px', backgroundColor: 'rgba(90, 106, 128, 0.14)' }} />
        </div>

        {!showCreate ? (
          <button
            type="button"
            disabled={!supported || busy !== null}
            onClick={() => setShowCreate(true)}
            style={{
              width: '100%',
              padding: '11px 16px',
              backgroundColor: 'rgba(164, 178, 238, 0.22)',
              color: colors.darkBlue,
              border: '1px solid rgba(90, 106, 128, 0.18)',
              borderRadius: '10px',
              fontSize: '14.5px',
              fontWeight: 600,
              cursor: !supported || busy !== null ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
            }}
          >
            <FontAwesomeIcon icon={faUserPlus} />
            <span>Create New Passkey Account</span>
          </button>
        ) : (
          <form onSubmit={handleRegister} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <label style={{ fontSize: '12.5px', fontWeight: 600, color: '#4B4F5A' }}>
              Display name (optional — only you see this)
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="e.g. Reader of Plato"
              maxLength={60}
              style={{
                padding: '10px 12px',
                fontSize: '14.5px',
                borderRadius: '9px',
                border: '1px solid rgba(90, 106, 128, 0.28)',
                outline: 'none',
              }}
            />
            <button
              type="submit"
              disabled={!supported || busy !== null}
              style={{
                width: '100%',
                padding: '11px 16px',
                backgroundColor: colors.blue,
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '10px',
                fontSize: '14.5px',
                fontWeight: 700,
                cursor: !supported || busy !== null ? 'not-allowed' : 'pointer',
                opacity: !supported || busy !== null ? 0.65 : 1,
              }}
            >
              {busy === 'register' ? 'Creating Passkey…' : 'Create Passkey'}
            </button>
          </form>
        )}
      </div>

      <div
        style={{
          marginTop: '20px',
          display: 'flex',
          alignItems: 'flex-start',
          gap: '10px',
          color: '#6b7280',
          fontSize: '12.5px',
          lineHeight: 1.45,
          padding: '0 6px',
        }}
      >
        <FontAwesomeIcon icon={faShieldHalved} style={{ marginTop: '2px', color: colors.darkBlue }} />
        <span>
          No passwords, no email required, and nothing you save is ever shared publicly. Any progress,
          highlights, replies, or favorites saved on this device will merge automatically.
        </span>
      </div>
    </div>
  );
};

export default Auth;
