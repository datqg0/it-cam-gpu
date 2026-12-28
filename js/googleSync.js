// Đăng nhập Google (Google Identity Services) & lưu tiến trình trên Neon Postgres (qua Vercel Backend)
// Tự động giữ Google Drive appDataFolder làm phương án dự phòng & di chuyển dữ liệu cũ.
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
const DRIVE_SCOPES = 'openid email profile https://www.googleapis.com/auth/drive.appdata';
const CLOUD_FILE_NAME = 'it-cam-gpu-progress.json';
const TOKEN_SESSION_KEY = 'it_cam_gpu_g_token';

let gisPromise = null;
let syncTimer = null;
let inFlight = false;
let pendingAgain = false;

const listeners = new Set();
let statusState = {
  state: 'idle', // idle | syncing | synced | expired | error | unconfigured
  target: '', // 'neon' | 'drive' | ''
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

export function getSyncStatus() {
  if (!getGoogleClientId()) {
    return { ...statusState, state: 'unconfigured' };
  }
  const user = getCurrentUser();
  if (user?.authType === 'google' && !getStoredToken() && statusState.state === 'idle') {
    return { ...statusState, state: 'expired' };
  }
  return { ...statusState };
}

function getStoredToken() {
  try {
    const raw = sessionStorage.getItem(TOKEN_SESSION_KEY);
    if (!raw) return null;
    const obj = JSON.parse(raw);
    if (!obj.token || !obj.expiresAt || Date.now() >= obj.expiresAt - 60_000) {
      sessionStorage.removeItem(TOKEN_SESSION_KEY);
      return null;
    }
    return obj.token;
  } catch {
    return null;
  }
}

function storeToken(accessToken, expiresInSec = 3600) {
  try {
    sessionStorage.setItem(TOKEN_SESSION_KEY, JSON.stringify({
      token: accessToken,
      expiresAt: Date.now() + expiresInSec * 1000,
    }));
  } catch {
    // noop
  }
}

export function clearGoogleToken() {
  if (syncTimer) {
    clearTimeout(syncTimer);
    syncTimer = null;
  }
  try {
    const tok = getStoredToken();
    if (tok && window.google?.accounts?.oauth2?.revoke) {
      window.google.accounts.oauth2.revoke(tok, () => {});
    }
  } catch { /* noop */ }
  try { sessionStorage.removeItem(TOKEN_SESSION_KEY); } catch { /* noop */ }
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

function requestAccessToken(clientId, prompt = '') {
  return loadGisScript().then(() => new Promise((resolve, reject) => {
    const tokenClient = window.google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: DRIVE_SCOPES,
      callback: (resp) => {
        if (resp.error) {
          const msg = resp.error === 'popup_closed_by_user'
            ? 'Bạn đã đóng cửa sổ đăng nhập Google.'
            : (resp.error_description || resp.error);
          reject(new Error(msg));
          return;
        }
        if (resp.scope && !resp.scope.includes('drive.appdata')) {
          reject(new Error('Bạn chưa cho phép lưu vào Google Drive. Đăng nhập lại và tích ô quyền Drive.'));
          return;
        }
        storeToken(resp.access_token, Number(resp.expires_in) || 3500);
        resolve(resp.access_token);
      },
      error_callback: (err) => {
        reject(new Error(err?.message || 'Không mở được cửa sổ đăng nhập Google.'));
      },
    });
    tokenClient.requestAccessToken({ prompt });
  }));
}

async function fetchUserProfile(token) {
  const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error('Không lấy được thông tin tài khoản Google.');
  return res.json();
}

async function findCloudFile(token) {
  const q = encodeURIComponent(`name = '${CLOUD_FILE_NAME}' and trashed = false`);
  const url = `https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&q=${q}&fields=files(id,name,modifiedTime)&pageSize=5`;
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  if (res.status === 401) {
    dropToken();
    emitStatus({ state: 'expired', error: 'Phiên Google đã hết hạn, bấm kết nối lại để đồng bộ.' });
    throw new Error('Phiên Google đã hết hạn.');
  }
  if (!res.ok) throw new Error(`Lỗi truy cập Google Drive (${res.status}). Hãy đảm bảo đã bật Google Drive API.`);
  const data = await res.json();
  return data.files?.[0] || null;
}

async function downloadCloudJson(token, fileId) {
  const res = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(`Không tải được tiến trình từ Drive (${res.status}).`);
  const text = await res.text();
  if (!text.trim()) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

async function uploadCloudJson(token, fileId, payloadObj) {
  const jsonStr = JSON.stringify(payloadObj);
  if (fileId) {
    const res = await fetch(`https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=media`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json;charset=UTF-8',
      },
      body: jsonStr,
    });
    if (res.status === 401) {
      dropToken();
      emitStatus({ state: 'expired', error: 'Phiên Google đã hết hạn.' });
      throw new Error('Phiên Google đã hết hạn.');
    }
    if (!res.ok) throw new Error(`Không ghi được lên Drive (${res.status}).`);
    return res.json();
  }

  // Tạo file mới trong appDataFolder (thư mục ẩn riêng của ứng dụng)
  const boundary = 'it_cam_gpu_boundary_' + Date.now();
  const meta = JSON.stringify({ name: CLOUD_FILE_NAME, parents: ['appDataFolder'] });
  const body = [
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    meta,
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    jsonStr,
    `--${boundary}--`,
  ].join('\r\n');

  const res = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': `multipart/related; boundary=${boundary}`,
    },
    body,
  });
  if (res.status === 401) {
    dropToken();
    emitStatus({ state: 'expired', error: 'Phiên Google đã hết hạn.' });
    throw new Error('Phiên Google đã hết hạn.');
  }
  if (!res.ok) throw new Error(`Không tạo được file lưu trên Drive (${res.status}).`);
  return res.json();
}

export function hasDriveToken() {
  return Boolean(getStoredToken());
}

// Bỏ token hỏng/hết hạn mà KHÔNG thu hồi quyền (thu hồi chỉ dành cho đăng xuất)
function dropToken() {
  try { sessionStorage.removeItem(TOKEN_SESSION_KEY); } catch { /* noop */ }
}

// Tải sẵn thư viện Google để cửa sổ "Nối lại" mở ngay khi bấm, không bị chặn popup
export function preloadGoogle() {
  loadGisScript().catch(() => {});
}

function stableJson(v) {
  if (!v || typeof v !== 'object') return JSON.stringify(v);
  return `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${stableJson(v[k])}`).join(',')}}`;
}

// Gộp tiến trình 2 thiết bị không làm mất bài nào
export function mergeProgress(localProg, cloudProg) {
  const loc = { ...emptyProgress(), ...(localProg || {}) };
  const cld = { ...emptyProgress(), ...(cloudProg || {}) };
  const merged = emptyProgress();

  // Union các map đánh dấu boolean
  merged.readLessons = { ...(cld.readLessons || {}), ...(loc.readLessons || {}) };
  merged.doneLabs = { ...(cld.doneLabs || {}), ...(loc.doneLabs || {}) };
  merged.doneRoadmap = { ...(cld.doneRoadmap || {}), ...(loc.doneRoadmap || {}) };

  // Đánh dấu có thể bật/tắt: bên nào bấm sau cùng thì theo bên đó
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

  // passedLessons: giữ điểm cao nhất và số lượt lớn nhất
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

  // examResults: giữ điểm cao nhất (bằng điểm thì thời gian nhanh hơn)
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

  // ai20k: giữ bản giàu tiến độ hơn cho từng examId & mode
  const aKeys = new Set([...Object.keys(cld.ai20k || {}), ...Object.keys(loc.ai20k || {})]);
  for (const examId of aKeys) {
    const out = {};
    for (const m of ['knowledge', 'exam']) {
      // Bỏ bản đã lưu trước lần bấm "làm lại đề"
      const cleared = merged.changedAt[`clear/${examId}/${m}`] || 0;
      const alive = (e) => (e && (!cleared || (e.savedAt || 0) > cleared) ? e : undefined);
      const a = alive(loc.ai20k?.[examId]?.[m]);
      const b = alive(cld.ai20k?.[examId]?.[m]);
      if (a && !b) out[m] = a;
      else if (b && !a) out[m] = b;
      else if (a && b) {
        const aRank = (a.submitted ? 1000 : 0) + (a.doneCount || 0) * 2 + (a.totalScore || 0) * 0.01;
        const bRank = (b.submitted ? 1000 : 0) + (b.doneCount || 0) * 2 + (b.totalScore || 0) * 0.01;
        // Cùng một mã đề thì lấy bản sửa sau cùng, khác mã thì lấy bản làm được nhiều hơn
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

async function postNeonProgress(token, progressObj) {
  const res = await fetch(`${getApiBaseUrl()}/api/progress`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ progress: progressObj }),
  });
  if (res.status === 401) {
    dropToken();
    emitStatus({ state: 'expired', target: 'neon', error: 'Phiên Google đã hết hạn, bấm kết nối lại để đồng bộ.' });
    const err = new Error('Phiên Google đã hết hạn.');
    err.status = 401;
    throw err;
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data?.error || `Lỗi Neon API (${res.status}).`);
    err.status = res.status;
    err.unavailable = res.status === 503;
    throw err;
  }
  return data;
}

export async function deleteCloudProgress() {
  const user = getCurrentUser();
  if (!user || user.authType !== 'google') {
    return { ok: false, error: 'Hãy đăng nhập Google trước khi xoá dữ liệu cloud.' };
  }
  const token = getStoredToken();
  if (!token) {
    emitStatus({ state: 'expired', target: 'neon', error: 'Phiên Google đã hết hạn.' });
    return { ok: false, expired: true, error: 'Phiên Google đã hết hạn, bấm kết nối lại rồi thử lại.' };
  }
  const res = await fetch(`${getApiBaseUrl()}/api/progress`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) {
    dropToken();
    emitStatus({ state: 'expired', target: 'neon' });
    return { ok: false, expired: true, error: 'Phiên Google đã hết hạn.' };
  }
  if (!res.ok) return { ok: false, error: data?.error || `Không xoá được dữ liệu cloud (${res.status}).` };
  emitStatus({ state: 'idle', target: 'neon', lastSyncAt: null, error: '' });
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

export async function syncWithGoogleDrive(explicitToken = null) {
  const user = getCurrentUser();
  if (!user || user.authType !== 'google') return { ok: false, skipped: true };

  const token = explicitToken || getStoredToken();
  if (!token) {
    emitStatus({ state: 'expired', error: 'Cần đăng nhập lại Google để đồng bộ cloud.' });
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

    // 1) Ưu tiên đồng bộ lên Neon Postgres qua Vercel backend
    let neonUnavailable = false;
    try {
      let neonRes = await postNeonProgress(token, before);

      // Đăng xuất hoặc đổi tài khoản giữa chừng thì dừng
      if (getCurrentUser()?.sub !== user.sub) return { ok: false, skipped: true };

      // Lần đầu lên Neon DB: nếu có bản sao cũ trên Google Drive thì tự di chuyển sang Neon
      if (!neonRes.hadCloud) {
        try {
          const oldFile = await findCloudFile(token);
          if (oldFile?.id) {
            const oldRaw = await downloadCloudJson(token, oldFile.id);
            const oldProg = oldRaw?.progress || oldRaw || null;
            if (oldProg) {
              const migrated = mergeProgress(neonRes.progress || before, oldProg);
              neonRes = await postNeonProgress(token, migrated);
            }
          }
        } catch { /* Drive migration is best-effort */ }
      }

      const merged = neonRes.progress || before;
      const changed = stableJson(before) !== stableJson(merged);
      applyMergedProgress(s.owner, merged);
      const nowStr = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
      emitStatus({ state: 'synced', target: 'neon', lastSyncAt: nowStr, error: '' });
      return { ok: true, target: 'neon', syncedAt: nowStr, hadCloud: Boolean(neonRes.hadCloud), changed };
    } catch (neonErr) {
      if (neonErr.status === 401) throw neonErr;
      neonUnavailable = true;
    }

    // 2) Dự phòng Google Drive appDataFolder nếu backend chưa gắn DATABASE_URL hoặc mất kết nối DB
    if (neonUnavailable) {
      const existing = await findCloudFile(token);
      let cloudData = null;
      if (existing?.id) {
        const raw = await downloadCloudJson(token, existing.id);
        cloudData = raw?.progress || raw || null;
      }

      if (getCurrentUser()?.sub !== user.sub) return { ok: false, skipped: true };

      const merged = mergeProgress(before, cloudData);
      const changed = stableJson(before) !== stableJson(merged);
      applyMergedProgress(s.owner, merged);

      await uploadCloudJson(token, existing?.id || null, {
        version: 1,
        updatedAt: new Date().toISOString(),
        account: { email: user.email, name: user.name },
        progress: merged,
      });

      const nowStr = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
      emitStatus({ state: 'synced', target: 'drive', lastSyncAt: nowStr, error: '' });
      return { ok: true, target: 'drive', syncedAt: nowStr, hadCloud: Boolean(cloudData), changed };
    }
    return { ok: false, error: 'Không đồng bộ được cloud.' };
  } catch (err) {
    emitStatus({ state: getStoredToken() ? 'error' : 'expired', error: err.message || 'Lỗi đồng bộ cloud.' });
    return { ok: false, error: err.message };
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
  if (!getStoredToken()) {
    emitStatus({ state: 'expired' });
    return;
  }
  if (syncTimer) clearTimeout(syncTimer);
  syncTimer = setTimeout(() => {
    syncTimer = null;
    syncWithGoogleDrive();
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
    const token = await requestAccessToken(clientId, 'select_account');
    const profile = await fetchUserProfile(token);
    loginGoogleAccount({
      sub: profile.sub,
      name: profile.name || profile.email?.split('@')[0] || 'Học viên',
      email: profile.email || '',
      picture: profile.picture || '',
    }, mergeProgress);
    const syncRes = await syncWithGoogleDrive(token);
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
    const token = await requestAccessToken(clientId, '');
    const user = getCurrentUser();
    const profile = await fetchUserProfile(token);
    if (user?.sub && profile.sub !== user.sub) {
      dropToken();
      throw new Error(`Bạn vừa chọn tài khoản khác. Hãy chọn ${user.email || user.name}, hoặc đăng xuất rồi đăng nhập tài khoản kia.`);
    }
    const syncRes = await syncWithGoogleDrive(token);
    return syncRes;
  } catch (err) {
    emitStatus({ state: 'error', error: err.message });
    return { ok: false, error: err.message };
  }
}
