import { getAccessToken, setAccessToken } from './authToken';
import { getDeviceId } from './deviceId';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api';

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

interface RequestOptions extends RequestInit {
  skipAuthRetry?: boolean;
}

function rawRequest(path: string, options: RequestOptions = {}) {
  const token = getAccessToken();
  const headers = new Headers(options.headers);
  // A FormData body must NOT get an explicit Content-Type - the browser sets
  // multipart/form-data with the correct boundary itself only when this header is absent.
  if (!(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) headers.set('Authorization', `Bearer ${token}`);
  // Backend's DeviceSession tracking - identifies this browser across separate logins.
  headers.set('X-Device-Id', getDeviceId());
  headers.set('X-Device-Type', 'web');

  return fetch(`${API_URL}${path}`, {
    ...options,
    headers,
    credentials: 'include', // required for the httpOnly refresh cookie on /auth/*
  });
}

/** Central fetch wrapper: attaches the access token, and on a 401 tries exactly one
 * silent refresh + retry before giving up - so a mid-session token expiry doesn't
 * bounce the user to /login for no reason. */
export async function apiFetch<T>(path: string, options: RequestOptions = {}): Promise<T> {
  let res = await rawRequest(path, options);

  if (res.status === 401 && !options.skipAuthRetry && path !== '/auth/refresh') {
    const refreshed = await tryRefresh();
    if (refreshed) {
      res = await rawRequest(path, options);
    }
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({ message: res.statusText }));
    throw new ApiError(res.status, body.message ?? 'Request failed');
  }

  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

/** Same auth/refresh handling as apiFetch, but for endpoints that return a raw file
 * (CSV exports) instead of JSON - callers turn the blob into a download via a temporary
 * object URL, since a Bearer-token API can't be downloaded via a plain <a href>. */
export async function apiFetchBlob(path: string, options: RequestOptions = {}): Promise<Blob> {
  let res = await rawRequest(path, options);

  if (res.status === 401 && !options.skipAuthRetry) {
    const refreshed = await tryRefresh();
    if (refreshed) {
      res = await rawRequest(path, options);
    }
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({ message: res.statusText }));
    throw new ApiError(res.status, body.message ?? 'Request failed');
  }

  return res.blob();
}

async function tryRefresh(): Promise<boolean> {
  try {
    const res = await rawRequest('/auth/refresh', { method: 'POST', skipAuthRetry: true });
    if (!res.ok) return false;
    const data = await res.json();
    setAccessToken(data.accessToken);
    return true;
  } catch {
    return false;
  }
}
