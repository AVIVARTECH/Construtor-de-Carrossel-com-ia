import { auth } from '../firebase';
import { resolveAuthBearerToken } from './firebaseAuthLogic';

async function getCurrentBearerToken(forceRefresh = false): Promise<string | null> {
  return resolveAuthBearerToken(auth, forceRefresh);
}

const API_BASE_STORAGE_KEY = 'maestro_api_base_url';

export function resolveApiUrl(input: RequestInfo | URL): RequestInfo | URL {
  if (typeof input !== 'string' || !input.startsWith('/api/')) {
    return input;
  }
  if (typeof window === 'undefined') {
    return input;
  }
  const winBase = (window as unknown as { __MAESTRO_API_BASE__?: string }).__MAESTRO_API_BASE__;
  let storedBase = '';
  try {
    storedBase = window.localStorage.getItem(API_BASE_STORAGE_KEY) || '';
  } catch {
    storedBase = '';
  }
  const rawBase = (storedBase || winBase || '').trim().replace(/\/$/, '');
  if (!rawBase) {
    return input;
  }
  try {
    const parsed = new URL(rawBase);
    if (parsed.protocol === 'https:' || (parsed.protocol === 'http:' && (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1'))) {
      return `${parsed.origin}${input}`;
    }
  } catch {
    // Ignore invalid custom base URL
  }
  return input;
}

/**
 * Authenticated fetch wrapper for all /api/* backend calls.
 * - Automatically attaches the signed-in user's Firebase ID token as `Authorization: Bearer <token>`.
 * - If the backend rejects an expired token with 401, transparently refreshes the Firebase token once and retries.
 * - Supports standalone HTML5 / Android WebView API origin resolution without ever exposing API keys.
 */
export async function apiFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const resolvedInput = resolveApiUrl(input);
  const isCrossOrigin =
    typeof resolvedInput === 'string' &&
    typeof window !== 'undefined' &&
    /^https?:\/\//i.test(resolvedInput) &&
    !resolvedInput.startsWith(window.location.origin);

  const buildHeaders = (token: string | null): Headers => {
    const headers = new Headers(init.headers);
    if (token && !headers.has('Authorization')) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    if (!headers.has('X-Requested-With')) {
      headers.set('X-Requested-With', 'XMLHttpRequest');
    }
    return headers;
  };

  const token = await getCurrentBearerToken(false);
  const firstResponse = await fetch(resolvedInput, {
    ...init,
    credentials: init.credentials ?? (isCrossOrigin ? 'omit' : 'same-origin'),
    headers: buildHeaders(token),
  });

  if (firstResponse.status === 401 && auth.currentUser) {
    const refreshedToken = await getCurrentBearerToken(true);
    if (refreshedToken && refreshedToken !== token) {
      return fetch(resolvedInput, {
        ...init,
        credentials: init.credentials ?? (isCrossOrigin ? 'omit' : 'same-origin'),
        headers: buildHeaders(refreshedToken),
      });
    }
  }

  return firstResponse;
}

/**
 * Safely parses JSON from a Response without throwing unhandled SyntaxError on HTML/empty gateway responses.
 */
export async function safeParseResponseJson<T = Record<string, unknown>>(
  response: Response
): Promise<T | null> {
  const contentType = response.headers.get('content-type') || '';
  const text = await response.text();
  if (!text.trim()) return null;
  if (!contentType.includes('application/json') && !text.trim().startsWith('{') && !text.trim().startsWith('[')) {
    return null;
  }
  try {
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}
