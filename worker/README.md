# Worker chấm bài AI an toàn cho IT cầm GPU

Không bao giờ đặt `GEMINI_API_KEY` hay `GROQ_API_KEY` trực tiếp trên GitHub hoặc trong JavaScript frontend (vì GitHub Pages là công khai — ai mở F12 cũng lấy được key).

Worker này giữ API key dạng **encrypted Secret** trên Cloudflare Workers (gói miễn phí 100.000 request/ngày), chỉ cho phép domain `https://datqg0.github.io` gọi vào, và tự động fallback **Gemini → Groq**.

## Triển khai trong 3 bước (bạn tự nhập key vào máy của mình, không dán vào chat)

1. Lấy API key miễn phí:
   - Gemini: https://aistudio.google.com/apikey
   - Groq: https://console.groq.com/keys
2. Deploy Worker từ thư mục `worker/`:
   ```powershell
   cd worker
   npx wrangler login
   npx wrangler deploy
   npx wrangler secret put GEMINI_API_KEY
   npx wrangler secret put GROQ_API_KEY
   ```
3. Copy URL Worker vừa deploy (dạng `https://it-cam-gpu-grader.<subdomain>.workers.dev`) dán vào `DEFAULT_AI_GRADER_ENDPOINT` trong `js/config.js` rồi `git push`.

> Lưu ý: **Kiro** là công cụ AI IDE, không cung cấp REST API key công khai để nhúng vào web chấm bài. Với bài toán chấm JSON theo rubric nhanh và miễn phí, **Gemini** + **Groq** là cặp phù hợp nhất.
