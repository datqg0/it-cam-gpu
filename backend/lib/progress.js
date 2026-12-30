// Chuẩn hoá, gộp tiến trình 2 thiết bị và tính bảng xếp hạng ở phía server

export const PROGRESS_KEYS = [
  'readLessons',
  'passedLessons',
  'doneLabs',
  'examResults',
  'doneRoadmap',
  'ai20k',
  'changedAt',
  'activity',
];

export function emptyProgress() {
  return Object.fromEntries(PROGRESS_KEYS.map((k) => [k, {}]));
}

export function sanitizeProgress(raw) {
  const out = emptyProgress();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const k of PROGRESS_KEYS) {
    const val = raw[k];
    if (val && typeof val === 'object' && !Array.isArray(val)) {
      out[k] = val;
    }
  }
  return out;
}

export function mergeProgress(localProg, cloudProg) {
  const loc = sanitizeProgress(localProg);
  const cld = sanitizeProgress(cloudProg);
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
    const ts = Math.max(Number(locAt[k]) || 0, Number(cldAt[k]) || 0);
    if (ts) merged.changedAt[k] = ts;
    const [kind, ...rest] = k.split('/');
    const field = { lab: 'doneLabs', road: 'doneRoadmap' }[kind];
    if (!field) continue;
    const id = rest.join('/');
    const newer = (Number(locAt[k]) || 0) >= (Number(cldAt[k]) || 0) ? loc : cld;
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
        bestScore: Math.max(Number(a.bestScore) || 0, Number(b.bestScore) || 0),
        attempts: Math.max(Number(a.attempts) || 0, Number(b.attempts) || 0),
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
      const aScore = Number(a.bestScore) || 0;
      const bScore = Number(b.bestScore) || 0;
      const aTime = Number(a.bestTimeSec) || 99999;
      const bTime = Number(b.bestTimeSec) || 99999;
      const win = aScore > bScore || (aScore === bScore && aTime <= bTime) ? a : b;
      merged.examResults[k] = {
        bestScore: Number(win.bestScore) || 0,
        bestTimeSec: Number(win.bestTimeSec) || 0,
        attempts: Math.max(Number(a.attempts) || 0, Number(b.attempts) || 0),
        passed: Boolean(a.passed || b.passed),
      };
    }
  }

  const aKeys = new Set([...Object.keys(cld.ai20k || {}), ...Object.keys(loc.ai20k || {})]);
  for (const examId of aKeys) {
    const outExam = {};
    for (const m of ['knowledge', 'exam']) {
      const cleared = Number(merged.changedAt[`clear/${examId}/${m}`]) || 0;
      const alive = (e) => (e && typeof e === 'object' && (!cleared || (Number(e.savedAt) || 0) > cleared) ? e : undefined);
      const a = alive(loc.ai20k?.[examId]?.[m]);
      const b = alive(cld.ai20k?.[examId]?.[m]);
      if (a && !b) outExam[m] = a;
      else if (b && !a) outExam[m] = b;
      else if (a && b) {
        const aRank = (a.submitted ? 1000 : 0) + (Number(a.doneCount) || 0) * 2 + (Number(a.totalScore) || 0) * 0.01;
        const bRank = (b.submitted ? 1000 : 0) + (Number(b.doneCount) || 0) * 2 + (Number(b.totalScore) || 0) * 0.01;
        if (a.code && a.code === b.code) outExam[m] = (Number(a.savedAt) || 0) >= (Number(b.savedAt) || 0) ? a : b;
        else outExam[m] = aRank >= bRank ? a : b;
      }
    }
    if (Object.keys(outExam).length) merged.ai20k[examId] = outExam;
  }

  return merged;
}

export function computeStats(progress) {
  const entries = Object.entries(progress.examResults || {});
  let totalScore = 0;
  let totalTimeSec = 0;
  const touched = new Set();
  const perModule = {};

  for (const [key, res] of entries) {
    if (!res || typeof res !== 'object') continue;
    const [m] = key.split('/');
    if (!m) continue;
    const score = Math.max(0, Math.min(100, Math.round(Number(res.bestScore) || 0)));
    const timeSec = Math.max(0, Math.round(Number(res.bestTimeSec) || 0));
    touched.add(m);
    totalScore += score;
    totalTimeSec += timeSec;
    const cur = perModule[m] || { score: 0, timeSec: 0 };
    perModule[m] = { score: cur.score + score, timeSec: cur.timeSec + timeSec };
  }

  const lessonsDone = Object.values(progress.passedLessons || {}).filter((v) => v?.passed).length;

  return {
    totalScore,
    roundsDone: entries.length,
    modulesTouched: touched.size,
    totalTimeSec,
    lessonsDone,
    perModule,
  };
}

export function stableJson(v) {
  if (!v || typeof v !== 'object') return JSON.stringify(v);
  if (Array.isArray(v)) return `[${v.map(stableJson).join(',')}]`;
  return `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${stableJson(v[k])}`).join(',')}}`;
}
