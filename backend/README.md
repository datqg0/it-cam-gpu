# Backend IT cầm GPU (Vercel Functions + Neon Postgres)

API backend chạy trên **Vercel Functions (Node.js runtime)**, tách riêng khỏi frontend tĩnh trên **GitHub Pages** (`https://datqg0.github.io/it-cam-gpu/`).

## Endpoints
- `GET /api/health` (và `/`): kiểm tra trạng thái service, provider AI và kết nối DB (`db: true|false`, không lộ secret).
- `POST | DELETE /api/auth`: đổi Google access token (1 lần lúc login) thành **session token ngẫu nhiên 90 ngày (sliding, lưu SHA-256 trong bảng `sessions`)**, và thu hồi khi đăng xuất.
- `POST /api/grade`: chấm bài Tự luận / Code viết tay theo rubric JSON, ưu tiên **Gemini (`gemini-3.5-flash-lite` → `gemini-3.6-flash` → `gemini-3.8-flash`)**, fallback **Groq (`openai/gpt-oss-120b` → `openai/gpt-oss-20b` → `llama-3.3-70b-versatile`)**.
- `GET | POST | DELETE /api/progress`: đọc, gộp đồng bộ (optimistic locking) và xoá tiến trình học trên **Neon Postgres** (dùng `Authorization: Bearer <session_token>` hoặc Google access token).
- `GET /api/leaderboard?mode=score|progress|module&modId=ai01`: bảng xếp hạng công khai từ bảng `user_stats` (chỉ trả tên/avatar/điểm/thời gian, KHÔNG trả `email`/`sub`).

## Bảng dữ liệu Neon Postgres (tự tạo idempotent khi chạy)
- `users` (`sub`, `email`, `name`, `picture`, `avatar_color`, `created_at`, `updated_at`, `last_login_at`)
- `sessions` (`token_hash`, `user_sub`, `expires_at`, `created_at`, `last_used_at`)
- `user_progress` (`user_sub`, `data` JSONB, `version`, `updated_at`)
- `user_stats` (`user_sub`, `display_name`, `picture`, `avatar_color`, `total_score`, `rounds_done`, `modules_touched`, `total_time_sec`, `lessons_done`, `per_module` JSONB, `updated_at`)

## Biến môi trường cần gắn trên Vercel (không commit vào Git!)
Vào **Vercel Dashboard → Project `it-cam-gpu-api` → Settings → Environment Variables** (target: `Production`, `Preview`), thêm:
- `DATABASE_URL` (chuỗi **Pooled connection string** lấy từ Neon Console → Connect)
- `GEMINI_API_KEY` (lấy tại https://aistudio.google.com/apikey)
- `GROQ_API_KEY` (lấy tại https://console.groq.com/keys)

Tuỳ chọn:
- `ALLOWED_ORIGINS` (mặc định: `https://datqg0.github.io,http://127.0.0.1:4173,http://localhost:4173`)
- `GOOGLE_CLIENT_ID` (mặc định: Client ID công khai của IT cầm GPU)
- `GEMINI_MODEL` (mặc định: `gemini-3.5-flash-lite`)
- `GROQ_MODEL` (mặc định: `openai/gpt-oss-120b`)

Sau khi thêm biến môi trường, bấm **Redeploy** trong Vercel!
