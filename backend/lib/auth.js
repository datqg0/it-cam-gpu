// Xác thực Google OAuth (1 lần lúc đăng nhập) & quản lý session dài hạn 90 ngày (sliding) trong Neon Postgres
import { createHash, randomBytes } from 'node:crypto';

const DEFAULT_GOOGLE_CLIENT_ID = '637857727906-5g6c53q3h0fbcs1u38hqp92c2tb5rm2l.apps.googleusercontent.com';
const SESSION_DAYS = 90;
const SLIDE_AFTER_MS = 24 * 60 * 60 * 1000; // gia hạn khi dùng lại sau >24 giờ
const SESSION_PREFIX = 'itg_';

function getExpectedClientId() {
  return String(process.env.GOOGLE_CLIENT_ID || DEFAULT_GOOGLE_CLIENT_ID).trim();
}

export function hashToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

function colorForName(name) {
  let sum = 0;
  for (let i = 0; i < name.length; i += 1) sum += name.charCodeAt(i);
  return sum % 6;
}

export function extractBearerToken(request) {
  const authHeader = String(request.headers.get('authorization') || '');
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : '';
}

export async function verifyGoogleAccessToken(token) {
  if (!token || token.length < 20 || token.length > 4096) {
    const err = new Error('Mã đăng nhập Google không hợp lệ.');
    err.status = 401;
    throw err;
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
  return {
    sub: String(profile.sub || info.sub).slice(0, 128),
    email,
    name,
    picture,
    avatarColor: colorForName(name),
  };
}

export async function createSession(sql, userSub) {
  const sessionToken = `${SESSION_PREFIX}${randomBytes(32).toString('base64url')}`;
  const tokenHash = hashToken(sessionToken);
  const expiresAtIso = new Date(Date.now() + SESSION_DAYS * 86400 * 1000).toISOString();

  // Dọn các phiên đã hết hạn của chính tài khoản này
  await sql`DELETE FROM sessions WHERE user_sub = ${userSub} AND expires_at <= NOW()`;

  const rows = await sql`
    INSERT INTO sessions (token_hash, user_sub, expires_at, created_at, last_used_at)
    VALUES (${tokenHash}, ${userSub}, ${expiresAtIso}::timestamptz, NOW(), NOW())
    RETURNING expires_at
  `;
  return {
    sessionToken,
    expiresAt: rows[0]?.expires_at || expiresAtIso,
  };
}

export async function revokeSession(sql, token) {
  if (!token || !token.startsWith(SESSION_PREFIX)) return false;
  const tokenHash = hashToken(token);
  await sql`DELETE FROM sessions WHERE token_hash = ${tokenHash}`;
  return true;
}

export async function verifyRequestUser(request, sql) {
  const token = extractBearerToken(request);
  if (!token) {
    const err = new Error('Chưa đăng nhập. Hãy bấm Đăng nhập bằng Google.');
    err.status = 401;
    throw err;
  }

  if (token.startsWith(SESSION_PREFIX)) {
    const tokenHash = hashToken(token);
    const rows = await sql`
      SELECT u.sub, u.email, u.name, u.picture, u.avatar_color, s.last_used_at, s.expires_at
      FROM sessions s
      JOIN users u ON u.sub = s.user_sub
      WHERE s.token_hash = ${tokenHash} AND s.expires_at > NOW()
      LIMIT 1
    `;
    const row = rows[0];
    if (!row) {
      const err = new Error('Phiên đăng nhập đã hết hạn hoặc đã đăng xuất.');
      err.status = 401;
      throw err;
    }

    // Sliding expiration: dùng lại sau >24h sẽ tự gia hạn thêm 90 ngày
    const lastUsed = new Date(row.last_used_at).getTime();
    if (!Number.isFinite(lastUsed) || Date.now() - lastUsed > SLIDE_AFTER_MS) {
      const nextExpIso = new Date(Date.now() + SESSION_DAYS * 86400 * 1000).toISOString();
      await sql`
        UPDATE sessions
        SET last_used_at = NOW(),
            expires_at = ${nextExpIso}::timestamptz
        WHERE token_hash = ${tokenHash}
      `.catch(() => {});
    }

    return {
      sub: row.sub,
      email: row.email || '',
      name: row.name,
      picture: row.picture || '',
      avatarColor: Number(row.avatar_color) || 0,
      authKind: 'session',
    };
  }

  // Tương thích ngược nếu client gửi trực tiếp Google access token
  const user = await verifyGoogleAccessToken(token);
  return { ...user, authKind: 'google' };
}
