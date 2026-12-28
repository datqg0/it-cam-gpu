import { buildCorsHeaders, jsonResponse } from '../lib/http.js';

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
      grade: 'POST /api/grade',
    },
    providers: {
      gemini: Boolean(process.env.GEMINI_API_KEY),
      groq: Boolean(process.env.GROQ_API_KEY),
    },
    time: new Date().toISOString(),
  }, 200, request);
}
