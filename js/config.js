// Cấu hình Google Sign-In (đăng nhập OAuth) — dữ liệu tiến trình lưu trực tiếp trên Neon Postgres qua backend Vercel
// Hướng dẫn lấy Client ID (miễn phí, ~3 phút): xem file HUONG_DAN_GOOGLE_CLOUD.md
//
// Sau khi tạo OAuth 2.0 Client ID (loại Web application), dán vào chuỗi bên dưới rồi push lên GitHub:
// Ví dụ: '1234567890-abcdefg.apps.googleusercontent.com'
export const DEFAULT_GOOGLE_CLIENT_ID = '637857727906-5g6c53q3h0fbcs1u38hqp92c2tb5rm2l.apps.googleusercontent.com';

const OVERRIDE_KEY = 'it_cam_gpu_google_client_id';

export function getGoogleClientId() {
  if (DEFAULT_GOOGLE_CLIENT_ID && DEFAULT_GOOGLE_CLIENT_ID.trim()) {
    return DEFAULT_GOOGLE_CLIENT_ID.trim();
  }
  try {
    return (localStorage.getItem(OVERRIDE_KEY) || '').trim();
  } catch {
    return '';
  }
}

export function hasBuiltInClientId() {
  return Boolean(DEFAULT_GOOGLE_CLIENT_ID && DEFAULT_GOOGLE_CLIENT_ID.trim());
}

export function setClientIdOverride(id) {
  const clean = String(id || '').trim();
  try {
    if (clean) localStorage.setItem(OVERRIDE_KEY, clean);
    else localStorage.removeItem(OVERRIDE_KEY);
  } catch {
    // Bỏ qua nếu bộ nhớ bị khoá
  }
  return clean;
}

export function isValidClientId(id) {
  return /^[0-9]+-[a-zA-Z0-9_-]+\.apps\.googleusercontent\.com$/.test(String(id || '').trim());
}

// ===== Cấu hình Chấm bài bằng AI (AN TOÀN — không bao giờ dán API key thật vào file này!) =====
// Backend Vercel Functions (URL là công khai, API key Gemini/Groq & DATABASE_URL nằm trong Vercel Environment Variables):
export const DEFAULT_API_BASE = 'https://it-cam-gpu-api.vercel.app';
export const DEFAULT_AI_GRADER_ENDPOINT = `${DEFAULT_API_BASE}/api/grade`;

const GRADER_ENDPOINT_KEY = 'it_cam_gpu_ai_endpoint';
const BYOK_KEY = 'it_cam_gpu_ai_byok';

export function getApiBaseUrl() {
  const gradeUrl = getAiGraderEndpoint();
  if (gradeUrl) {
    try {
      return new URL(gradeUrl).origin;
    } catch { /* fallback */ }
  }
  return DEFAULT_API_BASE;
}

export function getAiGraderEndpoint() {
  if (DEFAULT_AI_GRADER_ENDPOINT && DEFAULT_AI_GRADER_ENDPOINT.trim()) {
    return DEFAULT_AI_GRADER_ENDPOINT.trim();
  }
  try {
    return (localStorage.getItem(GRADER_ENDPOINT_KEY) || '').trim();
  } catch {
    return '';
  }
}

export function hasBuiltInAiEndpoint() {
  return Boolean(DEFAULT_AI_GRADER_ENDPOINT && DEFAULT_AI_GRADER_ENDPOINT.trim());
}

export function setAiGraderEndpointOverride(url) {
  const clean = String(url || '').trim();
  try {
    if (clean) localStorage.setItem(GRADER_ENDPOINT_KEY, clean);
    else localStorage.removeItem(GRADER_ENDPOINT_KEY);
  } catch { /* noop */ }
  return clean;
}

export function getAiByokSettings() {
  try {
    const raw = JSON.parse(localStorage.getItem(BYOK_KEY) || '{}');
    return {
      provider: raw.provider === 'groq' ? 'groq' : 'gemini',
      geminiKey: String(raw.geminiKey || '').trim(),
      groqKey: String(raw.groqKey || '').trim(),
    };
  } catch {
    return { provider: 'gemini', geminiKey: '', groqKey: '' };
  }
}

export function saveAiByokSettings({ provider, geminiKey, groqKey }) {
  const clean = {
    provider: provider === 'groq' ? 'groq' : 'gemini',
    geminiKey: String(geminiKey || '').trim(),
    groqKey: String(groqKey || '').trim(),
  };
  try {
    localStorage.setItem(BYOK_KEY, JSON.stringify(clean));
  } catch { /* noop */ }
  return clean;
}

export function clearAiByokSettings() {
  try {
    localStorage.removeItem(BYOK_KEY);
  } catch { /* noop */ }
}
