# Backend IT cầm GPU (Vercel Functions)

API backend chạy trên **Vercel Functions (Node.js runtime)**, tách riêng khỏi frontend tĩnh trên **GitHub Pages** (`https://datqg0.github.io/it-cam-gpu/`).

## Endpoints
- `GET /api/health` (và `/`): kiểm tra trạng thái service và nhà cung cấp AI đã gắn key (không lộ secret).
- `POST /api/grade`: chấm bài Tự luận / Code viết tay theo rubric JSON, tự fallback **Gemini (`gemini-2.5-flash`) → Groq (`llama-3.3-70b-versatile`)**.

## Biến môi trường cần gắn trên Vercel (không commit vào Git!)
Vào **Vercel Dashboard → Project `it-cam-gpu-api` → Settings → Environment Variables** (target: `Production`), thêm ít nhất 1 trong 2 key:
- `GEMINI_API_KEY` (lấy miễn phí tại https://aistudio.google.com/apikey)
- `GROQ_API_KEY` (lấy miễn phí tại https://console.groq.com/keys)

Tuỳ chọn:
- `ALLOWED_ORIGINS` (mặc định: `https://datqg0.github.io,http://127.0.0.1:4173,http://localhost:4173`)
- `GEMINI_MODEL` (mặc định: `gemini-2.5-flash`)
- `GROQ_MODEL` (mặc định: `llama-3.3-70b-versatile`)

Sau khi thêm key, bấm **Redeploy** (Deployments → dấu `...` → Redeploy) là web học trên GitHub Pages tự động chấm AI được cho tất cả mọi người!
