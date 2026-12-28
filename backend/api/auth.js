// API đổi Google access token lấy session dài hạn 90 ngày (lưu SHA-256 trong Neon Postgres)
import { buildCorsHeaders, isOriginAllowed, jsonResponse, checkRateLimit } from '../lib/http.js';
import { ensureSchema, hasDatabaseConfig } from '../lib/db.js';
import {
  extractBearerToken,
  verifyGoogleAccessToken,
  createSession,
  revokeSession,
} from '../lib/auth.js';

export async function OPTIONS(request) {
  return new Response(null, { status: 204, headers: buildCorsHeaders(request) });
}

export async function POST(request) {
  if (!isOriginAllowed(request)) {
    return jsonResponse({ error: 'Origin không được phép.' }, 403, request);
  }
  if (!checkRateLimit(request, 30)) {
    return jsonResponse({ error: 'Thao tác quá nhanh, thử lại sau 1 phút.' }, 429, request);
  }
  if (!hasDatabaseConfig()) {
    return jsonResponse({ error: 'Backend chưa gắn DATABASE_URL (Neon Postgres).' }, 503, request);
  }

  let googleToken = extractBearerToken(request);
  if (!googleToken) {
    try {
      const body = await request.json();
      googleToken = String(body?.accessToken || '').trim();
    } catch { /* ignore */ }
  }

  let user;
  try {
    user = await verifyGoogleAccessToken(googleToken);
  } catch (err) {
    return jsonResponse({ error: err.message }, err.status || 401, request);
  }

  try {
    const sql = await ensureSchema();
    await sql`
      INSERT INTO users (sub, email, name, picture, avatar_color, last_login_at, updated_at)
      VALUES (${user.sub}, ${user.email}, ${user.name}, ${user.picture}, ${user.avatarColor}, NOW(), NOW())
      ON CONFLICT (sub) DO UPDATE SET
        email = EXCLUDED.email,
        name = EXCLUDED.name,
        picture = EXCLUDED.picture,
        avatar_color = EXCLUDED.avatar_color,
        last_login_at = NOW(),
        updated_at = NOW()
    `;
    const session = await createSession(sql, user.sub);
    console.log(JSON.stringify({ event: 'session_created' }));
    return jsonResponse({
      ok: true,
      sessionToken: session.sessionToken,
      expiresAt: session.expiresAt,
      user: {
        sub: user.sub,
        name: user.name,
        email: user.email,
        picture: user.picture,
        avatarColor: user.avatarColor,
      },
    }, 200, request);
  } catch (err) {
    console.error(JSON.stringify({ event: 'session_create_error', msg: String(err?.message || err).slice(0, 200) }));
    return jsonResponse({ error: 'Không tạo được phiên đăng nhập trên Neon Postgres.' }, 500, request);
  }
}

export async function DELETE(request) {
  if (!isOriginAllowed(request)) {
    return jsonResponse({ error: 'Origin không được phép.' }, 403, request);
  }
  if (!hasDatabaseConfig()) {
    return jsonResponse({ ok: true, revoked: false }, 200, request);
  }
  const token = extractBearerToken(request);
  try {
    const sql = await ensureSchema();
    const revoked = await revokeSession(sql, token);
    return jsonResponse({ ok: true, revoked }, 200, request);
  } catch (err) {
    console.error(JSON.stringify({ event: 'session_revoke_error', msg: String(err?.message || err).slice(0, 200) }));
    return jsonResponse({ ok: false, error: 'Không thu hồi được phiên.' }, 500, request);
  }
}
