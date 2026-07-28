// Persisted in localStorage (not memory, unlike authToken.ts's access token) so this
// device is recognized across separate logins/sessions, not just within one. Not a
// secret - it doesn't grant access by itself (the httpOnly refresh cookie / access token
// still does), it's just an identifier for "which device is this," used by the backend's
// DeviceSession tracking (see backend planDeviceSessions.md).
const STORAGE_KEY = 'parkspot_device_id';

export function getDeviceId(): string {
  if (typeof window === 'undefined') return 'ssr'; // never actually sent - no fetch happens server-side here
  let id = localStorage.getItem(STORAGE_KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(STORAGE_KEY, id);
  }
  return id;
}
