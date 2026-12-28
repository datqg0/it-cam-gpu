import { buildCorsHeaders, jsonResponse } from '../lib/http.js';
import { hasDatabaseConfig } from '../lib/db.js';

export async function OPTIONS(request) {
  return new Response(null, { status: 204, headers: buildCorsHeaders(request) });
}

export async function GET(request) {
  return jsonResponse({
    ok: true,
    service: 'it-cam-gpu-api',
    frontend: 'https://datqg0.github.io/it-cam-gpu/',
    endpoints: {
      health: 'GET /api/health',
      auth: 'POST | DELETE /api/auth',
      refresh: 'POST /api/refresh',
      grade: 'POST /api/grade',
      progress: 'GET | POST | DELETE /api/progress',
      leaderboard: 'GET /api/leaderboard',
    },
    providers: {
      gemini: Boolean(String(process.env.GEMINI_API_KEY || '').trim()),
      groq: Boolean(String(process.env.GROQ_API_KEY || '').trim()),
    },
    db: hasDatabaseConfig(),
    time: new Date().toISOString(),
  }, 200, request);
}
