// Đăng nhập Google OAuth (1 lần khi login) + Access Token (15 phút) & Rotating Refresh Token (180 ngày) trên Neon Postgres
// Chỉ xin quyền cơ bản: openid email profile (không dùng Google Drive).
import { getGoogleClientId, isValidClientId, getApiBaseUrl } from './config.js';
import {
  PROGRESS_KEYS,
  emptyProgress,
  loadState,
  loginGoogleAccount,
  applyMergedProgress,
  getCurrentUser,
} from './storage.js';

const GIS_SRC = 'https://accounts.google.com/gsi/client';
const LOGIN_SCOPES = 'openid email profile';
const ACCESS_STORAGE_KEY = 'it_cam_gpu_access_v1';
const REFRESH_STORAGE_KEY = 'it_cam_gpu_refresh_v1';
const LEGACY_SESSION_KEY = 'it_cam_gpu_session_v1';
const LEGACY_TOKEN_SESSION_KEY = 'it_cam_gpu_g_token';

let gisPromise = null;
let syncTimer = null;
let inFlight = false;
let pendingAgain = false;
let refreshPromise = null;

const listeners = new Set();
let statusState = {
  state: 'idle', // idle | syncing | synced | expired | error | unconfigured
  lastSyncAt: null,
  error: '',
};

function emitStatus(patch) {
  statusState = { ...statusState, ...patch };
  listeners.forEach((fn) => {
    try { fn(statusState); } catch { /* noop */ }
  });
}

export function onSyncStatusChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function readTokenObj(key) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const obj = JSON.parse(raw);
    const expMs = typeof obj.expiresAt === 'number' ? obj.expiresAt : Date.parse(obj.expiresAt || '');
    if (!obj.token || !Number.isFinite(expMs) || Date.now() >= expMs - 30_000) {
      localStorage.removeItem(key);
      return null;
    }
    const curSub = getCurrentUser()?.sub;
    if (obj.sub && curSub && obj.sub !== curSub) return null;
    return { token: obj.token, expiresAt: expMs, sub: obj.sub || '' };
  } catch {
    return null;
  }
}

function getStoredAccessToken() {
  return readTokenObj(ACCESS_STORAGE_KEY)?.token || readTokenObj(LEGACY_SESSION_KEY)?.token || null;
}

function getStoredRefreshToken() {
  return readTokenObj(REFRESH_STORAGE_KEY)?.token || null;
}

function storeTokenPair({ accessToken, accessExpiresAt, refreshToken, refreshExpiresAt }, sub) {
  try {
    const accExp = typeof accessExpiresAt === 'number' ? accessExpiresAt : Date.parse(accessExpiresAt || '');
    const refExp = typeof refreshExpiresAt === 'number' ? refreshExpiresAt : Date.parse(refreshExpiresAt || '');
    localStorage.setItem(ACCESS_STORAGE_KEY, JSON.stringify({
      token: accessToken,
      expiresAt: Number.isFinite(accExp) ? accExp : Date.now() + 15 * 60 * 1000,
      sub: sub || '',
    }));
    localStorage.setItem(REFRESH_STORAGE_KEY, JSON.stringify({
      token: refreshToken,
      expiresAt: Number.isFinite(refExp) ? refExp : Date.now() + 180 * 86400 * 1000,
      sub: sub || '',
    }));
    localStorage.removeItem(LEGACY_SESSION_KEY);
    sessionStorage.removeItem(LEGACY_TOKEN_SESSION_KEY);
  } catch {
    // noop
  }
}

function dropTokens() {
  try {
    localStorage.removeItem(ACCESS_STORAGE_KEY);
    localStorage.removeItem(REFRESH_STORAGE_KEY);
    localStorage.removeItem(LEGACY_SESSION_KEY);
    sessionStorage.removeItem(LEGACY_TOKEN_SESSION_KEY);
  } catch { /* noop */ }
}

export function getSyncStatus() {
  if (!getGoogleClientId()) {
    return { ...statusState, state: 'unconfigured' };
  }
  const user = getCurrentUser();
  if (user?.authType === 'google' && !hasGoogleToken() && statusState.state === 'idle') {
    return { ...statusState, state: 'expired' };
  }
  return { ...statusState };
}

export function hasGoogleToken() {
  return Boolean(getStoredRefreshToken() || getStoredAccessToken());
}

export function clearGoogleToken() {
  if (syncTimer) {
    clearTimeout(syncTimer);
    syncTimer = null;
  }
  const accessToken = getStoredAccessToken();
  const refreshToken = getStoredRefreshToken();
  if (accessToken || refreshToken) {
    fetch(`${getApiBaseUrl()}/api/auth`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body: JSON.stringify({ refreshToken: refreshToken || '' }),
      keepalive: true,
    }).catch(() => {});
  }
  dropTokens();
  emitStatus({ state: 'idle', error: '', lastSyncAt: null });
}

function loadGisScript() {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  if (gisPromise) return gisPromise;
  gisPromise = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = GIS_SRC;
    s.async = true;
    s.defer = true;
    s.onload = () => resolve();
    s.onerror = () => {
      gisPromise = null;
      reject(new Error('Không tải được thư viện Google Sign-In. Kiểm tra kết nối mạng hoặc trình chặn quảng cáo.'));
    };
    document.head.appendChild(s);
  });
  return gisPromise;
}

export function preloadGoogle() {
  loadGisScript().catch(() => {});
}

function requestGooglePopupToken(clientId, prompt = '') {
  return loadGisScript().then(() => new Promise((resolve, reject) => {
    const tokenClient = window.google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: LOGIN_SCOPES,
      callback: (resp) => {
        if (resp.error) {
          const msg = resp.error === 'popup_closed_by_user'
            ? 'Bạn đã đóng cửa sổ đăng nhập Google.'
            : (resp.error_description || resp.error);
          reject(new Error(msg));
          return;
        }
        resolve(resp.access_token);
      },
      error_callback: (err) => {
        reject(new Error(err?.message || 'Không mở được cửa sổ đăng nhập Google.'));
      },
    });
    tokenClient.requestAccessToken({ prompt });
  }));
}

async function exchangeGoogleToken(googleAccessToken) {
  const res = await fetch(`${getApiBaseUrl()}/api/auth`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${googleAccessToken}`,
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.accessToken || !data?.refreshToken || !data?.user?.sub) {
    throw new Error(data?.error || `Không tạo được phiên đăng nhập (${res.status}).`);
  }
  return data;
}

async function refreshAccessToken() {
  if (refreshPromise) return refreshPromise;
  refreshPromise = (async () => {
    const refreshToken = getStoredRefreshToken();
    if (!refreshToken) return null;

    const res = await fetch(`${getApiBaseUrl()}/api/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });
    if (res.status === 409) {
      // Tab khác vừa xoay vòng token ngay trước đó -> đợi ngắn rồi đọc lại từ localStorage
      await new Promise((r) => setTimeout(r, 300));
      return getStoredAccessToken();
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.accessToken || !data?.refreshToken) {
      if (res.status === 401) {
        dropTokens();
        emitStatus({ state: 'expired', error: data?.error || 'Refresh token hết hạn, đăng nhập lại Google 1 lần.' });
      }
      return null;
    }
    storeTokenPair(data, data.user?.sub || getCurrentUser()?.sub || '');
    return data.accessToken;
  })().finally(() => {
    refreshPromise = null;
  });
  return refreshPromise;
}

async function ensureFreshAccessToken(forceRefresh = false) {
  if (!forceRefresh) {
    const existing = getStoredAccessToken();
    if (existing) return existing;
  }
  if (!getStoredRefreshToken()) return null;
  return refreshAccessToken();
}

function stableJson(v) {
  if (!v || typeof v !== 'object') return JSON.stringify(v);
  return `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${stableJson(v[k])}`).join(',')}}`;
}

export function mergeProgress(localProg, cloudProg) {
  const loc = { ...emptyProgress(), ...(localProg || {}) };
  const cld = { ...emptyProgress(), ...(cloudProg || {}) };
  const merged = emptyProgress();

  merged.readLessons = { ...(cld.readLessons || {}), ...(loc.readLessons || {}) };
  merged.doneLabs = { ...(cld.doneLabs || {}), ...(loc.doneLabs || {}) };
  merged.doneRoadmap = { ...(cld.doneRoadmap || {}), ...(loc.doneRoadmap || {}) };

  const actKeys = new Set([...Object.keys(cld.activity || {}), ...Object.keys(loc.activity || {})]);
  for (const d of actKeys) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) continue;
    const v = Math.min(500, Math.max(Number(loc.activity?.[d]) || 0, Number(cld.activity?.[d]) || 0));
    if (v > 0) merged.activity[d] = Math.round(v);
  }

  const locAt = loc.changedAt || {};
  const cldAt = cld.changedAt || {};
  for (const k of new Set([...Object.keys(locAt), ...Object.keys(cldAt)])) {
    merged.changedAt[k] = Math.max(locAt[k] || 0, cldAt[k] || 0);
    const [kind, ...rest] = k.split('/');
    const field = { lab: 'doneLabs', road: 'doneRoadmap' }[kind];
    if (!field) continue;
    const id = rest.join('/');
    const newer = (locAt[k] || 0) >= (cldAt[k] || 0) ? loc : cld;
    if (newer[field]?.[id]) merged[field][id] = true;
    else delete merged[field][id];
  }

  const pKeys = new Set([...Object.keys(cld.passedLessons || {}), ...Object.keys(loc.passedLessons || {})]);
  for (const k of pKeys) {
    const a = loc.passedLessons?.[k];
    const b = cld.passedLessons?.[k];
    if (a && !b) merged.passedLessons[k] = a;
    else if (b && !a) merged.passedLessons[k] = b;
    else if (a && b) {
      merged.passedLessons[k] = {
        bestScore: Math.max(a.bestScore || 0, b.bestScore || 0),
        attempts: Math.max(a.attempts || 0, b.attempts || 0),
        passed: Boolean(a.passed || b.passed),
      };
    }
  }

  const eKeys = new Set([...Object.keys(cld.examResults || {}), ...Object.keys(loc.examResults || {})]);
  for (const k of eKeys) {
    const a = loc.examResults?.[k];
    const b = cld.examResults?.[k];
    if (a && !b) merged.examResults[k] = a;
    else if (b && !a) merged.examResults[k] = b;
    else if (a && b) {
      const aBetter = (a.bestScore || 0) > (b.bestScore || 0)
        || ((a.bestScore || 0) === (b.bestScore || 0) && (a.bestTimeSec || 99999) <= (b.bestTimeSec || 99999));
      const win = aBetter ? a : b;
      merged.examResults[k] = {
        bestScore: win.bestScore || 0,
        bestTimeSec: win.bestTimeSec || 0,
        attempts: Math.max(a.attempts || 0, b.attempts || 0),
        passed: Boolean(a.passed || b.passed),
      };
    }
  }

  const aKeys = new Set([...Object.keys(cld.ai20k || {}), ...Object.keys(loc.ai20k || {})]);
  for (const examId of aKeys) {
    const out = {};
    for (const m of ['knowledge', 'exam']) {
      const cleared = merged.changedAt[`clear/${examId}/${m}`] || 0;
      const alive = (e) => (e && (!cleared || (e.savedAt || 0) > cleared) ? e : undefined);
      const a = alive(loc.ai20k?.[examId]?.[m]);
      const b = alive(cld.ai20k?.[examId]?.[m]);
      if (a && !b) out[m] = a;
      else if (b && !a) out[m] = b;
      else if (a && b) {
        const aRank = (a.submitted ? 1000 : 0) + (a.doneCount || 0) * 2 + (a.totalScore || 0) * 0.01;
        const bRank = (b.submitted ? 1000 : 0) + (b.doneCount || 0) * 2 + (b.totalScore || 0) * 0.01;
        if (a.code && a.code === b.code) out[m] = (a.savedAt || 0) >= (b.savedAt || 0) ? a : b;
        else out[m] = aRank >= bRank ? a : b;
      }
    }
    if (Object.keys(out).length) merged.ai20k[examId] = out;
  }

  return merged;
}

function extractCurrentProgress(state) {
  const out = {};
  for (const k of PROGRESS_KEYS) out[k] = state[k] || {};
  return out;
}

async function fetchWithAutoRefresh(url, init, explicitToken = null) {
  let token = explicitToken || await ensureFreshAccessToken(false);
  if (!token) {
    const err = new Error('Cần đăng nhập Google 1 lần để cấp refresh token.');
    err.status = 401;
    err.expired = true;
    throw err;
  }
  const doCall = (tok) => fetch(url, {
    ...init,
    headers: { ...(init.headers || {}), Authorization: `Bearer ${tok}` },
  });
  let res = await doCall(token);
  if (res.status === 401 && !explicitToken && getStoredRefreshToken()) {
    const renewed = await ensureFreshAccessToken(true);
    if (renewed) {
      res = await doCall(renewed);
    }
  }
  return res;
}

async function postNeonProgress(progressObj, explicitToken = null) {
  const res = await fetchWithAutoRefresh(
    `${getApiBaseUrl()}/api/progress`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ progress: progressObj }),
    },
    explicitToken
  );
  if (res.status === 401) {
    dropTokens();
    emitStatus({ state: 'expired', error: 'Phiên đăng nhập đã hết hạn, bấm đăng nhập lại Google 1 lần.' });
    const err = new Error('Phiên đăng nhập đã hết hạn.');
    err.status = 401;
    err.expired = true;
    throw err;
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data?.error || `Lỗi Neon DB API (${res.status}).`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export async function deleteCloudProgress() {
  const user = getCurrentUser();
  if (!user || user.authType !== 'google') {
    return { ok: false, error: 'Hãy đăng nhập Google trước khi xoá dữ liệu cloud.' };
  }
  let res;
  try {
    res = await fetchWithAutoRefresh(`${getApiBaseUrl()}/api/progress`, { method: 'DELETE' });
  } catch (err) {
    if (err.expired) return { ok: false, expired: true, error: err.message };
    return { ok: false, error: err.message || 'Không xoá được dữ liệu Neon DB.' };
  }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) {
    dropTokens();
    emitStatus({ state: 'expired' });
    return { ok: false, expired: true, error: 'Phiên đăng nhập đã hết hạn.' };
  }
  if (!res.ok) return { ok: false, error: data?.error || `Không xoá được dữ liệu Neon DB (${res.status}).` };
  dropTokens();
  emitStatus({ state: 'idle', lastSyncAt: null, error: '' });
  return { ok: true };
}

export async function fetchCloudLeaderboard(mode = 'score', modId = 'ai01') {
  try {
    const qs = new URLSearchParams({ mode, modId });
    const res = await fetch(`${getApiBaseUrl()}/api/leaderboard?${qs.toString()}`);
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.ok) return { ok: false, db: Boolean(data?.db), rows: [] };
    return { ok: true, db: true, rows: Array.isArray(data.rows) ? data.rows : [] };
  } catch {
    return { ok: false, db: false, rows: [] };
  }
}

export async function syncWithNeon(explicitToken = null) {
  const user = getCurrentUser();
  if (!user || user.authType !== 'google') return { ok: false, skipped: true };

  if (!explicitToken && !hasGoogleToken()) {
    emitStatus({ state: 'expired', error: 'Cần đăng nhập Google 1 lần để cấp refresh token.' });
    return { ok: false, expired: true };
  }

  if (inFlight) {
    pendingAgain = true;
    return { ok: true, queued: true };
  }
  inFlight = true;
  emitStatus({ state: 'syncing', error: '' });

  try {
    const s = loadState();
    const before = extractCurrentProgress(s);
    const neonRes = await postNeonProgress(before, explicitToken);

    if (getCurrentUser()?.sub !== user.sub) return { ok: false, skipped: true };

    const merged = neonRes.progress || before;
    const changed = stableJson(before) !== stableJson(merged);
    applyMergedProgress(s.owner, merged);
    const nowStr = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    emitStatus({ state: 'synced', lastSyncAt: nowStr, error: '' });
    return { ok: true, syncedAt: nowStr, hadCloud: Boolean(neonRes.hadCloud), changed };
  } catch (err) {
    emitStatus({ state: hasGoogleToken() ? 'error' : 'expired', error: err.message || 'Lỗi đồng bộ Neon DB.' });
    return { ok: false, expired: Boolean(err.expired), error: err.message };
  } finally {
    inFlight = false;
    if (pendingAgain) {
      pendingAgain = false;
      scheduleCloudSync(800);
    }
  }
}

export function scheduleCloudSync(delayMs = 1800) {
  const user = getCurrentUser();
  if (!user || user.authType !== 'google') return;
  if (!hasGoogleToken()) {
    emitStatus({ state: 'expired' });
    return;
  }
  if (syncTimer) clearTimeout(syncTimer);
  syncTimer = setTimeout(() => {
    syncTimer = null;
    syncWithNeon();
  }, delayMs);
}

export async function signInWithGoogle() {
  const clientId = getGoogleClientId();
  if (!clientId) {
    emitStatus({ state: 'unconfigured', error: 'Chưa cấu hình Google Client ID.' });
    return { ok: false, error: 'Chưa cấu hình Google Client ID. Xem hướng dẫn ở trang Dữ liệu cá nhân hoặc file HUONG_DAN_GOOGLE_CLOUD.md.' };
  }
  if (!isValidClientId(clientId)) {
    return { ok: false, error: 'Client ID chưa đúng định dạng (...apps.googleusercontent.com).' };
  }

  try {
    emitStatus({ state: 'syncing', error: '' });
    const googleToken = await requestGooglePopupToken(clientId, 'select_account');
    const authRes = await exchangeGoogleToken(googleToken);
    const { user: profile, accessToken } = authRes;
    storeTokenPair(authRes, profile.sub);
    loginGoogleAccount({
      sub: profile.sub,
      name: profile.name || profile.email?.split('@')[0] || 'Học viên',
      email: profile.email || '',
      picture: profile.picture || '',
    }, mergeProgress);
    const syncRes = await syncWithNeon(accessToken);
    return { ok: true, user: getCurrentUser(), sync: syncRes };
  } catch (err) {
    emitStatus({ state: 'error', error: err.message || 'Đăng nhập Google thất bại.' });
    return { ok: false, error: err.message || 'Đăng nhập Google thất bại.' };
  }
}

export async function reconnectGoogleSync() {
  const clientId = getGoogleClientId();
  if (!clientId) return { ok: false, error: 'Chưa cấu hình Google Client ID.' };
  try {
    emitStatus({ state: 'syncing', error: '' });
    const googleToken = await requestGooglePopupToken(clientId, '');
    const authRes = await exchangeGoogleToken(googleToken);
    const { user: profile, accessToken, refreshToken } = authRes;
    const user = getCurrentUser();
    if (user?.sub && profile.sub !== user.sub) {
      fetch(`${getApiBaseUrl()}/api/auth`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
        body: JSON.stringify({ refreshToken }),
        keepalive: true,
      }).catch(() => {});
      throw new Error(`Bạn vừa chọn tài khoản khác. Hãy chọn ${user.email || user.name}, hoặc đăng xuất rồi đăng nhập tài khoản kia.`);
    }
    storeTokenPair(authRes, profile.sub);
    return await syncWithNeon(accessToken);
  } catch (err) {
    emitStatus({ state: 'error', error: err.message });
    return { ok: false, error: err.message };
  }
}
