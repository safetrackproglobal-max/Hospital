// API client for the hospital site. The sign-in token lives in sessionStorage (this browser tab only, gone when the
// tab closes) and is sent as a Bearer header. A server sign-out (idle, 8-hour cap, revoked) returns to the login page.
import axios from 'axios';

export const API_URL = (process.env.REACT_APP_API_URL || 'https://safetrackproglobal-backend-production.up.railway.app/api').replace(/\/$/, '');
const TOKEN = 'hosp:token';
const ME = 'hosp:me';

export const store = {
  token: () => sessionStorage.getItem(TOKEN),
  me: () => { try { return JSON.parse(sessionStorage.getItem(ME) || 'null'); } catch (e) { return null; } },
  set: (token, me) => { if (token) sessionStorage.setItem(TOKEN, token); if (me) sessionStorage.setItem(ME, JSON.stringify(me)); },
  clear: () => { sessionStorage.removeItem(TOKEN); sessionStorage.removeItem(ME); },
};

const api = axios.create({ baseURL: API_URL, timeout: 30000 });

api.interceptors.request.use((cfg) => {
  const t = store.token();
  if (t) {
    const me = store.me();
    cfg.headers.Authorization = `Bearer ${t}`;
    cfg.headers['X-Healthcare-Facility'] = String(me?.hospital?.id || 'hospital');
    cfg.headers['X-User-Role'] = me?.role || 'staff';
    cfg.headers['X-HIPAA-Compliant'] = 'true';
    cfg.headers['X-Data-Sensitivity'] = 'high';
  }
  return cfg;
});

const ENDED = ['SESSION_IDLE', 'SESSION_EXPIRED', 'SESSION_ENDED', 'AUTH_REQUIRED'];
api.interceptors.response.use((r) => r, (e) => {
  const code = e?.response?.data?.code;
  if (e?.response?.status === 401 && ENDED.includes(code) && store.token()) {
    store.clear();
    window.location.assign(`/login?reason=${encodeURIComponent(code)}`);
  }
  return Promise.reject(e);
});

export const err = (e, fallback = 'Something went wrong. Try again.') => {
  if (e?.response?.data?.error) return e.response.data.error;
  if (e?.code === 'ECONNABORTED') return 'The server took too long to answer. Try again.';
  if (e?.message === 'Network Error') return 'No connection to the server. Check your internet.';
  return fallback;
};

export const hid = () => store.me()?.hospital?.id;
export const H = (path) => `/hospital/${hid()}${path}`;
export const listOf = (body, key) => {
  if (Array.isArray(body)) return body;
  for (const k of [key, 'data', 'items']) if (k && Array.isArray(body?.[k])) return body[k];
  if (body?.data && typeof body.data === 'object') { const a = Object.values(body.data).find(Array.isArray); if (a) return a; }
  const a = body && Object.values(body).find(Array.isArray);
  return a || [];
};
// '@/x' = path from the API root; '/x' = path under this hospital
export const url = (p) => (p.startsWith('@') ? p.slice(1) : H(p));
export default api;
