import { buildCorsHeaders, isOriginAllowed, jsonResponse, checkRateLimit } from '../lib/http.js';

const MAX_BODY_BYTES = 18_000;

function extractJsonObject(text) {
  const raw = String(text || '').trim();
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : raw;
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end <= start) throw new Error('Mô hình trả về JSON không hợp lệ.');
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

async function callGemini(promptText) {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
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

async function callGroq(promptText) {
  const apiKey = process.env.GROQ_API_KEY;
  const model = process.env.GROQ_MODEL || 'llama-3.3-70b-versatile';
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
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

export async function OPTIONS(request) {
  return new Response(null, { status: 204, headers: buildCorsHeaders(request) });
}

export async function POST(request) {
  if (!isOriginAllowed(request)) {
    return jsonResponse({ error: 'Origin không được phép.' }, 403, request);
  }
  if (!checkRateLimit(request)) {
    return jsonResponse({ error: 'Gửi quá nhanh, thử lại sau 1 phút.' }, 429, request);
  }

  const contentLength = Number(request.headers.get('content-length') || 0);
  if (contentLength > MAX_BODY_BYTES) {
    return jsonResponse({ error: 'Dữ liệu gửi lên quá lớn.' }, 413, request);
  }

  let bodyText;
  try {
    bodyText = await request.text();
  } catch {
    return jsonResponse({ error: 'Không đọc được nội dung yêu cầu.' }, 400, request);
  }
  if (bodyText.length > MAX_BODY_BYTES) {
    return jsonResponse({ error: 'Dữ liệu gửi lên quá lớn.' }, 413, request);
  }

  let payload;
  try {
    payload = JSON.parse(bodyText);
  } catch {
    return jsonResponse({ error: 'JSON không hợp lệ.' }, 400, request);
  }

  if (!payload?.prompt || !payload?.answer || !Array.isArray(payload?.rubric) || !payload.rubric.length) {
    return jsonResponse({ error: 'Thiếu đề bài, bài làm hoặc rubric.' }, 400, request);
  }
  if (String(payload.answer).trim().length < 12) {
    return jsonResponse({ error: 'Câu trả lời quá ngắn (tối thiểu 12 ký tự).' }, 400, request);
  }

  const hasGemini = Boolean(process.env.GEMINI_API_KEY);
  const hasGroq = Boolean(process.env.GROQ_API_KEY);
  if (!hasGemini && !hasGroq) {
    return jsonResponse({
      error: 'Backend Vercel chưa gắn env var GEMINI_API_KEY hoặc GROQ_API_KEY. Hãy thêm trong Vercel Project Settings → Environment Variables rồi Redeploy.',
    }, 503, request);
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

  if (hasGemini) {
    try {
      const result = await callGemini(promptText);
      console.log(JSON.stringify({ event: 'graded', provider: 'gemini', ms: Date.now() - start }));
      return jsonResponse(result, 200, request);
    } catch (err) {
      errors.push(err.message);
    }
  }

  if (hasGroq) {
    try {
      const result = await callGroq(promptText);
      console.log(JSON.stringify({ event: 'graded', provider: 'groq', ms: Date.now() - start }));
      return jsonResponse(result, 200, request);
    } catch (err) {
      errors.push(err.message);
    }
  }

  console.error(JSON.stringify({ event: 'grade_failed', errors, ms: Date.now() - start }));
  return jsonResponse({ error: `Chấm AI thất bại: ${errors.join('; ')}` }, 502, request);
}
