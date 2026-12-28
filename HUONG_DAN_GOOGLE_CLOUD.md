# Hướng dẫn cài đặt Đăng nhập Google & lưu tiến trình cloud (không cần CSDL)

Web **IT cầm GPU** dùng **Google Identity Services + Google Drive `appDataFolder`**:
- **Miễn phí 100%**, không cần backend server, không cần database (Supabase/Firebase).
- Chạy thẳng trên **GitHub Pages** (`https://datqg0.github.io/it-cam-gpu/`).
- Mỗi học viên tự lưu tiến trình học trong **thư mục ẩn riêng (`appDataFolder`) trên Google Drive của chính họ** — không hiện rác ra Drive cá nhân, không đọc được file nào khác của người dùng.

---

## Bước 1: Tạo Project trên Google Cloud Console (~1 phút)
1. Mở https://console.cloud.google.com/ và đăng nhập Gmail.
2. Bấm menu chọn project (góc trên trái) → **New Project**.
3. Đặt tên, ví dụ: `it-cam-gpu` → bấm **Create**, rồi chọn project vừa tạo.

## Bước 2: Bật Google Drive API (~30 giây)
1. Vào **APIs & Services → Library** (https://console.cloud.google.com/apis/library).
2. Tìm **`Google Drive API`** → bấm **Enable**.

## Bước 3: Cấu hình OAuth consent screen (~1 phút)
1. Vào **Google Auth Platform** (hoặc **APIs & Services → OAuth consent screen**).
2. Chọn **External** (cho phép mọi tài khoản Google) → điền:
   - App name: `IT cầm GPU`
   - User support email: email của bạn
   - Developer contact email: email của bạn
3. Ở mục **Data Access / Scopes**, thêm đúng 4 quyền:
   - `openid`
   - `.../auth/userinfo.email`
   - `.../auth/userinfo.profile`
   - `https://www.googleapis.com/auth/drive.appdata` *(chỉ truy cập thư mục ẩn của ứng dụng)*
4. **Quan trọng**:
   - Khi app ở trạng thái **Testing**: chỉ những Gmail bạn thêm trong **Test users** mới đăng nhập được (thêm Gmail của bạn để test ngay!).
   - Khi muốn mở cho mọi người học: bấm **Publish app** để chuyển sang **In production**. *(Vì `drive.appdata` là non-sensitive scope, người dùng đăng nhập bình thường rất nhanh.)*

## Bước 4: Tạo OAuth 2.0 Client ID (~30 giây)
1. Vào **Credentials** (https://console.cloud.google.com/apis/credentials) → **+ Create Credentials → OAuth client ID**.
2. Application type: **`Web application`**.
3. Name: `IT cam GPU Web`.
4. **Authorized JavaScript origins** — thêm đủ các dòng sau (chạy cổng nào thì phải có cổng đó) (KHÔNG có dấu `/` ở cuối!):
   ```text
   https://datqg0.github.io
   http://127.0.0.1:4173
   http://localhost:4173
   http://127.0.0.1:8080
   http://localhost:8080
   ```
5. **Authorized redirect URIs**: để trống (mô hình Token Client popup không cần redirect URI).
6. Bấm **Create** → copy **Client ID** (dạng `1234567890-xxxxxxx.apps.googleusercontent.com`).
   *(Lưu ý: KHÔNG cần và KHÔNG bao giờ dán `Client Secret` vào code frontend!)*

## Bước 5: Gắn Client ID vào web
Bạn có 2 cách:
- **Cách 1 (dùng chung cho mọi người truy cập web — khuyên dùng)**:
  Mở [js/config.js](./js/config.js), dán Client ID vào:
  ```js
  export const DEFAULT_GOOGLE_CLIENT_ID = '1234567890-xxxxxxx.apps.googleusercontent.com';
  ```
  rồi chạy:
  ```powershell
  git add js/config.js
  git commit -m "Cau hinh Google Client ID cho dong bo Drive"
  git push
  ```
  Đợi ~30 giây là https://datqg0.github.io/it-cam-gpu/#/vao đăng nhập Google được ngay!
- **Cách 2 (test nhanh chỉ trên máy mình)**:
  Mở `#/du-lieu`, dán Client ID vào ô **Cấu hình thử Google Client ID** rồi bấm Lưu.

---

## Xử lý lỗi thường gặp
| Lỗi | Nguyên nhân & Cách sửa |
| --- | --- |
| `Error 400: origin_mismatch` | Chưa thêm đúng domain `https://datqg0.github.io` (không có `/it-cam-gpu/` hay dấu `/` cuối) vào *Authorized JavaScript origins*. Chờ 2–5 phút sau khi lưu. |
| `Error 403: access_denied` | App đang ở chế độ **Testing** nhưng Gmail chưa có trong danh sách **Test users**. |
| `Google Drive API has not been used` | Chưa bật **Google Drive API** ở Bước 2. |
| Đổi máy mới vẫn thấy tiến trình cũ | Bấm **Đăng nhập bằng Google** trên máy mới → app tự kéo file `it-cam-gpu-progress.json` từ `appDataFolder` và **gộp thông minh** (giữ điểm cao nhất & mọi bài đã học). |
| Xoá cache/dữ liệu trên Drive | Vào Google Drive → *Cài đặt (bánh răng) → Quản lý ứng dụng → IT cầm GPU → Tuỳ chọn → Xoá dữ liệu ứng dụng ẩn*. |
