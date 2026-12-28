// Cấu hình Google Sign-In & đồng bộ tiến trình qua Google Drive appDataFolder (không cần CSDL)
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
