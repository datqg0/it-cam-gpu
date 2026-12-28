// Xác thực Google OAuth (1 lần khi login) + Access Token (15 phút) & Rotating Refresh Token (180 ngày) trong Neon Postgres
import { createHash, randomBytes } from 'node:crypto';

const DEFAULT_GOOGLE_CLIENT_ID = '637857727906-5g6c53q3h0fbcs1u38hqp92c2tb5rm2l.apps.googleusercontent.com';
const ACCESS_TTL_MS = 15 * 60 * 1000; // 15 phút
const REFRESH_TTL_MS = 180 * 24 * 60 * 60 * 1000; // 180 ngày (xoay vòng tự gia hạn)
const ACCESS_PREFIX = 'ita_';
const REFRESH_PREFIX = 'itr_';
const LEGACY_SESSION_PREFIX = 'itg_';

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

export async function createTokenPair(sql, userSub) {
  const id = randomBytes(16).toString('base64url');
  const accessToken = `${ACCESS_PREFIX}${randomBytes(32).toString('base64url')}`;
  const refreshToken = `${REFRESH_PREFIX}${randomBytes(32).toString('base64url')}`;
  const now = Date.now();
  const accessExpiresAt = new Date(now + ACCESS_TTL_MS).toISOString();
  const refreshExpiresAt = new Date(now + REFRESH_TTL_MS).toISOString();

  // Dọn các token hết hạn hoặc đã thu hồi quá 1 ngày của chính user này
  await sql`
    DELETE FROM auth_tokens
    WHERE user_sub = ${userSub}
      AND (refresh_expires_at <= NOW() OR (revoked_at IS NOT NULL AND revoked_at < NOW() - INTERVAL '1 day'))
  `;

  await sql`
    INSERT INTO auth_tokens (
      id, user_sub, access_hash, access_expires_at, refresh_hash, refresh_expires_at, created_at, last_used_at
    )
    VALUES (
      ${id}, ${userSub}, ${hashToken(accessToken)}, ${accessExpiresAt}::timestamptz,
      ${hashToken(refreshToken)}, ${refreshExpiresAt}::timestamptz, NOW(), NOW()
    )
  `;

  return {
    accessToken,
    accessExpiresAt,
    refreshToken,
    refreshExpiresAt,
  };
}

export async function rotateRefreshToken(sql, rawRefreshToken) {
  if (!rawRefreshToken || !rawRefreshToken.startsWith(REFRESH_PREFIX)) {
    const err = new Error('Refresh token không hợp lệ.');
    err.status = 401;
    err.code = 'REFRESH_INVALID';
    throw err;
  }

  const refreshHash = hashToken(rawRefreshToken);
  const rows = await sql`
    SELECT t.id, t.user_sub, t.refresh_expires_at, t.revoked_at,
           u.email, u.name, u.picture, u.avatar_color
    FROM auth_tokens t
    JOIN users u ON u.sub = t.user_sub
    WHERE t.refresh_hash = ${refreshHash}
    LIMIT 1
  `;
  const row = rows[0];
  if (!row) {
    const err = new Error('Refresh token không tồn tại hoặc đã bị xoá.');
    err.status = 401;
    err.code = 'REFRESH_INVALID';
    throw err;
  }

  // Phát hiện dùng lại refresh token đã xoay vòng/thu hồi -> thu hồi toàn bộ token của user để an toàn
  if (row.revoked_at) {
    await sql`UPDATE auth_tokens SET revoked_at = NOW() WHERE user_sub = ${row.user_sub} AND revoked_at IS NULL`;
    console.warn(JSON.stringify({ event: 'refresh_reuse_detected' }));
    const err = new Error('Phiên đăng nhập đã được làm mới hoặc thu hồi ở nơi khác. Hãy đăng nhập lại.');
    err.status = 401;
    err.code = 'REFRESH_REUSED';
    throw err;
  }

  if (new Date(row.refresh_expires_at).getTime() <= Date.now()) {
    await sql`UPDATE auth_tokens SET revoked_at = NOW() WHERE id = ${row.id}`;
    const err = new Error('Refresh token đã hết hạn. Hãy đăng nhập Google lại.');
    err.status = 401;
    err.code = 'REFRESH_EXPIRED';
    throw err;
  }

  // Thu hồi nguyên tử token cũ trước khi phát cặp token mới (chống race condition)
  const revokedRows = await sql`
    UPDATE auth_tokens
    SET revoked_at = NOW(), last_used_at = NOW()
    WHERE id = ${row.id} AND revoked_at IS NULL
    RETURNING id
  `;
  if (!revokedRows[0]) {
    const err = new Error('Refresh token đang được xoay vòng ở tab khác.');
    err.status = 409;
    err.code = 'REFRESH_CONFLICT';
    throw err;
  }

  const pair = await createTokenPair(sql, row.user_sub);
  return {
    ...pair,
    user: {
      sub: row.user_sub,
      email: row.email || '',
      name: row.name,
      picture: row.picture || '',
      avatarColor: Number(row.avatar_color) || 0,
    },
  };
}

export async function revokeAnyToken(sql, token) {
  if (!token) return false;
  const tokenHash = hashToken(token);
  if (token.startsWith(REFRESH_PREFIX)) {
    const res = await sql`
      UPDATE auth_tokens SET revoked_at = NOW()
      WHERE refresh_hash = ${tokenHash} AND revoked_at IS NULL
      RETURNING id
    `;
    return Boolean(res[0]);
  }
  if (token.startsWith(ACCESS_PREFIX)) {
    const res = await sql`
      UPDATE auth_tokens SET revoked_at = NOW()
      WHERE access_hash = ${tokenHash} AND revoked_at IS NULL
      RETURNING id
    `;
    return Boolean(res[0]);
  }
  if (token.startsWith(LEGACY_SESSION_PREFIX)) {
    await sql`DELETE FROM sessions WHERE token_hash = ${tokenHash}`;
    return true;
  }
  return false;
}

export async function verifyRequestUser(request, sql) {
  const token = extractBearerToken(request);
  if (!token) {
    const err = new Error('Chưa đăng nhập. Hãy bấm Đăng nhập bằng Google.');
    err.status = 401;
    err.code = 'NO_TOKEN';
    throw err;
  }

  // 1) Access token ngắn hạn (ita_...)
  if (token.startsWith(ACCESS_PREFIX)) {
    const tokenHash = hashToken(token);
    const rows = await sql`
      SELECT u.sub, u.email, u.name, u.picture, u.avatar_color, t.access_expires_at, t.revoked_at
      FROM auth_tokens t
      JOIN users u ON u.sub = t.user_sub
      WHERE t.access_hash = ${tokenHash}
      LIMIT 1
    `;
    const row = rows[0];
    if (!row || row.revoked_at) {
      const err = new Error('Access token không hợp lệ hoặc đã đăng xuất.');
      err.status = 401;
      err.code = 'ACCESS_INVALID';
      throw err;
    }
    if (new Date(row.access_expires_at).getTime() <= Date.now()) {
      const err = new Error('Access token đã hết hạn.');
      err.status = 401;
      err.code = 'ACCESS_EXPIRED';
      throw err;
    }
    return {
      sub: row.sub,
      email: row.email || '',
      name: row.name,
      picture: row.picture || '',
      avatarColor: Number(row.avatar_color) || 0,
      authKind: 'access',
    };
  }

  // 2) Tương thích ngược với session itg_... cũ (90 ngày)
  if (token.startsWith(LEGACY_SESSION_PREFIX)) {
    const tokenHash = hashToken(token);
    const rows = await sql`
      SELECT u.sub, u.email, u.name, u.picture, u.avatar_color
      FROM sessions s
      JOIN users u ON u.sub = s.user_sub
      WHERE s.token_hash = ${tokenHash} AND s.expires_at > NOW()
      LIMIT 1
    `;
    const row = rows[0];
    if (!row) {
      const err = new Error('Phiên đăng nhập đã hết hạn hoặc đã đăng xuất.');
      err.status = 401;
      err.code = 'SESSION_EXPIRED';
      throw err;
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

  // 3) Tương thích ngược với Google access token trực tiếp
  const user = await verifyGoogleAccessToken(token);
  return { ...user, authKind: 'google' };
}
