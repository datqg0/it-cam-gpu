import { buildCorsHeaders, isOriginAllowed, jsonResponse, checkRateLimit } from '../lib/http.js';

const MAX_BODY_BYTES = 18_000;
const PER_CALL_TIMEOUT_MS = 10_000;
const DISCOVER_TIMEOUT_MS = 5_000;
const TOTAL_BUDGET_MS = 28_000;

function redactSecrets(text) {
  return String(text || '')
    .replace(/AIza[0-9A-Za-z_-]+/g, '[redacted]')
    .replace(/gsk_[0-9A-Za-z_-]+/g, '[redacted]')
    .replace(/key=[^&\s"']+/gi, 'key=[redacted]')
    .slice(0, 200);
}

function getTimeoutSignal(deadline, capMs = PER_CALL_TIMEOUT_MS) {
  const remaining = deadline - Date.now();
  if (remaining <= 500) {
    const err = new Error('Hết thời gian chờ AI (timeout).');
    err.isBudgetExceeded = true;
    throw err;
  }
  return AbortSignal.timeout(Math.min(capMs, remaining));
}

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

async function callGeminiOnce(apiKey, model, promptText, deadline) {
  const t0 = Date.now();
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  let res;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: getTimeoutSignal(deadline),
      body: JSON.stringify({
        contents: [{ parts: [{ text: promptText }] }],
        generationConfig: {
          temperature: 0.1,
          maxOutputTokens: 2048,
          responseMimeType: 'application/json',
        },
      }),
    });
  } catch (fetchErr) {
    const ms = Date.now() - t0;
    const msg = redactSecrets(fetchErr?.name === 'TimeoutError' ? 'Timeout' : fetchErr?.message || fetchErr);
    console.warn(JSON.stringify({ event: 'ai_attempt_err', provider: 'gemini', model, ms, msg }));
    const err = new Error(`Gemini (${model}): ${msg}`);
    err.isBudgetExceeded = Boolean(fetchErr?.isBudgetExceeded);
    throw err;
  }
  const ms = Date.now() - t0;
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    const msg = redactSecrets(errText);
    console.warn(JSON.stringify({ event: 'ai_attempt', provider: 'gemini', model, status: res.status, ms, msg }));
    const err = new Error(`Gemini (${model}) HTTP ${res.status}: ${msg}`);
    err.status = res.status;
    throw err;
  }
  const data = await res.json();
  const txt = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  console.log(JSON.stringify({ event: 'ai_attempt', provider: 'gemini', model, status: res.status, ms }));
  return { ...extractJsonObject(txt), provider: 'gemini', model };
}

async function discoverGeminiModels(apiKey, deadline) {
  const t0 = Date.now();
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`, {
    signal: getTimeoutSignal(deadline, DISCOVER_TIMEOUT_MS),
  });
  if (!res.ok) {
    console.warn(JSON.stringify({ event: 'ai_discover', provider: 'gemini', status: res.status, ms: Date.now() - t0 }));
    return [];
  }
  const data = await res.json();
  const models = (data.models || [])
    .filter((m) => (m.supportedGenerationMethods || []).includes('generateContent'))
    .map((m) => String(m.name || '').replace(/^models\//, ''))
    .filter((name) => (
      name.includes('flash') &&
      !name.includes('image') &&
      !name.includes('audio') &&
      !name.includes('tts') &&
      !name.includes('live') &&
      !name.includes('embedding') &&
      !name.includes('exp')
    ));
  models.sort((a, b) => {
    const score = (n) => (/gemini-4/.test(n) ? 3 : /gemini-3\.8/.test(n) ? 2 : /gemini-3/.test(n) ? 1 : 0);
    return score(b) - score(a);
  });
  console.log(JSON.stringify({ event: 'ai_discover', provider: 'gemini', count: models.length, sample: models.slice(0, 5), ms: Date.now() - t0 }));
  return models;
}

async function callGemini(promptText, deadline) {
  const apiKey = String(process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) throw new Error('GEMINI_API_KEY trống.');
  const preferred = [
    String(process.env.GEMINI_MODEL || '').trim(),
    'gemini-3.5-flash-lite',
    'gemini-3.6-flash',
    'gemini-3.8-flash',
  ].filter(Boolean);
  const tried = new Set();
  let lastErr;
  let saw404 = false;
  for (const model of preferred) {
    if (tried.has(model)) continue;
    tried.add(model);
    try {
      return await callGeminiOnce(apiKey, model, promptText, deadline);
    } catch (err) {
      lastErr = err;
      if (err.isBudgetExceeded || err.status === 401 || err.status === 403) throw err;
      if (err.status === 404) saw404 = true;
    }
  }
  if (saw404 && deadline - Date.now() > 2500) {
    const dynamic = await discoverGeminiModels(apiKey, deadline).catch(() => []);
    for (const model of dynamic.slice(0, 2)) {
      if (tried.has(model)) continue;
      tried.add(model);
      try {
        return await callGeminiOnce(apiKey, model, promptText, deadline);
      } catch (err) {
        lastErr = err;
        if (err.isBudgetExceeded || err.status === 401 || err.status === 403) throw err;
      }
    }
  }
  throw lastErr || new Error('Không tìm thấy model Gemini khả dụng.');
}

async function callGroqOnce(apiKey, model, promptText, deadline) {
  const t0 = Date.now();
  let res;
  try {
    res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      signal: getTimeoutSignal(deadline),
      body: JSON.stringify({
        model,
        temperature: 0.1,
        max_completion_tokens: 2048,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: 'Trả về đúng JSON hợp lệ theo schema được yêu cầu, viết tiếng Việt ngắn gọn.' },
          { role: 'user', content: promptText },
        ],
      }),
    });
  } catch (fetchErr) {
    const ms = Date.now() - t0;
    const msg = redactSecrets(fetchErr?.name === 'TimeoutError' ? 'Timeout' : fetchErr?.message || fetchErr);
    console.warn(JSON.stringify({ event: 'ai_attempt_err', provider: 'groq', model, ms, msg }));
    const err = new Error(`Groq (${model}): ${msg}`);
    err.isBudgetExceeded = Boolean(fetchErr?.isBudgetExceeded);
    throw err;
  }
  const ms = Date.now() - t0;
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    const msg = redactSecrets(errText);
    console.warn(JSON.stringify({ event: 'ai_attempt', provider: 'groq', model, status: res.status, ms, msg }));
    const err = new Error(`Groq (${model}) HTTP ${res.status}: ${msg}`);
    err.status = res.status;
    throw err;
  }
  const data = await res.json();
  const txt = data?.choices?.[0]?.message?.content || '';
  console.log(JSON.stringify({ event: 'ai_attempt', provider: 'groq', model, status: res.status, ms }));
  return { ...extractJsonObject(txt), provider: 'groq', model };
}

async function discoverGroqModels(apiKey, deadline) {
  const t0 = Date.now();
  const res = await fetch('https://api.groq.com/openai/v1/models', {
    headers: { Authorization: `Bearer ${apiKey}` },
    signal: getTimeoutSignal(deadline, DISCOVER_TIMEOUT_MS),
  });
  if (!res.ok) {
    console.warn(JSON.stringify({ event: 'ai_discover', provider: 'groq', status: res.status, ms: Date.now() - t0 }));
    return [];
  }
  const data = await res.json();
  const models = (data.data || [])
    .map((m) => String(m.id || ''))
    .filter((id) => (
      id &&
      !id.includes('whisper') &&
      !id.includes('guard') &&
      !id.includes('safeguard') &&
      !id.includes('tts') &&
      !id.includes('orpheus') &&
      !id.includes('playai') &&
      !id.includes('embedding')
    ));
  models.sort((a, b) => {
    const score = (n) => (/gpt-oss-120b/.test(n) ? 4 : /gpt-oss-20b/.test(n) ? 3 : /qwen/.test(n) ? 2 : /llama/.test(n) ? 1 : 0);
    return score(b) - score(a);
  });
  console.log(JSON.stringify({ event: 'ai_discover', provider: 'groq', count: models.length, sample: models.slice(0, 5), ms: Date.now() - t0 }));
  return models;
}

async function callGroq(promptText, deadline) {
  const apiKey = String(process.env.GROQ_API_KEY || '').trim();
  if (!apiKey) throw new Error('GROQ_API_KEY trống.');
  const preferred = [
    String(process.env.GROQ_MODEL || '').trim(),
    'openai/gpt-oss-120b',
    'openai/gpt-oss-20b',
    'llama-3.3-70b-versatile',
  ].filter(Boolean);
  const tried = new Set();
  let lastErr;
  let saw404 = false;
  for (const model of preferred) {
    if (tried.has(model)) continue;
    tried.add(model);
    try {
      return await callGroqOnce(apiKey, model, promptText, deadline);
    } catch (err) {
      lastErr = err;
      if (err.isBudgetExceeded || err.status === 401 || err.status === 403) throw err;
      if (err.status === 404) saw404 = true;
    }
  }
  if (saw404 && deadline - Date.now() > 2500) {
    const dynamic = await discoverGroqModels(apiKey, deadline).catch(() => []);
    for (const model of dynamic.slice(0, 2)) {
      if (tried.has(model)) continue;
      tried.add(model);
      try {
        return await callGroqOnce(apiKey, model, promptText, deadline);
      } catch (err) {
        lastErr = err;
        if (err.isBudgetExceeded || err.status === 401 || err.status === 403) throw err;
      }
    }
  }
  throw lastErr || new Error('Không tìm thấy model Groq khả dụng.');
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

  const hasGemini = Boolean(String(process.env.GEMINI_API_KEY || '').trim());
  const hasGroq = Boolean(String(process.env.GROQ_API_KEY || '').trim());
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
  const totalDeadline = start + TOTAL_BUDGET_MS;
  const errors = [];

  if (hasGemini) {
    const geminiDeadline = hasGroq ? Math.min(totalDeadline, start + 14_000) : totalDeadline;
    try {
      const result = await callGemini(promptText, geminiDeadline);
      console.log(JSON.stringify({ event: 'graded', provider: 'gemini', model: result.model, ms: Date.now() - start }));
      return jsonResponse(result, 200, request);
    } catch (err) {
      errors.push(redactSecrets(err.message));
    }
  }

  if (hasGroq) {
    try {
      const result = await callGroq(promptText, totalDeadline);
      console.log(JSON.stringify({ event: 'graded', provider: 'groq', model: result.model, ms: Date.now() - start }));
      return jsonResponse(result, 200, request);
    } catch (err) {
      errors.push(redactSecrets(err.message));
    }
  }

  console.error(JSON.stringify({ event: 'grade_failed', errors, ms: Date.now() - start }));
  return jsonResponse({ error: `Chấm AI thất bại: ${errors.join('; ')}` }, 502, request);
}
