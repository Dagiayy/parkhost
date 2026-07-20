// Access token lives in memory only - never localStorage/sessionStorage, so it
// can't be read by an XSS payload that outlives this page load. Losing it on a
// hard refresh is expected; AuthProvider re-derives it via the refresh cookie.
let accessToken: string | null = null;

export function getAccessToken(): string | null {
  return accessToken;
}

export function setAccessToken(token: string | null): void {
  accessToken = token;
}
