import { Capacitor } from '@capacitor/core';
import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  type User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const SCOPES = [
  'https://www.googleapis.com/auth/calendar.events',
  'https://www.googleapis.com/auth/calendar.calendarlist.readonly',
] as const;

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);
auth.useDeviceLanguage();

const provider = new GoogleAuthProvider();
for (const scope of SCOPES) {
  provider.addScope(scope);
}
provider.setCustomParameters({ prompt: 'select_account' });

let isSigningIn = false;
let isResolvingRedirect = false;
// Strictly in-memory token cache (never persisted to localStorage or sessionStorage)
let cachedAccessToken: string | null = null;

export interface GoogleAuthSignInResult {
  user: User;
  accessToken: string;
}

export function formatFirebaseAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: string }).code ?? '')
      : '';
  const msg = error instanceof Error ? error.message : '';

  switch (code) {
    case 'auth/popup-closed-by-user':
      return 'Sign-in window was closed before completing. Tap Sign in with Google to try again.';
    case 'auth/popup-blocked':
      return 'Popup was blocked by your browser. Switching to redirect sign-in...';
    case 'auth/cancelled-popup-request':
      return 'Another sign-in request was already in progress. Please try again.';
    case 'auth/unauthorized-domain':
      return `This domain (${window.location.hostname}) is not authorized in Firebase Auth settings. Add "${window.location.hostname}" under Firebase Console → Authentication → Settings → Authorized domains.`;
    case 'auth/network-request-failed':
      return 'Network error while connecting to Google. Check your internet connection and try again.';
    case 'auth/operation-not-supported-in-this-environment':
      return 'Popup login is not supported in this environment. Retrying with redirect login...';
    default:
      if (msg.includes('disallowed_useragent')) {
        return 'Google blocked embedded sign-in on this device. Open Flow Academic in Chrome or update to the latest APK release.';
      }
      return msg || 'Google sign-in failed. Please try again.';
  }
}

export function initGoogleAuth(
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthSignedOut?: () => void
) {
  return onAuthStateChanged(auth, (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        onAuthSuccess?.(user, cachedAccessToken);
      } else if (!isSigningIn && !isResolvingRedirect) {
        cachedAccessToken = null;
        onAuthSignedOut?.();
      }
    } else if (!isResolvingRedirect) {
      cachedAccessToken = null;
      onAuthSignedOut?.();
    }
  });
}

/**
 * Resolves a pending Firebase signInWithRedirect flow (used on Android APK and popup-blocked mobile browsers).
 * Stores the Google Calendar OAuth access token strictly in memory.
 */
export async function resolveGoogleRedirectResult(): Promise<GoogleAuthSignInResult | null> {
  try {
    isResolvingRedirect = true;
    const result = await getRedirectResult(auth);
    if (!result) return null;
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Google Calendar access token was not returned. Please sign in again.');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (err) {
    throw new Error(formatFirebaseAuthError(err));
  } finally {
    isResolvingRedirect = false;
  }
}

/**
 * Initiates Google Calendar sign-in.
 * - On Capacitor native Android/iOS: uses signInWithRedirect (Android WebView does not support OAuth popups).
 * - On Web browsers: uses signInWithPopup, automatically falling back to signInWithRedirect if popups are blocked.
 * Returns null if the browser is redirecting away to complete sign-in.
 */
export async function signInWithGoogleCalendar(): Promise<GoogleAuthSignInResult | null> {
  try {
    isSigningIn = true;

    if (Capacitor.isNativePlatform()) {
      await signInWithRedirect(auth, provider);
      return null;
    }

    try {
      const result = await signInWithPopup(auth, provider);
      const credential = GoogleAuthProvider.credentialFromResult(result);
      if (!credential?.accessToken) {
        throw new Error('Google Calendar access token was not returned. Please try again.');
      }
      cachedAccessToken = credential.accessToken;
      return { user: result.user, accessToken: cachedAccessToken };
    } catch (popupErr: unknown) {
      const code =
        typeof popupErr === 'object' && popupErr !== null && 'code' in popupErr
          ? String((popupErr as { code?: string }).code ?? '')
          : '';
      if (
        code === 'auth/popup-blocked' ||
        code === 'auth/operation-not-supported-in-this-environment' ||
        code === 'auth/web-storage-unsupported'
      ) {
        await signInWithRedirect(auth, provider);
        return null;
      }
      throw new Error(formatFirebaseAuthError(popupErr));
    }
  } finally {
    isSigningIn = false;
  }
}

export function getAccessToken(): string | null {
  return cachedAccessToken;
}

export async function signOutGoogle(): Promise<void> {
  cachedAccessToken = null;
  await auth.signOut();
}
