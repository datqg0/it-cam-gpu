# IT cầm GPU — Web tự học AI nâng cao & AI System Design

Ứng dụng web tĩnh (HTML + CSS + ES Modules, không cần bundler hay `node_modules`) gồm:
- 8 chặng, **21 học phần (`AI01`–`AI21`) + 1 đồ án (`DA01`)**
- Bao gồm **AI System Design (`AI15`–`AI16`)** kèm máy tính ước lượng GPU/QPS/chi phí trực tiếp, **Đạo đức, Pháp lý & Quản trị AI (`AI17`–`AI18`)** và **Đề luyện AI20K (`ĐGNL-01`–`06`, `CĐ-01`–`12`)**
- Luyện tập đổi số chấm ngay, vòng thi đếm ngược, đồng bộ tiến trình & bảng xếp hạng trên **Neon Postgres** (kèm `localStorage` làm offline cache), xuất đề cương `.md` / in PDF

- Frontend (GitHub Pages): https://datqg0.github.io/it-cam-gpu/
- Backend API (Vercel Functions): https://it-cam-gpu-api.vercel.app/api/health (mã nguồn trong `backend/`)

## Chạy cục bộ
```powershell
npm start
# Mở http://127.0.0.1:4173/
```
Hoặc dùng `python -m http.server 4173` / `npx serve .`.
