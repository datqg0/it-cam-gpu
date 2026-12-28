// Xác thực Google OAuth access token ở phía backend (tránh user giả mạo sub/email)
import { createHash } from 'node:crypto';

const DEFAULT_GOOGLE_CLIENT_ID = '637857727906-5g6c53q3h0fbcs1u38hqp92c2tb5rm2l.apps.googleusercontent.com';
const TOKEN_CACHE_TTL_MS = 60_000;
const tokenCache = new Map();

function getExpectedClientId() {
  return String(process.env.GOOGLE_CLIENT_ID || DEFAULT_GOOGLE_CLIENT_ID).trim();
}

function hashToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

function colorForName(name) {
  let sum = 0;
  for (let i = 0; i < name.length; i += 1) sum += name.charCodeAt(i);
  return sum % 6;
}

export async function verifyGoogleBearer(request) {
  const authHeader = String(request.headers.get('authorization') || '');
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    const err = new Error('Thiếu mã đăng nhập Google (Authorization: Bearer).');
    err.status = 401;
    throw err;
  }
  const token = match[1].trim();
  if (token.length < 20 || token.length > 4096) {
    const err = new Error('Mã đăng nhập Google không hợp lệ.');
    err.status = 401;
    throw err;
  }

  const cacheKey = hashToken(token);
  const cached = tokenCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.user;
  }

  const expectedClientId = getExpectedClientId();
  const infoRes = await fetch(
    `https://oauth2.googleapis.com/tokeninfo?access_token=${encodeURIComponent(token)}`,
    { signal: AbortSignal.timeout(6000) }
  );
  if (!infoRes.ok) {
    const err = new Error('Phiên Google đã hết hạn hoặc không hợp lệ.');
    err.status = 401;
    throw err;
  }
  const info = await infoRes.json();
  const tokenClientId = info.aud || info.azp || '';
  if (!info.sub || (expectedClientId && tokenClientId !== expectedClientId)) {
    const err = new Error('Token Google không thuộc ứng dụng IT cầm GPU.');
    err.status = 403;
    throw err;
  }

  // Lấy profile tin cậy trực tiếp từ Google userinfo
  const profileRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(6000),
  });
  let profile = {};
  if (profileRes.ok) {
    profile = await profileRes.json().catch(() => ({}));
  }

  const email = String(profile.email || info.email || '').slice(0, 180);
  const name = String(profile.name || (email ? email.split('@')[0] : '') || 'Học viên').slice(0, 80);
  const picture = /^https:\/\//i.test(String(profile.picture || '')) ? String(profile.picture).slice(0, 400) : '';
  const user = {
    sub: String(profile.sub || info.sub).slice(0, 128),
    email,
    name,
    picture,
    avatarColor: colorForName(name),
  };

  if (tokenCache.size > 500) tokenCache.clear();
  tokenCache.set(cacheKey, { user, expiresAt: Date.now() + TOKEN_CACHE_TTL_MS });
  return user;
}
