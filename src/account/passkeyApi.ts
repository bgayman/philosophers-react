export const API_BASE = 'https://philosophersapi.com';

export interface AccountSummary {
  id: string;
  displayName: string;
  createdAt?: string | null;
  lastLoginAt?: string | null;
}

export interface PasskeySummary {
  id: string;
  deviceName?: string | null;
  createdAt?: string | null;
  lastUsedAt?: string | null;
}

export interface AuthSessionResponse {
  token: string;
  user: AccountSummary;
  passkeys: PasskeySummary[];
}

export interface MeResponse {
  user: AccountSummary;
  passkeys: PasskeySummary[];
}

export interface ReadingProgressItem {
  bookId: number;
  charOffset: number;
  totalChars: number;
  title: string;
  philosopherName?: string | null;
  philosopherUsername?: string | null;
  coverUrl?: string | null;
  updatedAt: number;
}

export interface ListeningProgressItem {
  audiobookId: string;
  sectionIndex: number;
  sectionTitle?: string | null;
  secondsIn: number;
  totalSecondsElapsed: number;
  totalDuration: number;
  title: string;
  philosopherName?: string | null;
  philosopherUsername?: string | null;
  updatedAt: number;
}

export interface QuoteReplyItem {
  id: string;
  quoteId: string;
  quoteText: string;
  philosopherName: string;
  philosopherUsername: string;
  body: string;
  createdAt: number;
  updatedAt: number;
  deletedAt?: number | null;
}

export interface HighlightItem {
  id: string;
  bookId: number;
  location: number;
  length: number;
  text: string;
  note?: string | null;
  bookTitle?: string | null;
  philosopherName?: string | null;
  philosopherUsername?: string | null;
  createdAt: number;
  updatedAt: number;
  deletedAt?: number | null;
}

export interface FavoriteQuoteItem {
  id: string;
  quote: string;
  work?: string | null;
  year?: string | null;
  philosopherId?: string | null;
  philosopherName: string;
  philosopherUsername: string;
  philosopherThumbnail: string;
}

export interface FavoritePhilosopherItem {
  id: string;
  name: string;
  username: string;
  life: string;
  thumbnail: string;
}

export interface ReaderSettingsSyncItem {
  settingsJson: string;
  updatedAt: number;
}

export interface LibrarySnapshot {
  readingProgress: ReadingProgressItem[];
  listeningProgress: ListeningProgressItem[];
  quoteReplies: QuoteReplyItem[];
  highlights: HighlightItem[];
  readerSettings?: ReaderSettingsSyncItem | null;
  favoriteQuotes: FavoriteQuoteItem[];
  favoritePhilosophers: FavoritePhilosopherItem[];
}

export interface SyncLibraryPayload {
  readingProgress?: ReadingProgressItem[];
  listeningProgress?: ListeningProgressItem[];
  quoteReplies?: QuoteReplyItem[];
  highlights?: HighlightItem[];
  readerSettings?: ReaderSettingsSyncItem | null;
  addedFavoriteQuoteIds?: string[];
  removedFavoriteQuoteIds?: string[];
  addedFavoritePhilosopherIds?: string[];
  removedFavoritePhilosopherIds?: string[];
}

// MARK: - Base64URL helpers

export function base64URLToBuffer(base64url: string): ArrayBuffer {
  const pad = '='.repeat((4 - (base64url.length % 4)) % 4);
  const base64 = (base64url + pad).replace(/-/g, '+').replace(/_/g, '/');
  const raw = window.atob(base64);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) {
    bytes[i] = raw.charCodeAt(i);
  }
  return bytes.buffer;
}

export function bufferToBase64URL(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function isPasskeySupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.PublicKeyCredential !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    typeof navigator.credentials !== 'undefined'
  );
}

export function detectDeviceLabel(): string {
  if (typeof navigator === 'undefined') return 'Web Browser';
  const ua = navigator.userAgent;
  const browser = /Edg\//.test(ua)
    ? 'Edge'
    : /Chrome\//.test(ua)
    ? 'Chrome'
    : /Firefox\//.test(ua)
    ? 'Firefox'
    : /Safari\//.test(ua)
    ? 'Safari'
    : 'Browser';
  const os = /iPhone/.test(ua)
    ? 'iPhone'
    : /iPad/.test(ua)
    ? 'iPad'
    : /Macintosh/.test(ua)
    ? 'macOS'
    : /Windows/.test(ua)
    ? 'Windows'
    : /Android/.test(ua)
    ? 'Android'
    : /Linux/.test(ua)
    ? 'Linux'
    : 'Device';
  return `${browser} on ${os}`;
}

async function apiJson<T>(
  path: string,
  options: { method?: string; token?: string | null; body?: unknown } = {}
): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.token) {
    headers['Authorization'] = `Bearer ${options.token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const errJson = (await res.json()) as { reason?: string; error?: string };
      if (errJson.reason) message = errJson.reason;
    } catch {
      // Ignore parse error
    }
    const err = new Error(message) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }

  if (res.status === 204) {
    return undefined as T;
  }
  return (await res.json()) as T;
}

interface CreationOptionsResponse {
  challengeId: string;
  publicKey: {
    challenge: string;
    rp: { id: string; name: string };
    user: { id: string; name: string; displayName: string };
    pubKeyCredParams: PublicKeyCredentialParameters[];
    timeout: number;
    attestation: AttestationConveyancePreference;
    authenticatorSelection: AuthenticatorSelectionCriteria;
    excludeCredentials: { id: string; type: 'public-key'; transports?: AuthenticatorTransport[] }[];
  };
}

interface AssertionOptionsResponse {
  challengeId: string;
  publicKey: {
    challenge: string;
    rpId: string;
    timeout: number;
    userVerification: UserVerificationRequirement;
    allowCredentials: { id: string; type: 'public-key'; transports?: AuthenticatorTransport[] }[];
  };
}

async function createPasskeyCredential(options: CreationOptionsResponse): Promise<{
  challengeId: string;
  credentialId: string;
  clientDataJSON: string;
  attestationObject: string;
  transports: string[];
  deviceName: string;
}> {
  const publicKey: PublicKeyCredentialCreationOptions = {
    challenge: base64URLToBuffer(options.publicKey.challenge),
    rp: options.publicKey.rp,
    user: {
      id: base64URLToBuffer(options.publicKey.user.id),
      name: options.publicKey.user.name,
      displayName: options.publicKey.user.displayName,
    },
    pubKeyCredParams: options.publicKey.pubKeyCredParams,
    timeout: options.publicKey.timeout,
    attestation: options.publicKey.attestation,
    authenticatorSelection: options.publicKey.authenticatorSelection,
    excludeCredentials: options.publicKey.excludeCredentials.map((c) => ({
      id: base64URLToBuffer(c.id),
      type: c.type,
      transports: c.transports,
    })),
  };

  const credential = (await navigator.credentials.create({
    publicKey,
  })) as PublicKeyCredential | null;
  if (!credential) {
    throw new Error('Passkey creation was cancelled.');
  }

  const response = credential.response as AuthenticatorAttestationResponse;
  const transports =
    typeof response.getTransports === 'function' ? response.getTransports() : [];

  return {
    challengeId: options.challengeId,
    credentialId: bufferToBase64URL(credential.rawId),
    clientDataJSON: bufferToBase64URL(response.clientDataJSON),
    attestationObject: bufferToBase64URL(response.attestationObject),
    transports,
    deviceName: detectDeviceLabel(),
  };
}

export async function registerWithPasskey(displayName?: string): Promise<AuthSessionResponse> {
  if (!isPasskeySupported()) {
    throw new Error('Passkeys are not supported in this browser.');
  }
  const options = await apiJson<CreationOptionsResponse>('/api/auth/passkey/register/options', {
    method: 'POST',
    body: { displayName: displayName?.trim() || null },
  });
  const payload = await createPasskeyCredential(options);
  return apiJson<AuthSessionResponse>('/api/auth/passkey/register/verify', {
    method: 'POST',
    body: payload,
  });
}

export async function loginWithPasskey(): Promise<AuthSessionResponse> {
  if (!isPasskeySupported()) {
    throw new Error('Passkeys are not supported in this browser.');
  }
  const options = await apiJson<AssertionOptionsResponse>('/api/auth/passkey/login/options', {
    method: 'POST',
    body: {},
  });
  const publicKey: PublicKeyCredentialRequestOptions = {
    challenge: base64URLToBuffer(options.publicKey.challenge),
    rpId: options.publicKey.rpId,
    timeout: options.publicKey.timeout,
    userVerification: options.publicKey.userVerification,
    allowCredentials: options.publicKey.allowCredentials.map((c) => ({
      id: base64URLToBuffer(c.id),
      type: c.type,
      transports: c.transports,
    })),
  };

  const credential = (await navigator.credentials.get({
    publicKey,
  })) as PublicKeyCredential | null;
  if (!credential) {
    throw new Error('Passkey sign-in was cancelled.');
  }
  const response = credential.response as AuthenticatorAssertionResponse;
  return apiJson<AuthSessionResponse>('/api/auth/passkey/login/verify', {
    method: 'POST',
    body: {
      challengeId: options.challengeId,
      credentialId: bufferToBase64URL(credential.rawId),
      clientDataJSON: bufferToBase64URL(response.clientDataJSON),
      authenticatorData: bufferToBase64URL(response.authenticatorData),
      signature: bufferToBase64URL(response.signature),
    },
  });
}

export async function addPasskey(token: string): Promise<MeResponse> {
  if (!isPasskeySupported()) {
    throw new Error('Passkeys are not supported in this browser.');
  }
  const options = await apiJson<CreationOptionsResponse>('/api/auth/passkey/add/options', {
    method: 'POST',
    token,
    body: {},
  });
  const payload = await createPasskeyCredential(options);
  return apiJson<MeResponse>('/api/auth/passkey/add/verify', {
    method: 'POST',
    token,
    body: payload,
  });
}

export async function fetchMe(token: string): Promise<MeResponse> {
  return apiJson<MeResponse>('/api/auth/me', { method: 'GET', token });
}

export async function updateDisplayName(token: string, displayName: string): Promise<MeResponse> {
  return apiJson<MeResponse>('/api/auth/me', {
    method: 'PATCH',
    token,
    body: { displayName },
  });
}

export async function deletePasskey(token: string, passkeyId: string): Promise<MeResponse> {
  return apiJson<MeResponse>(`/api/auth/passkeys/${encodeURIComponent(passkeyId)}`, {
    method: 'DELETE',
    token,
  });
}

export async function logoutSession(token: string): Promise<void> {
  await apiJson<void>('/api/auth/logout', { method: 'POST', token });
}

export async function syncServerLibrary(
  token: string,
  payload: SyncLibraryPayload
): Promise<LibrarySnapshot> {
  return apiJson<LibrarySnapshot>('/api/me/sync', {
    method: 'POST',
    token,
    body: payload,
  });
}
