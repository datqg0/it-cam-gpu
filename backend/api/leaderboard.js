// API bảng xếp hạng công khai từ Neon Postgres (chỉ trả dữ liệu hiển thị, KHÔNG trả email/sub)
import { buildCorsHeaders, isOriginAllowed, jsonResponse, checkRateLimit } from '../lib/http.js';
import { ensureSchema, hasDatabaseConfig } from '../lib/db.js';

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
    return jsonResponse({ ok: false, db: false, rows: [], error: 'Chưa gắn DATABASE_URL (Neon Postgres).' }, 503, request);
  }

  const url = new URL(request.url);
  const rawMode = url.searchParams.get('mode') || 'score';
  const mode = ['score', 'progress', 'module'].includes(rawMode) ? rawMode : 'score';
  const modId = String(url.searchParams.get('modId') || 'ai01').replace(/[^a-z0-9_-]/gi, '').slice(0, 16) || 'ai01';

  try {
    const sql = await ensureSchema();
    let rows;
    if (mode === 'progress') {
      rows = await sql`
        SELECT display_name, picture, avatar_color, total_score, rounds_done, modules_touched, total_time_sec, lessons_done, per_module, updated_at
        FROM user_stats
        WHERE lessons_done > 0 OR rounds_done > 0
        ORDER BY lessons_done DESC, total_score DESC, total_time_sec ASC
        LIMIT 50
      `;
    } else if (mode === 'module') {
      rows = await sql`
        SELECT display_name, picture, avatar_color, total_score, rounds_done, modules_touched, total_time_sec, lessons_done, per_module, updated_at
        FROM user_stats
        WHERE per_module ? ${modId}
        ORDER BY ((per_module -> ${modId} ->> 'score')::int) DESC,
                 COALESCE((per_module -> ${modId} ->> 'timeSec')::int, 99999) ASC
        LIMIT 50
      `;
    } else {
      rows = await sql`
        SELECT display_name, picture, avatar_color, total_score, rounds_done, modules_touched, total_time_sec, lessons_done, per_module, updated_at
        FROM user_stats
        WHERE rounds_done > 0 OR lessons_done > 0
        ORDER BY total_score DESC, total_time_sec ASC
        LIMIT 50
      `;
    }

    const mapped = rows.map((r) => ({
      name: r.display_name,
      picture: r.picture || '',
      avatarColor: Number(r.avatar_color) || 0,
      totalScore: Number(r.total_score) || 0,
      roundsDone: Number(r.rounds_done) || 0,
      modulesTouched: Number(r.modules_touched) || 0,
      totalTimeSec: Number(r.total_time_sec) || 0,
      lessonsDone: Number(r.lessons_done) || 0,
      perModule: r.per_module || {},
      updatedAt: r.updated_at,
    }));

    return jsonResponse(
      { ok: true, db: true, mode, modId, rows: mapped },
      200,
      request,
      { 'Cache-Control': 'public, max-age=15, stale-while-revalidate=30' }
    );
  } catch (err) {
    console.error(JSON.stringify({ event: 'leaderboard_error', msg: String(err?.message || err).slice(0, 200) }));
    return jsonResponse({ ok: false, error: 'Không tải được bảng xếp hạng.' }, 500, request);
  }
}
