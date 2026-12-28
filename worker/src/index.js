// Cloudflare Worker Proxy an toàn cho tính năng "Chấm bằng AI" của IT cầm GPU.
// API key KHÔNG nằm trong repo hay frontend — lưu dạng secret mã hoá bằng:
//   npx wrangler secret put GEMINI_API_KEY
//   npx wrangler secret put GROQ_API_KEY

const MAX_BODY_BYTES = 18_000;

function getAllowedOrigins(env) {
  return String(env.ALLOWED_ORIGINS || 'https://datqg0.github.io')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function corsHeaders(origin, allowed) {
  const allowOrigin = allowed.includes(origin) ? origin : allowed[0];
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Vary': 'Origin',
  };
}

function jsonResp(body, status, headers) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=UTF-8', ...headers },
  });
}

function extractJsonObject(text) {
  const raw = String(text || '').trim();
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : raw;
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end <= start) throw new Error('Invalid JSON from model');
  return JSON.parse(candidate.slice(start, end + 1));
}

function buildPrompt(payload) {
  const rubricLines = payload.rubric.map((r, i) => `${i}. "${r.label}" (${r.points} điểm)`).join('\n');
  return [
    'Bạn là giảng viên AI nâng cao người Việt chấm bài ngắn gọn, công tâm, chính xác.',
    `Loại câu hỏi: ${payload.type === 'code' ? 'Code viết tay (Python/SQL)' : 'Tự luận kỹ thuật'}.`,
    `Đề bài:\n${payload.prompt}`,
    '',
    `Rubric (${payload.rubric.length} tiêu chí, giữ đúng thứ tự index 0..${payload.rubric.length - 1}):`,
    rubricLines,
    payload.sampleAnswer ? `\nBài mẫu tham khảo:\n${payload.sampleAnswer}` : '',
    '',
    `Bài làm của học viên:\n"""\n${payload.answer}\n"""`,
    '',
    'Trả về DUY NHẤT JSON hợp lệ (không bọc markdown):',
    '{"rubricChecks":[true/false,...],"summary":"Nhận xét 1-2 câu tiếng Việt","missing":["Ý còn thiếu"],"suggestion":"1 gợi ý cụ thể"}',
  ].join('\n');
}

async function callGemini(env, promptText) {
  const model = env.GEMINI_MODEL || 'gemini-2.5-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: promptText }] }],
      generationConfig: { temperature: 0.1, responseMimeType: 'application/json' },
    }),
  });
  if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
  const data = await res.json();
  const txt = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  return { ...extractJsonObject(txt), provider: 'gemini', model };
}

async function callGroq(env, promptText) {
  const model = env.GROQ_MODEL || 'llama-3.3-70b-versatile';
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${env.GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.1,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: 'Trả về đúng JSON hợp lệ theo schema được yêu cầu, viết tiếng Việt ngắn gọn.' },
        { role: 'user', content: promptText },
      ],
    }),
  });
  if (!res.ok) throw new Error(`Groq HTTP ${res.status}`);
  const data = await res.json();
  const txt = data?.choices?.[0]?.message?.content || '';
  return { ...extractJsonObject(txt), provider: 'groq', model };
}

export default {
  async fetch(request, env) {
    const allowed = getAllowedOrigins(env);
    const origin = request.headers.get('Origin') || '';
    const cors = corsHeaders(origin, allowed);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors });
    }
    if (request.method !== 'POST') {
      return jsonResp({ error: 'Chỉ hỗ trợ POST.' }, 405, cors);
    }
    if (origin && !allowed.includes(origin)) {
      return jsonResp({ error: 'Origin không được phép.' }, 403, cors);
    }

    const contentLength = Number(request.headers.get('Content-Length') || 0);
    if (contentLength > MAX_BODY_BYTES) {
      return jsonResp({ error: 'Dữ liệu gửi lên quá lớn.' }, 413, cors);
    }

    let bodyText;
    try {
      bodyText = await request.text();
    } catch {
      return jsonResp({ error: 'Không đọc được nội dung yêu cầu.' }, 400, cors);
    }
    if (bodyText.length > MAX_BODY_BYTES) {
      return jsonResp({ error: 'Dữ liệu gửi lên quá lớn.' }, 413, cors);
    }

    let payload;
    try {
      payload = JSON.parse(bodyText);
    } catch {
      return jsonResp({ error: 'JSON không hợp lệ.' }, 400, cors);
    }

    if (!payload?.prompt || !payload?.answer || !Array.isArray(payload?.rubric) || !payload.rubric.length) {
      return jsonResp({ error: 'Thiếu đề bài, bài làm hoặc rubric.' }, 400, cors);
    }
    if (String(payload.answer).trim().length < 12) {
      return jsonResp({ error: 'Câu trả lời quá ngắn.' }, 400, cors);
    }

    const safePayload = {
      type: payload.type === 'code' ? 'code' : 'essay',
      prompt: String(payload.prompt).slice(0, 4000),
      sampleAnswer: String(payload.sampleAnswer || '').slice(0, 3000),
      answer: String(payload.answer).slice(0, 5000),
      rubric: payload.rubric.slice(0, 10).map((r) => ({
        label: String(r?.label || '').slice(0, 260),
        points: Number(r?.points) || 0,
      })),
    };

    const promptText = buildPrompt(safePayload);
    const start = Date.now();
    const errors = [];

    if (env.GEMINI_API_KEY) {
      try {
        const result = await callGemini(env, promptText);
        console.log(JSON.stringify({ event: 'graded', provider: 'gemini', ms: Date.now() - start }));
        return jsonResp(result, 200, cors);
      } catch (err) {
        errors.push(err.message);
      }
    }

    if (env.GROQ_API_KEY) {
      try {
        const result = await callGroq(env, promptText);
        console.log(JSON.stringify({ event: 'graded', provider: 'groq', ms: Date.now() - start }));
        return jsonResp(result, 200, cors);
      } catch (err) {
        errors.push(err.message);
      }
    }

    if (!env.GEMINI_API_KEY && !env.GROQ_API_KEY) {
      return jsonResp({ error: 'Worker chưa được gắn secret GEMINI_API_KEY hoặc GROQ_API_KEY.' }, 503, cors);
    }

    console.error(JSON.stringify({ event: 'grade_failed', errors, ms: Date.now() - start }));
    return jsonResp({ error: `Cả hai nhà cung cấp AI đều lỗi: ${errors.join('; ')}` }, 502, cors);
  },
};
