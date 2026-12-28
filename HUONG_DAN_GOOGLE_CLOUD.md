# Hướng dẫn cài đặt Đăng nhập Google (dữ liệu lưu trên Neon Postgres)

Web **IT cầm GPU** dùng **Google Identity Services** chỉ để xác thực đăng nhập (`openid email profile`). Tiến trình học & bảng xếp hạng được lưu trực tiếp trên **Neon Postgres** thông qua backend **Vercel Functions** (`it-cam-gpu-api`). Không cần bật Google Drive API hay xin quyền Drive nữa.

---

## Bước 1: Tạo Project trên Google Cloud Console (~1 phút)
1. Mở https://console.cloud.google.com/ và đăng nhập Gmail.
2. Bấm menu chọn project (góc trên trái) → **New Project**.
3. Đặt tên, ví dụ: `it-cam-gpu` → bấm **Create**, rồi chọn project vừa tạo.

## Bước 2: Cấu hình OAuth consent screen (~1 phút)
1. Vào **Google Auth Platform** (hoặc **APIs & Services → OAuth consent screen**).
2. Chọn **External** (cho phép mọi tài khoản Google) → điền:
   - App name: `IT cầm GPU`
   - User support email: email của bạn
   - Developer contact email: email của bạn
3. Ở mục **Data Access / Scopes**, chỉ cần 3 quyền cơ bản:
   - `openid`
   - `.../auth/userinfo.email`
   - `.../auth/userinfo.profile`
4. **Quan trọng**:
   - Khi app ở trạng thái **Testing**: chỉ Gmail trong **Test users** mới đăng nhập được.
   - Khi muốn mở cho mọi người học: bấm **Publish app** để chuyển sang **In production**.

## Bước 3: Tạo OAuth 2.0 Client ID (~30 giây)
1. Vào **Credentials** (https://console.cloud.google.com/apis/credentials) → **+ Create Credentials → OAuth client ID**.
2. Application type: **`Web application`**.
3. Name: `IT cam GPU Web`.
4. **Authorized JavaScript origins** — thêm đủ các dòng sau (KHÔNG có dấu `/` cuối!):
   ```text
   https://datqg0.github.io
   http://127.0.0.1:4173
   http://localhost:4173
   http://127.0.0.1:8080
   http://localhost:8080
   ```
5. **Authorized redirect URIs**: để trống (mô hình Token Client popup không cần redirect URI).
6. Copy **Client ID** (dạng `1234567890-xxxxxxx.apps.googleusercontent.com`). *(Không bao giờ dán `Client Secret` vào code frontend!)*

## Bước 4: Gắn Client ID vào web
- **Dùng chung cho mọi người**: dán Client ID vào [js/config.js](./js/config.js) (`DEFAULT_GOOGLE_CLIENT_ID`), rồi `git push`.
- **Biến backend**: gắn `GOOGLE_CLIENT_ID` trên Vercel nếu đổi sang Client ID mới (xem [backend/README.md](./backend/README.md)).

---

## Xử lý lỗi thường gặp
| Lỗi | Nguyên nhân & Cách sửa |
| --- | --- |
| `Error 400: origin_mismatch` | Chưa thêm đúng domain `https://datqg0.github.io` (không có `/it-cam-gpu/` hay dấu `/` cuối) vào *Authorized JavaScript origins*. |
| `Error 403: access_denied` | App đang ở chế độ **Testing** nhưng Gmail chưa có trong danh sách **Test users**. |
| Đổi máy mới vẫn thấy tiến trình cũ | Bấm **Đăng nhập bằng Google** trên máy mới → web tự kéo tiến trình từ **Neon Postgres** và gộp thông minh (giữ điểm cao nhất & mọi bài đã học). |
| Xoá dữ liệu cloud | Mở `#/du-lieu` → bấm **Xoá dữ liệu Neon DB**. |
