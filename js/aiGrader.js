// Bộ chấm bài Tự luận / Code viết tay bằng AI (Gemini / Groq)
// Hỗ trợ 2 chế độ AN TOÀN (không bao giờ commit API key vào GitHub/JS công khai):
// 1. Proxy server (Cloudflare Worker — khuyến nghị khi chia sẻ cho mọi học viên)
// 2. BYOK (học viên tự dán API key Gemini/Groq của riêng họ, chỉ lưu trong localStorage máy họ)
import { getAiGraderEndpoint, getAiByokSettings } from './config.js';

const GEMINI_DEFAULT_MODEL = 'gemini-3.5-flash-lite';
const GROQ_DEFAULT_MODEL = 'openai/gpt-oss-120b';

export function getAiGraderMode() {
  const endpoint = getAiGraderEndpoint();
  const byok = getAiByokSettings();
  if (byok.provider === 'gemini' && byok.geminiKey) return { ready: true, mode: 'byok-gemini', label: 'Gemini API (Key cá nhân)' };
  if (byok.provider === 'groq' && byok.groqKey) return { ready: true, mode: 'byok-groq', label: 'Groq API (Key cá nhân)' };
  if (byok.geminiKey) return { ready: true, mode: 'byok-gemini', label: 'Gemini API (Key cá nhân)' };
  if (byok.groqKey) return { ready: true, mode: 'byok-groq', label: 'Groq API (Key cá nhân)' };
  if (endpoint) return { ready: true, mode: 'proxy', label: 'Vercel Backend API' };
  return { ready: false, mode: 'none', label: 'Chưa cấu hình AI chấm bài' };
}

function buildGradingPrompt(payload) {
  const rubricLines = payload.rubric.map((r, i) => `${i}. "${r.label}" (${r.points} điểm)`).join('\n');
  return [
    'Bạn là giảng viên AI nâng cao người Việt chấm bài ngắn gọn, công tâm, chính xác.',
    `Loại câu hỏi: ${payload.type === 'code' ? 'Code viết tay (Python/SQL)' : 'Tự luận kỹ thuật'}.`,
    `Đề bài:\n${payload.prompt}`,
    '',
    `Danh sách tiêu chí rubric (${payload.rubric.length} mục, giữ đúng thứ tự index 0..${payload.rubric.length - 1}):`,
    rubricLines,
    payload.sampleAnswer ? `\nBài mẫu tham khảo:\n${payload.sampleAnswer}` : '',
    '',
    `Bài làm của học viên:\n"""\n${payload.answer}\n"""`,
    '',
    'Hãy trả về DUY NHẤT một JSON hợp lệ theo schema sau (không bọc markdown):',
    '{"rubricChecks":[true/false,...],"summary":"Nhận xét ngắn gọn 1-2 câu tiếng Việt","missing":["Ý còn thiếu nếu có"],"suggestion":"1 gợi ý cụ thể để cải thiện"}',
    'Lưu ý: mảng rubricChecks phải có ĐÚNG độ dài bằng số tiêu chí rubric.',
  ].join('\n');
}

function extractJsonObject(text) {
  const raw = String(text || '').trim();
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : raw;
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end <= start) throw new Error('AI trả về sai định dạng JSON.');
  return JSON.parse(candidate.slice(start, end + 1));
}

function normalizeResult(rawObj, payload, meta) {
  const n = payload.rubric.length;
  const checks = Array.from({ length: n }, (_, i) => Boolean(rawObj?.rubricChecks?.[i]));
  const earned = payload.rubric.reduce((sum, r, i) => sum + (checks[i] ? r.points : 0), 0);
  const maxPoints = payload.rubric.reduce((sum, r) => sum + r.points, 0);
  return {
    provider: meta.provider,
    model: meta.model,
    rubricChecks: checks,
    earned: Math.round(earned * 100) / 100,
    maxPoints: Math.round(maxPoints * 100) / 100,
    summary: String(rawObj?.summary || 'Đã chấm xong theo rubric.').slice(0, 600),
    missing: Array.isArray(rawObj?.missing) ? rawObj.missing.slice(0, 5).map((x) => String(x).slice(0, 220)) : [],
    suggestion: String(rawObj?.suggestion || '').slice(0, 400),
    gradedAt: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
  };
}

async function callGeminiDirect(apiKey, promptText) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_DEFAULT_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: promptText }] }],
      generationConfig: { temperature: 0.1, responseMimeType: 'application/json' },
    }),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Gemini API lỗi (${res.status}): ${errText.slice(0, 140) || 'Kiểm tra API key hoặc hạn mức.'}`);
  }
  const data = await res.json();
  const out = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  return { json: extractJsonObject(out), provider: 'gemini', model: GEMINI_DEFAULT_MODEL };
}

async function callGroqDirect(apiKey, promptText) {
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: GROQ_DEFAULT_MODEL,
      temperature: 0.1,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: 'Trả về đúng JSON hợp lệ theo schema được yêu cầu, viết tiếng Việt ngắn gọn.' },
        { role: 'user', content: promptText },
      ],
    }),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Groq API lỗi (${res.status}): ${errText.slice(0, 140) || 'Kiểm tra API key hoặc hạn mức.'}`);
  }
  const data = await res.json();
  const out = data?.choices?.[0]?.message?.content || '';
  return { json: extractJsonObject(out), provider: 'groq', model: GROQ_DEFAULT_MODEL };
}

export async function gradeWithAi(question, userAnswer) {
  const answer = String(userAnswer || '').trim();
  if (answer.length < 12) {
    return { ok: false, error: 'Hãy viết câu trả lời ít nhất vài dòng (~12 ký tự) trước khi chấm bằng AI.' };
  }
  const payload = {
    questionId: question.id,
    type: question.type,
    prompt: question.prompt,
    rubric: question.rubric || [],
    sampleAnswer: question.sampleAnswer || '',
    answer: answer.slice(0, 5000),
  };

  const byok = getAiByokSettings();
  const hasByok = Boolean(byok.geminiKey || byok.groqKey);
  const endpoint = getAiGraderEndpoint();
  if (endpoint && !hasByok) {
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: data?.error || `Backend Vercel lỗi (${res.status}).` };
      }
      return { ok: true, result: normalizeResult(data, payload, { provider: data.provider || 'vercel', model: data.model || 'ai-api' }) };
    } catch (err) {
      return { ok: false, error: err.message || 'Không kết nối được backend chấm bài AI.' };
    }
  }

  const promptText = buildGradingPrompt(payload);
  const attempts = [];
  if (byok.provider === 'groq') {
    if (byok.groqKey) attempts.push(['groq', byok.groqKey]);
    if (byok.geminiKey) attempts.push(['gemini', byok.geminiKey]);
  } else {
    if (byok.geminiKey) attempts.push(['gemini', byok.geminiKey]);
    if (byok.groqKey) attempts.push(['groq', byok.groqKey]);
  }

  if (!attempts.length) {
    return { ok: false, error: 'Chưa cấu hình AI chấm bài. Mở mục "Dữ liệu cá nhân" (#/du-lieu) để gắn Worker URL hoặc dán Gemini/Groq API key cá nhân.' };
  }

  let lastErr = '';
  for (const [provider, key] of attempts) {
    try {
      const res = provider === 'gemini'
        ? await callGeminiDirect(key, promptText)
        : await callGroqDirect(key, promptText);
      return { ok: true, result: normalizeResult(res.json, payload, res) };
    } catch (err) {
      lastErr = err.message || String(err);
    }
  }
  return { ok: false, error: lastErr || 'Chấm AI thất bại.' };
}
