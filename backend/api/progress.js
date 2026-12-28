// API lưu & đồng bộ tiến trình học lên Neon Postgres (xác thực Google Bearer token)
import { buildCorsHeaders, isOriginAllowed, jsonResponse, checkRateLimit } from '../lib/http.js';
import { ensureSchema, hasDatabaseConfig } from '../lib/db.js';
import { verifyRequestUser } from '../lib/auth.js';
import { sanitizeProgress, mergeProgress, computeStats, stableJson } from '../lib/progress.js';

const MAX_BODY_BYTES = 500_000;
const MAX_CONFLICT_RETRIES = 3;

export async function OPTIONS(request) {
  return new Response(null, { status: 204, headers: buildCorsHeaders(request) });
}

export async function GET(request) {
  if (!isOriginAllowed(request)) {
    return jsonResponse({ error: 'Origin không được phép.' }, 403, request);
  }
  if (!checkRateLimit(request, 60)) {
    return jsonResponse({ error: 'Gửi quá nhanh, thử lại sau 1 phút.' }, 429, request);
  }
  if (!hasDatabaseConfig()) {
    return jsonResponse({ error: 'Backend chưa gắn DATABASE_URL (Neon Postgres).', db: false }, 503, request);
  }

  try {
    const sql = await ensureSchema();
    let user;
    try {
      user = await verifyRequestUser(request, sql);
    } catch (err) {
      return jsonResponse({ error: err.message, code: err.code || '' }, err.status || 401, request);
    }
    const rows = await sql`
      SELECT data, version, updated_at
      FROM user_progress
      WHERE user_sub = ${user.sub}
      LIMIT 1
    `;
    const row = rows[0] || null;
    return jsonResponse({
      ok: true,
      db: true,
      exists: Boolean(row),
      progress: row ? sanitizeProgress(row.data) : null,
      version: row ? Number(row.version) : 0,
      updatedAt: row ? row.updated_at : null,
      user: { name: user.name, email: user.email, picture: user.picture },
    }, 200, request);
  } catch (err) {
    console.error(JSON.stringify({ event: 'progress_get_error', msg: String(err?.message || err).slice(0, 200) }));
    return jsonResponse({ error: 'Không đọc được dữ liệu từ Neon Postgres.' }, 500, request);
  }
}

export async function POST(request) {
  if (!isOriginAllowed(request)) {
    return jsonResponse({ error: 'Origin không được phép.' }, 403, request);
  }
  if (!checkRateLimit(request, 60)) {
    return jsonResponse({ error: 'Gửi quá nhanh, thử lại sau 1 phút.' }, 429, request);
  }
  if (!hasDatabaseConfig()) {
    return jsonResponse({ error: 'Backend chưa gắn DATABASE_URL (Neon Postgres).', db: false }, 503, request);
  }

  const contentLength = Number(request.headers.get('content-length') || 0);
  if (contentLength > MAX_BODY_BYTES) {
    return jsonResponse({ error: 'Dữ liệu tiến trình quá lớn.' }, 413, request);
  }

  let sql;
  let user;
  try {
    sql = await ensureSchema();
  } catch (err) {
    console.error(JSON.stringify({ event: 'db_schema_error', msg: String(err?.message || err).slice(0, 200) }));
    return jsonResponse({ error: 'Không kết nối được Neon Postgres.' }, 500, request);
  }
  try {
    user = await verifyRequestUser(request, sql);
  } catch (err) {
    return jsonResponse({ error: err.message, code: err.code || '' }, err.status || 401, request);
  }

  let bodyText;
  try {
    bodyText = await request.text();
  } catch {
    return jsonResponse({ error: 'Không đọc được nội dung yêu cầu.' }, 400, request);
  }
  if (bodyText.length > MAX_BODY_BYTES) {
    return jsonResponse({ error: 'Dữ liệu tiến trình quá lớn.' }, 413, request);
  }

  let body;
  try {
    body = JSON.parse(bodyText);
  } catch {
    return jsonResponse({ error: 'JSON không hợp lệ.' }, 400, request);
  }

  const clientProg = sanitizeProgress(body?.progress || body);

  try {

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

    let merged = null;
    let savedVersion = 0;
    let hadCloud = false;
    let updatedAt = new Date().toISOString();

    // Optimistic locking loop over HTTP (không mất dữ liệu khi 2 tab lưu cùng lúc)
    for (let attempt = 0; attempt < MAX_CONFLICT_RETRIES; attempt += 1) {
      const existingRows = await sql`
        SELECT data, version, updated_at
        FROM user_progress
        WHERE user_sub = ${user.sub}
        LIMIT 1
      `;
      const existing = existingRows[0] || null;
      hadCloud = Boolean(existing);

      if (!existing) {
        merged = mergeProgress(clientProg, null);
        const inserted = await sql`
          INSERT INTO user_progress (user_sub, data, version, updated_at)
          VALUES (${user.sub}, ${JSON.stringify(merged)}::jsonb, 1, NOW())
          ON CONFLICT (user_sub) DO NOTHING
          RETURNING version, updated_at
        `;
        if (inserted[0]) {
          savedVersion = Number(inserted[0].version);
          updatedAt = inserted[0].updated_at;
          break;
        }
        continue;
      }

      const curProg = sanitizeProgress(existing.data);
      const curVersion = Number(existing.version) || 1;
      merged = mergeProgress(clientProg, curProg);

      const updated = await sql`
        UPDATE user_progress
        SET data = ${JSON.stringify(merged)}::jsonb,
            version = ${curVersion + 1},
            updated_at = NOW()
        WHERE user_sub = ${user.sub} AND version = ${curVersion}
        RETURNING version, updated_at
      `;
      if (updated[0]) {
        savedVersion = Number(updated[0].version);
        updatedAt = updated[0].updated_at;
        break;
      }
    }

    if (!savedVersion || !merged) {
      throw new Error('Xung đột ghi đồng thời, vui lòng thử lại.');
    }

    const stats = computeStats(merged);
    await sql`
      INSERT INTO user_stats (
        user_sub, display_name, picture, avatar_color,
        total_score, rounds_done, modules_touched, total_time_sec, lessons_done,
        per_module, updated_at
      )
      VALUES (
        ${user.sub}, ${user.name}, ${user.picture}, ${user.avatarColor},
        ${stats.totalScore}, ${stats.roundsDone}, ${stats.modulesTouched}, ${stats.totalTimeSec}, ${stats.lessonsDone},
        ${JSON.stringify(stats.perModule)}::jsonb, NOW()
      )
      ON CONFLICT (user_sub) DO UPDATE SET
        display_name = EXCLUDED.display_name,
        picture = EXCLUDED.picture,
        avatar_color = EXCLUDED.avatar_color,
        total_score = EXCLUDED.total_score,
        rounds_done = EXCLUDED.rounds_done,
        modules_touched = EXCLUDED.modules_touched,
        total_time_sec = EXCLUDED.total_time_sec,
        lessons_done = EXCLUDED.lessons_done,
        per_module = EXCLUDED.per_module,
        updated_at = NOW()
    `;

    const changed = stableJson(clientProg) !== stableJson(merged);
    console.log(JSON.stringify({ event: 'progress_synced', version: savedVersion, hadCloud, changed }));
    return jsonResponse({
      ok: true,
      db: true,
      hadCloud,
      changed,
      version: savedVersion,
      updatedAt,
      progress: merged,
      stats,
    }, 200, request);
  } catch (err) {
    console.error(JSON.stringify({ event: 'progress_sync_error', msg: String(err?.message || err).slice(0, 200) }));
    return jsonResponse({ error: 'Không đồng bộ được với Neon Postgres.' }, 500, request);
  }
}

export async function DELETE(request) {
  if (!isOriginAllowed(request)) {
    return jsonResponse({ error: 'Origin không được phép.' }, 403, request);
  }
  if (!checkRateLimit(request, 20)) {
    return jsonResponse({ error: 'Gửi quá nhanh, thử lại sau 1 phút.' }, 429, request);
  }
  if (!hasDatabaseConfig()) {
    return jsonResponse({ error: 'Backend chưa gắn DATABASE_URL (Neon Postgres).', db: false }, 503, request);
  }

  try {
    const sql = await ensureSchema();
    let user;
    try {
      user = await verifyRequestUser(request, sql);
    } catch (err) {
      return jsonResponse({ error: err.message, code: err.code || '' }, err.status || 401, request);
    }
    await sql`DELETE FROM users WHERE sub = ${user.sub}`;
    console.log(JSON.stringify({ event: 'progress_deleted' }));
    return jsonResponse({ ok: true, deleted: true }, 200, request);
  } catch (err) {
    console.error(JSON.stringify({ event: 'progress_delete_error', msg: String(err?.message || err).slice(0, 200) }));
    return jsonResponse({ error: 'Không xoá được dữ liệu cloud.' }, 500, request);
  }
}
