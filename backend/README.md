# Backend IT cầm GPU (Vercel Functions + Neon Postgres)

API backend chạy trên **Vercel Functions (Node.js runtime)**, tách riêng khỏi frontend tĩnh trên **GitHub Pages** (`https://datqg0.github.io/it-cam-gpu/`).

## Endpoints
- `GET /api/health` (và `/`): kiểm tra trạng thái service, provider AI và kết nối DB (`db: true|false`, không lộ secret).
- `POST | DELETE /api/auth`: đổi Google access token (1 lần lúc login) thành cặp **Access Token (15 phút) + Refresh Token xoay vòng (180 ngày, lưu SHA-256 trong `auth_tokens`)**, và thu hồi khi đăng xuất.
- `POST /api/refresh`: xoay vòng refresh token (có phát hiện dùng lại token cũ → thu hồi toàn bộ để bảo vệ tài khoản) và cấp cặp token mới.
- `POST /api/grade`: chấm bài Tự luận / Code viết tay theo rubric JSON, ưu tiên **Gemini (`gemini-3.5-flash-lite` → `gemini-3.6-flash` → `gemini-3.8-flash`)**, fallback **Groq (`openai/gpt-oss-120b` → `openai/gpt-oss-20b` → `llama-3.3-70b-versatile`)**.
- `GET | POST | DELETE /api/progress`: đọc, gộp đồng bộ (optimistic locking) và xoá tiến trình học trên **Neon Postgres** (dùng `Authorization: Bearer <access_token>`).
- `GET /api/leaderboard?mode=score|progress|module&modId=ai01`: bảng xếp hạng công khai từ bảng `user_stats` (chỉ trả tên/avatar/điểm/thời gian, KHÔNG trả `email`/`sub`).

## Bảng dữ liệu Neon Postgres (tự tạo idempotent khi chạy)
- `users` (`sub`, `email`, `name`, `picture`, `avatar_color`, `created_at`, `updated_at`, `last_login_at`)
- `auth_tokens` (`id`, `user_sub`, `access_hash`, `access_expires_at`, `refresh_hash`, `refresh_expires_at`, `revoked_at`, `created_at`, `last_used_at`)
- `sessions` (bảng session `itg_...` cũ, giữ tương thích ngược)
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
