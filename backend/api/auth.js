// API đổi Google access token lấy cặp Access Token (15 phút) + Refresh Token xoay vòng (180 ngày) trong Neon Postgres
import { buildCorsHeaders, isOriginAllowed, jsonResponse, checkRateLimit } from '../lib/http.js';
import { ensureSchema, hasDatabaseConfig } from '../lib/db.js';
import {
  extractBearerToken,
  verifyGoogleAccessToken,
  createTokenPair,
  revokeAnyToken,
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
    const tokens = await createTokenPair(sql, user.sub);
    console.log(JSON.stringify({ event: 'tokens_issued' }));
    return jsonResponse({
      ok: true,
      accessToken: tokens.accessToken,
      accessExpiresAt: tokens.accessExpiresAt,
      refreshToken: tokens.refreshToken,
      refreshExpiresAt: tokens.refreshExpiresAt,
      user: {
        sub: user.sub,
        name: user.name,
        email: user.email,
        picture: user.picture,
        avatarColor: user.avatarColor,
      },
    }, 200, request);
  } catch (err) {
    console.error(JSON.stringify({ event: 'tokens_issue_error', msg: String(err?.message || err).slice(0, 200) }));
    return jsonResponse({ error: 'Không tạo được cặp token trên Neon Postgres.' }, 500, request);
  }
}

export async function DELETE(request) {
  if (!isOriginAllowed(request)) {
    return jsonResponse({ error: 'Origin không được phép.' }, 403, request);
  }
  if (!hasDatabaseConfig()) {
    return jsonResponse({ ok: true, revoked: false }, 200, request);
  }
  let token = extractBearerToken(request);
  let refreshToken = '';
  try {
    const text = await request.text();
    if (text) {
      const body = JSON.parse(text);
      refreshToken = String(body?.refreshToken || '').trim();
    }
  } catch { /* ignore */ }
  try {
    const sql = await ensureSchema();
    const r1 = token ? await revokeAnyToken(sql, token) : false;
    const r2 = refreshToken ? await revokeAnyToken(sql, refreshToken) : false;
    return jsonResponse({ ok: true, revoked: Boolean(r1 || r2) }, 200, request);
  } catch (err) {
    console.error(JSON.stringify({ event: 'tokens_revoke_error', msg: String(err?.message || err).slice(0, 200) }));
    return jsonResponse({ ok: false, error: 'Không thu hồi được phiên.' }, 500, request);
  }
}
