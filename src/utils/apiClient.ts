import { auth } from '../firebase';

async function getCurrentBearerToken(forceRefresh = false): Promise<string | null> {
  try {
    const user = auth.currentUser;
    if (!user) return null;
    return await user.getIdToken(forceRefresh);
  } catch {
    return null;
  }
}

/**
 * Authenticated fetch wrapper for all /api/* backend calls.
 * - Automatically attaches the signed-in user's Firebase ID token as `Authorization: Bearer <token>`.
 * - If the backend rejects an expired token with 401, transparently refreshes the Firebase token once and retries.
 * - Keeps credentials same-origin and never exposes API keys.
 */
export async function apiFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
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
  const firstResponse = await fetch(input, {
    ...init,
    credentials: init.credentials ?? 'same-origin',
    headers: buildHeaders(token),
  });

  if (firstResponse.status === 401 && auth.currentUser) {
    const refreshedToken = await getCurrentBearerToken(true);
    if (refreshedToken && refreshedToken !== token) {
      return fetch(input, {
        ...init,
        credentials: init.credentials ?? 'same-origin',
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
