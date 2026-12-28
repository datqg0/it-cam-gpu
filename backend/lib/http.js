// Helper dùng chung cho Vercel Functions backend (CORS, JSON response, rate limit nhẹ)
const DEFAULT_ALLOWED = [
  'https://datqg0.github.io',
  'http://127.0.0.1:4173',
  'http://localhost:4173',
];

export function getAllowedOrigins() {
  const raw = process.env.ALLOWED_ORIGINS || '';
  const list = raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return list.length ? list : DEFAULT_ALLOWED;
}

export function buildCorsHeaders(request) {
  const allowed = getAllowedOrigins();
  const origin = request.headers.get('origin') || '';
  const allowOrigin = allowed.includes(origin) ? origin : allowed[0];
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

export function isOriginAllowed(request) {
  const origin = request.headers.get('origin') || '';
  if (!origin) return true; // cho phép curl/health check trực tiếp
  return getAllowedOrigins().includes(origin);
}

export function jsonResponse(body, status, request, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=UTF-8',
      'Cache-Control': 'no-store',
      ...buildCorsHeaders(request),
      ...extraHeaders,
    },
  });
}

// Rate limit theo IP trong bộ nhớ instance (giảm spam cơ bản trên gói Hobby)
const buckets = new Map();
const WINDOW_MS = 60_000;
const MAX_REQ_PER_WINDOW = 60;

export function checkRateLimit(request, maxPerMin = MAX_REQ_PER_WINDOW) {
  const ip = (request.headers.get('x-forwarded-for') || 'unknown').split(',')[0].trim();
  const now = Date.now();
  const cur = buckets.get(ip);
  if (!cur || now > cur.resetAt) {
    if (buckets.size > 5000) buckets.clear();
    buckets.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return true;
  }
  if (cur.count >= maxPerMin) return false;
  cur.count += 1;
  return true;
}
