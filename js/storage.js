// Lưu trữ tài khoản, tiến độ đọc/luyện/thi và bảng xếp hạng hoàn toàn ở trình duyệt (localStorage)
import { MODULES } from './data/curriculum.js';

const KEY = 'it_cam_gpu_state_v1';

const SEED_PEERS = [
  { name: 'minh_cuda', avatarColor: 0, totalScore: 168, roundsDone: 2, modulesTouched: 2, totalTimeSec: 1520, lessonsDone: 18, perModule: { ai01: { score: 86, timeSec: 740 }, ai03: { score: 82, timeSec: 780 } } },
  { name: 'linh_rag', avatarColor: 1, totalScore: 154, roundsDone: 2, modulesTouched: 2, totalTimeSec: 1690, lessonsDone: 15, perModule: { ai09: { score: 90, timeSec: 690 }, ai01: { score: 64, timeSec: 1000 } } },
  { name: 'tuan_vllm', avatarColor: 2, totalScore: 92, roundsDone: 1, modulesTouched: 1, totalTimeSec: 810, lessonsDone: 11, perModule: { ai11: { score: 92, timeSec: 810 } } },
  { name: 'ha_eval', avatarColor: 3, totalScore: 78, roundsDone: 1, modulesTouched: 1, totalTimeSec: 640, lessonsDone: 9, perModule: { ai03: { score: 78, timeSec: 640 } } },
  { name: 'khoa_lora', avatarColor: 4, totalScore: 70, roundsDone: 1, modulesTouched: 1, totalTimeSec: 705, lessonsDone: 7, perModule: { ai06: { score: 70, timeSec: 705 } } },
];

// Mỗi tài khoản có tiến độ riêng trong progress[tên]; khoá '' là lúc chưa đăng nhập
export const PROGRESS_KEYS = [
  'readLessons', // "ai01/1": true
  'passedLessons', // "ai01/1": { bestScore, attempts }
  'doneLabs', // "ai01/1": true
  'examResults', // "ai01/1": { bestScore, bestTimeSec, attempts, passed }
  'doneRoadmap', // "0": true
  'ai20k', // examId -> { knowledge: {...}, exam: {...} }
  'changedAt', // mốc lần bỏ/đánh dấu hoặc làm lại đề, để đồng bộ không khôi phục thứ đã xoá
];

const progressSavedListeners = new Set();

export function onProgressSaved(fn) {
  progressSavedListeners.add(fn);
  return () => progressSavedListeners.delete(fn);
}

function emptyState() {
  return {
    user: null,
    users: {}, // nickname -> { passwordHash, avatarColor, createdAt }
    progress: {},
  };
}

export function emptyProgress() {
  return Object.fromEntries(PROGRESS_KEYS.map((k) => [k, {}]));
}

function progressKey(user) {
  if (!user) return '';
  if (user.authType === 'google' && user.sub) return `g:${user.sub}`;
  return user.name.toLowerCase();
}

function hashSimple(str) {
  let h = 5381;
  for (let i = 0; i < str.length; i += 1) h = ((h << 5) + h) ^ str.charCodeAt(i);
  return (h >>> 0).toString(16);
}

function readStored() {
  let stored;
  try {
    stored = { ...emptyState(), ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  } catch {
    return emptyState();
  }
  // Dữ liệu kiểu cũ (dùng chung): chuyển cho tài khoản đang đăng nhập, hoặc tài khoản duy nhất
  if (PROGRESS_KEYS.some((k) => k in stored)) {
    const names = Object.keys(stored.users);
    const owner = stored.user ? progressKey(stored.user) : (names.length === 1 ? names[0] : '');
    const old = emptyProgress();
    for (const k of PROGRESS_KEYS) {
      old[k] = stored[k] || {};
      delete stored[k];
    }
    stored.progress = { ...stored.progress, [owner]: old };
  }
  return stored;
}

export function loadState() {
  const stored = readStored();
  const owner = progressKey(stored.user);
  return { ...stored, ...emptyProgress(), ...stored.progress[owner], owner };
}

export function saveState(state, opts = {}) {
  const { owner, ...rest } = state;
  const mine = {};
  for (const k of PROGRESS_KEYS) {
    mine[k] = rest[k];
    delete rest[k];
  }
  rest.progress = { ...rest.progress, [owner]: mine };
  try {
    localStorage.setItem(KEY, JSON.stringify(rest));
  } catch {
    // Bỏ qua nếu bộ nhớ bị khoá
  }
  if (!opts.skipSync && rest.user?.authType === 'google') {
    progressSavedListeners.forEach((fn) => {
      try { fn(rest.user, owner); } catch { /* noop */ }
    });
  }
}

export function applyMergedProgress(ownerKey, mergedProg) {
  const stored = readStored();
  stored.progress = { ...stored.progress, [ownerKey]: mergedProg };
  try {
    localStorage.setItem(KEY, JSON.stringify(stored));
  } catch {
    // noop
  }
}

export function loginGoogleAccount({ sub, name, email, picture }, merge) {
  const s = loadState();
  const key = `g:${sub}`;
  const avatarColor = colorForName(name || email || 'G');
  // Tiến độ đang mở (khách hoặc tài khoản cục bộ) được GỘP vào, không ghi đè tiến độ Google đã lưu trên máy
  const own = { ...emptyProgress(), ...s.progress?.[key] };
  const carried = s.owner.startsWith('g:')
    ? null
    : Object.fromEntries(PROGRESS_KEYS.map((k) => [k, s[k]]));
  Object.assign(s, carried ? merge(own, carried) : own);
  s.user = {
    sub,
    name: name || email || 'Học viên',
    email: email || '',
    picture: picture || '',
    authType: 'google',
    avatarColor,
  };
  if (s.owner === '') {
    delete s.progress[''];
  }
  s.owner = key;
  saveState(s, { skipSync: true });
  return s.user;
}

// Tài khoản mới nhận phần tiến độ đã làm lúc chưa đăng nhập
function adoptAnonymousProgress(state, key) {
  if (state.owner !== '') return;
  delete state.progress[''];
  state.owner = key;
}

export function getCurrentUser() {
  const s = loadState();
  return s.user;
}

export function colorForName(name) {
  let sum = 0;
  for (let i = 0; i < name.length; i += 1) sum += name.charCodeAt(i);
  return sum % 6;
}

export function registerAccount(nickname, password) {
  const clean = nickname.trim();
  if (clean.length < 2 || clean.length > 24) {
    return { ok: false, error: 'Biệt danh cần từ 2 đến 24 ký tự.' };
  }
  if (password.length < 4) {
    return { ok: false, error: 'Mật khẩu cần ít nhất 4 ký tự.' };
  }
  const s = loadState();
  const key = clean.toLowerCase();
  if (key === 'ban_ai') {
    return { ok: false, error: 'Biệt danh ban_ai dành cho tài khoản khách.' };
  }
  if (s.users[key]) {
    return { ok: false, error: 'Biệt danh này đã tồn tại trên trình duyệt của bạn. Hãy chọn đăng nhập.' };
  }
  const avatarColor = colorForName(clean);
  s.users[key] = {
    name: clean,
    passwordHash: hashSimple(password),
    avatarColor,
    createdAt: Date.now(),
  };
  s.user = { name: clean, avatarColor };
  adoptAnonymousProgress(s, key);
  saveState(s);
  return { ok: true, user: s.user };
}

export function loginAccount(nickname, password) {
  const clean = nickname.trim();
  const s = loadState();
  const rec = s.users[clean.toLowerCase()];
  if (!rec) {
    return { ok: false, error: 'Không tìm thấy biệt danh này. Bạn có thể chuyển sang tab Tạo tài khoản.' };
  }
  if (rec.passwordHash !== hashSimple(password)) {
    return { ok: false, error: 'Mật khẩu chưa đúng.' };
  }
  s.user = { name: rec.name, avatarColor: rec.avatarColor };
  saveState(s);
  return { ok: true, user: s.user };
}

export function quickGuestLogin() {
  const s = loadState();
  const guestName = 'ban_ai';
  const key = guestName;
  if (!s.users[key]) {
    s.users[key] = { name: guestName, passwordHash: hashSimple('guest'), avatarColor: 2, createdAt: Date.now() };
    adoptAnonymousProgress(s, key);
  }
  s.user = { name: guestName, avatarColor: s.users[key].avatarColor };
  saveState(s);
  return s.user;
}

export function logoutAccount() {
  const s = loadState();
  s.user = null;
  saveState(s);
}

export function markLessonRead(modId, num) {
  const s = loadState();
  s.readLessons[`${modId}/${num}`] = true;
  saveState(s);
}

export function recordLessonPractice(modId, num, scorePct) {
  const s = loadState();
  const k = `${modId}/${num}`;
  const prev = s.passedLessons[k] || { bestScore: 0, attempts: 0, passed: false };
  s.passedLessons[k] = {
    bestScore: Math.max(prev.bestScore, scorePct),
    attempts: prev.attempts + 1,
    passed: prev.passed || scorePct >= 80,
  };
  s.readLessons[k] = true;
  saveState(s);
  return s.passedLessons[k];
}

export function toggleLabDone(modId, num) {
  const s = loadState();
  const k = `${modId}/${num}`;
  if (s.doneLabs[k]) delete s.doneLabs[k];
  else s.doneLabs[k] = true;
  s.changedAt[`lab/${k}`] = Date.now();
  saveState(s);
  return !!s.doneLabs[k];
}

export function toggleRoadmapDone(step) {
  const s = loadState();
  const k = String(step);
  if (s.doneRoadmap[k]) delete s.doneRoadmap[k];
  else s.doneRoadmap[k] = true;
  s.changedAt[`road/${k}`] = Date.now();
  saveState(s);
  return !!s.doneRoadmap[k];
}

export function recordExamResult(modId, round, score100, elapsedSec, passScore) {
  const s = loadState();
  const k = `${modId}/${round}`;
  const prev = s.examResults[k] || { bestScore: 0, bestTimeSec: elapsedSec, attempts: 0, passed: false };
  const isBetter = score100 > prev.bestScore || (score100 === prev.bestScore && elapsedSec < prev.bestTimeSec);
  s.examResults[k] = {
    bestScore: isBetter ? score100 : prev.bestScore,
    bestTimeSec: isBetter ? elapsedSec : prev.bestTimeSec,
    attempts: prev.attempts + 1,
    passed: prev.passed || score100 >= passScore,
  };
  saveState(s);
  return s.examResults[k];
}

export function formatDuration(sec) {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export function getLeaderboardRows(mode = 'score', modId = 'ai01') {
  const s = loadState();
  const rows = SEED_PEERS.map((p) => ({ ...p, isMe: false, isDemo: true }));

  if (s.user) {
    const entries = Object.entries(s.examResults);
    let totalScore = 0;
    let totalTimeSec = 0;
    const touched = new Set();
    const perModule = {};

    for (const [key, res] of entries) {
      const [m] = key.split('/');
      touched.add(m);
      totalScore += res.bestScore;
      totalTimeSec += res.bestTimeSec;
      const cur = perModule[m] || { score: 0, timeSec: 0 };
      perModule[m] = { score: cur.score + res.bestScore, timeSec: cur.timeSec + res.bestTimeSec };
    }

    const lessonsDone = Object.values(s.passedLessons).filter((v) => v.passed).length;
    rows.push({
      name: s.user.name,
      avatarColor: s.user.avatarColor,
      totalScore,
      roundsDone: entries.length,
      modulesTouched: touched.size,
      totalTimeSec,
      lessonsDone,
      perModule,
      isMe: true,
      isDemo: false,
    });
  }

  if (mode === 'progress') {
    return rows
      .sort((a, b) => (b.lessonsDone - a.lessonsDone) || (b.totalScore - a.totalScore))
      .map((r) => ({
        ...r,
        primary: `${r.lessonsDone} bài`,
        secondary: `${r.roundsDone} vòng thi`,
        timeText: r.totalTimeSec ? formatDuration(r.totalTimeSec) : '—',
      }));
  }

  if (mode === 'module') {
    const mod = MODULES.find((m) => m.id === modId) || MODULES[0];
    return rows
      .filter((r) => r.perModule[mod.id] || r.isMe)
      .sort((a, b) => {
        const sa = a.perModule[mod.id]?.score || 0;
        const sb = b.perModule[mod.id]?.score || 0;
        const ta = a.perModule[mod.id]?.timeSec || 99999;
        const tb = b.perModule[mod.id]?.timeSec || 99999;
        return (sb - sa) || (ta - tb);
      })
      .map((r) => {
        const pm = r.perModule[mod.id];
        return {
          ...r,
          primary: pm ? String(pm.score) : '0',
          secondary: pm ? `${mod.code} · đã thi` : `${mod.code} · chưa thi`,
          timeText: pm ? formatDuration(pm.timeSec) : '—',
        };
      });
  }

  return rows
    .sort((a, b) => (b.totalScore - a.totalScore) || ((a.totalTimeSec || 99999) - (b.totalTimeSec || 99999)))
    .map((r) => ({
      ...r,
      primary: String(r.totalScore),
      secondary: `${r.roundsDone} vòng, ${r.modulesTouched} học phần`,
      timeText: r.totalTimeSec ? formatDuration(r.totalTimeSec) : '—',
    }));
}

export function exportProgressJson() {
  return JSON.stringify(readStored(), null, 2);
}

export function saveAi20kState(examId, mode, data) {
  const s = loadState();
  if (!s.ai20k) s.ai20k = {};
  if (!s.ai20k[examId]) s.ai20k[examId] = {};
  s.ai20k[examId][mode] = { ...data, savedAt: Date.now() };
  saveState(s);
}

export function getAi20kState(examId, mode) {
  const s = loadState();
  return s.ai20k?.[examId]?.[mode] || null;
}

export function clearAi20kMode(examId, mode) {
  const s = loadState();
  if (s.ai20k?.[examId]) {
    delete s.ai20k[examId][mode];
    s.changedAt[`clear/${examId}/${mode}`] = Date.now();
    saveState(s);
  }
}

export function clearAllData() {
  localStorage.removeItem(KEY);
}
