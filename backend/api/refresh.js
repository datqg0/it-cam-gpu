// API xoay vòng Refresh Token -> cấp cặp Access Token (15p) + Refresh Token mới (180 ngày)
import { buildCorsHeaders, isOriginAllowed, jsonResponse, checkRateLimit } from '../lib/http.js';
import { ensureSchema, hasDatabaseConfig } from '../lib/db.js';
import { extractBearerToken, rotateRefreshToken } from '../lib/auth.js';

export async function OPTIONS(request) {
  return new Response(null, { status: 204, headers: buildCorsHeaders(request) });
}

export async function POST(request) {
  if (!isOriginAllowed(request)) {
    return jsonResponse({ error: 'Origin không được phép.' }, 403, request);
  }
  if (!checkRateLimit(request, 60)) {
    return jsonResponse({ error: 'Làm mới phiên quá nhanh, thử lại sau 1 phút.' }, 429, request);
  }
  if (!hasDatabaseConfig()) {
    return jsonResponse({ error: 'Backend chưa gắn DATABASE_URL (Neon Postgres).' }, 503, request);
  }

  let refreshToken = extractBearerToken(request);
  if (!refreshToken) {
    try {
      const body = await request.json();
      refreshToken = String(body?.refreshToken || '').trim();
    } catch { /* ignore */ }
  }

  try {
    const sql = await ensureSchema();
    const rotated = await rotateRefreshToken(sql, refreshToken);
    console.log(JSON.stringify({ event: 'tokens_rotated' }));
    return jsonResponse({
      ok: true,
      accessToken: rotated.accessToken,
      accessExpiresAt: rotated.accessExpiresAt,
      refreshToken: rotated.refreshToken,
      refreshExpiresAt: rotated.refreshExpiresAt,
      user: rotated.user,
    }, 200, request);
  } catch (err) {
    return jsonResponse(
      { ok: false, error: err.message, code: err.code || 'REFRESH_FAILED' },
      err.status || 401,
      request
    );
  }
}
